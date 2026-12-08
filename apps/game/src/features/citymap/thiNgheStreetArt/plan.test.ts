import { describe, expect, it } from "vitest";
import type { CityBuilding } from "../cityGen";
import { selectThiNgheFrontage, thiNgheFront } from "./plan";
const lot = {id:"bd-208",kind:"house",on:"hem",facing:"s",x0:541,x1:550,z0:-378,z1:-365} as CityBuilding;
const others = [
 {...lot, id:"bd-209", x0:561,x1:573}, {...lot,id:"bd-210",x0:595,x1:605},
] as CityBuilding[];
const sidewalk={onSurface:(_x:number,z:number,kind?:'asphalt'|'sidewalk')=>kind==='sidewalk' && z>=-364.62 && z<=-364};
describe("Thị Nghè frontage art plan",()=>{
 it("uses the existing lots and requires valid sidewalk probes across the face",()=>{
  const buildings=[lot,...others], original=JSON.stringify(buildings);
  const match=selectThiNgheFrontage({buildings,water:[]},sidewalk);
  expect(match.map(s=>s.kinds)).toEqual([[3,0],[1,4,5],[3,2]]);
  expect(match.every(s=>s.sidewalkDistance===.4)).toBe(true);
  expect(JSON.stringify(buildings)).toBe(original);
 });
 it("rejects a face crossing asphalt before a usable landing",()=>{
  const s={onSurface:(x:number,z:number,k?:'asphalt'|'sidewalk')=>k==='asphalt'?x<544&&z< -364.75:sidewalk.onSurface(x,z,k)};
  expect(selectThiNgheFrontage({buildings:[lot],water:[]},s)).toEqual([]);
 });
 it("does not take anchors, POIs, courts, or lots reserved for authored replacements",()=>{
  const input=[{...lot,poi:"quest"},{...lot,on:"court"},{...lot,walkable:true},{...lot,anchor:"keep"}] as CityBuilding[];
  expect(selectThiNgheFrontage({buildings:input,water:[]},sidewalk)).toEqual([]);
  expect(selectThiNgheFrontage({buildings:[lot],water:[]},sidewalk,new Set([lot.id]))).toEqual([]);
 });
 it("uses the matching wall for both front orientations",()=>{
  expect(thiNgheFront(lot,"s",.5,.4)).toEqual([545.5,-364.6]);
  expect(thiNgheFront(lot,"e",.5,.4)).toEqual([550.4,-371.5]);
 });
});
