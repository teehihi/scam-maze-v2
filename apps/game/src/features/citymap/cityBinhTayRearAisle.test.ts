import { describe,expect,it } from "vitest";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCitySurface } from "./citySurface";
import { BINH_TAY, BINH_TAY_KEEP_CLEAR } from "../testbus/openworld/world/binhTaySite";
import { isWithinOpenWorld } from "../testbus/openworld/world/openWorldBounds";
import { BINH_TAY_REAR_ALLEY_ID, BINH_TAY_REAR_BYPASS_X } from "./cityBinhTayRearAisle";

describe("Bình Tây west expansion",()=>{
  it("has an open route around the new parcel and no asphalt or houses inside the hall",()=>{
    const city=buildSaigonLayout([]);
    const surface=buildCitySurface(city,{coreAttached:true});
    const south=city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID)!;
    const north=city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID+"-north")!;
    expect(south.points[0][1]).toBeLessThan(-170);
    expect(south.points.at(-1)![0]).toBe(BINH_TAY_REAR_BYPASS_X);
    expect(south.points.at(-1)![1]).toBeCloseTo(north.points[0][1],5);
    const joinZ=north.points[0][1];
    for(let x=BINH_TAY_REAR_BYPASS_X;x<=north.points[0][0];x+=.3) expect(surface.onSurface(x,joinZ,"asphalt"), `join ${x}, ${joinZ}`).toBe(true);
    for(const s of [south,north]) for(let i=1;i<s.points.length;i++){
      const [a,b]=[s.points[i-1],s.points[i]];
      for(let j=0;j<=20;j++) expect(surface.onSurface(a[0]+(b[0]-a[0])*j/20,a[1]+(b[1]-a[1])*j/20,"asphalt")).toBe(true);
    }
    const {x0,x1,z0,z1,court}=BINH_TAY;
    expect(court.x1-court.x0).toBeCloseTo(19);
    expect(BINH_TAY.entry).toBe(-136);
    expect(isWithinOpenWorld(x0+1,(z0+z1)/2)).toBe(true);
    for(let x=x0+.35;x<x1-.3;x+=.45) for(let z=z0+.35;z<z1-.3;z+=.45) {
      if(surface.onSurface(x,z,"asphalt")) throw new Error(`Road intersects hall at ${x},${z}`);
    }
    expect(city.buildings.filter(b=>b.x0<BINH_TAY_KEEP_CLEAR.x1&&b.x1>BINH_TAY_KEEP_CLEAR.x0&&
      b.z0<BINH_TAY_KEEP_CLEAR.z1&&b.z1>BINH_TAY_KEEP_CLEAR.z0)).toEqual([]);
  },30_000);
});
