import { describe, expect, it } from "vitest";
import * as T from "three";
import { installAnnexMeat, type AnnexMeatBay } from "./binhTayAnnexMeat";
import { BINH_TAY_FRESH_BAYS, BINH_TAY_FRESH_BENCH_X, binhTayVendorSlots } from "./binhTayVendorLayout";

const bays = (): AnnexMeatBay[] => BINH_TAY_FRESH_BAYS.filter(b => b.kind === 1).map(b => ({
  x: BINH_TAY_FRESH_BENCH_X, z: b.z + .53, y: .171, depth: b.d, fallback: new T.Group(),
}));

describe("Bình Tây annex meat counters", () => {
  it("mounts one grounded model per authored bay, inside the existing footprint", () => {
    const root = new T.Group();
    const source = new T.Group();
    const fixture = new T.Mesh(new T.BoxGeometry(2.5, 2, 1));
    fixture.position.set(.3, 1.2, -.2);
    source.add(fixture);
    const slots = bays();
    expect(installAnnexMeat(root, source, slots)).toBe(true);
    expect(root.children).toHaveLength(1);
    for (const [i, bay] of slots.entries()) {
      const model = root.getObjectByName(`BinhTay-annex-meat-model-${i + 1}`)!;
      const bounds = new T.Box3().setFromObject(model);
      expect(bounds.min.y).toBeCloseTo(bay.y);
      expect(bounds.min.x).toBeCloseTo(bay.x - .44);
      expect(bounds.max.x).toBeCloseTo(bay.x + .44);
      expect(bounds.min.z).toBeCloseTo(bay.z - (bay.depth - .08) / 2);
      expect(bounds.max.z).toBeCloseTo(bay.z + (bay.depth - .08) / 2);
      expect(model.rotation.y).toBeCloseTo(-Math.PI / 2);
      expect(bay.fallback.visible).toBe(false);
    }
    expect(source.parent).toBeNull();
  });

  it("preserves fallbacks if the loaded model cannot be used", () => {
    const root = new T.Group(), slots = bays();
    expect(installAnnexMeat(root, new T.Group(), slots)).toBe(false);
    expect(root.children).toHaveLength(0);
    expect(slots.every(bay => bay.fallback.visible)).toBe(true);
  });

  it("drops only accessory models inside the replaced counters", () => {
    const before = binhTayVendorSlots();
    const after = binhTayVendorSlots(0, true);
    expect(before.length - after.length).toBe(4);
    const scales = after.filter(v => v.kind === "dial-scale");
    expect(scales).toHaveLength(4);
    expect(scales.some(v => Math.abs(v.z - (-56.6 + .53 + 1.01)) < .00001)).toBe(true);
    expect(after.some(v => v.kind === "insulated-box" && v.x > BINH_TAY_FRESH_BENCH_X + .8 && Math.abs(v.z - -72.77) < .02)).toBe(true);
  });
});
