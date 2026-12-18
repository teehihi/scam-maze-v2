import { MathUtils, type Group } from 'three';

export const browseSeconds = 5.8;
export const pivotSeconds = 0.85;
const smooth = (t: number) => MathUtils.smoothstep(t, 0, 1);
const pitch = (y: number, z: number) => Math.atan2(z, -y);

// The shopper rig has no toe or spine joints. Solve in its
// sagittal plane, preserving the authored ankle orientation on contact.
export function shopperGait(model: Group, scale: number, distance: number) {
  const hip = model.getObjectByName('RootHip')!;
  const head = model.getObjectByName('Look')!;
  // Preserve the original foot pivot despite the wider bounds of the hand-carried bag.
  model.position.x = -0.03907 * scale;
  model.position.z = -0.51058 * scale;
  const freeArm = model.getObjectByName('lArm')!;
  const freeElbow = model.getObjectByName('lElbow')!;
  const bagArm = model.getObjectByName('rArm')!;
  const bagElbow = model.getObjectByName('rElbow')!;
  const grip = model.getObjectByName('ToteGrip')!;
  const restY = hip.position.y;
  const steps = 2 * Math.max(1, Math.round(distance / 1.04));
  const stride = distance / steps;
  const legs = ['l', 'r'].map((prefix, index) => {
    const thigh = model.getObjectByName(prefix + 'Leg')!;
    const knee = model.getObjectByName(prefix + 'Knee')!;
    const ankle = model.getObjectByName(prefix + 'Foot')!;
    const a = knee.position, b = ankle.position;
    const upper = Math.hypot(a.y, a.z), lower = Math.hypot(b.y, b.z);
    const upperRest = pitch(a.y, a.z), lowerRest = pitch(b.y, b.z);
    const reach = thigh.position.x + a.x + b.x;
    return (q: number, drop: number, turn: number, angle: number, support: number) => {
      // A foot lands half a step before the hip crosses its target. Hold
      // that world-space point until the hip has passed by half a step.
      const last = Math.floor((q + 0.5 - index) / 2) * 2 + index;
      const from = Math.max(0, last), to = Math.min(steps, last + 2);
      const start = Math.max(0, last + 0.5), end = Math.min(steps, last + 1.5);
      const swing = end > start ? smooth((q - start) / (end - start)) : 0;
      const offset = (from + (to - from) * swing - q) * stride;
      const footTurn = smooth(turn * 2 - index);
      const yaw = angle * (footTurn - smooth(turn));
      const lift = 0.067 * support * Math.sin(Math.PI * swing) + 0.035 * Math.sin(Math.PI * footTurn);
      const down = -a.y - b.y - (drop + lift) / scale;
      const forward = a.z + b.z + offset / scale - reach * Math.sin(yaw);
      const length = Math.hypot(down, forward);
      const bend = Math.acos(MathUtils.clamp((length ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower), -1, 1));
      const alpha = Math.atan2(forward, down) + Math.atan2(lower * Math.sin(bend), upper + lower * Math.cos(bend));
      thigh.rotation.x = upperRest - alpha;
      knee.rotation.x = lowerRest - upperRest + bend;
      ankle.rotation.set(-thigh.rotation.x - knee.rotation.x, yaw, 0);
    };
  });
  let support = 1;
  return (travel: number, wait: number, outbound: boolean, time: number, moving: boolean, dt: number) => {
    // Set the raised foot down if a player blocks the aisle.
    support = MathUtils.clamp(support + (moving ? 1 : -1) * dt * 6, 0, 1);
    const q = MathUtils.clamp(travel / stride, 0, steps);
    const weight = smooth(Math.min(q, steps - q) * 2);
    const wave = Math.sin(Math.PI * q);
    const turn = wait > browseSeconds / 2 ? (browseSeconds - wait) / pivotSeconds : 1 - wait / pivotSeconds;
    const angle = (outbound ? 1 : -1) * Math.PI / 2;
    const drop = 0.007 + weight * (0.016 + 0.031 * wave ** 2);
    hip.position.y = restY - drop / scale;
    head.rotation.set(0.037 + 0.013 * wave * weight, 0.042 * Math.sin(time * 1.3) + angle * 0.1 * Math.sin(Math.PI * smooth(turn)), 0);
    for (const leg of legs) leg(q, drop, turn, angle, support);

    // Follow stride phase instead of the foot's stop/start motion during stance.
    // The elbows already have a forward bend in the bind pose.
    const swing = wave * weight * support;
    const breath = 0.006 * Math.sin(1.7 * time);
    freeArm.rotation.set(0.095 - 0.108 * swing + breath, 0, 0.046);
    freeElbow.rotation.x = 0.51 - 0.026 * swing;
    bagArm.rotation.set(0.09 + 0.029 * swing + breath, 0, -0.09);
    bagElbow.rotation.x = 0.465 - 0.012 * swing;
    // Grip is a child of the forearm. Let gravity keep the bag upright
    // without moving its handle away from the curled fingers.
    grip.quaternion.copy(bagArm.quaternion).multiply(bagElbow.quaternion).invert();
  };
}
