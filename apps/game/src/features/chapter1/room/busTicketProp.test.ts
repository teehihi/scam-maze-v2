import * as T from "three";
import { describe, expect, it } from "vitest";
import { findTicketGrip, makeTicketGripProjector } from "./busTicketProp";

describe("Bus 06 ticket grip", () => {
  it("keeps one edge between the real fingertip origins when the bus turns", () => {
    const bus = new T.Group();
    bus.position.set(113, .4, -7); bus.rotation.y = 1.9;
    const hand = new T.Bone(), thumb = new T.Bone(), index = new T.Bone();
    hand.name = "RightHand"; thumb.name = "RightHandThumb3"; index.name = "RightHandIndex3";
    hand.position.set(.2,.8,.15); thumb.position.set(.006,.008,.079); index.position.set(.008,-.008,.081);
    bus.add(hand); hand.add(thumb,index);
    bus.updateMatrixWorld(true);
    const grip = findTicketGrip(bus, "Right")!;
    const p = new T.Vector3(), q = new T.Quaternion();
    const project = makeTicketGripProjector();
    expect(project(grip,bus,p,q)).toBe(true);
    expect(p.distanceTo(new T.Vector3(.207,.8,.23))).toBeLessThan(1e-8);
    expect(q.length()).toBeCloseTo(1);
    const paperForward = new T.Vector3(1,0,0).applyQuaternion(q);
    expect(paperForward.dot(new T.Vector3(.007,0,.08).normalize())).toBeGreaterThan(.95);
    thumb.position.copy(index.position);
    bus.updateMatrixWorld(true);
    expect(project(grip,bus,p,q)).toBe(false);
  });
});
