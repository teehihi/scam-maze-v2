import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { AnimationClip, type BufferGeometry, Group, MathUtils, PerspectiveCamera, Quaternion, type MeshStandardMaterial, SkinnedMesh, Texture, Vector3, Vector4 } from "three";
import { createAlexBedCamera } from "./createAlexBedCamera";
import { createAlexGait } from "./createAlexGait";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  BEDSIDE_SECONDS,
  createAlexBedPresentation,
  type AlexBedOptions,
  type AlexBedPresentation,
} from "./createAlexBedPresentation";

let model: GLTF;
let take: AlexBedPresentation | undefined;
const done = vi.fn();
const skipped = vi.fn();

beforeAll(async () => {
  const path = resolve(import.meta.dirname, "alex-607.glb");
  const data = new Uint8Array(readFileSync(path));
  // Use the real tracks, meshes, skin and materials. Only image decoding requires a browser.
  const loader = new GLTFLoader().register(() => ({
    name: "SkipImageDecode",
    loadTexture: async () => new Texture(),
  }));
  model = await loader.parseAsync(data.buffer, "");
});

afterEach(() => {
  take?.dispose();
  take = undefined;
  done.mockReset();
  skipped.mockReset();
});

function play(overrides: Partial<AlexBedOptions> = {}) {
  take = createAlexBedPresentation({
    actor: model.scene, clip: model.animations[0], onDone: done, onSkip: skipped, ...overrides,
  });
  return take;
}

function mesh(name: string) {
  const node = model.scene.getObjectByName(name);
  if (!(node instanceof SkinnedMesh)) throw new Error("Missing skinned part " + name);
  return node as SkinnedMesh<BufferGeometry, MeshStandardMaterial>;
}

function joint(name: string) {
  return model.scene.getObjectByName(name)!.getWorldPosition(new Vector3());
}

describe("Alex's independent room rehearsal", () => {
  it("binds both outfits, hands and faces to the same 53-joint rig with normalized weights and UVs", () => {
    expect(model.animations.map(clip => clip.name)).toEqual(["AlexBed"]);
    const body = mesh("Body");
    expect(body.skeleton.bones).toHaveLength(53);
    const parts = model.scene.children.filter(child => child instanceof SkinnedMesh);
    expect(parts).toHaveLength(9);
    const v = new Vector4();
    for (const part of parts) {
      expect(part.skeleton).toBe(body.skeleton);
      const { skinWeight, skinIndex, uv, position, normal, tangent } = part.geometry.attributes;
      if (["Home", "Campus"].includes(part.name)) {
        expect(tangent.itemSize).toBe(4);
        expect(tangent.count).toBe(position.count);
      }
      expect(uv.count).toBe(position.count);
      expect(normal.count).toBe(position.count);
      let maxError = 0;
      let maxJoint = 0;
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(skinWeight, i);
        maxError = Math.max(maxError, Math.abs(1 - v.x - v.y - v.z - v.w));
        v.fromBufferAttribute(skinIndex, i);
        maxJoint = Math.max(maxJoint, v.x, v.y, v.z, v.w);
      }
      expect(maxError).toBeLessThan(1e-5);
      expect(maxJoint).toBeLessThan(body.skeleton.bones.length);
    }
  });

  it("keeps the head sculpt independent of the wardrobe and shades the closing lids", () => {
    const body = mesh("Body");
    const lashes = mesh("Lashes");
    expect(body.geometry.attributes.color.count).toBe(body.geometry.attributes.position.count);
    expect(body.material.roughnessMap).toBeTruthy();
    expect(body.geometry.morphAttributes.normal[0].count).toBe(body.geometry.attributes.normal.count);
    expect(lashes.geometry.morphAttributes.normal[0].count).toBe(lashes.geometry.attributes.normal.count);
    const shot = play();
    shot.update(.35);
    const closed = body.morphTargetInfluences![0];
    expect(closed).toBeGreaterThan(.97);
    expect(lashes.morphTargetInfluences![0]).toBeCloseTo(closed, 6);
    shot.setOutfit("campus");
    expect(body.morphTargetInfluences![0]).toBeCloseTo(closed, 6);
    shot.update(.25);
    expect(body.morphTargetInfluences![0]).toBeLessThan(.01);
  });

  it("opens the lips without changing the blink, garment fit, or sleeping expression", () => {
    const body = mesh("Body");
    const shot = play();
    const { EyesClosed: lid, MouthOpen: jaw } = body.morphTargetDictionary!;
    const weights = body.morphTargetInfluences!;
    expect([lid, jaw]).toEqual([0, 1]);
    expect(weights[jaw]).toBe(0);
    const neutral = body.geometry.attributes.position;
    const delta = body.geometry.morphAttributes.position[jaw];
    expect(body.geometry.morphAttributes.normal[jaw].count).toBe(neutral.count);
    let travel = 0, outside = 0;
    for (let i = 0; i < neutral.count; ++i) {
      const y = neutral.getY(i);
      if (y < 1.47 || y > 1.61) outside = Math.max(outside, Math.abs(delta.getY(i)));
      if (Math.abs(neutral.getX(i)) < .015 && neutral.getZ(i) > .15 && y > 1.542 && y < 1.558) {
        travel = Math.max(travel, -delta.getY(i));
      }
    }
    expect(outside).toBe(0);
    expect(travel).toBeGreaterThan(.012);
    expect(travel).toBeLessThan(.02);
    shot.setMouthOpen(.62);
    shot.update(.35);
    shot.setOutfit("campus");
    expect(weights[lid]).toBeGreaterThan(.97);
    expect(weights[jaw]).toBe(.62);
    shot.setMouthOpen(2);
    shot.update(.3);
    expect(weights[lid]).toBeLessThan(.01);
    expect(weights[jaw]).toBe(1);
    shot.skip();
    expect(weights[jaw]).toBe(0);
    expect(weights[lid]).toBeGreaterThan(.97);
  });

  it("swaps clothing and coverage at the same pose, then restores borrowed resources", () => {
    const home = mesh("Home"), campus = mesh("Campus"), body = mesh("Body"), hair = mesh("Hair");
    const source = campus.material;
    const original = [home, campus, body, hair].map(m => [m.visible, m.frustumCulled]);
    const rest = joint("head");
    const shot = play();
    shot.update(5.55);
    const head = joint("head");
    const pose = body.skeleton.bones.map(b => b.matrixWorld.clone());
    expect([home.visible, campus.visible, mesh("Skin_home").visible]).toEqual([true, false, true]);
    expect(campus.material).not.toBe(source);
    expect(campus.material.opacity).toBe(1);
    expect(source.opacity).toBe(0);
    const release = vi.spyOn(campus.material, "dispose");
    shot.setOutfit("campus");
    expect([home.visible, campus.visible, mesh("Skin_home").visible, mesh("Skin_campus").visible])
      .toEqual([false, true, false, true]);
    expect(body.visible && hair.visible).toBe(true);
    expect(body.skeleton.bones.every((b, i) => b.matrixWorld.equals(pose[i]))).toBe(true);
    expect(joint("head")).toEqual(head);
    expect(shot.time).toBeCloseTo(5.55);
    shot.dispose();
    shot.setOutfit("home");
    shot.skip();
    shot.update(100);
    shot.dispose();
    expect(shot.status).toBe("disposed");
    expect([home, campus, body, hair].map(m => [m.visible, m.frustumCulled])).toEqual(original);
    expect(campus.material).toBe(source);
    expect(release).toHaveBeenCalledOnce();
    expect(joint("head").distanceTo(rest)).toBeLessThan(1e-5);
    expect(done).not.toHaveBeenCalled();
    expect(skipped).not.toHaveBeenCalled();
  });

  it("keeps a planted heel or toe anchored between the baked poses", () => {
    const shot = play();
    // First heel contact, start of push, last toe contact in 30 Hz frame numbers.
    // It takes two frames to lower the forefoot after each heel strike.
    const contacts = {
      foot_l: [[0, 12, 16], [29, 39, 44], [57, 68, 73], [85, 97, 101], [112, 169, 169]],
      foot_r: [[0, 27, 31], [43, 53, 58], [71, 83, 88], [99, 110, 114], [121, 169, 169]],
    };
    let drift = 0;
    const anchors = new Map<string, Vector3>();
    for (let tick = 0; tick <= 169 * 4; tick++) {
      // Include the interpolated quarter and half frames in the actual AnimationMixer.
      if (tick) shot.update(1 / 120);
      const frame = tick / 4;
      for (const [name, phases] of Object.entries(contacts)) {
        const foot = model.scene.getObjectByName(name)!;
        for (const [land, push, leave] of phases) {
          if (frame < land || frame > leave) continue;
          const check = (z: number) => {
            const key = [name, land, z].join("/");
            const point = foot.localToWorld(new Vector3(0, -.070, z));
            const start = anchors.get(key);
            if (!start) anchors.set(key, point);
            else drift = Math.max(drift, point.distanceTo(start));
          };
          if (frame <= push) check(-.032);
          if (frame >= (land ? land + 2 : 0)) check(.180);
        }
      }
    }
    expect(anchors.size).toBe(20);
    expect(drift).toBeLessThan(.001);
  });

  it("matches the room walking pace, steps into a quarter turn and stops before sitting", () => {
    const shot = play();
    const tracks = model.animations[0].tracks.filter(t => t.name.endsWith(".position"));
    expect(tracks.map(t => t.name)).toEqual(["pelvis.position"]);
    const yaw = (name: string) => {
      const bone = model.scene.getObjectByName(name)!;
      const forward = bone.getWorldDirection(new Vector3());
      return (Math.atan2(forward.x, forward.z) * 180 / Math.PI + 360) % 360;
    };
    const root = joint("Root");
    const samples = Array.from({ length: 131 }, (_, i) => {
      if (i) shot.update(1 / 30);
      return {
        hip: joint("pelvis"), left: joint("foot_l"), right: joint("foot_r"),
        heading: yaw("pelvis"), shoulders: yaw("spine_03"), gaze: yaw("head"),
        hands: joint("hand_l").sub(joint("hand_r")),
      };
    });
    expect(joint("Root")).toEqual(root);
    const distance = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
    const speeds = samples.slice(1).map(({ hip }, i) => distance(hip, samples[i].hip) * 30);
    const steady = speeds.slice(32, 56);
    // Room v2 movePlayer walks at 1.25 m/s. Do not add player travel on top of this clip.
    expect(steady.reduce((sum, v) => sum + v, 0) / steady.length).toBeCloseTo(1.25, 2);
    expect(Math.max(...speeds)).toBeLessThan(1.32);
    expect(speeds[1]).toBeLessThan(speeds[18]);
    expect(speeds[18]).toBeLessThan(speeds[36]);
    expect(speeds[96]).toBeGreaterThan(speeds[115]);
    // No single-frame hip snap, and each hand leads the opposite leg.
    const steps = samples.slice(1).map(({ hip }, i) => hip.clone().sub(samples[i].hip));
    const changes = steps.slice(1).map((s, i) => s.distanceTo(steps[i]));
    expect(Math.max(...changes)).toBeLessThan(.006);
    for (const i of [29, 43, 57]) {
      const { hands, left, right, heading } = samples[i];
      const angle = heading * Math.PI / 180;
      const forward = new Vector3(Math.sin(angle), 0, Math.cos(angle));
      expect(hands.dot(forward) * left.clone().sub(right).dot(forward)).toBeLessThan(-.05);
    }
    expect(samples[93].gaze).toBeGreaterThan(samples[93].shoulders);
    expect(samples[93].shoulders).toBeGreaterThan(samples[93].heading);
    expect(samples[93].right.y - samples[93].left.y).toBeGreaterThan(.05);
    expect(samples[106].left.y - samples[106].right.y).toBeGreaterThan(.03);
    const stop = Math.round(BEDSIDE_SECONDS * 30);
    expect(Math.abs(samples[stop].heading - samples[85].heading - 90)).toBeLessThan(2);
    expect(distance(samples[stop].hip, samples[85].hip)).toBeGreaterThan(.38);
    for (const { hip } of samples.slice(stop)) expect(hip.distanceTo(samples[stop].hip)).toBeLessThan(.0001);
  });

  it("keeps both feet planted through the stop and sits before the staggered leg lift", () => {
    const shot = play();
    shot.update(BEDSIDE_SECONDS);
    const left = joint("foot_l"), right = joint("foot_r");
    const standing = joint("pelvis");
    expect(standing.y).toBeGreaterThan(.90);
    for (let i = 1; i <= 46; i++) {
      shot.update(1 / 30);
      expect(joint("foot_l").distanceTo(left)).toBeLessThan(.001);
      expect(joint("foot_r").distanceTo(right)).toBeLessThan(.001);
    }
    const seated = joint("pelvis");
    expect(seated.x).toBeGreaterThan(1.1);
    expect(seated.y).toBeLessThan(.73);
    shot.update(6.4 - shot.time);
    expect(joint("foot_l").y).toBeGreaterThan(joint("foot_r").y + .12);
    shot.update(8.1 - shot.time);
    expect(Math.min(joint("foot_l").y, joint("foot_r").y)).toBeGreaterThan(.67);
    expect(joint("head").y).toBeGreaterThan(1);
  });

  it("keeps evaluated skin near the floor, seat, throw and pillow", () => {
    const point = new Vector3();
    // These tolerances cover Room 607's rumpled duvet and raised throw.
    // Check actual skinned surfaces rather than treating the pelvis as the seat.
    function lowest(part: string, keep: (bone: string, restY: number) => boolean) {
      const obj = mesh(part);
      const { position, skinIndex } = obj.geometry.attributes;
      let min = Infinity;
      for (let i = 0; i < position.count; i++) {
        const primary = obj.skeleton.bones[skinIndex.getX(i)].name;
        if (keep(primary, position.getY(i))) {
          obj.getVertexPosition(i, point).applyMatrix4(obj.matrixWorld);
          min = Math.min(min, point.y);
        }
      }
      return min;
    }

    const shot = play();
    const left = (bone: string) => bone === "foot_l" || bone === "ball_l";
    const right = (bone: string) => bone === "foot_r" || bone === "ball_r";
    for (const test of [left, right]) {
      expect(Math.abs(lowest("Body", test))).toBeLessThan(.002);
    }
    shot.update(2.16);
    expect(Math.abs(lowest("Body", left) - .012)).toBeLessThan(.002);
    shot.update(5.5 - shot.time);
    const hips = (_: string, y: number) => y >= .784 && y < 1.025;
    for (const set of ["Home", "Campus"]) {
      expect(Math.abs(lowest(set, hips) - .57)).toBeLessThan(.035);
    }
    shot.update(shot.duration);
    expect(Math.abs(lowest("Hair", () => true) - .65)).toBeLessThan(.015);
    expect(Math.abs(lowest("Body", left) - .594)).toBeLessThan(.015);
    expect(Math.abs(lowest("Body", right) - .58)).toBeLessThan(.015);
  });

  it("preserves limb lengths and joint continuity through all 343 samples", () => {
    const shot = play();
    const { bones } = mesh("Body").skeleton;
    const lengths = bones.map(bone => bone.position.length());
    const previous = bones.map(bone => bone.getWorldQuaternion(bone.quaternion.clone()));
    let stretch = 0, biggestTurn = 0;
    for (let frame = 1; frame <= 342; frame++) {
      shot.update(1 / 30);
      bones.forEach((bone, i) => {
        if (bone.name !== "pelvis") {
          stretch = Math.max(stretch, Math.abs(bone.position.length() - lengths[i]));
        }
        const now = bone.getWorldQuaternion(bone.quaternion.clone());
        biggestTurn = Math.max(biggestTurn, now.angleTo(previous[i]));
        previous[i].copy(now);
      });
    }
    expect(stretch).toBeLessThan(1e-5);
    expect(biggestTurn).toBeLessThan(Math.PI / 12);
    expect(done).toHaveBeenCalledOnce();
  });

  it("finishes once at the pillow even for an oversized update or reentrant skip", () => {
    const shot = play();
    done.mockImplementation(() => {
      expect(shot.status).toBe("done");
      expect(shot.time).toBe(shot.duration);
      expect(mesh("Body").morphTargetInfluences?.[0]).toBeCloseTo(1);
      shot.skip();
    });
    for (const dt of [0, -1, NaN, Infinity]) shot.update(dt);
    expect(shot.time).toBe(0);
    shot.update(100);
    shot.update(.04);
    shot.skip();
    expect(done).toHaveBeenCalledOnce();
    expect(skipped).not.toHaveBeenCalled();
    expect(joint("head").y).toBeLessThan(.81);
    expect(joint("head").z).toBeLessThan(-1.6);
  });

  it("enters at the bedside and skips once, with the same final pose as completion", () => {
    const full = play();
    full.update(full.duration);
    const pose = mesh("Body").skeleton.bones.map(b => b.matrixWorld.clone());
    full.dispose();
    done.mockClear();
    const shot = play({ startAt: "bedside", outfit: "campus" });
    expect(shot.time).toBe(BEDSIDE_SECONDS);
    expect(mesh("Campus").visible).toBe(true);
    skipped.mockImplementation(() => {
      expect(shot.status).toBe("skipped");
      expect(mesh("Body").skeleton.bones.every((b, i) => b.matrixWorld.equals(pose[i]))).toBe(true);
      shot.update(100);
      shot.skip();
    });
    shot.skip();
    shot.skip();
    expect(done).not.toHaveBeenCalled();
    expect(skipped).toHaveBeenCalledOnce();
  });

  it("can be disposed synchronously in either host callback", () => {
    for (const skip of [false, true]) {
      const shot = play();
      done.mockImplementation(() => shot.dispose());
      skipped.mockImplementation(() => shot.dispose());
      if (skip) shot.skip();
      else shot.update(shot.duration);
      expect(shot.status).toBe("disposed");
    }
    expect(done).toHaveBeenCalledOnce();
    expect(skipped).toHaveBeenCalledOnce();
  });

  it("rejects a missing or too short take before changing the actor", () => {
    expect(() => play({ actor: new Group(), clip: new AnimationClip("empty", 1, []) })).toThrow(RangeError);
    const clip = new AnimationClip("short", 1, model.animations[0].tracks);
    expect(() => play({ clip, startAt: "bedside" })).toThrow(RangeError);
  });
});

describe("Room 607 live gait", () => {
  it("follows resolved travel at several frame rates with a stationary support foot", () => {
    for (const hz of [15, 30, 60]) {
      const walk = play();
      const gait = createAlexGait(model.scene);
      const root = joint("Root");
      const position = new Vector3(1.3, 0, 1.55);
      let left: Vector3 | undefined, right: Vector3 | undefined;
      let maxDrift = 0, maxError = 0, maxDelta = 0;
      let previousHeight = 0;
      for (let i = 0; i <= 5 * hz; i++) {
        const t = i / hz;
        const yaw = Math.PI + .62 - Math.PI / 2 * MathUtils.smoothstep(t, 1.48, 2.25);
        const speed = 1.25 * MathUtils.smoothstep(t, .32, .62) * (1 - MathUtils.smoothstep(t, 2.17, 2.57));
        position.x += Math.sin(yaw) * speed / hz;
        position.z += Math.cos(yaw) * speed / hz;
        gait.update(position.x, position.z, yaw, 1 / hz, t < .3);
        const hip = joint("pelvis"), l = joint("foot_l"), r = joint("foot_r");
        maxError = Math.max(maxError, Math.hypot(hip.x - position.x, hip.z - position.z));
        if (left && right) {
          maxDrift = Math.max(maxDrift, Math.min(l.distanceTo(left), r.distanceTo(right)));
          maxDelta = Math.max(maxDelta, Math.abs(hip.y - previousHeight));
        }
        left = l;
        right = r;
        previousHeight = hip.y;
        expect(hip.y).toBeGreaterThan(.81);
        expect(Math.min(l.y, r.y)).toBeGreaterThan(.069);
        expect(Math.min(l.y, r.y)).toBeLessThan(.085);
      }
      expect(maxError).toBeLessThan(.024);
      expect(maxDrift).toBeLessThan(.001);
      expect(maxDelta).toBeLessThan(.032);
      expect(joint("Root")).toEqual(root);
      expect(walk.time).toBe(0);
      walk.dispose();
    }
  });
});

describe("The fixed angle covers the bedside clip", () => {
  it("keeps the dressed silhouette and the mattress edge inside the frame", () => {
    const bed = play({ startAt: "bedside", outfit: "home" });
    const camera = new PerspectiveCamera(68, 4 / 3, .03, 100);
    createAlexBedCamera().frame(camera, {
      id: "bed", dir: 1, t: 1, from: { pos: new Vector3(), q: new Quaternion(), fov: 68 },
    });
    camera.updateMatrixWorld();
    const p = new Vector3();
    const parts = model.scene.children.filter((node): node is SkinnedMesh => node instanceof SkinnedMesh && node.visible);
    let left = 0, right = 0, top = 0, bottom = 0;
    function include(point: Vector3) {
      point.project(camera);
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      bottom = Math.min(bottom, point.y);
      top = Math.max(top, point.y);
    }
    for (const x of [1.06, 2.58]) for (const z of [-2.02, .015]) include(p.set(x, .56, z));
    for (;;) {
      for (const part of parts) {
        const count = part.geometry.attributes.position.count;
        for (let i = 0; i < count; ++i) {
          include(part.getVertexPosition(i, p).applyMatrix4(part.matrixWorld));
        }
      }
      if (bed.status !== "playing") break;
      bed.update(1 / 8);
    }
    expect(left).toBeGreaterThan(-.92);
    expect(right).toBeLessThan(.92);
    expect(bottom).toBeGreaterThan(-.9);
    expect(top).toBeLessThan(.9);
    expect(top - bottom).toBeGreaterThan(1.35);
  });
});
