// @vitest-environment node
import * as T from "three";
import { describe, expect, it } from "vitest";
import { marketTrolleyPush, tipMarketTrolley } from "./marketTrolley";

describe("Scene 01 loaded hand truck", () => {
  it("pivots on the as-built axle, not the GLB origin, and raises only its parking feet", () => {
    const cart = new T.Group(), grip = new T.Vector3();
    cart.scale.setScalar(.85);
    for (let frame = 0; frame <= 60; frame++) {
      const lift = 1 - Math.abs(frame / 30 - 1);
      tipMarketTrolley(cart, lift, grip);
      // Measured geometry at .85 scale, in metres. Reconstruct the authored
      // local landmarks rather than sampling the cart origin as wheel height.
      const point = (y: number, z: number) => cart.localToWorld(new T.Vector3(0, y, z).divideScalar(.85));
      const axle = point(.085, -.0195);
      expect(axle.y - .085).toBeCloseTo(0, 7);
      expect(axle.z).toBeCloseTo(.5005, 7);
      expect(point(1.0421, -.05175).distanceTo(grip)).toBeLessThan(1e-6);
      const leadingFoot = point(0, .3664);
      expect(leadingFoot.y).toBeGreaterThanOrEqual(-1e-6);
      if (frame === 30) expect(leadingFoot.y).toBeGreaterThan(.038);
      if (lift === 0) expect(leadingFoot.y).toBeCloseTo(0, 7);
    }
  });

  it.each([20, 60])("keeps both grip offsets through roll, pause, restart and park at %i Hz", fps => {
    const actor = new T.Group(), model = new T.Group(), cart = new T.Group();
    actor.position.set(-32.85, .171, -137.1);
    actor.rotation.y = Math.PI;
    actor.add(model, cart);
    const left = new T.Vector3(), right = new T.Vector3();
    const push = marketTrolleyPush(actor, model, cart, p => left.copy(p), p => right.copy(p));
    for (const rolling of [true, false, true, false]) {
      for (let i = 0; i < fps; i++) {
        if (rolling) actor.position.z -= 1.04 / fps;
        push(1 / fps, rolling);
        for (const [hand, sign] of [[left, 1], [right, -1]] as const) {
          const grip = cart.localToWorld(new T.Vector3(sign * .1632, 1.0421, -.05175).divideScalar(.85));
          const delta = actor.worldToLocal(hand.clone()).sub(actor.worldToLocal(grip));
          expect(delta.distanceTo(new T.Vector3(sign * .0018, .060, -.077))).toBeLessThan(1e-6);
        }
        const before = cart.rotation.x;
        push(0, !rolling);
        expect(cart.rotation.x).toBe(before);
      }
      expect(cart.rotation.x).toBeCloseTo(rolling ? -.105 : 0, 6);
    }
    expect(actor.position.z).toBeCloseTo(-139.18, 6);
  });
});
