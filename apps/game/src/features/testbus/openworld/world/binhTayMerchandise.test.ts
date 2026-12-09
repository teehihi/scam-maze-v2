import * as T from "three";
import { describe, expect, it } from "vitest";
import { BINH_TAY_STALLS } from "./binhTayMarket";
import { FOREGROUND_MERCH_STALLS, mountBinhTayForegroundMerch } from "./binhTayMerchandise";
import { CURB_HEIGHT } from "../simulation/boarding";

describe("Bình Tây open stall merchandise", () => {
  it("adds three different single-draw packs and stays inside each frontage", () => {
    const root = new T.Group();
    mountBinhTayForegroundMerch(root, BINH_TAY_STALLS);
    mountBinhTayForegroundMerch(root, BINH_TAY_STALLS);
    expect(root.children).toHaveLength(1);
    expect(root.children[0].children).toHaveLength(3);
    for (const id of FOREGROUND_MERCH_STALLS) {
      const plan = BINH_TAY_STALLS.find(stall => stall.id === id)!;
      const mesh = root.getObjectByName(`BinhTay-merch-${id}`) as T.Mesh;
      mesh.geometry.computeBoundingBox();
      const b = mesh.geometry.boundingBox!;
      expect(b.min.x).toBeGreaterThanOrEqual(-plan.width / 2);
      expect(b.max.x).toBeLessThanOrEqual(plan.width / 2);
      expect(b.max.z).toBeLessThanOrEqual(plan.depth / 2);
      expect(mesh.position.y).toBeCloseTo(CURB_HEIGHT + .014);
      expect(mesh.geometry.getAttribute("color").count).toBe(mesh.geometry.getAttribute("position").count);
      expect(mesh.geometry.index!.count / 3).toBeLessThan(3000);
      expect(mesh.castShadow).toBe(false);
    }
  });
});
