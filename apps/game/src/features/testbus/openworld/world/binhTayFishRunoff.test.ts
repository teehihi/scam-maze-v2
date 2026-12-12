import * as T from "three";
import { expect, it, vi } from "vitest";
import { makeMarketMeshBuilder } from "./binhTayMerchandise";
import { addFishRunoffGrate, FISH_RUNOFF_GRATE, fishRunoffMaterial } from "./binhTayFishRunoff";

it("fits the grate into a single opaque tray batch a few mm above the floor", () => {
  const batch = makeMarketMeshBuilder();
  const y = .171;
  addFishRunoffGrate(batch, 0, 0, y);
  const grate = batch.mesh(new T.MeshStandardMaterial({ vertexColors: true }));
  const bounds = new T.Box3().setFromObject(grate);
  expect(grate.geometry.groups).toHaveLength(0);
  expect(grate.geometry.index!.count / 3).toBeLessThanOrEqual(300);
  expect(bounds.max.y - y).toBeGreaterThan(.003);
  expect(bounds.max.y - y).toBeLessThan(.008);
  expect(bounds.max.x).toBeLessThan(1.1); // aisle side of the counter wash
  expect(bounds.min.x).toBeGreaterThan(.7);
  expect(bounds.min.z).toBeGreaterThan(-2.2);
  expect(bounds.max.z).toBeLessThan(-1.1);
  expect(bounds.getCenter(new T.Vector3()).z).toBeCloseTo(FISH_RUNOFF_GRATE.z, 4);
  grate.geometry.dispose();
  grate.material.dispose();
});

it("keeps both painted footprints inside the wet bay and clears the dry-goods side", () => {
  // Collect paths in physical units before canvas translation and scaling.
  const area = new T.Box2();
  const point = (x: number, z: number) => { area.expandByPoint(new T.Vector2(x, z)); };
  const ctx = {
    translate() {}, scale() {}, beginPath() {}, closePath() {}, fill() {},
    moveTo: point, lineTo: point,
    ellipse(x: number, z: number, rx: number, rz: number) {
      const r = Math.max(rx,rz);
      point(x-r,z-r);
      point(x+r,z+r);
    },
  };
  const mock = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation(() => ctx as never);
  try {
    const wet = fishRunoffMaterial(false);
    expect(area.min.x).toBeGreaterThan(-1.5);
    expect(area.max.x).toBeLessThan(1.49);
    expect(area.min.y).toBeGreaterThan(-3.2);
    expect(area.max.y).toBeLessThan(3.2);
    const washNorthEdge = -143.79 + area.min.y;
    area.makeEmpty();
    const cart = fishRunoffMaterial(true);
    expect(area.max.x).toBeLessThan(.86);
    expect(area.min.x).toBeGreaterThan(-.86);
    expect(area.min.y).toBeGreaterThan(-1.75);
    expect(-147.54 + area.max.y).toBeLessThan(washNorthEdge);
    for (const mat of [wet,cart]) {
      expect(mat.transparent).toBe(true);
      expect(mat.depthWrite).toBe(false);
      const canvas = mat.map!.image as HTMLCanvasElement;
      expect(canvas.width * canvas.height).toBeLessThanOrEqual(131072);
      mat.map!.dispose();
      mat.dispose();
    }
  } finally {
    mock.mockRestore();
  }
});
