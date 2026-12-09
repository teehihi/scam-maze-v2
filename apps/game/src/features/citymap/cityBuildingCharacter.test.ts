import { describe, expect, it } from "vitest";
import { CylinderGeometry } from "three";
import type { CityBuilding } from "./cityGen";
import { buildSaigonLayout } from "./cityLayoutData";
import { buildCityMesh } from "./cityMesh";
import { buildCitySurface } from "./citySurface";
import { isCityMidrise, midriseCharacterFor, isCityTubeHouse, towerFinishFor, towerCharacterFor, tubeCharacterFor } from "./cityBuildingCharacter";
import { makeChamferedShaft, withTowerFinishes } from "./cityTowerSkin";

const house: CityBuilding = { id:"bd-11", district:"sample", x0:0,x1:5,z0:0,z1:18,
  floors:4,heightM:12.6,kind:"house",facing:"s",on:"street" };

describe("Saigon building character", () => {
  it("uses the correct frontage axis and preserves authored and non-street sites", () => {
    expect(isCityTubeHouse(house,12.6)).toBe(true);
    expect(isCityTubeHouse({...house,facing:"e"},12.6)).toBe(false);
    expect(isCityTubeHouse({...house,on:"hem"},12.6)).toBe(true);
    for (const excluded of [{...house,anchor:"bitexco"},{...house,poi:"venue"},{...house,kind:"market"},
      {...house,on:"court" as const},{...house,walkable:true},{...house,id:"authored-house"}]) {
      expect(isCityTubeHouse(excluded,12.6)).toBe(false);
    }
    expect(isCityTubeHouse(house,19)).toBe(false);
  });

  it("chooses glass offices and residential concrete without adding material groups", () => {
    expect(towerFinishFor("corporate",.44)).toBe(1);
    expect(towerFinishFor("residential",.44)).toBe(2);
    expect(towerFinishFor("residential",.94)).toBe(3);
    const original = new CylinderGeometry(1,1,1,8).rotateY(Math.PI/8);
    const decorated = withTowerFinishes(original,[{},{towerFinish:1},{towerFinish:2},{towerFinish:3}]);
    expect(decorated.groups).toEqual(original.groups);
    expect(decorated.index?.array).toEqual(original.index?.array);
    expect(Array.from(decorated.getAttribute("aTowerFinish").array)).toEqual([0,1,2,3]);
    expect(original.getAttribute("aTowerFinish")).toBeUndefined();
    const shaft = makeChamferedShaft(original);
    expect(shaft.getAttribute("position").count).toBe(original.index?.count);
    expect(shaft.groups).toEqual(original.groups);
    expect(shaft.boundingBox?.max.x).toBeCloseTo(Math.cos(Math.PI/8),6);
    expect(shaft.boundingBox?.max.z).toBeCloseTo(Math.cos(Math.PI/8),6);
    expect(shaft.getAttribute("position").getX(0)).toBeCloseTo(.782,6);
    shaft.dispose();
    original.dispose();
    decorated.dispose();
  });

  it("gives wholesale streets, deep alleys and modern districts different default structures", () => {
    expect(tubeCharacterFor("cho-lon","shop","street",.45)).toBe(1);
    expect(tubeCharacterFor("vuon-lai","boarding","hem",.45)).toBe(3);
    expect(tubeCharacterFor("sai-gon","shop","street",.45)).toBe(2);
    expect(tubeCharacterFor("hoa-hung","house","street",.20)).toBe(0);
    const massings = (["corporate","residential","tourist"] as const).flatMap(
      (kind,i)=>[.24,.71].map(alt=>towerCharacterFor(kind,[.1,.2,.85][i],alt)));
    expect(new Set(massings.map(p=>[...p.body,...p.upper,...p.crown].join(","))).size).toBe(6);
    expect(massings.every(p=>p.tiers[1]>p.tiers[0] && p.crown[0]>=Math.abs(p.bias[0]) && p.crown[1]>=Math.abs(p.bias[1]))).toBe(true);
  });

  it("reallocates the roof budget without adding high-rise render parts or shrinking protected sites", () => {
    const city=buildSaigonLayout([]);
    const surface=buildCitySurface(city,{coreAttached:true});
    const old=buildCityMesh(city,{surface,districtCharacter:false});
    const next=buildCityMesh(city,{surface});
    expect(next.prisms).toHaveLength(old.prisms.length);
    expect(next.boxes.length+next.gables.length+next.corridorFrontage.length).toBeLessThanOrEqual(
      old.boxes.length+old.gables.length+old.corridorFrontage.length);
    const houses=next.boxes.filter(p=>p.y===0 && p.distantFacade?.tubeHouse);
    const types=[0,1,2,3].map(i=>houses.filter(p=>p.distantFacade?.tubeCharacter===i).length);
    expect(types.every(total=>total>30),JSON.stringify(types)).toBe(true);
    expect(next.pedestrianAwnings).toEqual(old.pedestrianAwnings);
    expect(next.flat).toEqual(old.flat);
    process.stdout.write("Night budget "+JSON.stringify({
      houses:types, facadeAndRoofs:[old.boxes.length+old.gables.length+old.corridorFrontage.length,
      next.boxes.length+next.gables.length+next.corridorFrontage.length],
      shafts:[old.prisms.length,next.prisms.length],
    })+"\n");
  }, 25000);

  it("breaks up wide midrises without adding instances or changing navigable surfaces", () => {
    expect(isCityMidrise({...house,x1:21},15,4)).toBe(true);
    expect(isCityMidrise({...house,x1:21,poi:"venue"},15,4)).toBe(false);
    expect(isCityMidrise({...house,x1:21,on:"anchor"},15,4)).toBe(false);
    expect(midriseCharacterFor("sai-gon","corporate",.4)).toBe(1);
    expect(midriseCharacterFor("cho-lon","market",.4)).toBe(2);
    expect(midriseCharacterFor("hoa-hung","residential",.4)).toBe(0);
    const city = buildSaigonLayout([]);
    const surface = buildCitySurface(city,{coreAttached:true});
    const old = buildCityMesh(city,{surface,midriseCharacter:false,podiumCharacter:false});
    const next = buildCityMesh(city,{surface});
    const blocks = next.boxes.filter(p=>p.y===0 && p.distantFacade?.midriseCharacter!==undefined && !p.distantFacade.frontOnly);
    const styles = [0,1,2].map(id=>blocks.filter(p=>p.distantFacade?.midriseCharacter===id).length);
    expect(styles.every(n=>n>=5),JSON.stringify(styles)).toBe(true);
    expect(next.boxes).toHaveLength(old.boxes.length);
    expect(next.details.length).toBeLessThanOrEqual(old.details.length);
    expect(next.flat).toEqual(old.flat);
    expect(next.kerbs).toEqual(old.kerbs);
    expect(next.pedestrianAwnings).toEqual(old.pedestrianAwnings);
    const key = ({x,z}: {x:number,z:number})=>x+"|"+z;
    const oldBases = new Map(old.boxes.filter(p=>p.y===0).map(p=>[key(p),p]));
    for (const part of blocks) {
      expect(oldBases.get(key(part))).toMatchObject({sx:part.sx,sz:part.sz});
    }
    process.stdout.write("Midrise budget "+JSON.stringify({styles,details:[old.details.length,next.details.length]})+"\n");
  }, 25000);

  it("skins only eligible street podiums without changing the generated geometry", () => {
    const city = buildSaigonLayout([]);
    const surface = buildCitySurface(city,{coreAttached:true});
    const old = buildCityMesh(city,{surface,podiumCharacter:false});
    const next = buildCityMesh(city,{surface});
    const dressed = next.boxes.filter(p=>p.distantFacade?.frontOnly);
    const lookup = new Map(city.buildings.map(b=>[`${(b.x0+b.x1)/2}|${(b.z0+b.z1)/2}`,b]));
    expect(dressed.length).toBeGreaterThanOrEqual(5);
    expect(dressed.every(p=>{
      const lot=lookup.get(`${p.x}|${p.z}`);
      return lot && !lot.anchor && !lot.poi && p.y===0 &&
        p.distantFacade?.facing==="n" && lot.street==="Hải Thượng Lãn Ông";
    })).toBe(true);
    const geometry = ({distantFacade: _,...p}: (typeof next.boxes)[number]) => p;
    expect(next.boxes.map(geometry)).toEqual(old.boxes.map(geometry));
    expect(next.prisms).toEqual(old.prisms);
    expect(next.flat).toEqual(old.flat);
    expect(next.details).toEqual(old.details);
    expect(next.pedestrianAwnings).toEqual(old.pedestrianAwnings);
    process.stdout.write("Podium pilot "+JSON.stringify({count:dressed.length})+"\n");
  },25000);

  it("reaches multiple districts and preserves the locations, roof heights and anchors", () => {
    const city = buildSaigonLayout([]);
    const surface = buildCitySurface(city,{coreAttached:true});
    const old = buildCityMesh(city,{surface, cityBuildingCharacter:false});
    const next = buildCityMesh(city,{surface});
    const houses = next.boxes.filter(p=>p.y===0 && p.distantFacade?.tubeHouse);
    const lookup = new Map(city.buildings.map(b=>[`${(b.x0+b.x1)/2}|${(b.z0+b.z1)/2}`,b]));
    const districts = new Set(houses.map(p=>lookup.get(`${p.x}|${p.z}`)?.district).filter(Boolean));
    expect(districts.size).toBeGreaterThanOrEqual(3);
    expect(houses.length).toBeGreaterThan(40);
    expect(next.facadePanels.length).toBeLessThanOrEqual(old.facadePanels.length);
    expect(next.prisms.length).toBe(old.prisms.length);
    expect(next.stats.towers).toBe(old.stats.towers);
    expect(next.stats.maxY).toBe(old.stats.maxY);
    expect(next.flat).toEqual(old.flat);
    expect(next.kerbs).toEqual(old.kerbs);
    expect(next.poleSolids).toEqual(old.poleSolids);
    expect(next.anchors).toEqual(old.anchors);
    const atAnchors = (p: (typeof next.prisms)[number]) =>
      city.buildings.some(b=>Boolean(b.anchor)&&p.x>=b.x0&&p.x<=b.x1&&p.z>=b.z0&&p.z<=b.z1);
    expect(next.prisms.filter(atAnchors).map(({towerFinish:_,...p})=>p)).toEqual(
      old.prisms.filter(atAnchors).map(({towerFinish:_,...p})=>p));
    expect(new Set(next.prisms.map(p=>p.towerFinish).filter(Boolean))).toEqual(new Set([1,2,3,4,5,6]));
    process.stdout.write("Character coverage "+JSON.stringify({
      tubeHouses:houses.length, districts:districts.size, towerShafts:next.prisms.filter(p=>p.towerFinish).length,
      towers:new Set(next.prisms.filter(p=>p.towerFinish).map(p=>`${p.x.toFixed(4)}|${p.z.toFixed(4)}`)).size,
      panels: [old.facadePanels.length,next.facadePanels.length],
    })+"\n");
  }, 25000);
});
