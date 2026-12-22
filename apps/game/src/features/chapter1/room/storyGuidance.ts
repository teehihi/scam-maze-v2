import { MISSION_02_CONFIG as times, MISSION_03_HOME } from "../../../game/narrative/chapter1/mission02";
import { STORY_NPC_MAP } from "../../../game/narrative/chapter1/storyCast";
import type { ChapterState, ScenarioDefinition } from "../../../game/narrative/types";
import type { ChapterStore } from "../../../game/narrative/store";
import { elapsedMinutes } from "../../../game/narrative/world";
import type { SaigonRadarData } from "../hud/SaigonMinimap";

export type ChapterStop = "room" | "market" | "courtyard";
export type ChapterPin = NonNullable<SaigonRadarData["questPin"]>;
export type JournalEntry = "evening" | "tomorrow" | "appointment" | "busy" | "visit" | "rebooked" | "courtyard" | "upstairs" | "rest";

// On the landing, clear of Room 6.07's door swing. The controller owns climbing and crossing.
export const ROOM_607_LANDING = { x: 23.2, y: 3.2, z: -14.2 } as const;
const NEAR_STALL = 7;

export function chapterPoint(stop: ChapterStop, radar: SaigonRadarData | null) {
  if (stop === "room") return ROOM_607_LANDING;
  const actor = stop === "market" ? STORY_NPC_MAP.interviewee_q5 : STORY_NPC_MAP.landlord_q10;
  return radar?.npcBlips?.find((blip) => blip.id === actor.id) ?? actor.worldAnchor;
}

function atStall(radar: SaigonRadarData | null): boolean {
  if (!radar || radar.dogThreat || radar.travelMode === "vehicle") return false;
  const point = chapterPoint("market", radar);
  return !!point && Math.hypot(radar.position.x - point.x, radar.position.z - point.z) <= NEAR_STALL;
}

export interface StoryGuidance {
  entry: JournalEntry;
  stop: ChapterStop;
}

/** Rebuild the journal from the current story, including after Continue. A pin is never an arrival. */
export function storyGuidance(state: ChapterState, now: number, radar: SaigonRadarData | null): StoryGuidance | null {
  const ride = state.world.missions["m02.the-ride"];
  if (!ride || state.status !== "playing") return null;
  const flags = state.persistent;
  if (flags.interviewCompleted) {
    if (state.world.missions[MISSION_03_HOME.id]?.status !== "open") return null;
    if (state.story?.phase === "home" && !flags.tuanSpoken) return { entry: "courtyard", stop: "courtyard" };
    if (state.story?.phase === "upstairs" && flags.tuanSpoken) return { entry: "upstairs", stop: "room" };
    return null;
  }
  if (flags.interviewStarted || flags.interviewCanceled || flags.interviewMissed || ride.status === "failed") return null;
  if (now < times.prepareFromMinute) {
    return { entry: atStall(radar) ? "tomorrow" : "evening", stop: "room" };
  }
  if (ride.status !== "open" || now >= times.missionDeadlineMinute) return null;
  if (flags.interviewRescheduled) return { entry: "rebooked", stop: "market" };
  if (now >= times.interviewEndMinute) return null;
  if (now >= times.interviewStartMinute) return { entry: "visit", stop: "market" };
  return { entry: atStall(radar) ? "busy" : "appointment", stop: "market" };
}

/** An explicit wait only at the stall, on foot. Recheck the live time on every press. */
export function waitAtMarket(store: ChapterStore, scenario: ScenarioDefinition, radar: SaigonRadarData | null): boolean {
  const state = store.getState();
  const now = elapsedMinutes(state, scenario);
  if (state.conversation || state.call.current || storyGuidance(state, now, radar)?.entry !== "busy") return false;
  return store.dispatch({ type: "ADVANCE_TIME", minutes: times.interviewStartMinute - now }).accepted;
}
