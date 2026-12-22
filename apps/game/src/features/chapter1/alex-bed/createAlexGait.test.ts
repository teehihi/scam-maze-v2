import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { MathUtils, SkinnedMesh, Texture, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { reviewPath } from "../../../../dev/alex-bed/reviewPath";
import { createAlexBedPresentation, type AlexOutfit } from "./createAlexBedPresentation";
import { createAlexGait } from "./createAlexGait";

let model: GLTF;
beforeAll(async () => {
  const bytes = new Uint8Array(readFileSync(resolve(import.meta.dirname, "alex-607.glb")));
  const loader = new GLTFLoader().register(() => ({ name: "NoImages", loadTexture: async () => new Texture() }));
  model = await loader.parseAsync(bytes.buffer, "");
});

function walking(outfit: AlexOutfit = "home") {
  const actor = clone(model.scene);
  const take = createAlexBedPresentation({ actor, clip: model.animations[0], outfit, onDone: vi.fn(), onSkip: vi.fn() });
  const gait = createAlexGait(actor);
  const body = actor.getObjectByName("Body") as SkinnedMesh;
  const joint = (name: string) => actor.getObjectByName(name)!.getWorldPosition(new Vector3());
  const pose = () => body.skeleton.bones.flatMap(b => b.matrixWorld.toArray());
  return { take, gait, body, joint, pose };
}

describe("Alex's resolved walk", () => {
  it("loads the heel, clears the floor and rolls off the toes without dragging the skin", () => {
    const { take, gait, body, joint } = walking();
    // Symmetric heel, ball and forefoot vertices on Alex's shared bare feet.
    const soles = [
      { side: "l", ids: [10655, 10712, 10827, 9259] },
      { side: "r", ids: [5189, 5246, 5361, 3781] },
    ].map(foot => ({ ...foot, previous: [] as Vector3[], lifted: false, flexion: 0 }));
    let steps = 0, heels = 0, slip = 0, floor = Infinity, maxKneeChange = 0, maxFlexion = 0;
    for (const p of reviewPath()) {
      gait.update(p.x, p.z, p.yaw, p.dt, false);
      for (const f of soles) {
        const skin = f.ids.map(i => body.getVertexPosition(i, new Vector3()).applyMatrix4(body.matrixWorld));
        for (const [i, v] of skin.entries()) {
          const old = f.previous[i];
          if (old && old.y <= .0025 && v.y <= .0025) {
            slip = Math.max(slip, Math.hypot(v.x - old.x, v.z - old.z));
          }
        }
        const lowest = Math.min(...skin.map(v => v.y));
        floor = Math.min(floor, lowest);
        if (lowest > .008) f.lifted = true;
        if (f.lifted && lowest < .0025) {
          if (p.t > 1.03 && p.t < 5.96) {
            steps++;
            if (skin[0].y < skin[2].y) heels++;
          }
          f.lifted = false;
        }
        const knee = joint("calf_" + f.side);
        const shin = joint("foot_" + f.side).sub(knee);
        const thigh = knee.sub(joint("thigh_" + f.side));
        const flexion = MathUtils.radToDeg(shin.angleTo(thigh));
        if (p.i) maxKneeChange = Math.max(maxKneeChange, Math.abs(flexion - f.flexion));
        f.flexion = flexion;
        maxFlexion = Math.max(maxFlexion, flexion);
        f.previous = skin;
      }
    }
    expect(steps).toBeGreaterThanOrEqual(10);
    expect(steps).toBeLessThanOrEqual(13);
    expect(heels).toBe(steps);
    expect(slip).toBeLessThan(.001);
    expect(floor).toBeGreaterThanOrEqual(0);
    expect(maxKneeChange).toBeLessThan(18);
    expect(maxFlexion).toBeGreaterThan(45);
    expect(maxFlexion).toBeLessThan(67);
    take.dispose();
  });

  it("transfers weight over a stationary support and comes fully to rest at each sample rate", () => {
    for (const hz of [15, 30, 60, 120]) {
      const { gait, take, joint } = walking();
      const root = joint("Root");
      let feet: Vector3[] = [], drift = 0, stopped = 0, width = Infinity;
      let low = Infinity, high = 0, previous = 0, drop = 0;
      for (const p of reviewPath(hz)) {
        gait.update(p.x, p.z, p.yaw, p.dt, false);
        const current = [joint("foot_l"), joint("foot_r")];
        if (p.i) {
          const moved = current.map((v, i) => v.distanceTo(feet[i]));
          drift = Math.max(drift, Math.min(...moved));
          if (p.t > 7.4) stopped = Math.max(stopped, ...moved);
        }
        feet = current;
        width = Math.min(width, feet[0].distanceTo(feet[1]));
        const hip = joint("pelvis");
        if (previous) drop = Math.max(drop, Math.abs(previous - hip.y));
        previous = hip.y;
        if (p.t > 1.1 && p.t < 3) {
          low = Math.min(low, hip.y);
          high = Math.max(high, hip.y);
        }
      }
      expect(drift).toBeLessThan(.001);
      expect(width).toBeGreaterThan(.12);
      expect(stopped).toBeLessThan(.00001);
      expect(drop).toBeLessThan(.032);
      expect(high - low).toBeGreaterThan(.021);
      expect(high - low).toBeLessThan(.05);
      expect(joint("Root")).toEqual(root);
      expect(take.time).toBe(0);
      expect(take.status).toBe("playing");
      take.dispose();
    }
  });

  it("uses one underlying pose in both outfits and ignores a paused or invalid sample", () => {
    const a = walking("home"), b = walking("campus");
    let error = 0;
    for (const p of reviewPath()) {
      for (const r of [a, b]) r.gait.update(p.x, p.z, p.yaw, p.dt, false);
      const first = a.pose();
      b.pose().forEach((n, i) => { error = Math.max(error, Math.abs(n - first[i])); });
      if (p.i === 110) {
        a.gait.update(p.x, p.z, p.yaw, 0, true);
        a.gait.update(NaN, p.z, p.yaw, p.dt, false);
        a.gait.update(p.x, p.z, p.yaw, -1, false);
        expect(a.pose()).toEqual(first);
      }
    }
    expect(error).toBe(0);
    a.take.dispose();
    b.take.dispose();
  });

  it("closes a sidestep without crossing, stops at a wall and reanchors on restore", () => {
    const { gait, joint, take } = walking();
    let x = 2, gap = Infinity;
    for (let i = 0; i < 120; i++) {
      if (i < 55) x += 1.25 * MathUtils.smoothstep(i, 4, 12) / 30;
      gait.update(x, 3, 0, 1 / 30, false);
      gap = Math.min(gap, joint("foot_l").x - joint("foot_r").x);
    }
    expect(gap).toBeGreaterThan(.12);
    const foot = joint("foot_l");
    gait.update(x, 3, 0, 1 / 30, true);
    expect(joint("foot_l").distanceTo(foot)).toBeLessThan(.00001);
    gait.update(2, 3, .8, 1 / 30, false);
    const restored = joint("foot_l");
    expect(Math.hypot(restored.x - 2, restored.z - 3)).toBeCloseTo(.104, 5);
    gait.update(2, 3.1, .8, 1 / 30, false);
    gait.reset();
    gait.update(2, 3, .8, 1 / 30, false);
    expect(joint("foot_l").distanceTo(restored)).toBeLessThan(.00001);
    take.dispose();
  });
});
