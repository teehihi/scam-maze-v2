// @vitest-environment node
import { readFile } from "node:fs/promises";
import * as T from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { disposeScene } from "./scene-kit";
import { cloneVehicleRig } from "./vehicleRig";

afterEach(() => vi.unstubAllGlobals());

function skins(root: T.Object3D) {
  const result: T.SkinnedMesh[] = [];
  root.traverse(node => { if (node instanceof T.SkinnedMesh) result.push(node); });
  return result;
}

async function loadDriver(name: string) {
  vi.stubGlobal("self", globalThis);
  vi.stubGlobal("Image", class WebpProbe {
    height = 1;
    onload?: () => void;
    set src(_url: string) { queueMicrotask(() => this.onload?.()); }
  });
  vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1, close() {} }));
  const file = await readFile(new URL(`../../../../../public/assets/testbus/ow/models/${name}.optimized.glb`, import.meta.url));
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return (await loader.parseAsync(Uint8Array.from(file).buffer, "")).scene;
}

describe("vehicle occupant palettes", () => {
  it.each(["npc-alan", "npc-arthur"])("keeps %s skinning through both template and vehicle clones", async name => {
    const source = await loadDriver(name);
    const original = clone(source);
    const template = cloneVehicleRig(source);
    const actor = cloneVehicleRig(template);
    const old = skins(original), parts = skins(actor);
    expect(parts.length).toBeGreaterThan(5);
    expect(parts).toHaveLength(old.length);
    expect(new Set(parts.map(p => p.skeleton)).size).toBe(1);
    const rig = parts[0].skeleton;
    expect(rig).not.toBe(skins(template)[0].skeleton);
    expect(rig.bones[1]).not.toBe(skins(template)[0].skeleton.bones[1]);
    for (const root of [original, actor]) {
      root.position.set(-32, 0.4, 108);
      root.rotation.y = 1.7;
      root.scale.setScalar(0.91);
      const bones = skins(root)[0].skeleton.bones;
      for (let i = 0; i < bones.length; i += 3) bones[i].rotateY(0.2);
      root.updateMatrixWorld(true);
    }
    const a = new T.Vector3(), b = new T.Vector3();
    let maxError = 0;
    parts.forEach((part, i) => {
      expect(part.geometry).toBe(old[i].geometry);
      for (let j = 0; j < part.geometry.attributes.position.count; j += 17) {
        part.getVertexPosition(j, a).applyMatrix4(part.matrixWorld);
        old[i].getVertexPosition(j, b).applyMatrix4(old[i].matrixWorld);
        maxError = Math.max(maxError, a.distanceTo(b));
      }
    });
    expect(maxError).toBeLessThan(0.000002);
    rig.computeBoneTexture();
    const release = vi.spyOn(rig.boneTexture!, "dispose");
    disposeScene(actor);
    expect(release).toHaveBeenCalledTimes(1);
    expect(rig.boneTexture).toBeNull();
  });

  it("leaves mismatched joint offsets, distinct bones and detached skins independent", () => {
    const source = new T.Group();
    const bones = [new T.Bone(), new T.Bone()];
    const separate = [new T.Bone(), new T.Bone()];
    source.add(...bones, ...separate);
    for (let i = 0; i < 4; i++) {
      const skin = new T.SkinnedMesh();
      const rig = new T.Skeleton(i === 2 ? separate : bones);
      if (i === 1) rig.boneInverses[1].makeTranslation(0, 0.01, 0);
      if (i === 3) skin.bindMode = T.DetachedBindMode;
      skin.bind(rig, new T.Matrix4());
      source.add(skin);
    }
    expect(new Set(skins(cloneVehicleRig(source)).map(s => s.skeleton)).size).toBe(4);
  });
});
