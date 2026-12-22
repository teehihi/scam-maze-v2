import { MISSION_01_CONFIG } from "./mission01";
import type { ChapterState, ScenarioDefinition } from "../types";
import { elapsedMinutes } from "../world";

/** The alarm is the draft checkpoint. A missed draft still costs the authored three hours. */
export function firstNight(state: ChapterState, scenario: ScenarioDefinition) {
  const draft = state.world.missions["m01.missing-access"];
  if (!draft || !state.world.missions["m02.the-ride"] || state.status !== "playing") return null;
  const minutes = MISSION_01_CONFIG.draftDeadlineMinute - elapsedMinutes(state, scenario);
  if (minutes <= 0 || minutes > state.resources.timeMinutes) return null;
  const lateCost = draft.status === "open" ? MISSION_01_CONFIG.overnightWorkMinutes : 0;
  return { minutes, lateCost };
}
