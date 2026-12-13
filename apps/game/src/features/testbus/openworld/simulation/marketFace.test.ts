// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { mission02VoiceUrl, mission03VoiceSeconds } from "../../../chapter1/voice/mission02Voice";
import { mission03V6Lines } from "../../../../game/narrative/chapter1/mission03V6Lines";
import { marketTake, fishMarketReaction } from "./marketFace";
import { marketTracks } from "./marketTracks.generated";
import { createSpeechPose, sampleSpeechPose } from "./visemeSampler";

it("addresses the exact actor and recording, not the shared interview dialogue owner", () => {
  const id = "m02.s02.delivery.01";
  const clock = {time:1,clipUrl:mission02VoiceUrl(id,"vi")!};
  expect(marketTake("delivery",id,clock)).toBe(marketTracks["vi:"+id]);
  expect(marketTake("coba",id,clock)).toBeUndefined();
  expect(marketTake("fish_vendor",id,clock)).toBeUndefined();
  expect(marketTake("delivery",id,null)).toBeUndefined();
  expect(marketTake("delivery",id,{...clock,clipUrl:"an-unrelated-recording"})).toBeUndefined();
  expect(marketTake("delivery",id,{...clock,clipUrl:mission02VoiceUrl(id,"en")!})).toBe(marketTracks["en:"+id]);
});

it("keeps each market track fingerprinted to the actual take, with silence before and after", () => {
  const ids = Object.keys(mission03V6Lines).filter(id=>/^m02\.s0[012]\.(?:fish_vendor|delivery|coba)\./.test(id));
  expect(Object.keys(marketTracks)).toHaveLength(2*ids.length);
  const pose = createSpeechPose();
  for (const id of ids) for (const locale of ["vi","en"] as const) {
    const url = mission02VoiceUrl(id,locale)!;
    const take = marketTracks[locale+":"+id];
    expect(take.sha256).toBe(createHash("sha256").update(readFileSync("public"+url)).digest("hex"));
    expect(take.durationMs/1000).toBeCloseTo(mission03VoiceSeconds(id,locale)!,2);
    expect(take.keys.every(([at],i)=>!i || at>take.keys[i-1][0])).toBe(true);
    expect(take.keys.some(([at])=>sampleSpeechPose(take,at/1000,pose).jawOpen>.2)).toBe(true);
    expect(sampleSpeechPose(take,0,pose)).toEqual(createSpeechPose());
    expect(sampleSpeechPose(take,take.durationMs/1000+.01,pose)).toEqual(createSpeechPose());
  }
});

it("lets listeners react to an S02 line without borrowing the current speaker's lips", () => {
  const id = "m02.s02.fish_vendor.02";
  const clock = {time:1,clipUrl:mission02VoiceUrl(id,"vi")!};
  expect(marketTake("fish_vendor",id,clock)).toBeDefined();
  expect(marketTake("coba",id,clock)).toBeUndefined();
  expect(marketTake("delivery",id,clock)).toBeUndefined();
  expect(fishMarketReaction("coba",id)!.brow).toBeGreaterThan(0);
  expect(fishMarketReaction("fish_vendor",id)!.brow).toBeLessThan(0);
  expect(fishMarketReaction("fish_vendor","m02.s02.alex.01")!.smile).toBeGreaterThan(.5);
  expect(fishMarketReaction("driver",id)).toBeUndefined();
  expect(fishMarketReaction("coba","m02.s00.coba.01")).toBeUndefined();
});
