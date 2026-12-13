// @vitest-environment node
import { expect, it } from "vitest";
import { createLandlordAttention } from "./landlordAttention";

it("acknowledges an approach once, then lets Tuấn return to the handset while Alex stays nearby", () => {
  const update = createLandlordAttention();
  const tick = (n: number, distance = 1.8) => {
    let result = { gaze: 0, speech: 0 };
    for (let i=0;i<n;i++)result=update(1/60,distance,1,true,false,false);
    return result;
  };
  expect(tick(30).gaze).toBeGreaterThan(.85);
  expect(tick(270).gaze).toBeLessThan(.005);
  expect(tick(50,3).gaze).toBeLessThan(.005);
  expect(tick(30).gaze).toBeGreaterThan(.85);
});

it("gives dialogue priority and stays attentive briefly after the last line", () => {
  const next = createLandlordAttention();
  const tick = (n: number, engaged: boolean, speaking = false) => {
    let result = { gaze: 0, speech: 0 };
    for (let i=0;i<n;i++)result=next(1/60,1.5,1,true,speaking,engaged);
    return result;
  };
  expect(tick(180,true,true)).toMatchObject({gaze:expect.closeTo(1,4),speech:expect.closeTo(1,4),attending:true});
  expect(tick(24,false).gaze).toBeGreaterThan(.98);
  expect(tick(125,false).gaze).toBeLessThan(.02);
});

it("does not turn toward unengaged footsteps from behind", () => {
  const next = createLandlordAttention();
  for(let i=0;i<80;i++)expect(next(1/60,.7,-.42,true,false,false).gaze).toBe(0);
});
