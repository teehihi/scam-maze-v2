import { describe, expect, it } from "vitest";
import { CURB_HEIGHT } from "../simulation/boarding";
import { BINH_TAY } from "./binhTaySite";
import { binhTayServiceEndGeometry, BINH_TAY_END_FLOOR, BINH_TAY_SERVICE_CART } from "./binhTayServiceEnd";

describe("Bình Tây's cart-return bay", () => {
  it("keeps its compact collider away from the southern crossing and the public entrance", () => {
    const margin = .26;
    const box = BINH_TAY_SERVICE_CART;
    expect(box.x0).toBeGreaterThan(BINH_TAY.x0 + 2);
    expect(box.x1 - box.x0).toBeLessThan(2.3);
    expect(box.z1 - box.z0).toBeLessThan(1.1);
    expect(box.z1).toBeLessThan(BINH_TAY.z1 - .51);
    expect(box.z0 - margin).toBeGreaterThan(-109.5);
    expect(box.x1 + margin).toBeLessThan(-33.35);
    expect(BINH_TAY_END_FLOOR.z1).toBeLessThan(BINH_TAY.z1);
    expect(BINH_TAY_END_FLOOR.z0).toBeGreaterThan(BINH_TAY.sideEntrances[1] + 3);
  });
  it("builds one indexed, vertex-colored, shadow-pass-free geometry budget", () => {
    const floor = CURB_HEIGHT + .011;
    const g = binhTayServiceEndGeometry(floor);
    g.computeBoundingBox();
    expect(g.index!.count / 3).toBeLessThan(1_450);
    expect(g.getAttribute("color").count).toBe(g.getAttribute("position").count);
    expect(g.boundingBox!.min.y).toBeCloseTo(floor, 4);
    expect(g.boundingBox!.max.y).toBeLessThan(floor + 2.8);
    expect(g.boundingBox!.min.x).toBeGreaterThan(BINH_TAY.x0 + 2);
    expect(g.boundingBox!.max.z).toBeLessThan(BINH_TAY.z1);
    g.dispose();
  });
});
