import type { MovementFatigueAction, MovementFatigueStatus } from "../../../game/narrative/movementFatigue";

/** Real, voluntary on-foot travel only. A blocked sample breaks an idle streak. */
export type FootStep = "walk" | "run" | "idle" | "blocked";

export interface MovementMeter {
  canRun(): boolean;
  /** Discard partial travel and interrupted breaks on real rest or replacement of the save. */
  reset(): void;
  step(dt: number, metres: number, gait: FootStep): void;
}

export const METRES_PER_POINT = { walk: 80, run: 32 } as const;
export const BREATHER_SECONDS = 6;
const EPSILON = 1e-8;

/**
 * One meter per playable session. Nothing is inferred from camera position
 * or the previous frame, so a restored pose or a scene cut is never a stride.
 * Sub-point effort stays local. The store is notified once per whole point.
 */
export function createMovementMeter(
  active: () => boolean,
  read: () => MovementFatigueStatus,
  commit: (action: MovementFatigueAction) => void,
): MovementMeter {
  let effort = 0;
  let stillSeconds = 0;
  return {
    canRun: () => read().canRun,
    reset() {
      effort = 0;
      stillSeconds = 0;
    },
    step(dt, metres, gait) {
      // Player simulation substeps are <= 50 ms and the fastest sprint is 8.8 m/s.
      if (!active() || gait === "blocked" || !Number.isFinite(dt) || dt <= 0 || dt > 0.1 ||
          !Number.isFinite(metres) || metres < 0 || metres > dt * 9 + EPSILON) {
        stillSeconds = 0;
        return;
      }
      const status = read();
      if (gait === "idle" && metres <= EPSILON && status.canCatchBreath) {
        stillSeconds += dt;
        if (stillSeconds + EPSILON >= BREATHER_SECONDS) {
          stillSeconds = 0;
          commit({ type: "MOVEMENT_FATIGUE", kind: "breather" });
        }
        return;
      }
      stillSeconds = 0;
      if (gait === "idle" || metres <= EPSILON || status.fatigue >= 100) return;
      effort += metres / METRES_PER_POINT[gait === "run" && status.canRun ? "run" : "walk"];
      if (effort + EPSILON >= 1) {
        effort = Math.max(0, effort - 1);
        commit({ type: "MOVEMENT_FATIGUE", kind: "travel" });
      }
    },
  };
}
