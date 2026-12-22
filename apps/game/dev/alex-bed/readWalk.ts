import * as T from "three";
import { MeshoptDecoder } from "meshoptimizer";

// The local reviewer supplies the source for each session. No asset address,
// imported animation or appearance data is stored in the game or a save.
export const WALK_BYTES = 1406336;
export type WalkData = {
  duration: number;
  keys: { time: number; pose: Record<string, { p: number[]; q: number[] }> }[];
};

type Reference = {
  skins: { joints: number[] }[];
  nodes: {
    name: string;
    translation?: number[];
    rotation?: number[];
    scale?: number[];
    children?: number[];
    mesh?: number;
    matrix?: number[];
  }[];
  animations: {
    name: string;
    channels: { sampler: number; target: { node: number; path: string } }[];
    samplers: { input: number; output: number; interpolation: string }[];
  }[];
  accessors: {
    componentType: number;
    normalized?: boolean;
    type: "SCALAR" | "VEC3" | "VEC4";
    bufferView: number;
    byteOffset?: number;
    count: number;
  }[];
  bufferViews: {
    byteLength: number;
    extensions: {
      EXT_meshopt_compression: {
        buffer: number;
        count: number;
        byteStride: number;
        byteOffset: number;
        byteLength: number;
        mode: string;
        filter?: string;
      };
    };
  }[];
};

export async function readWalk(bytes: ArrayBuffer): Promise<WalkData> {
  if (bytes.byteLength !== WALK_BYTES) throw Error("Wrong walk reference size");
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== "7554694486f2dc23d5db7a7fb052c33e5a62d7f4140cca7dd08012f5c1f60fa8")
    throw Error("Wrong walk reference");
  // Reading the walk samplers directly avoids instantiating any donor mesh or
  // material, even temporarily. The payload was checked before parsing.
  const len = new DataView(bytes).getUint32(12, true);
  const gltf: Reference = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, len)));
  const binary = new Uint8Array(bytes, 28 + len);
  const anim = gltf.animations.find((x) => x.name === "walk");
  if (!anim || anim.channels.length !== 53) throw Error("Expected a single walk cycle");
  await MeshoptDecoder.ready;
  const views = new Map<number, Uint8Array>();
  function decode(key: number) {
    const info = gltf.accessors[key];
    if (info.componentType !== 5126 || info.normalized || !["SCALAR", "VEC3", "VEC4"].includes(info.type))
      throw Error("Unexpected layout");
    const view = gltf.bufferViews[info.bufferView],
      opt = view.extensions.EXT_meshopt_compression;
    const components = { SCALAR: 1, VEC3: 3, VEC4: 4 }[info.type];
    if (opt.byteStride !== components * 4 || opt.buffer !== 0 || opt.mode !== "ATTRIBUTES")
      throw Error("Unsupported animation stream");
    if (!views.has(info.bufferView)) {
      const dst = new Uint8Array(view.byteLength);
      MeshoptDecoder.decodeGltfBuffer(
        dst,
        opt.count,
        opt.byteStride,
        binary.subarray(opt.byteOffset, opt.byteOffset + opt.byteLength),
        opt.mode,
        opt.filter,
      );
      views.set(info.bufferView, dst);
    }
    return new Float32Array(views.get(info.bufferView)!.buffer, info.byteOffset || 0, info.count * components);
  }
  const joints = new Set(gltf.skins[0].joints),
    root = new T.Group();
  if (joints.size !== 53) throw Error("Wrong bone count");
  const bones = new Map<number, T.Bone>(),
    rest: Record<string, T.Quaternion> = {};
  for (const index of joints) {
    const src = gltf.nodes[index],
      bone = new T.Bone();
    if (src.mesh !== undefined || src.matrix) throw Error("Expected TRS bone");
    bone.name = src.name;
    if (src.translation) bone.position.fromArray(src.translation);
    if (src.rotation) bone.quaternion.fromArray(src.rotation).normalize();
    if (src.scale) bone.scale.fromArray(src.scale);
    bones.set(index, bone);
  }
  for (const i of joints)
    for (const child of gltf.nodes[i].children || []) if (joints.has(child)) bones.get(i)!.add(bones.get(child)!);
  for (const b of bones.values()) if (!b.parent) root.add(b);
  root.updateMatrixWorld(true);
  const Q = () => new T.Quaternion(),
    V = () => new T.Vector3();
  for (const b of bones.values()) rest[b.name] = b.getWorldQuaternion(Q()).invert();
  const channels = anim.channels.map((c) => {
    const sampler = anim.samplers[c.sampler],
      bone = bones.get(c.target.node);
    if (sampler.interpolation !== "LINEAR" || !bone) throw Error("Unexpected channel");
    const t = decode(sampler.input),
      data = decode(sampler.output);
    if (c.target.path === "rotation") return { t, data, bone, stride: 4 };
    if (c.target.path === "translation" && bone.name === "pelvis") return { t, data, bone, stride: 3 };
    throw Error("Unexpected target");
  });
  const names = ["pelvis", "spine_03", "upperarm_l", "upperarm_r", "foot_l", "foot_r", "ball_l", "ball_r"];
  const t = channels[0].t;
  const keys = Array.from(t, (time, idx) => {
    for (const ch of channels) {
      if (time !== ch.t[idx]) throw Error("Disparate sample times");
      if (ch.stride === 4) ch.bone.quaternion.fromArray(ch.data, idx * 4).normalize();
      else ch.bone.position.fromArray(ch.data, idx * 3);
    }
    root.updateMatrixWorld(true);
    const pose: WalkData["keys"][number]["pose"] = {};
    for (const name of names) {
      const b = root.getObjectByName(name)!;
      pose[name] = {
        p: b.getWorldPosition(V()).toArray(),
        q: b.getWorldQuaternion(Q()).multiply(rest[name]).normalize().toArray(),
      };
    }
    return { time, pose };
  });
  return { duration: t[t.length - 1], keys };
}
