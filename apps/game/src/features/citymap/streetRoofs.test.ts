// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { bakeStreetRoofs, keys, streetRoofs } from "../../../scripts/bakeStreetRoofs.ts";
import { roofRaster } from "../../../scripts/bakeStreetVisibility.ts";
import { CityRainShelterField } from "../testbus/openworld/world/cityRainShelterField";
import { HOUSES } from "../map-editor/houses";
import { editedRoofs, nativeSurveyShift } from "./streetRoofs";
import type { DraftCityPlan } from "./draftCityPlan";
import { reachesSun } from "./canopyScatter";

const plan=JSON.parse(readFileSync("src/features/citymap/saigonMap741.json","utf8")) as DraftCityPlan;
const house=(type:string)=>plan.edits.find(e=>!e.before&&e.after?.houseType===type)!;

describe("the roofs of the edited street",()=>{
  it("keeps a compact fit to the current opaque mesh and its real sky openings",()=>{
    if(process.env.SCAMMAZE_BAKE_ROOFS==="1")bakeStreetRoofs();
    const data=JSON.parse(readFileSync("src/features/citymap/streetRoofs.json","utf8"));
    expect(streetRoofs()).toEqual(data);
    const {width,depth,sections}=data;
    for(const key of keys){
      expect(sections[key].length).toBeLessThanOrEqual(12);
      const reference=roofRaster(key,width,depth);
      const field=new Float32Array(width*depth);
      let overlap=0, error=0;
      for(const [x0,x1,z0,z1,y] of sections[key]){
        for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++) {
          if (field[j*width+i])overlap++;
          field[j*width+i]=HOUSES[key].h*y/10000;
        }
      }
      for(let i=0;i<field.length;i++)error+=Math.abs(field[i]-(reference[i]>1.7?reference[i]:0));
      expect(overlap,key).toBe(0);
      expect(error/field.length,key).toBeLessThan(.39);
    }
  });

  it("removes deleted native walls and translates moved walls and ledges",()=>{
    const before=house("photo-villa").after!;
    expect(nativeSurveyShift()).toEqual({x:0,z:0});
    expect(nativeSurveyShift({id:before.id,before})).toBeUndefined();
    const shift=nativeSurveyShift({id:before.id,before,after:{...before,points:before.points.map(([x,z])=>[x-2,z+3])}});
    expect(shift?.x).toBeCloseTo(-2);
    expect(shift?.z).toBeCloseTo(3);
  });

  it("lets the morning light clear the actual villas and keeps their open aprons out of rain cover",()=>{
    const walls=editedRoofs(plan,()=>0);
    const rain=new CityRainShelterField(walls.map(({heightM,...rect})=>({...rect,roofY:heightM})));
    const villa=house("photo-villa").after!;
    const x=villa.points.reduce((s,p)=>s+p[0],0)/villa.points.length;
    const z=villa.points.reduce((s,p)=>s+p[1],0)/villa.points.length;
    expect(rain.roofAbove(x,1,z)?.roofY).toBeCloseTo(6.522);
    expect(rain.sheltered(x,6.6,z)).toBe(false);
    expect(rain.sheltered(x-5.3,1,z)).toBe(false);
    expect(rain.sheltered(x-3,1,z)).toBe(true);
    expect(reachesSun(-2,-64,-1,-.8,walls,[])).toBe(true);
    expect(reachesSun(6,-64,-1,-.8,walls,[])).toBe(false);
    rain.dispose();
  });

  it("changes height with the grade and ignores edits already handled by the native or city lists",()=>{
    const item=house("old");
    const original=JSON.stringify(item);
    const a=editedRoofs({...plan,edits:[item]},()=>0);
    const b=editedRoofs({...plan,edits:[item]},()=>2.4);
    expect(a.length).toBeGreaterThan(1);
    for(let i=0;i<b.length;i++)expect(b[i].heightM-a[i].heightM).toBeCloseTo(2.4);
    expect(editedRoofs({...plan,edits:[{...item,before:item.after}]},()=>0)).toEqual([]);
    expect(JSON.stringify(item)).toEqual(original);
  });
});
