import type { FatigueConfig } from "./fatigue";
import { clampResource } from "./resources";
import type { ChapterStore } from "./store";
import type { ChapterState } from "./types";

/** The log stores whole effort units, never frame times, inputs or positions. */
export type MovementFatigueAction = { type: "MOVEMENT_FATIGUE"; kind: "travel" | "breather" };

export interface MovementRest {
  needsRest: boolean;
  breatherUsed: boolean;
}

export interface MovementFatigueStatus {
  fatigue: number;
  needsRest: boolean;
  canRun: boolean;
  canCatchBreath: boolean;
}

const RECOVERY = 5;

function requiresRest(fatigue: number, config: FatigueConfig, wasExhausted: boolean): boolean {
  return config.enabled && (fatigue >= config.exhaustedAt ||
    (wasExhausted && fatigue > Math.max(0, config.exhaustedAt - RECOVERY)));
}

/** The HUD can read this on mount, including immediately after a restore. */
export function movementFatigueStatus(state: ChapterState, config: FatigueConfig): MovementFatigueStatus {
  const fatigue = state.resources.fatigue;
  const rest = state.world.movementRest;
  const needsRest = requiresRest(fatigue, config, rest?.needsRest === true);
  return { fatigue, needsRest, canRun: !needsRest, canCatchBreath: needsRest && !rest?.breatherUsed };
}

/** Preserve hysteresis across thesis work, night checks, meals and replay.
 * Only an actual REST replenishes the single short standing break. */
export function syncMovementRest(
  previous: ChapterState, next: ChapterState, config: FatigueConfig, kind?: "breather" | "rest",
): ChapterState {
  if (!config.enabled) return next;
  const before = previous.world.movementRest;
  const needsRest = requiresRest(next.resources.fatigue, config, movementFatigueStatus(previous, config).needsRest);
  const breatherUsed = kind === "breather" || (kind !== "rest" && before?.breatherUsed === true);
  if (needsRest === Boolean(before?.needsRest) && breatherUsed === Boolean(before?.breatherUsed)) return next;
  return { ...next, world: { ...next.world, movementRest: { needsRest, breatherUsed } } };
}

/** No story beats, objectives, time, or unrelated resources change during a step. */
export function applyMovementFatigue(
  state: ChapterState, action: MovementFatigueAction, config: FatigueConfig,
): ChapterState | null {
  if (!config.enabled || state.status !== "playing" || state.outcome || state.call.current ||
      state.conversation || state.resources.timeMinutes <= 0) return null;
  const status = movementFatigueStatus(state, config);
  const breather = action.kind === "breather";
  if (breather && !status.canCatchBreath) return null;
  const fatigue = clampResource("fatigue", breather
    ? Math.max(config.exhaustedAt - RECOVERY, status.fatigue - RECOVERY)
    : status.fatigue + 1);
  if (fatigue === status.fatigue) return null;
  const next = { ...state, resources: { ...state.resources, fatigue } };
  return syncMovementRest(state, next, config, breather ? "breather" : undefined);
}

/** One notification per live transition. Attaching to a restored state and
 * replacing the entire action history both initialize silently. */
export function onRestNeeded(
  store: ChapterStore, config: FatigueConfig, notify: (status: MovementFatigueStatus) => void,
): () => void {
  let previous = store.getState();
  return store.subscribe(() => {
    const before = previous;
    const next = store.getState();
    previous = next;
    const index = before.events.length;
    if (next.events.length !== index + 1 || !index || next.events[index - 1] !== before.events[index - 1]) return;
    const status = movementFatigueStatus(next, config);
    if (status.needsRest && !movementFatigueStatus(before, config).needsRest) notify(status);
  });
}
