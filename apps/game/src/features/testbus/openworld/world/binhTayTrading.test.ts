import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { bindBinhTayTrading, BINH_TAY_TRADING_BAYS, binhTayTradingOpen,
  buildBinhTayTradingBays, updateBinhTayTrading } from "./binhTayTrading";
import { installBinhTayShutters } from "./binhTayRealProps";
import { plane } from "../simulation/scene-kit";
import { freezeStaticMatrices, mergeStaticMeshesByMaterial } from "./meshBatcher";

describe("Bình Tây trading hours", () => {
  it("keeps mixed shutters at peak hours and rolls shutters at staggered closing times", () => {
    const ratio = (hour: number) => BINH_TAY_TRADING_BAYS.map(bay => binhTayTradingOpen(bay.index, hour * 60));
    expect(ratio(2).every(open => open === 0)).toBe(true);
    expect(ratio(9).every(open => open === 1)).toBe(true);
    expect(ratio(18.12)).toContain(0);
    expect(ratio(18.12)).toContain(1);
    expect(ratio(18.12).some(open => open > 0 && open < 1)).toBe(true);
    expect(ratio(18.5).every(open => open === 0)).toBe(true);
    expect(binhTayTradingOpen(1, 540)).toBe(0);
    expect(binhTayTradingOpen(0, 540 + 1440)).toBe(1);
  });

  it("advances the curtain between clock minutes without changing trading hours", () => {
    const hall = new T.Group();
    const hook = vi.fn();
    const opens = BINH_TAY_TRADING_BAYS[0].opens;
    updateBinhTayTrading(hall, opens/60);
    bindBinhTayTrading(hall, 0, hook);
    expect(hook.mock.calls).toEqual([[0]]);
    updateBinhTayTrading(hall, (opens + 1/24)/60);
    expect(hook.mock.lastCall?.[0]).toBeCloseTo(1/(7*24));
    updateBinhTayTrading(hall, (opens + 7)/60);
    expect(hook.mock.lastCall?.[0]).toBe(1);
  });

  it("updates hooks only as necessary and applies the current time to a late-arriving model", () => {
    const hall = new T.Group();
    const hook = vi.fn();
    updateBinhTayTrading(hall, 20);
    bindBinhTayTrading(hall, 0, hook);
    expect(hook.mock.calls).toEqual([[0]]);
    updateBinhTayTrading(hall, 20.01);
    updateBinhTayTrading(hall, 23);
    expect(hook).toHaveBeenCalledTimes(1);
    updateBinhTayTrading(hall, 8);
    expect(hook.mock.calls).toEqual([[0], [1]]);
    updateBinhTayTrading(hall, 19);
    expect(hook.mock.calls).toEqual([[0], [1], [0]]);
  });

  it("retains market goods and shutter animation after static batching, including GLB handoff", () => {
    const stub = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
      fillRect() {}, strokeRect() {}, fillText() {},
    }) as never);
    try {
      const hall = new T.Group();
      const fallback = new T.Group();
      fallback.name = "BinhTay-shutter-fallback";
      hall.add(fallback);
      const unrelated = plane(hall, [0, 0, 0], [1, 1], new T.MeshStandardMaterial());
      const originalUVs = [...unrelated.geometry.getAttribute("uv").array];
      buildBinhTayTradingBays(hall);
      expect([...unrelated.geometry.getAttribute("uv").array]).toEqual(originalUVs);
      const signMesh = hall.getObjectByName("BinhTay-trading-signs")!.children[0] as T.Mesh;
      expect(signMesh.geometry.getAttribute("uv").getY(0)).toBeGreaterThan(.9);
      mergeStaticMeshesByMaterial(hall, obj => obj.userData.binhTayMutable === true);
      freezeStaticMatrices(hall);
      const stock = hall.getObjectByName("BinhTay-trading-stock-0")!;
      const blind = hall.getObjectByName("BinhTay-trading-blind-0")!;
      expect(stock.children.length).toBeGreaterThan(0);
      expect(stock.visible).toBe(true);
      expect(blind.matrix.elements[5]).toBe(1);
      expect(blind.userData.drop).toBeCloseTo(2.72*.07);
      updateBinhTayTrading(hall, 19);
      expect(stock.visible).toBe(false);
      expect(blind.matrix.elements[5]).toBe(1);
      const model = new T.Group();
      model.add(new T.Mesh(new T.BoxGeometry(1, 2, .5), new T.MeshStandardMaterial()));
      expect(installBinhTayShutters(hall, model)).toBe(true);
      expect(blind.visible).toBe(true);
      expect(blind.userData.drop).toBeCloseTo(2.72);
      const mesh = hall.getObjectByName("BinhTay-real-shutters") as T.InstancedMesh;
      const m = new T.Matrix4();
      mesh.getMatrixAt(6, m);
      expect(m.elements[5]).toBeCloseTo(2.72/2);
      updateBinhTayTrading(hall, 9);
      mesh.getMatrixAt(6, m);
      expect(m.elements[5]).toBeCloseTo(2.72/2);
      expect(blind.userData.drop).toBeCloseTo(2.72*.07);
      expect(stock.visible).toBe(true);
    } finally { stub.mockRestore(); }
  });
});
