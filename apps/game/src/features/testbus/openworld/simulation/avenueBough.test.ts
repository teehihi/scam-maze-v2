import { Group, MeshStandardMaterial } from "three";
import { describe, expect, it } from "vitest";
import type { TreeShape } from "../../../citymap/canopyProjection";
import type { CrownVolume } from "../../../citymap/streetIrradiance";
import { growAvenueBough, openCorner } from "./avenueBough";

const crossing={a:{x:.34,z:-64.575},b:{x:-13.26,z:-64.575},halfWidth:1.6};

describe("upper street canopy", () => {
  it("ignores side landings, narrow approaches, setbacks and distant crossings", () => {
    const side={a:{x:3.72,z:-69.8},b:{x:3.72,z:-82.2},halfWidth:1.6};
    expect(openCorner(1.6,-53.7,12.8,[side])).toBeUndefined();
    expect(openCorner(1.6,-60,12.8,[crossing])).toBeUndefined();
    expect(openCorner(4.8,-53.7,12.8,[crossing])).toBeUndefined();
    expect(openCorner(1.6,-42,12.8,[crossing])).toBeUndefined();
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
