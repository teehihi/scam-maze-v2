import { useLayoutEffect, useRef } from "react";
import { ACTIVE_SCENARIO } from "../../../game/narrative/activeScenario";
import type { FatigueConfig } from "../../../game/narrative/fatigue";
import { movementFatigueStatus } from "../../../game/narrative/movementFatigue";
import type { ChapterStore } from "../../../game/narrative/store";
import { gameplayConfig } from "../../../game/narrative/world";
import { createMovementMeter, type MovementMeter } from "./movementMeter";

interface Host { movement?: MovementMeter }

/** One connection covers the room, doorstep and street. No position survives a cut. */
export function bindMovementFatigue(host: Host, store: ChapterStore, config: FatigueConfig, active: () => boolean) {
  let state = store.getState();
  let status = movementFatigueStatus(state, config);
  const meter = createMovementMeter(
    () => active() && !document.hidden && state.status === "playing" && !state.outcome && state.resources.timeMinutes > 0 &&
      !state.call.current && !state.conversation && !state.phone.open,
    () => status,
    action => store.dispatch(action),
  );
  const unsubscribe = store.subscribe(() => {
    const previous = state;
    state = store.getState();
    status = movementFatigueStatus(state, config);
    if (state.events[0] !== previous.events[0] || state.events.length < previous.events.length ||
        state.events.at(-1)?.action.type === "REST") meter.reset();
  });
  host.movement = meter;
  return () => {
    unsubscribe();
    if (host.movement === meter) host.movement = undefined;
  };
}

export function useMovementFatigue(host: Host | null, store: ChapterStore | undefined, active: () => boolean) {
  const enabled = useRef(active);
  enabled.current = active;
  useLayoutEffect(() => {
    const config = gameplayConfig(ACTIVE_SCENARIO).fatigue;
    if (!host || !store || !config.enabled) return;
    return bindMovementFatigue(host, store, config, () => enabled.current());
  }, [host, store]);
}
