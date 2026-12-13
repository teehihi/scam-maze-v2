import { describe, expect, it } from "vitest";
import { createLandlordBodyActing, sampleLandlordHandAccent } from "./landlordConversation";

describe("Tuấn conversation staging", () => {
  it("uses specific one-shot beats and never repeats for time or unknown lines", () => {
    expect(sampleLandlordHandAccent("m03.s03.landlord.01", .4)).toBeCloseTo(.28);
    expect(sampleLandlordHandAccent("m03.s03.landlord.01", 1.4)).toBe(0);
    expect(sampleLandlordHandAccent("m03.s03.landlord.03", .4)).toBe(0);
    expect(sampleLandlordHandAccent("m03.s03.landlord.03", 2)).toBeGreaterThan(.75);
    expect(sampleLandlordHandAccent("m03.s03.alex.01", .4)).toBe(0);
  });
  it("settles into different speaking/listening silhouettes and lets the arm settle", () => {
    const stage = createLandlordBodyActing();
    for(let i=0;i<40;i++)stage(.025,true,true,"m03.s03.landlord.02",.7);
    const speaking=stage(.025,true,true,"m03.s03.landlord.02",.7);
    expect(speaking.stance).toBeGreaterThan(.58);
    expect(speaking.arm).toBeGreaterThan(.76);
    for(let i=0;i<40;i++)stage(.025,true,false);
    const listening=stage(.025,true,false);
    expect(listening.stance).toBeLessThan(-.94);
    expect(listening.arm).toBeLessThan(.001);
  });
});

describe("Tuấn • surprise at the storeroom", () => {
  it("holds his previous orientation while listening, then squares up once, independently of the jaw", () => {
    for (const language of ["", "en:"]) {
      const stage = createLandlordBodyActing();
      const prefix = language + "m03.s10.landlord.";
      const dt = 1/60;
      for (let frame = 0; frame < 100; ++frame) stage(dt, true, true, prefix+"02",frame*dt);
      for (let frame = 0; frame < 240; ++frame) stage(dt, true, false);
      expect(stage(dt, true, false).workBias).toBeGreaterThan(.99);
      const turn = Array.from({length:132},(_,frame)=>stage(dt,true,true,prefix+"03",frame*dt));
      expect(turn[28].workBias).toBeGreaterThan(.99);
      expect(turn.every((p,i)=>!i || p.workBias <= turn[i-1].workBias+.000001)).toBe(true);
      expect(turn.every(p=>p.arm===0)).toBe(true);
      expect(turn.at(-1)!.workBias).toBeLessThan(.001);
      expect(stage(dt,true,false).workBias).toBeLessThan(.001);
    }
  });
  it("lets the work pose go on the safe branch, an interruption or another scene",()=>{
    const prefix="m03.s10.landlord.";
    for (const next of [prefix+"11","m03.s03.landlord.01",undefined]) {
      const stage = createLandlordBodyActing();
      for(let i=0;i<60;++i) stage(1/60,true,true,prefix+"01",i/60);
      for(let i=0;i<120;++i) stage(1/60,!!next,!!next,next,i/60);
      expect(stage(0,!!next,!!next,next,2).workBias).toBeLessThan(.001);
    }
    expect(sampleLandlordHandAccent(prefix+"06",4.18)).toBeCloseTo(.44);
    expect(sampleLandlordHandAccent("en:"+prefix+"06",2.90)).toBeCloseTo(.44);
    expect(sampleLandlordHandAccent(prefix+"06",2.90)).toBe(0);
    expect(sampleLandlordHandAccent("constructor",.3)).toBe(0);
  });
});
