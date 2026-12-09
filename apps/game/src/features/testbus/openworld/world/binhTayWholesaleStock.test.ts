import { readFileSync } from "node:fs";
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { BINH_TAY, BINH_TAY_STALLS } from "./binhTayMarket";
import { planBinhTayInterior } from "./binhTayInteriorFixtures";
import { mountBinhTayWholesaleStock, planBinhTayWholesaleStock } from "./binhTayWholesaleStock";
import { BINH_TAY_TASK_TUBES, BINH_TAY_TASK_X, binhTayAisleTint, binhTayFloorGeometry } from "./binhTayAisleLight";

const shelves = planBinhTayInterior(BINH_TAY_STALLS).fixtures.filter(f => f.wholesaleDry);

describe("Covered Bình Tây dry-goods aisles", () => {
  it("stocks three dry wholesale stands without extending their in-aisle footprint", () => {
    const pieces = planBinhTayWholesaleStock(shelves);
    expect(pieces.filter(p => p.pack === 3)).toHaveLength(3);
    expect(pieces.filter(p => p.wornScan)).toHaveLength(1);
    expect(pieces.length).toBeGreaterThan(17);
    expect(pieces.length).toBeLessThan(30);
    for (const piece of pieces) {
      const shelf = shelves.find(f => Math.abs(piece.x - f.x) < f.depth / 2 &&
        Math.abs(piece.z - f.z) < f.width / 2)!;
      expect(shelf).toBeDefined();
      const dz = Math.abs(Math.sin(piece.yaw)) * piece.width / 2 + Math.abs(Math.cos(piece.yaw)) * piece.depth / 2;
      const dx = Math.abs(Math.cos(piece.yaw)) * piece.width / 2 + Math.abs(Math.sin(piece.yaw)) * piece.depth / 2;
      expect(Math.abs(piece.x - shelf.x) + dx).toBeLessThanOrEqual(shelf.depth / 2);
      expect(Math.abs(piece.z - shelf.z) + dz).toBeLessThanOrEqual(shelf.width / 2);
      expect(piece.y - piece.height / 2).toBeGreaterThanOrEqual(shelf.y + shelf.height! - 0.013);
      expect(piece.y + piece.height / 2).toBeLessThan(2.80);
    }
  });

  it("has an opaque one-mesh fallback and replaces only one case when a scan is available", () => {
    const stub = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    try {
      const root = new T.Group();
      expect(mountBinhTayWholesaleStock(root, shelves)).toBe(false);
      expect(root.children).toHaveLength(1);
      const fallback = root.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      expect(fallback.material.transparent).toBe(false);
      expect(fallback.material.roughness).toBeGreaterThan(.9);
      expect(fallback.castShadow).toBe(false);
      const triangles = fallback.geometry.getIndex()!.count/3;
      expect(triangles).toBe(planBinhTayWholesaleStock(shelves).length * 12);

      const withScan = new T.Group();
      const scan = new T.Mesh(new T.BoxGeometry(0.4,0.25,0.3), new T.MeshStandardMaterial());
      expect(mountBinhTayWholesaleStock(withScan, shelves, scan)).toBe(true);
      expect(withScan.children).toHaveLength(2);
      expect((withScan.children[0] as T.Mesh).geometry.getIndex()!.count/3).toBe(triangles - 12);
      expect(scan.castShadow).toBe(false);
      withScan.updateMatrixWorld(true);
      const worn = planBinhTayWholesaleStock(shelves).find(piece => piece.wornScan)!;
      expect(new T.Box3().setFromObject(scan).min.y).toBeCloseTo(worn.y - worn.height/2, 5);
    } finally {
      stub.mockRestore();
    }
  });

  it("retains continuous floor coordinates and a compact indexed surface", () => {
    const geometry = binhTayFloorGeometry(.135);
    const position = geometry.getAttribute("position");
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.x).toBeCloseTo(BINH_TAY.x0 - .02, 4);
    expect(geometry.boundingBox!.max.x).toBeCloseTo(BINH_TAY.x1 + .75, 4);
    expect(geometry.boundingBox!.min.z).toBeCloseTo(BINH_TAY.z0, 4);
    expect(geometry.boundingBox!.max.z).toBeCloseTo(BINH_TAY.z1, 4);
    expect(geometry.boundingBox!.min.y).toBeCloseTo(.135, 5);
    expect(position.count).toBeLessThan(1_200);
    expect(geometry.getIndex()!.count/3).toBeLessThan(2_100);
    expect(geometry.getAttribute("color").count).toBe(position.count);
  });

  it("separates restrained warm spill from daylight court and actual openings", () => {
    const s = binhTayAisleTint(BINH_TAY_TASK_X, BINH_TAY_TASK_TUBES[0]);
    const dark = binhTayAisleTint(BINH_TAY_TASK_X - 1.3, BINH_TAY_TASK_TUBES[0] + 1.9);
    expect(s[0] - s[2]).toBeGreaterThan(.015);
    expect(s[0] - s[2]).toBeLessThan(.05);
    expect(s[0]).toBeGreaterThan(dark[0]);
    expect(s[0]).toBeLessThan(.95);
    expect(binhTayAisleTint(-31.5, -132)).toEqual([1, 1, 1]);
    expect(binhTayAisleTint(BINH_TAY.x1, BINH_TAY.entry)).toEqual([1, 1, 1]);
  });

  it("keeps the photogrammetric accent asset at one indexed primitive and its download budget", () => {
    const asset = readFileSync("public/assets/saigon/binh-tay/fixtures/wholesale-worn-carton.glb");
    expect(asset.byteLength).toBeLessThan(30_000);
    expect(asset.toString("ascii", 0, 4)).toBe("glTF");
    const gltf = JSON.parse(asset.toString("utf8", 20, 20 + asset.readUInt32LE(12)));
    const primitives = gltf.meshes.flatMap((mesh: { primitives: object[] }) => mesh.primitives);
    expect(primitives).toHaveLength(1);
    expect(gltf.accessors[primitives[0].indices].count / 3).toBeLessThan(1_000);
    expect(gltf.images).toHaveLength(1);
  });
});
