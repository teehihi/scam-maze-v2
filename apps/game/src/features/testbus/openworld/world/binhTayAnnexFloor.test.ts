import { describe,expect,it } from "vitest";
import { binhTayDryFloorTint } from "./binhTayAnnexFloor";
describe("dry annex terrazzo shade",()=>{
  it("leaves a readable matte walk lane instead of identical white floor under the stalls",()=>{
    for(const [spine,edge,z] of [[-61.45,-65,-53],[-69.1,-73,-145]]) {
      const clear=binhTayDryFloorTint(spine,z), shaded=binhTayDryFloorTint(edge,z);
      expect(clear[0]).toBeGreaterThan(shaded[0]+.10);
      expect(clear[0]).toBeLessThan(.76);
      expect(shaded[2]).toBeLessThan(shaded[0]);
      expect(shaded[2]).toBeGreaterThan(.25);
    }
  });
  it("has continuous, bounded variation rather than a tiled block of uniform brightness",()=>{
    const samples=Array.from({length:220},(_,i)=>binhTayDryFloorTint(-63,-65+i*.05)[0]);
    expect(Math.max(...samples)-Math.min(...samples)).toBeGreaterThan(.04);
    expect(Math.max(...samples.slice(1).map((v,i)=>Math.abs(v-samples[i])))).toBeLessThan(.02);
  });
});
