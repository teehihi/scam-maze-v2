import * as T from "three";
import { describe, expect, it } from "vitest";
import { BINH_TAY_ANNEX_MERCHANT_BAYS, mountBinhTayAnnexMerchants } from "./binhTayAnnexMerchants";
import { BINH_TAY_EXPANSION_WINGS, BINH_TAY_TON_THAT_TUNG_ENTRY } from "./binhTayExpansionPlan";

const stockMeshes = (root: T.Group) => {
  const meshes: T.Mesh[] = [];
  root.traverse(o => { if (o instanceof T.Mesh) meshes.push(o); });
  return meshes;
};
describe("Bình Tây annex merchandise", () => {
  it("retains distinct housewares, dry goods, whole-case stocking and outdoor produce", () => {
    expect(BINH_TAY_ANNEX_MERCHANT_BAYS).toHaveLength(27);
    expect(new Set(BINH_TAY_ANNEX_MERCHANT_BAYS.map(bay => bay.type)).size).toBe(7);
    for (const bay of BINH_TAY_ANNEX_MERCHANT_BAYS) {
      const wing = bay.section.startsWith("south") ? BINH_TAY_EXPANSION_WINGS.south
        : bay.section.startsWith("west") ? BINH_TAY_EXPANSION_WINGS.west
        : BINH_TAY_EXPANSION_WINGS.canopy;
      expect(bay.x - bay.width / 2).toBeGreaterThan(wing.x0);
      expect(bay.x + bay.width / 2).toBeLessThan(wing.x1);
      expect(bay.z - bay.depth / 2).toBeGreaterThan(wing.z0);
      expect(bay.z + bay.depth / 2).toBeLessThan(wing.z1);
      if (bay.section.startsWith("south")) expect(Math.abs(bay.x - BINH_TAY_TON_THAT_TUNG_ENTRY.x) - bay.width / 2)
        .toBeGreaterThan(BINH_TAY_TON_THAT_TUNG_ENTRY.half);
    }
  });

  it("all visible stock stays in an existing tabletop/pallet footprint", () => {
    const root = new T.Group();
    mountBinhTayAnnexMerchants(root);
    for (const mesh of stockMeshes(root)) {
      const section = mesh.name.replace("BinhTay-annex-stock-", "");
      const areas = BINH_TAY_ANNEX_MERCHANT_BAYS.filter(bay => bay.section === section);
      const points = mesh.geometry.getAttribute("position");
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
        if (!areas.some(bay => Math.abs(x - bay.x) <= bay.width / 2 + .002
          && Math.abs(z - bay.z) <= bay.depth / 2 + .002 && y >= bay.top - .002)) {
          throw Error(`Stock outside its support in ${section}: ${x}, ${y}, ${z}`);
        }
      }
    }
  });

  it("uses one shared PBR atlas per mount and exactly five separately culled opaque draw batches", () => {
    const root = new T.Group();
    const started = performance.now();
    mountBinhTayAnnexMerchants(root);
    const duration = performance.now() - started;
    mountBinhTayAnnexMerchants(root);
    expect(root.children).toHaveLength(1);
    const meshes = stockMeshes(root);
    expect(meshes).toHaveLength(5);
    expect(new Set(meshes.map(mesh => mesh.material)).size).toBe(1);
    expect(meshes.every(mesh => mesh.frustumCulled && !mesh.castShadow)).toBe(true);
    for (const mesh of meshes) {
      expect(mesh.geometry.getAttribute("uv").count).toBe(mesh.geometry.getAttribute("position").count);
      expect((mesh.material as T.Material).transparent).toBe(false);
    }
    const vertices = meshes.reduce((n,m) => n + m.geometry.getAttribute("position").count,0);
    const triangles = meshes.reduce((n,m) => n + m.geometry.index!.count / 3,0);
    expect(triangles).toBeLessThan(18_000);
    console.info(`Annex merchandise: ${vertices} vertices, ${triangles} triangles; ${meshes.length} draw batches; ${duration.toFixed(1)}ms single jsdom construction sample`);
  });
});
