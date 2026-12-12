// @vitest-environment node
import { expect, it } from "vitest";
import * as T from "three";
import { createLandlordArmPose } from "./landlordArmPose";

function bindArm(side: "l" | "r") {
  const sign = side === "l" ? 1 : -1;
  const root = new T.Group();
  const upper = new T.Bone(), fore = new T.Bone(), hand = new T.Bone();
  root.add(upper);
  upper.add(fore);
  fore.add(hand);
  upper.position.set(sign * .2, 1.1, 0);
  fore.position.set(sign * .25, 0, .012);
  hand.position.set(sign * .22, -.003, .008);
  const twist = [.40, .74, 1].map((t, i) => {
    const joint = new T.Bone();
    joint.name = `tuan_fore_twist_${i + 1}_${side}`;
    joint.position.copy(hand.position).multiplyScalar(t);
    fore.add(joint);
    return joint;
  });
  const knuckle = new T.Bone();
  knuckle.position.set(sign * .086, 0, 0);
  knuckle.name = `tuan_middle_01_${side}`;
  hand.add(knuckle);
  root.updateMatrixWorld(true);
  const pose = createLandlordArmPose(root, { upper, fore, hand }, side);
  const local = (node: T.Bone) => root.worldToLocal(node.getWorldPosition(new T.Vector3()));
  return { root, upper, fore, hand, knuckle, pose, local, twist };
}

it.each(["l", "r"] as const)("does not accumulate rotation in the %s arm or lose the rest pose", side => {
  const { root, upper, fore, hand, twist, pose, local } = bindArm(side);
  const joints = [upper, fore, hand, ...twist];
  const rest = joints.map(j => j.quaternion.clone());
  const target = new T.Vector3(side === "l" ? .07 : -.09, .88, .31);
  const palm = new T.Vector3(.17, -.15, -.97).normalize();
  const solve = () => pose.solve(target, palm, new T.Vector3(0, -.15, 1).normalize());
  solve();
  const first = joints.map(j => local(j));
  // An incidental clip override before the next frame must not bias the new solution.
  fore.rotateY(1.35);
  hand.rotateZ(-1.7);
  root.position.set(24, 4, -9);
  root.rotation.set(.1, 1.7, -.15);
  root.updateMatrixWorld(true);
  for (let i = 0; i < 15; ++i) solve();
  joints.forEach((j, i) => expect(local(j).distanceTo(first[i])).toBeLessThan(1e-8));
  pose.restore();
  joints.forEach((j, i) => expect(j.quaternion.angleTo(rest[i])).toBeLessThan(1e-8));
});

it.each(["l", "r"] as const)("preserves %s bone lengths and constrains joint reach", side => {
  const { upper, fore, hand, knuckle, pose, local } = bindArm(side);
  const lengthA = fore.position.length(), lengthB = hand.position.length();
  const margin = .001;
  for (const target of [new T.Vector3(4, -.5, 3), local(upper).add(new T.Vector3(.003, -.004, -.002))]) {
    pose.solve(target, new T.Vector3(-.6, .1, -1).normalize(), new T.Vector3(0, 1, 0));
    const elbow = local(fore);
    const shoulder = local(upper).sub(elbow), wrist = local(hand).sub(elbow);
    expect(shoulder.length()).toBeCloseTo(lengthA, 8);
    expect(wrist.length()).toBeCloseTo(lengthB, 8);
    const interior = T.MathUtils.radToDeg(shoulder.angleTo(wrist));
    expect(interior).toBeGreaterThanOrEqual(36 - margin);
    expect(interior).toBeLessThanOrEqual(158 + margin);
    const handDir = local(knuckle).sub(local(hand));
    expect(T.MathUtils.radToDeg(handDir.angleTo(wrist))).toBeLessThanOrEqual(18 + margin);
  }
});

it("distributes pronation along the three forearm helpers rather than at the wrist", () => {
  const { fore, hand, knuckle, twist, pose } = bindArm("r");
  const handInBind = twist[2].getWorldQuaternion(new T.Quaternion()).invert()
    .multiply(hand.getWorldQuaternion(new T.Quaternion()));
  pose.solve(new T.Vector3(-.09, .88, .31), new T.Vector3(0, -.22, -1).normalize());
  const outer = fore.getWorldQuaternion(new T.Quaternion());
  const roll = twist.map(j => outer.angleTo(j.getWorldQuaternion(new T.Quaternion())));
  expect(roll[0]).toBeGreaterThan(.02);
  expect(roll[0]).toBeLessThan(roll[1]);
  expect(roll[1]).toBeLessThan(roll[2]);
  const expectedHand = twist[2].getWorldQuaternion(new T.Quaternion()).multiply(handInBind);
  // A neutral wrist may straighten the two slightly differing bind axes,
  // but there must not be an extra block of pronation at this last joint.
  expect(expectedHand.angleTo(hand.getWorldQuaternion(new T.Quaternion())))
    .toBeLessThanOrEqual(hand.position.angleTo(knuckle.position) + .001);
});
