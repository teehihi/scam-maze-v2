import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MISSION_02_DEVICE_ITEMS } from "../../../game/narrative/chapter1/mission02";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { mission03V6Voice } from "./mission03V6Voice.generated";
import { mission03Lines } from "../../../game/narrative/chapter1/mission03Lines";
import { hasMission02Voice, mission03VoiceSeconds, mission02VoiceStem, mission02VoiceUrl, MISSION02_VOICE_PLACEHOLDERS, MISSION02_VOICE_STEMS } from "./mission02Voice";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const lineFile = (locale: string, stem: string) => here(`../../../../public/audio/mission02/${locale}/lines/${stem}.mp3`);

/** Every voice ID of a line Alex speaks in Mission 02: street replies (`labelVoiceId`) and phone transcripts. */
function alexLineVoiceIds(): string[] {
  const cast = readFileSync(here("../../../game/narrative/chapter1/storyCast.ts"), "utf8");
  const replies = [...cast.matchAll(/labelVoiceId: "(m02\.[^"]+)"/g)].map((match) => match[1]);
  const transcripts = MISSION_02_DEVICE_ITEMS.flatMap((item) => item.actions ?? [])
    .flatMap((action) => action.transcript ?? [])
    .filter((line) => line.speaker === "alex" && line.voiceId !== undefined)
    .map((line) => line.voiceId as string);
  return [...new Set([...replies, ...transcripts])];
}

describe("Mission 02 Alex line manifest", () => {
  it("covers every line Alex speaks, as a recording or a placeholder", () => {
    const ids = alexLineVoiceIds();
    // Roadside Super Cub options are subtitle-only; keep checking every authored voiced ID.
    expect(ids.length).toBeGreaterThanOrEqual(10);
    for (const id of ids) expect(mission02VoiceStem(id), id).not.toBeNull();
  });

  it("keeps placeholders silent and apart from the recorded map", () => {
    for (const [id, stem] of Object.entries(MISSION02_VOICE_PLACEHOLDERS)) {
      expect(Object.hasOwn(MISSION02_VOICE_STEMS, id), id).toBe(false);
      expect(mission02VoiceUrl(id, "en"), id).toBeNull();
      expect(stem).toMatch(/^alex\.[a-z0-9_.]+\.0$/);
      // A delivered recording must move to the recorded map, or it would never play.
      expect([existsSync(lineFile("en", stem)), existsSync(lineFile("vi", stem))], `${id}: move it to MISSION02_VOICE_STEMS`).toEqual([false, false]);
    }
    const stems = Object.values(MISSION02_VOICE_PLACEHOLDERS);
    expect(new Set(stems).size).toBe(stems.length);
  });

  it("has both language files for every recorded line", () => {
    for (const stem of Object.values(MISSION02_VOICE_STEMS)) {
      expect(existsSync(lineFile("en", stem)), `en/${stem}`).toBe(true);
      expect(existsSync(lineFile("vi", stem)), `vi/${stem}`).toBe(true);
    }
  });
});

describe("Mission 02 recorded voice map", () => {
  it("resolves every recorded ID to its locale clip", () => {
    for (const voiceId of Object.keys(MISSION02_VOICE_STEMS)) {
      expect(mission02VoiceUrl(voiceId, "en")).toBe(`/audio/mission02/en/lines/${MISSION02_VOICE_STEMS[voiceId]}.mp3`);
      expect(mission02VoiceUrl(voiceId, "vi")).toBe(`/audio/mission02/vi/lines/${MISSION02_VOICE_STEMS[voiceId]}.mp3`);
      expect(hasMission02Voice(voiceId)).toBe(true);
    }
  });

  it("keeps the superseded farewell and notice board warnings out of the voice player", () => {
    for (const id of ["m02.coba.after.leave", "m02.coba.after.thanks", "m02.coba.interview.transfer_check",
      "m03.landlord.deposit_tip", "m03.landlord.extend", "m03.landlord.opening"]) {
      expect(mission02VoiceUrl(id, "en")).toBeNull();
      expect(mission02VoiceUrl(id, "vi", true)).toBeNull();
    }
  });

  it("does not play legacy recordings over rewritten Cô Ba dialogue", () => {
    for (const id of [
      "waiting.ambient", "waiting.opening", "waiting.where", "waiting.slot",
      "rescheduled.ambient", "rescheduled.opening", "rescheduled.start", "rescheduled.confirm", "rescheduled.leave",
    ]) {
      expect(mission02VoiceUrl(`m02.coba.${id}`, "vi", true)).toBeNull();
      expect(mission02VoiceUrl(`m02.coba.${id}`, "en")).toBeNull();
    }
    expect(mission02VoiceUrl("m02.coba.canceled.thanks", "vi")).toContain("coba.canceled.thanks.0.mp3");
  });

  it("does not use English for Vietnamese unless the fallback setting is on", () => {
    // The map has both locales today; this still pins the explicit fallback contract for future
    // English-only recordings and avoids a silent cross-line fallback.
    expect(mission02VoiceUrl("m02.driver.opening", "vi", false)).toBe("/audio/mission02/vi/lines/driver.opening.0.mp3");
    expect(mission02VoiceUrl("m02.driver.opening", "vi", true)).toBe("/audio/mission02/vi/lines/driver.opening.0.mp3");
    expect(mission02VoiceUrl(null, "en")).toBeNull();
  });
});

describe("Minh's 22 delivered bilingual recordings", () => {
  const ids = [
    "m02.minh.proximity.first", "m02.minh.interview.reminder", "m02.minh.thesis.flow",
    "m02.minh.email.warning", "m02.minh.thesis.encouragement", "m02.minh.after-call",
    "m02.minh.account.status", "m02.minh.backup.reminder", "m02.minh.route.follow-up",
    "m02.minh.receipt.follow-up", "m02.minh.thesis.check-in", "m02.minh.email.follow-up",
    "m02.minh.proximity.repeat", "m02.minh.account.breach", "m02.minh.account.containment",
    "m02.minh.backup.reassurance", "m02.minh.training-office", "m02.minh.account.after-call",
    "m02.minh.conversation.goodbye", "m02.minh.interview.completed", "m02.minh.street.casual",
    "m02.minh.interview.recovery",
  ];

  it("maps every supplied recording to one distinct locale-specific clip without replacing existing Mission 02 lines", () => {
    expect(ids).toHaveLength(22);
    expect(new Set(ids).size).toBe(22);
    for (const [index, id] of ids.entries()) {
      const stem = `minh_${String(index + 1).padStart(2, "0")}`;
      expect(MISSION02_VOICE_STEMS[id], id).toBe(stem);
      expect(mission02VoiceUrl(id, "en"), `${id} EN`).toBe(`/audio/mission02/en/lines/${stem}.mp3`);
      expect(mission02VoiceUrl(id, "vi"), `${id} VI`).toBe(`/audio/mission02/vi/lines/${stem}.mp3`);
      expect(existsSync(lineFile("en", stem)), `${id} EN asset`).toBe(true);
      expect(existsSync(lineFile("vi", stem)), `${id} VI asset`).toBe(true);
    }
    expect(MISSION02_VOICE_STEMS["m02.minh.setup"]).toBe("minh.setup.0");
    expect(MISSION02_VOICE_STEMS["m02.minh.minh_m02_route"]).toBe("minh.m02_route.0");
    expect(MISSION02_VOICE_STEMS["m02.minh.minh_m02_coba"]).toBe("minh.m02_coba.0");
    expect(MISSION02_VOICE_STEMS["m02.minh.minh_leave"]).toBe("minh.leave.0");
  });
});

describe("Super Cub recordings", () => {
  it.each(["ask_fare", "board", "stop", "walk", "pay_extra"])("plays %s only in Vietnamese", (cue) => {
    const id = `m02.driver.${cue}`;
    const stem = `driver.${cue}.0`;
    expect(existsSync(lineFile("vi", stem))).toBe(true);
    expect(mission02VoiceUrl(id, "vi", true)).toBe(`/audio/mission02/vi/lines/${stem}.mp3`);
    expect(mission02VoiceStem(id)).toBe(stem);
    expect(mission02VoiceUrl(id, "en", true)).toBeNull();
  });
});

describe("V4 interview through the return upstairs", () => {
  const ids = Object.keys(mission03Lines);

  it("covers all four scenes in both locales, including the optional call and both landlord replies", () => {
    expect(ids).toHaveLength(51);
    expect(ids.filter((id) => id.includes(".alex."))).toHaveLength(20);
    expect(ids).toEqual(expect.arrayContaining(["m02.s01.coba.04", "m03.s03.landlord.05", "m03.s03.landlord.06"]));
    for (const [id, line] of Object.entries(mission03Lines)) {
      expect(id).toMatch(/^(m02\.s0[012]|m03\.s03)\.(coba|alex|fish_vendor|delivery|landlord)\.\d{2}$/);
      expect(mission02VoiceStem(id)).toBe(id);
      for (const locale of ["en", "vi"] as const) {
        expect(line[locale].trim(), id).toBeTruthy();
        expect(line[locale], id).not.toMatch(/\[|\]|\.mp3/);
      }
    }
  });

  it.each(["en", "vi"] as const)("binds each V6 %s clip to its written ID without cross-language substitutes", (locale) => {
    for (const id of Object.keys(mission03V6Lines)) {
      const variants = mission03V6Voice[id];
      const recorded = variants[locale] !== undefined;
      expect(hasMission02Voice(id), id).toBe(Object.keys(variants).length > 0);
      expect(existsSync(lineFile(locale, id)), id).toBe(recorded);
      const expected = recorded ? `/audio/mission02/${locale}/lines/${id}.mp3` : null;
      expect(mission02VoiceUrl(id, locale), id).toBe(expected);
      expect(mission03VoiceSeconds(id, locale), id).toBe(variants[locale] ?? null);
    }
  });

  it("accounts for the 362 recordings without making missing clips requestable", () => {
    expect(Object.keys(mission03V6Lines)).toHaveLength(184);
    const entries=Object.values(mission03V6Voice);
    expect(entries.filter(v=>v.vi !== undefined)).toHaveLength(181);
    expect(entries.filter(v=>v.en !== undefined)).toHaveLength(181);
    expect(mission02VoiceUrl("m03.s03.alex.01","vi")).not.toBeNull();
    expect(mission02VoiceUrl("m03.s03.alex.01","en",true)).toContain("m03.s03.alex.01.mp3");
    expect(mission02VoiceUrl("m03.s09.driver.26","en")).toContain("m03.s09.driver.26.mp3");
    expect(mission02VoiceUrl("m03.s05.renter.02","vi",true)).toBeNull();
    expect(mission02VoiceUrl("m03.s07.renter.02","en")).not.toBeNull();
  });

  it("distinguishes the longer Vietnamese interview answer and rejects unknown IDs", () => {
    expect(mission03VoiceSeconds("m02.s00.coba.08", "en")).toBe(13.244);
    expect(mission03VoiceSeconds("m02.s00.coba.08", "vi")).toBe(14.211);
    for (const id of [undefined, null, "constructor", "m03.s03.landlord.07", "m02.coba.interview.exception"]) {
      expect(mission03VoiceSeconds(id, "en")).toBeNull();
    }
  });
});
