import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { batch } from "./scene-kit";
import { plantStreetTree, treeBedGeometry } from "./treeBed";

describe("authored street planting bed", () => {
  it("keeps the original opening and the bevel only 33 mm above the paving", () => {
    const g = treeBedGeometry(1.65,-53.7,.92);
    g.computeBoundingBox();
    expect(g.boundingBox!.max.x).toBeCloseTo(.56);
    expect(g.boundingBox!.min.z).toBeCloseTo(-.575);
    expect(g.boundingBox!.max.y).toBeCloseTo(.193);
    const positions=g.getAttribute("position");
    expect(g.getAttribute("color").count).toBe(positions.count);
    expect(g.getAttribute("uv").count).toBe(positions.count);
    const normals=g.getAttribute("normal");
    for (let i=0;i<positions.count;i++) {
      const n=new Vector3().fromBufferAttribute(normals,i);
      expect(n.length()).toBeCloseTo(1,3);
      if (positions.getY(i) > .16 && Math.abs(positions.getX(i))<.47 && Math.abs(positions.getZ(i))<.48) {
        expect(n.y).toBeGreaterThan(0);
      }
    }
    g.dispose();
  });

  it("stays deterministic at a site without repeating the fill from the next lot", () => {
    const a = treeBedGeometry(1.65,-53.7,.92), b = treeBedGeometry(1.65,-53.7,.92);
    const c = treeBedGeometry(1.65,-25.7,.92);
    expect(a.getAttribute("position").array).toEqual(b.getAttribute("position").array);
    expect(a.getAttribute("color").array).not.toEqual(c.getAttribute("color").array);
    a.dispose(); b.dispose(); c.dispose();
  });

  it("bounds roots under the raised lip and reuses the soil and bark batches", () => {
    const soil=new MeshStandardMaterial({vertexColors:true}), bark=new MeshStandardMaterial();
    const root=new Group();
    plantStreetTree(root,0,0,1.46,soil,bark);
    for (const m of root.children) {
      const bounds=new Box3().setFromObject(m);
      expect(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))).toBeLessThan(.561);
      expect(Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z))).toBeLessThan(.576);
    }
    plantStreetTree(root,0,10,1.17,soil,bark);
    batch(root);
    expect(root.children).toHaveLength(2);
    const bed=root.children.find(o=>(o as Mesh).material===soil);
    expect(bed?.userData.keepDraftNative).toBe(true);
    expect(root.children.find(o=>(o as Mesh).material===bark)?.userData.keepDraftNative).toBeUndefined();
    for(const node of root.children) (node as Mesh).geometry.dispose();
    soil.dispose(); bark.dispose();
  });
});
