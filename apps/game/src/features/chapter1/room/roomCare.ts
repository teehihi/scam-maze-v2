import { clockAtMinute } from "../../../game/narrative/device";
import { fatigueLevel, type FatigueConfig, type RestMode } from "../../../game/narrative/fatigue";

import { firstNight } from "../../../game/narrative/chapter1/firstNight";
import { simulatedClock } from "../../../game/narrative/resources";
import type { ChapterState, ScenarioDefinition } from "../../../game/narrative/types";

export type RoomCare = "fridge" | "nap" | "sleep";

export function hasInterviewTomorrow(state: ChapterState, scenario: ScenarioDefinition): boolean {
  const { persistent, device, world } = state;
  const ride = world.missions["m02.the-ride"];
  if (!ride || ride.status === "failed" || ride.status === "completed" || persistent.interviewStarted ||
      persistent.interviewCompleted || persistent.interviewCanceled || persistent.interviewMissed ||
      persistent.interviewRescheduled || !device.items["cal.m02-interview"]) return false;
  const start = scenario.deviceItems?.find(item => item.id === "cal.m02-interview")?.startsAtMinute;
  return start !== undefined && clockAtMinute(start).isoWeekday === simulatedClock(state.resources.timeMinutes).isoWeekday % 7 + 1;
}

export function bedAlarm(state: ChapterState, scenario: ScenarioDefinition) {
  const night = firstNight(state, scenario);
  if (!night) return null;
  const { hour, minute } = simulatedClock(state.resources.timeMinutes - night.minutes - night.lateCost);
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return { time, hours: night.lateCost / 60 };
}

/** Recovery guidance is derived, never a mission or another bit to checkpoint. */
export function selectRoomCare(fatigue: number, config: FatigueConfig, mealTaken: boolean): RoomCare | null {
  if (!config.enabled) return null;
  const level = fatigueLevel(fatigue, config);
  if (level === "exhausted") return "sleep";
  if (level === "tired") return mealTaken ? "nap" : "fridge";
  return null;
}

/** R is deliberate: the room's primary mouse click maps to F. Never spend six hours on an accidental click. */
export function roomCareKey(prop: "bed" | "fridge", key: string, care: RoomCare | null, fridgeOpen: boolean): RestMode | null {
  if (prop === "fridge") return care === "fridge" && fridgeOpen && key === "R" ? "meal" : null;
  if (key === "R") return "sleep";
  return key === "F" && care !== "sleep" ? "nap" : null;
}
