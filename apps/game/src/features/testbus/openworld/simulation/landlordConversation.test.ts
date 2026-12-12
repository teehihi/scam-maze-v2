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
