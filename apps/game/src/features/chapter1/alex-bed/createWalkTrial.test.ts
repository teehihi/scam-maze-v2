import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SkinnedMesh, Texture, Vector3 } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { createWalkTrial } from "../../../../dev/alex-bed/createWalkTrial";
import { readWalk, WALK_BYTES, type WalkData } from "../../../../dev/alex-bed/readWalk";
import { reviewPath } from "../../../../dev/alex-bed/reviewPath";
import { createAlexJeansWalk } from "./createAlexJeansWalk";
import { createAlexBedPresentation } from "./createAlexBedPresentation";

let model: GLTF;
beforeAll(async () => {
  const bytes = new Uint8Array(readFileSync(resolve(import.meta.dirname, "alex-607.glb")));
  const loader = new GLTFLoader().register(() => ({
    name: "OmitImages",
    loadTexture: async () => new Texture(),
  }));
  model = await loader.parseAsync(bytes.buffer, "");
});

// Deliberately synthetic signals. The private reference is never a test dependency.
function fixture(): WalkData {
  const keys = Array.from({ length: 17 }, (_, i) => {
    const time = i / 16;
    const wave = Math.sin(2 * Math.PI * time);
    const joint = (y = 0, z = 0) => ({ p: [0, y, z], q: [0, 0, 0, 1] });
    const pose = {
      pelvis: joint(0.8),
      spine_03: joint(),
      upperarm_l: joint(),
      upperarm_r: joint(),
      foot_l: joint(0.07, 0.2 * wave),
      ball_l: joint(0.02, 0.2 * wave + 0.12),
      foot_r: joint(0.07, -0.2 * wave),
      ball_r: joint(0.02, -0.2 * wave + 0.12),
    };
    return { time, pose };
  });
  return { duration: 1, keys };
}

function rehearsal() {
  const actor = clone(model.scene);
  const take = createAlexBedPresentation({ actor, clip: model.animations[0], onDone: vi.fn(), onSkip: vi.fn() });
  const gait = createWalkTrial(actor, fixture());
  const body = actor.getObjectByName("Body") as SkinnedMesh;
  const position = (n: string) => actor.getObjectByName(n)!.getWorldPosition(new Vector3());
  return { take, gait, body, position };
}

describe("Private walk comparison", () => {
  it("rejects a wrong size or digest before trying to decode the input", async () => {
    vi.stubGlobal("crypto", webcrypto);
    try {
      await expect(readWalk(new ArrayBuffer(1))).rejects.toThrow(/size/);
      await expect(readWalk(new ArrayBuffer(WALK_BYTES))).rejects.toThrow(/Wrong walk reference$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("uses the same 6.95 m path and comes to a complete stop at each sample rate", () => {
    for (const hz of [15, 30, 60, 120]) {
      const path = reviewPath(hz);
      expect(path).toHaveLength(8 * hz);
      expect(path.at(-1)!.travel).toBeCloseTo(6.95, 4);
      expect(Math.max(...path.map((p) => p.speed))).toBe(1.25);
      const { take, gait, position } = rehearsal();
      const root = position("Root");
      let along = 0,
        shift = 0,
        stop = 0;
      const feet = [position("foot_l"), position("foot_r")];
      for (const p of path) {
        gait.update(p.x, p.z, p.yaw, p.dt, false);
        const hip = position("pelvis");
        along = Math.max(along, Math.abs((hip.x - p.x) * Math.sin(p.yaw) + (hip.z - p.z) * Math.cos(p.yaw)));
        shift = Math.max(shift, position("Root").distanceTo(root));
        for (const [i, name] of ["foot_l", "foot_r"].entries()) {
          const current = position(name);
          if (p.t > 7.74) stop = Math.max(stop, feet[i].distanceTo(current));
          feet[i].copy(current);
        }
      }
      expect(shift).toBe(0);
      expect(along).toBeLessThan(0.008);
      expect(stop).toBeLessThan(1e-5);
      expect(take.time).toBe(0);
      expect(take.status).toBe("playing");
      take.dispose();
    }
  });

  it("restores a stationary pose after a reset or teleport and leaves the authored take intact", () => {
    const { take, gait, position, body } = rehearsal();
    const geometry = body.geometry;
    const poses = () => body.skeleton.bones.map((b) => b.matrixWorld.toArray());
    gait.update(2, 3, 0.2, 0, false);
    const neutral = poses();
    for (const p of reviewPath().slice(0, 132)) gait.update(p.x, p.z, p.yaw, p.dt, true);
    const walking = poses();
    expect(walking).not.toEqual(neutral);
    take.setOutfit("campus");
    gait.update(NaN, 0, 0, 1 / 30, false);
    gait.update(0, 0, 0, -1, false);
    expect(poses()).toEqual(walking);
    gait.update(2, 3, 0.2, 1 / 30, false);
    expect(poses()).toEqual(neutral);
    gait.update(2, 3.02, 0.2, 1 / 30, true);
    gait.reset();
    gait.update(2, 3, 0.2, 1 / 30, false);
    expect(poses()).toEqual(neutral);
    expect(position("foot_l").y).toBeCloseTo(0.071, 3);
    expect(body.geometry).toBe(geometry);
    expect(body.skeleton.bones).toHaveLength(53);
    expect(model.animations.map((c) => c.name)).toEqual(["AlexBed"]);
    expect(model.animations[0].tracks).toHaveLength(47);
    take.dispose();
  });
});

function jeans(relaxed = true) {
  const actor = clone(model.scene);
  const fresh = (startAt: "door" | "bedside" = "door") => createAlexBedPresentation({
    actor, startAt, clip: model.animations[0], outfit: "home", onDone: vi.fn(), onSkip: vi.fn(),
  });
  const take = fresh();
  const gait = createAlexJeansWalk(actor, { relaxed });
  const body = actor.getObjectByName("Body") as SkinnedMesh;
  const digits = body.skeleton.bones.filter(b => /^(thumb|index|middle|ring|pinky)_/.test(b.name));
  const rotations = () => digits.map(b => b.quaternion.toArray());
  const point = (i: number) => body.getVertexPosition(i, new Vector3()).applyMatrix4(body.matrixWorld);
  // Distal vertices of the original Alex skin, in thumb-to-pinky order.
  const tips = (left: boolean) =>
    (left ? [8409, 7270, 7570, 7869, 8168] : [2931, 1790, 2090, 2391, 2688]).map(point);
  const advance = (p: ReturnType<typeof reviewPath>[number], direction = 1) =>
    gait.update(direction * p.x, p.z, direction * p.yaw, p.dt, false);
  return { actor, body, digits, rotations, fresh, gait, take, tips, advance };
}

describe("Alex in jeans with Tee's fitted walk", () => {
  it("only changes the 30 finger joints and preserves the complete walk and both wrists", () => {
    const a = jeans(false), b = jeans();
    const unchanged = b.body.skeleton.bones.filter(o => !b.digits.includes(o));
    const other = unchanged.map(o => a.actor.getObjectByName(o.name)!);
    const rest = a.rotations();
    const changed = new Set<string>();
    let maxError = 0;
    for (const p of reviewPath()) {
      a.advance(p);
      b.advance(p);
      unchanged.forEach((o, i) => {
        const same = other[i].matrixWorld.elements;
        o.matrixWorld.elements.forEach((v, j) => { maxError = Math.max(maxError, Math.abs(v - same[j])); });
      });
      b.digits.forEach((o, i) => {
        if (!o.quaternion.equals(a.digits[i].quaternion)) changed.add(o.name);
      });
      if (p.i === 40 || p.i === 95 || p.i === 110 || p.i === 148) {
        for (const left of [true, false]) {
          const [thumb, index, middle, ring, little] = b.tips(left);
          expect(index.distanceTo(little)).toBeGreaterThan(.07);
          expect(index.distanceTo(little)).toBeLessThan(.09);
          expect(thumb.distanceTo(index)).toBeGreaterThan(.045);
          expect(thumb.distanceTo(index)).toBeLessThan(.068);
          expect(Math.min(index.distanceTo(middle), middle.distanceTo(ring), ring.distanceTo(little))).toBeGreaterThan(.018);
        }
      }
    }
    expect(maxError).toBe(0);
    expect(changed.size).toBe(30);
    expect(a.rotations()).toEqual(rest);
    expect(b.rotations()).toEqual(rest);
    expect(b.take.time).toBe(0);
    a.take.dispose();
    b.take.dispose();
  });

  it.each([15, 30, 60, 120])("eases into and out of both turn directions at %i Hz", hz => {
    for (const direction of [1, -1]) {
      const { digits, advance, rotations, actor, tips, take } = jeans();
      const rest = rotations(), prev = digits.map(o => o.quaternion.clone().normalize());
      const left = direction === 1;
      const wrist = actor.getObjectByName(left ? "hand_l" : "hand_r")!;
      let maxRate = 0, straight = 0, turn = 0;
      for (const p of reviewPath(hz)) {
        advance(p, direction);
        for (const [i, o] of digits.entries()) {
          const q = o.quaternion.clone().normalize();
          maxRate = Math.max(maxRate, hz * q.angleTo(prev[i]));
          prev[i].copy(q);
        }
        const reach = tips(left)[2].distanceTo(wrist.getWorldPosition(new Vector3()));
        if (p.t > 1.1 && p.t < 2.5) straight = Math.max(straight, reach);
        if (p.t > 3.7 && p.t < 4.4) turn = Math.max(turn, reach);
      }
      // Open enough to clear the outside seam without flipping into a fist.
      expect(straight).toBeGreaterThan(.18);
      expect(straight).toBeLessThan(.195);
      expect(turn).toBeGreaterThan(.199);
      expect(maxRate).toBeLessThan(3.6);
      expect(rotations()).toEqual(rest);
      take.dispose();
    }
  });

  it("holds a paused sample, releases on discontinuities and leaves idle gestures alone", () => {
    const { gait, take, advance, rotations, digits } = jeans();
    const rest = rotations();
    const path = reviewPath().slice(0, 122);
    for (const p of path) advance(p);
    const mid = rotations(), p = path.at(-1)!;
    expect(mid).not.toEqual(rest);
    gait.update(p.x, p.z, p.yaw, 0, true);
    expect(rotations()).toEqual(mid);
    gait.update(p.x + 4, p.z, p.yaw, p.dt, false);
    expect(rotations()).toEqual(rest);
    digits[0].rotateX(.1);
    const gesture = rotations();
    for (let i = 0; i < 30; ++i) gait.update(p.x + 4, p.z, p.yaw + i * .04, p.dt, true);
    gait.reset();
    expect(rotations()).toEqual(gesture);
    take.dispose();
  });

  it("hands the actor back to the original bedside action including unkeyed thumbs", () => {
    const a = jeans(), b = jeans();
    for (const p of reviewPath().slice(0, 127)) b.advance(p);
    expect(b.rotations()).not.toEqual(a.rotations());
    const bed = [a,b].map(o => {
      o.gait.reset();
      o.take.dispose();
      return o.fresh("bedside");
    });
    for (const dt of [0, .35, 1.08, 2.1, 3.78]) {
      for (const take of bed) take.update(dt);
      expect(b.rotations()).toEqual(a.rotations());
      expect(b.body.skeleton.bones.map(x => x.matrixWorld.toArray()))
        .toEqual(a.body.skeleton.bones.map(x => x.matrixWorld.toArray()));
    }
    for (const take of bed) take.dispose();
  });
});
