import { Box3, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { batch } from "./scene-kit";
import { plantStreetTree, shadeStock, treeBedGeometry, treeStemGeometry } from "./treeBed";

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

  it("joins the root flare to the original two leaning segments without a seam", () => {
    for (const scale of [.62,.92,1.46]) {
      const stem = treeStemGeometry(1.65,-53.7,scale);
      const p=stem.getAttribute("position"), n=stem.getAttribute("normal");
      const uv=stem.getAttribute("uv");
      const normal=new Vector3(),point=new Vector3();
      expect(stem.getIndex()!.count/3).toBeLessThan(650);
      for(let i=0; i<p.count; i++) {
        point.fromBufferAttribute(p,i);
        normal.fromBufferAttribute(n,i);
        const t=MathUtils.clamp((point.y-.16)/(1.57*scale-.16),0,1);
        const u=Math.max(0,(point.y-1.57*scale)/(3.08*scale));
        const dx=point.x+.08*t-.25*u,dz=point.z-.2*u;
        expect(normal.length()).toBeCloseTo(1,4);
        expect(dx*normal.x+dz*normal.z).toBeGreaterThan(0);
        if(i===0 || p.getY(i-1)!==point.y){
          expect(new Vector3().fromBufferAttribute(p,i+36)).toEqual(point);
          expect(new Vector3().fromBufferAttribute(n,i+36)).toEqual(normal);
          expect(uv.getX(i+36)-uv.getX(i)).toBeCloseTo(1);
        }
        if(point.y<.22)expect(Math.hypot(point.x,point.z)).toBeLessThan(.476);
      }
      expect(p.getY(0)).toBeLessThan(.16);
      expect(p.getY(p.count-1)).toBeCloseTo(4.65*scale);
      stem.dispose();
    }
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

describe("district tree apertures", () => {
  it("sinks the bare earth below the lawn at the perimeter and keeps the ashlar rim off grass", () => {
    const lawn=treeBedGeometry(-14,-342,1.25,true);
    const pos=lawn.getAttribute("position");
    let edge=0,raised=0;
    for (let i=0;i<pos.count;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      if (Math.max(Math.abs(x),Math.abs(z))>.468) {
        expect(y).toBeLessThan(.15);
        edge++;
      }
      if (Math.hypot(x,z)<.26 && y>.17) raised++;
    }
    expect(edge).toBeGreaterThan(38);
    expect(raised).toBeGreaterThan(10);
    expect(lawn.getAttribute("color").count).toBe(pos.count);
    lawn.dispose();
  });

  it("keeps a continuous rotated trunk seam and the original fork and upper taper", () => {
    const g=shadeStock();
    const p=g.getAttribute("position"), n=g.getAttribute("normal");
    const xyz=(i:number)=>new Vector3().fromBufferAttribute(p,i);
    const normal=(i:number)=>new Vector3().fromBufferAttribute(n,i);
    for (let j=0;j<7;j++) {
      const k=21*j;
      expect(xyz(k).distanceTo(xyz(k+20))).toBeLessThan(1e-6);
      expect(normal(k).distanceTo(normal(k+20))).toBeLessThan(1e-6);
      expect(normal(k).length()).toBeCloseTo(1);
    }
    expect(p.getY(0)).toBeCloseTo(3.4);
    expect(p.getZ(0)).toBeCloseTo(.14);
    const roots=Array.from({length:20},(_,i)=>xyz(126+i).length());
    expect(Math.max(...roots)).toBeGreaterThan(.33);
    expect(Math.max(...roots)).toBeLessThan(.445);
    expect(Math.min(...roots)).toBeGreaterThan(.24);
    g.dispose();
  });
});
