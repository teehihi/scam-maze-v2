import { expect, it } from "vitest";
import { binhTayWashDistance } from "./binhTayWashPlan";

it("keeps wash puddles near the fish stalls and leaves the main bypass and egg station dry",()=>{
  for (const [x,z] of [[-33.28,-80.43],[-34.02,-78.85],[-33.12,-76.78],[-33.12,-51.88]])
    expect(binhTayWashDistance(x,z)).toBeLessThan(.8);
  for(let z=-90;z<-50;z+=.1) expect(binhTayWashDistance(-35.75,z)).toBeGreaterThan(1.36);
  for(let z=-58.2;z<=-54.6;z+=.2) expect(binhTayWashDistance(-33.12,z)).toBeGreaterThan(1.36);
  expect(binhTayWashDistance(-61.4,-67)).toBeGreaterThan(1.36);
});
