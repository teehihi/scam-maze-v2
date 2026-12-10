import { describe,expect,it } from "vitest";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCitySurface } from "./citySurface";
import { BINH_TAY, BINH_TAY_KEEP_CLEAR } from "../testbus/openworld/world/binhTaySite";
import {
  BINH_TAY_EXPANSION_LABEL, BINH_TAY_EXPANSION_WINGS, overlapsBinhTayExpansion,
} from "../testbus/openworld/world/binhTayExpansionPlan";
import { isWithinOpenWorld } from "../testbus/openworld/world/openWorldBounds";
import { BINH_TAY_REAR_ALLEY_ID, BINH_TAY_REAR_BYPASS_X } from "./cityBinhTayRearAisle";
import { createSaigonMinimapMap } from "../chapter1/hud/saigonMinimapMap";

describe("Bình Tây annotated expansion",()=>{
  it("keeps the existing Nguyễn Trãi frontage and public streets but replaces marked lots with a walkable market",()=>{
    const city=buildSaigonLayout([]);
    const surface=buildCitySurface(city,{coreAttached:true});
    const upper=city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID)!;
    const lower=city.streets.find(s=>s.id===BINH_TAY_REAR_ALLEY_ID+"-north")!;
    const cross=city.streets.find(s=>s.id==="hem-h--41--104-3-market-walk")!;
    expect(upper.points[0][1]).toBeLessThan(-170);
    expect(upper.points.at(-1)![0]).toBe(BINH_TAY_REAR_BYPASS_X);
    expect(upper.points.at(-1)![1]).toBeCloseTo(lower.points[0][1],5);
    expect(upper.pedestrianOnly && lower.pedestrianOnly && cross.pedestrianOnly).toBe(true);
    expect(city.streets.find(s=>s.id==="st-x--100")?.name).toBe("Nguyễn Trãi");
    const southRoad=city.streets.find(s=>s.id==="st-z--29");
    const northRoad=city.streets.find(s=>s.id==="st-z--176");
    expect(southRoad?.name).toBe("Tôn Thất Tùng");
    expect(northRoad?.name).toBe("Trần Hưng Đạo");
    for(const street of [southRoad,northRoad]) expect(street?.pedestrianOnly).toBeUndefined();
    expect(city.buildings.filter(b=>!b.walkable && !b.anchor && overlapsBinhTayExpansion(b))).toEqual([]);
    expect(city.buildings.filter(b=>b.x0<-89 && b.x1>-79.6 && b.z0<-36 && b.z1>-168)).toHaveLength(28);
    expect(city.pois.some(p=>p.id==="venue-cam-do-88")).toBe(true);
    expect(city.pois.some(p=>p.id==="venue-cho-binh-tay")).toBe(true);
    for (const deadShop of ["poi-836","poi-939","poi-1165","poi-1974"])
      expect(city.pois.some(p=>p.id===deadShop)).toBe(false);

    const {x0,x1,z0,z1,court}=BINH_TAY;
    expect(court.x1-court.x0).toBeCloseTo(19);
    expect(BINH_TAY.entry).toBe(-136);
    expect(isWithinOpenWorld(x0+1,(z0+z1)/2)).toBe(true);
    for(let x=x0+.35;x<x1-.3;x+=.45) for(let z=z0+.35;z<z1-.3;z+=.45) {
      if(surface.onSurface(x,z,"asphalt")) throw new Error(`Road intersects hall at ${x},${z}`);
    }
    expect(city.buildings.filter(b=>b.x0<BINH_TAY_KEEP_CLEAR.x1&&b.x1>BINH_TAY_KEEP_CLEAR.x0&&
      b.z0<BINH_TAY_KEEP_CLEAR.z1&&b.z1>BINH_TAY_KEEP_CLEAR.z0)).toEqual([]);
    for(const [x,z] of [[-55.65,-137],[-55.65,-110],[-48,-104.06796654],[-40.89,-64]]) {
      expect(surface.onSurface(x,z,"sidewalk"),`walking route at ${x},${z}`).toBe(true);
      expect(surface.onSurface(x,z,"asphalt")).toBe(false);
    }

    const radar=createSaigonMinimapMap(city,surface,[]);
    expect(radar.areaLabels?.find(a=>a.key==="market")).toEqual({key:"market",...BINH_TAY_EXPANSION_LABEL});
    const {x0:wx0,x1:wx1,z0:wz0,z1:wz1}=BINH_TAY_EXPANSION_WINGS.south;
    expect([...radar.neighborhood(wx0,wz1,45).building]).toContainEqual([
      [wx0,wz0],[wx1,wz0],[wx1,wz1],[wx0,wz1],
    ]);
  },30_000);
});
