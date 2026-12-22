import { Euler, Quaternion, type Object3D } from "three";
import { createAlexJeansWalk } from "../../src/features/chapter1/alex-bed/createAlexJeansWalk";
import type { AlexWalkKey } from "../../src/features/chapter1/alex-bed/alexJeansCycle";
import type { WalkData } from "./readWalk";

// Measure the source's two support intervals once. Return only relative,
// retargeted controls in Alex's units. No mesh or absolute pose is needed.
export function fitAlexCycle(data: WalkData): AlexWalkKey[] {
  const { keys, duration } = data;
  const turns = ["pelvis", "spine_03", "upperarm_l", "upperarm_r"];
  const each = keys.map(({ time, pose }) => {
    const v: Record<string, number> = { time, bob: pose.pelvis.p[1] };
    for (const key of turns) {
      const e = new Euler().setFromQuaternion(new Quaternion().fromArray(pose[key].q), "YXZ");
      for (const axis of ["x", "y", "z"] as const) v[key + axis] = e[axis];
    }
    for (const side of ["l", "r"]) {
      const [, y, z] = pose["foot_" + side].p,
        [, by, bz] = pose["ball_" + side].p;
      v["lift" + side] = y;
      v["reach" + side] = z;
      v["roll" + side] = Math.atan2(y - by, bz - z);
    }
    return v;
  });
  const mean = (k: string) => each.reduce((a, b) => a + b[k], 0) / each.length;
  for (const k of ["bob", ...turns.flatMap((t) => ["x", "y", "z"].map((a) => t + a))]) {
    const m = mean(k);
    for (const v of each) v[k] -= m;
  }
  // Measure each support interval from heel loading through the forefoot.
  // The reference is an in-place walk. Heel loading was identified from
  // the ankle and forefoot paths at a quarter and three quarters of a cycle.
  const begin = { l: duration * 0.246, r: duration * 0.746 };
  function sample(time: number) {
    const t = time - duration * Math.floor(time / duration);
    let i = 0;
    while (i + 2 < each.length && each[i + 1].time < t) i++;
    const a = each[i],
      b = each[i + 1],
      u = (t - a.time) / (b.time - a.time);
    const v: Record<string, number> = {};
    for (const k in a) v[k] = a[k] + (b[k] - a[k]) * u;
    return v;
  }
  // A short symmetric window reduces noise in the original pose signals.
  // It never mixes or duplicates rendered frames.
  const filtered = (time: number) => {
    const mid = sample(time),
      a = sample(time - 0.042),
      b = sample(time + 0.042),
      c = sample(time - 0.084),
      d = sample(time + 0.084);
    for (const key of Object.keys(mid))
      mid[key] = 0.36 * mid[key] + 0.236 * (a[key] + b[key]) + 0.084 * (c[key] + d[key]);
    return mid;
  };
  const feet = (["l", "r"] as const).map((side) => {
    const position = begin[side],
      swing = position + duration / 2;
    const stance = filtered(position + 0.18);
    const a = filtered(swing),
      b = filtered(swing + duration / 2);
    const back = a["reach" + side],
      forward = b["reach" + side];
    // Only the timing profile is transferred. Resolve distances from the new actor's legs and actual displacement.
    return { side, swing, back, forward, level: stance["lift" + side], soleAngle: stance["roll" + side] };
  });
  return each.map(k => [
    k.time / duration, .41 * k.bob,
    .2 * k.pelvisx, .72 * k.pelvisy, .44 * k.pelvisz,
    .2 * k.spine_03x, .58 * (k.spine_03y - k.pelvisy),
    2 * (k.upperarm_lx - k.upperarm_rx),
    .55 * (k.rolll - feet[0].soleAngle), .55 * (k.rollr - feet[1].soleAngle),
    .084 * (k.liftl - feet[0].level), .084 * (k.liftr - feet[1].level),
    .5 * (k.reachl - feet[0].back) / (feet[0].forward - feet[0].back),
    .5 * (k.reachr - feet[1].back) / (feet[1].forward - feet[1].back),
  ]);
}

/** Keep the private, file-based A/B as an independent way to check the fit. */
export function createWalkTrial(actor: Object3D, source: WalkData) {
  return createAlexJeansWalk(actor, { cycle: fitAlexCycle(source), duration: source.duration, relaxed: false });
}
