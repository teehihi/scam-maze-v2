import { MathUtils, Quaternion, type Object3D } from "three";

// Degrees relative to Alex's door pose. Each row gives knuckle spread,
// relaxed flexion per phalanx and how much to release beside a turning leg.
const fingers = [
  ["index", -20, [3, 6, 3], [30, 15, 4]],
  ["middle", 0.4, [3.8, 8.2, 3.5], [34, 17, 6]],
  ["ring", 14.5, [4.8, 9.8, 4.2], [35, 18, 6]],
  ["pinky", 27, [5.6, 10.8, 4.8], [40, 23, 7]],
  ["thumb", -10, [-11, 1, 5], [1, 11, 4]],
] as const;

/** Apply a walking pose in wrist space. No wrist, forearm, skin or clip edits. */
export function createAlexWalkHands(actor: Object3D) {
  const sets = [1, -1].map(side => {
    const joints: { bone: Object3D; base: Quaternion; target: Quaternion; flat: Quaternion }[] = [];
    const suffix = side === 1 ? "_l" : "_r";
    const hand = actor.getObjectByName("hand" + suffix)!;
    const thigh = actor.getObjectByName("thigh" + suffix)!;
    const leg = actor.getObjectByName("calf" + suffix)!.position;
    const knee = leg.clone();
    const digit = (name: string, i: number) => hand.getObjectByName(name + "_0" + i + suffix)!;
    const down = digit("middle", 1).position.clone().add(digit("ring", 1).position).normalize();
    const across = digit("index", 1).position.clone().sub(digit("pinky", 1).position);
    const normal = down.clone().cross(across).normalize();
    const flex = down.clone().cross(normal).normalize().multiplyScalar(side);
    const radians = MathUtils.degToRad;
    for (const [name, spread, bend, ease] of fingers) {
      // The axes belong to the palm. Express them in each phalanx's
      // original parent frame before composing the local offset.
      const parent = new Quaternion();
      for (let i = 0; i < 3; ++i) {
        const bone = digit(name, i + 1);
        const base = bone.quaternion.clone();
        const rotation = (brush: boolean) => {
          const delta = new Quaternion().setFromAxisAngle(flex, radians(bend[i] - (brush ? ease[i] : 0)));
          // Ease the thumb around its web instead of pinching it at the base.
          const fold = name === "thumb" ? [spread, -4, -12][i] : i === 0 ? spread * (brush ? .71 : 1) : 0;
          if (fold) delta.premultiply(new Quaternion().setFromAxisAngle(normal, radians(fold)));
          return parent.clone().invert().multiply(delta).multiply(parent).multiply(base).normalize();
        };
        joints.push({ bone, base, target: rotation(false), flat: rotation(true) });
        parent.multiply(base);
      }
    }
    // Track only the outward sweep of this leg in pelvis space. As the
    // thigh approaches the hand on a turn, straighten the fingers to brush
    // past the seam. The response is rate-limited in solver time.
    let brush = 0;
    return {
      get clearing() { return brush > 0; },
      advance(dt: number, lead: number, stepping: boolean) {
        const outward = side * knee.copy(leg).applyQuaternion(thigh.quaternion).x;
        const margin = .016 * MathUtils.smoothstep(-lead * side, .025, .094);
        const goal = stepping ? MathUtils.smoothstep(outward + margin, .026, .054) : 0;
        brush += MathUtils.clamp(goal - brush, -2.85 * dt, 3.55 * dt);
      },
      apply(amount: number, arm: number) {
        const weight = amount * (.965 + .035 * side * arm);
        const release = MathUtils.lerp(brush, MathUtils.smoothstep(brush, 0, 1), .5);
        for (const { bone, base, target, flat } of joints) {
          bone.quaternion.slerpQuaternions(base, target, weight);
          if (brush > 0) bone.quaternion.slerp(flat, release);
        }
      },
      reset(active: boolean) {
        brush = 0;
        if (active) for (const { bone, base } of joints) bone.quaternion.copy(base);
      },
    };
  });
  let active = false, settling = 0;
  function reset() {
    for (const hand of sets) hand.reset(active);
    active = false;
    settling = 0;
  }
  return {
    advance(dt: number, lead: number, drive: number) {
      // The last support foot can still pivot after translation stops.
      settling = drive > .012 ? .45 : Math.max(0, settling - dt);
      for (const hand of sets) hand.advance(dt, lead, settling > 0);
    },
    pose(drive: number, arm: number) {
      const amount = MathUtils.smoothstep(drive, .012, .85);
      if (!amount && (!active || !sets.some(hand => hand.clearing))) return reset();
      active = true;
      for (const hand of sets) hand.apply(amount, arm);
    },
    reset,
  };
}
