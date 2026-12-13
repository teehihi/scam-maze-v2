// Recorded voice of Mission 02 "THE RIDE": the street driver, Minh's ride briefing, and Cô Ba's
// phone confirmation, plus the V4 interview, fish delivery and return to 462/14.
//
// Every spoken line of the mission carries a stable voice ID in its scenario data
// (`openingVoiceId`, `voiceId`, `labelVoiceId`, `ConversationLine.voiceId`). This module is the one
// place that turns such an ID into a clip URL, so the street dialogue, the phone and a subtitle
// player all agree on where a line lives.
//
// Layout: `<MISSION02_VOICE_BASE>/<locale>/lines/<stem>.mp3`, the same `<locale>/lines` shape as
// Mission 01. A line without a clip resolves to `null` and the caller shows subtitles only: a
// missing recording never blocks the scene and never falls back to another line's audio.
import type { GameLocale } from "@scammaze/shared-types";
import { MISSION02_VOICE_BASE } from "../../../config/assetPaths";
import { casualRiceReply } from "../../../game/narrative/chapter1/riceMeal";
import { mission03V6Voice } from "./mission03V6Voice.generated";

export function mission03VoiceSeconds(voiceId: string | null | undefined, locale: GameLocale): number | null {
  if (!voiceId || !Object.hasOwn(mission03V6Voice, voiceId)) return null;
  return mission03V6Voice[voiceId][locale] ?? null;
}

/**
 * Voice ID → recording stem. Adding a line here is what makes it playable; an ID that is authored
 * in the scenario data but missing here stays a subtitle (see `MISSION02_VOICE_STEMS` coverage in
 * `mission02Voice.test.ts`).
 */
export const MISSION02_VOICE_STEMS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.keys(mission03V6Voice).filter((id) =>
    mission03V6Voice[id].en !== undefined && mission03V6Voice[id].vi !== undefined).map((id) => [id, id])),

  // Ambient dining: answer only, cut from the actor's existing S06 take.
  [casualRiceReply.id]: casualRiceReply.id,

  // --- Street driver at the Bus 06 stop -------------------------------------------------------
  "m02.driver.ambient": "driver.ambient.0",
  "m02.driver.opening": "driver.opening.0",
  "m02.driver.driver_ask_app": "driver.ask_app.0",
  "m02.driver.driver_ask_plate": "driver.ask_plate.0",
  "m02.driver.driver_wait_bus": "driver.wait_bus.0",

  // --- Minh: the ride briefing before the mission, and the walk-away line ---------------------
  "m02.minh.setup": "minh.setup.0",
  "m02.minh.minh_m02_route": "minh.m02_route.0",
  "m02.minh.minh_m02_coba": "minh.m02_coba.0",
  "m02.minh.minh_leave": "minh.leave.0",

  // --- New Minh street dialogue. Each recording has its own stable dialogue-node ID. ------------
  "m02.minh.proximity.first": "minh_01",
  "m02.minh.interview.reminder": "minh_02",
  "m02.minh.thesis.flow": "minh_03",
  "m02.minh.email.warning": "minh_04",
  "m02.minh.thesis.encouragement": "minh_05",
  "m02.minh.after-call": "minh_06",
  "m02.minh.account.status": "minh_07",
  "m02.minh.backup.reminder": "minh_08",
  "m02.minh.route.follow-up": "minh_09",
  "m02.minh.receipt.follow-up": "minh_10",
  "m02.minh.thesis.check-in": "minh_11",
  "m02.minh.email.follow-up": "minh_12",
  "m02.minh.proximity.repeat": "minh_13",
  "m02.minh.account.breach": "minh_14",
  "m02.minh.account.containment": "minh_15",
  "m02.minh.backup.reassurance": "minh_16",
  "m02.minh.training-office": "minh_17",
  "m02.minh.account.after-call": "minh_18",
  "m02.minh.conversation.goodbye": "minh_19",
  "m02.minh.interview.completed": "minh_20",
  "m02.minh.street.casual": "minh_21",
  "m02.minh.interview.recovery": "minh_22",

  // --- Cô Ba: the phone confirmation of the appointment --------------------------------------
  "m02.coba.confirm.0": "coba.confirm.0",
  "m02.coba.confirm.1": "coba.confirm.1",
  // --- Cô Ba: recordings that match the current market dialogue -----------------------------
  "m02.coba.waiting.ledger": "coba.waiting.ledger.0",
  "m02.coba.canceled.opening": "coba.canceled.opening.0",
  "m02.coba.canceled.thanks": "coba.canceled.thanks.0",
};

/**
 * Alex's spoken lines in the Mission 02 conversations (the reply he picks on the street, and the same
 * question in the phone transcript of the interview), with the file each recording will use. These are
 * placeholders: authored and subtitled, not recorded yet, so they resolve to no clip and stay silent.
 * When both language files of a line exist in `public/audio/mission02/<locale>/lines/`, move the
 * entry into `MISSION02_VOICE_STEMS` (a test fails while a delivered file is still listed here).
 * Alex's own phone line `m02.coba.confirm.0` is already recorded and lives in the map above.
 */
export const MISSION02_VOICE_PLACEHOLDERS: Readonly<Record<string, string>> = {
  // --- Minh, the evening before (Alex's three replies) --------------------------------------
  "m02.minh.minh_m02_route.alex": "alex.minh.m02_route.0",
  "m02.minh.minh_m02_coba.alex": "alex.minh.m02_coba.0",
  "m02.minh.minh_leave.alex": "alex.minh.leave.0",
  // --- The street driver at the Bus 06 stop ---------------------------------------------------
  "m02.driver.driver_ask_app.alex": "alex.driver.ask_app.0",
  "m02.driver.driver_ask_plate.alex": "alex.driver.ask_plate.0",
  "m02.driver.driver_wait_bus.alex": "alex.driver.wait_bus.0",
  // --- Cô Ba at the market office, before the interview ----------------------------------------
  "m02.coba.waiting.notes.alex": "alex.coba.waiting.notes.0",
  "m02.coba.waiting.leave.alex": "alex.coba.waiting.leave.0",
  "m02.coba.waiting.ledger.alex": "alex.coba.waiting.ledger.0",
  // --- The interview (street reply and phone transcript share the recording) ----------------
  "m02.coba.interview.transfer_check.alex": "alex.coba.interview.transfer_check.0",
  "m02.coba.interview.process.alex": "alex.coba.interview.process.0",
  "m02.coba.interview.exception.alex": "alex.coba.interview.exception.0",
  // --- Late arrival ----------------------------------------------------------------------------
  "m02.coba.late.reschedule.alex": "alex.coba.late.reschedule.0",
  "m02.coba.late.thanks.alex": "alex.coba.late.thanks.0",
  "m02.coba.late.leave.alex": "alex.coba.late.leave.0",
  // --- The rescheduled interview -------------------------------------------------------------
  "m02.coba.rescheduled.start.alex": "alex.coba.rescheduled.start.0",
  // --- After the interview -------------------------------------------------------------------
  "m02.coba.after.thanks.alex": "alex.coba.after.thanks.0",
  "m02.coba.after.recap.alex": "alex.coba.after.recap.0",
  "m02.coba.after.leave.alex": "alex.coba.after.leave.0",
};

// These five Super Cub lines were recorded in Vietnamese only. English keeps subtitles.
export const MISSION02_VI_ONLY_VOICE_STEMS: Readonly<Record<string, string>> = {
  "m02.driver.ask_fare": "driver.ask_fare.0",
  "m02.driver.board": "driver.board.0",
  "m02.driver.stop": "driver.stop.0",
  "m02.driver.walk": "driver.walk.0",
  "m02.driver.pay_extra": "driver.pay_extra.0",
};

// Rounded up from the delivered MP3s. Keep timed street transitions from cutting off the voice.
const SUPER_CUB_VI_SECONDS: Readonly<Record<string, number>> = {
  "m02.driver.ambient": 8.05,
  "m02.driver.opening": 14.29,
  "m02.driver.driver_ask_app": 14.84,
  "m02.driver.driver_ask_plate": 14.45,
  "m02.driver.driver_wait_bus": 11.55,
  "m02.driver.ask_fare": 9.72,
  "m02.driver.board": 6.54,
  "m02.driver.stop": 12.05,
  "m02.driver.walk": 12.13,
  "m02.driver.pay_extra": 10.77,
};

export function superCubVoiceHoldSeconds(voiceId: string | null | undefined, locale: GameLocale, fallback: number): number {
  const duration = locale === "vi" && voiceId ? SUPER_CUB_VI_SECONDS[voiceId] : undefined;
  return duration === undefined ? fallback : Math.max(fallback, duration + 0.45);
}

/** The file a line's recording uses (recorded or placeholder), or null for an unknown voice ID. */
export function mission02VoiceStem(voiceId: string): string | null {
  // Known V6 screenplay IDs keep their stem even when both locales are missing.
  if (Object.hasOwn(mission03V6Voice, voiceId)) return voiceId;
  if (Object.hasOwn(MISSION02_VOICE_STEMS, voiceId)) return MISSION02_VOICE_STEMS[voiceId];
  if (Object.hasOwn(MISSION02_VI_ONLY_VOICE_STEMS, voiceId)) return MISSION02_VI_ONLY_VOICE_STEMS[voiceId];
  if (Object.hasOwn(MISSION02_VOICE_PLACEHOLDERS, voiceId)) return MISSION02_VOICE_PLACEHOLDERS[voiceId];
  return null;
}

/** Locales that have their own recording. Only `en` may stand in for another locale, and only on request. */
const RECORDED_LOCALES: readonly GameLocale[] = ["en", "vi"];

/**
 * The clip of one Mission 02 voice line, or null when this line has no recording.
 *
 * `englishFallback` is the player's own setting: with it on, a Vietnamese line that has no clip
 * plays the English recording instead of going silent. The text on screen always stays in the
 * language of the game.
 */
export function mission02VoiceUrl(
  voiceId: string | null | undefined,
  locale: GameLocale,
  englishFallback = false,
): string | null {
  if (!voiceId) return null;
  if (Object.hasOwn(mission03V6Voice, voiceId)) {
    const recording = mission03V6Voice[voiceId];
    const chosen = recording[locale] !== undefined ? locale : englishFallback && recording.en !== undefined ? "en" : null;
    return chosen ? `${MISSION02_VOICE_BASE}/${chosen}/lines/${voiceId}.mp3` : null;
  }
  if (Object.hasOwn(MISSION02_VI_ONLY_VOICE_STEMS, voiceId)) {
    return locale === "vi" ? `${MISSION02_VOICE_BASE}/vi/lines/${MISSION02_VI_ONLY_VOICE_STEMS[voiceId]}.mp3` : null;
  }
  if (!Object.hasOwn(MISSION02_VOICE_STEMS, voiceId)) return null;
  const stem = MISSION02_VOICE_STEMS[voiceId];
  const recorded: GameLocale = RECORDED_LOCALES.includes(locale) ? locale : "en";
  const chosen = recorded === locale || englishFallback ? recorded : null;
  if (chosen === null) return null;
  return `${MISSION02_VOICE_BASE}/${chosen}/lines/${stem}.mp3`;
}

/** True when the voice ID is one this module can play. */
export function hasMission02Voice(voiceId: string | null | undefined): boolean {
  if (!voiceId) return false;
  if (Object.hasOwn(mission03V6Voice, voiceId)) return Object.keys(mission03V6Voice[voiceId]).length > 0;
  return Object.hasOwn(MISSION02_VOICE_STEMS, voiceId) || Object.hasOwn(MISSION02_VI_ONLY_VOICE_STEMS, voiceId);
}
