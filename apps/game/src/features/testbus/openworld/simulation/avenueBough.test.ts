import { Group, MeshStandardMaterial } from "three";
import { plane } from "./scene-kit";
import { describe, expect, it } from "vitest";
import type { TreeShape } from "../../../citymap/canopyProjection";
import type { CrownVolume } from "../../../citymap/streetIrradiance";
import { growAvenueBough, growLeader, leafSpray, openCorner } from "./avenueBough";

const crossing={a:{x:.34,z:-64.575},b:{x:-13.26,z:-64.575},halfWidth:1.6};

describe("upper street canopy", () => {
  it("ignores side landings, narrow approaches, setbacks and distant crossings", () => {
    const side={a:{x:3.72,z:-69.8},b:{x:3.72,z:-82.2},halfWidth:1.6};
    expect(openCorner(1.6,-53.7,12.8,[side])).toBeUndefined();
    expect(openCorner(1.6,-60,12.8,[crossing])).toBeUndefined();
    expect(openCorner(4.8,-53.7,12.8,[crossing])).toBeUndefined();
    expect(openCorner(1.6,-42,12.8,[crossing])).toBeUndefined();
  });

  it("keeps the curved shoots separate from the shared sign and pavement quad", () => {
    const parent = new Group(), mat = new MeshStandardMaterial();
    const sign = plane(parent,[0,0,0],[2,2],mat);
    const leaf = leafSpray(parent,[0,5,0],[2,2],mat);
    const other = leafSpray(parent,[2,5,0],[2,2],mat);
    expect(sign.geometry).not.toBe(leaf.geometry);
    expect(leaf.geometry).toBe(other.geometry);
    expect(leaf.castShadow).toBe(true);
    const v = leaf.geometry.getAttribute("position");
    const depth = Array.from({length:v.count},(_,i)=>v.getZ(i));
    expect(Math.max(...depth)).toBeGreaterThan(.04);
    expect(Math.max(...depth.map(Math.abs))).toBeLessThan(.1);
    expect(sign.geometry.getAttribute("position").count).toBe(4);
    mat.dispose();
  });

  it("anchors each inner shoot to the existing stem, inside the crown", () => {
    const shape: TreeShape = { cards: [], limbs: [] };
    const sprays: CrownVolume[]=[];
    const leaves=new MeshStandardMaterial(), bark=new MeshStandardMaterial();
    growLeader(new Group(),[1.8,4.3,-55],.92,leaves,bark,shape,sprays);
    expect(shape.limbs).toHaveLength(2);
    for(const limb of shape.limbs) expect(limb.a).toEqual([1.8,4.3,-55]);
    expect(shape.cards).toHaveLength(6);
    for (const c of shape.cards) {
      expect(c.y).toBeGreaterThan(4.3);
      expect(Math.abs(c.x-1.8)+.5*(Math.abs(c.ux)+Math.abs(c.vx))).toBeLessThan(3.25*.92);
      expect(Math.abs(c.z+55)+.5*(Math.abs(c.uz)+Math.abs(c.vz))).toBeLessThan(3.25*.92);
    }
    leaves.dispose();
    bark.dispose();
  });

  it.each([[1.65,-53.7,-1],[-14.37,-56.4,1]])("aims the high bough away from the building at %s m", (x,z,side) => {
    const site=openCorner(x,z,12.8,[crossing])!;
    expect(site.lateral).toBe(side);
    const sprout=()=>{
      const shape: TreeShape = { cards: [], limbs: [] };
      const sprays: CrownVolume[]=[];
      const parent=new Group(), leaves=new MeshStandardMaterial(), bark=new MeshStandardMaterial();
      growAvenueBough(parent,x,z,.92,site,leaves,bark,shape,sprays);
      expect(sprays.length).toBeGreaterThan(3);
      expect(shape.cards).toHaveLength(sprays.length*3);
      for (const c of shape.cards) {
        const low = c.y - .5 * (Math.abs(c.uy)+Math.abs(c.vy));
        const north = c.z - .5 * (Math.abs(c.uz)+Math.abs(c.vz));
        expect(low).toBeGreaterThan(4.6);
        expect(north).toBeGreaterThan(crossing.a.z + crossing.halfWidth);
      }
      for (const limb of shape.limbs) for (const p of [limb.a,limb.b]) {
        if (p[0] < 0 && p[0] > -12.8) expect(p[1]).toBeGreaterThan(4.6);
      }
      leaves.dispose();
      bark.dispose();
      return shape;
    };
    expect(sprout()).toEqual(sprout());
  });
});
