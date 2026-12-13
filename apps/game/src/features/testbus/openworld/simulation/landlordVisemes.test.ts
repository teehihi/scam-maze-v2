// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mission03V6Lines } from "../../../../game/narrative/chapter1/mission03V6Lines";
import { mission02VoiceUrl, mission03VoiceSeconds } from "../../../chapter1/voice/mission02Voice";
import { landlordTracks } from "./landlordTracks.generated";
import { createLandlordViseme, landlordTrackId, sampleLandlordViseme } from "./landlordVisemes";

const vi = "m03.s03.landlord.01";
const sample = (id: string | undefined, s?: number) => sampleLandlordViseme(id, s, createLandlordViseme());

describe("Tuấn recording-driven speech", () => {
  it("pins every authored line to its transcript, localized audio and actual duration", () => {
    const lines = Object.entries(mission03V6Lines).filter(([id]) => /^m03\.s(03|10)\.landlord\./.test(id));
    expect(lines.filter(([id]) => id.startsWith("m03.s03."))).toHaveLength(6);
    expect(lines.filter(([id]) => id.startsWith("m03.s10."))).toHaveLength(13);
    expect(Object.keys(landlordTracks).length).toBe(2 * lines.length);
    for (const [id, text] of lines) {
      for (const locale of ["vi", "en"] as const) {
        const url = mission02VoiceUrl(id, locale)!;
        const track = landlordTracks[landlordTrackId(id, url)!];
        const hash = createHash("sha256").update(readFileSync("public" + url)).update(text[locale]).digest("hex");
        expect(track.sha256, url + ": review audio anchors and re-bake").toBe(hash);
        expect(track.durationMs / 1000).toBeCloseTo(mission03VoiceSeconds(id, locale)!, 3);
        expect(track.keys[0][1]).toBe("-");
        expect(track.keys.at(-1)![1]).toBe("-");
        let prior = 0;
        for (const [ms] of track.keys) {
          expect(ms).toBeGreaterThan(prior);
          expect(ms).toBeLessThan(track.durationMs);
          prior = ms;
        }
      }
    }
  });

  it("rests over actual pauses and after an interruption, with no stale channels", () => {
    const out = createLandlordViseme();
    sampleLandlordViseme(vi, .255, out);
    expect(out.jawOpen).toBeGreaterThan(.3);
    expect(sampleLandlordViseme(vi, 1.12, out)).toBe(out);
    expect(out).toEqual(createLandlordViseme());
    for (const t of [undefined, 0, -1, 2.36, NaN, Infinity]) {
      sampleLandlordViseme(vi, 1.385, out);
      expect(out.mouthClose).toBe(1);
      expect(sampleLandlordViseme(vi, t, out)).toEqual(createLandlordViseme());
    }
    expect(sample("m03.s03.landlord.02", 2)).toEqual(createLandlordViseme());
    expect(sample(undefined, .255)).toEqual(createLandlordViseme());
    expect(sample("constructor", .255)).toEqual(createLandlordViseme());
  });

  it("distinguishes closures, labiodentals, spread, rounded and unrounded vowels", () => {
    expect(sample(vi, 1.385)).toMatchObject({ jawOpen: 0, mouthClose: 1 });
    expect(sample(vi, 1.581).upperLipRaise).toBeGreaterThan(.4);
    expect(sample(vi, 1.835).jawOpen).toBeGreaterThan(sample(vi, 1.539).jawOpen);
    expect(sample(vi, 1.539).mouthStretch).toBeGreaterThan(.5);
    const track = "m03.s03.landlord.06";
    expect(sample(track, .355).mouthPucker).toBe(0); // Ừ
    expect(sample(track, .965).mouthPucker).toBeGreaterThan(.4); // thôi
  });

  it("uses the played take, never a same-key subtitle or another speaker", () => {
    expect(landlordTrackId(vi, mission02VoiceUrl(vi, "en")!)).toBe("en:" + vi);
    expect(landlordTrackId(vi, mission02VoiceUrl(vi, "vi")!)).toBe(vi);
    expect(landlordTrackId(vi, mission02VoiceUrl("m03.s03.landlord.02", "vi")!)).toBeUndefined();
    expect(landlordTrackId("m03.s03.alex.01", mission02VoiceUrl(vi, "vi")!)).toBeUndefined();
    expect(landlordTrackId(vi)).toBeUndefined();
    expect(sample(vi, 1.385)).not.toEqual(sample("en:" + vi, 1.385));
  });

  it("samples the same shape after a seek, skipped frames, or a different frame rate", () => {
    const out = createLandlordViseme();
    for (const fps of [15, 24, 60, 120]) {
      for (let frame = 0; frame < fps * 2; ++frame) {
        sampleLandlordViseme(vi, frame / fps, out);
        expect(Object.values(out).every(n => n >= 0 && n <= 1)).toBe(true);
      }
      expect(sampleLandlordViseme(vi, .654, out)).toEqual(sample(vi, .654));
    }
  });
});

describe("V6 Scene 10 • original homecoming recordings", () => {
  it("recognizes the opening and all three separated paid-reaction phrases, not an afternoon track", () => {
    const opening = "m03.s10.landlord.01";
    const shock = "m03.s10.landlord.03";
    const rest = createLandlordViseme();
    expect(sample(opening, .225).mouthPucker).toBeGreaterThan(.6); // Ủa
    expect(sample(opening, .56)).toEqual(rest);
    expect(sample(opening, 1.590).mouthClose).toBe(1); // em
    expect(sample(shock, .255).jawOpen).toBeGreaterThan(.7); // Hả?
    expect(sample(shock, .51)).toEqual(rest);
    expect(sample(shock, .865).mouthStretch).toBeGreaterThan(.65); // gì?
    expect(sample(shock, 1.17)).toEqual(rest);
    expect(sample(shock, 1.545).jawOpen).toBeGreaterThan(.7); // Hai
    expect(sample(shock, 1.93).mouthPucker).toBeGreaterThan(.5); // triệu
    const en = landlordTrackId(shock, mission02VoiceUrl(shock,"en")!);
    expect(sample(en, .865)).toEqual(rest);
    expect(sample(en, 1.225).mouthPucker).toBeGreaterThan(.7); // Two
    expect(sample(en, 1.575).mouthClose).toBe(1); // million
    expect(landlordTrackId(shock, mission02VoiceUrl("m03.s03.landlord.03","vi")!)).toBeUndefined();
    expect(landlordTrackId(shock, mission02VoiceUrl("m03.s10.alex.03","vi")!)).toBeUndefined();
    expect(landlordTrackId("m03.s11.landlord.01")).toBeUndefined();
  });

  it("rests in the direction and offer pauses and resets immediately on unsupported playback", () => {
    for (const [id, gap] of [
      ["m03.s10.landlord.06", 3.49], ["en:m03.s10.landlord.06", 2.26],
      ["m03.s10.landlord.12", 1.8], ["en:m03.s10.landlord.12", 3.46],
    ] as const) {
      const out = createLandlordViseme();
      sampleLandlordViseme(id, gap + .51, out);
      expect(out.jawOpen).toBeGreaterThan(0);
      expect(sampleLandlordViseme(id, gap, out)).toEqual(createLandlordViseme());
      sampleLandlordViseme(id, gap + .51, out);
      expect(sampleLandlordViseme(id, undefined, out)).toEqual(createLandlordViseme());
    }
  });
});
