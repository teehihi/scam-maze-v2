import { useCallback, useEffect, useRef, useState } from "react";
import { firstNight } from "../../../game/narrative/chapter1/firstNight";
import type { ChapterStore } from "../../../game/narrative/store";
import type { CoreAction, ScenarioDefinition } from "../../../game/narrative/types";
import type { RoomStoryBridge } from "./roomStoryBridge";

/** One physical confirmation per inspection. Animation callbacks are disposable and never replay. */
export function useBedRest(bridge: RoomStoryBridge, store: ChapterStore, scenario: ScenarioDefinition) {
  const [playing, setPlaying] = useState(false);
  const pending = useRef<{ dispose?: () => void } | null>(null);
  useEffect(() => () => {
    const run = pending.current;
    pending.current = null;
    run?.dispose?.();
  }, [bridge, store]);

  const start = useCallback((mode: "nap" | "sleep"): boolean => {
    if (pending.current) return false;
    const overnight = mode === "sleep" && firstNight(store.getState(), scenario) !== null;
    const action: CoreAction = overnight
      ? { type: "REST", mode: "sleep", until: "first-morning" }
      : { type: "REST", mode };
    // The checkpoint saver observes this accepted store update synchronously.
    const commit = () => store.dispatch(action).accepted;
    // Only a confirmed night uses the optional scene. A short nap keeps its existing REST path.
    const controller = bridge.bedController;
    if (mode !== "sleep" || !controller) return commit();

    bridge.saveCheckpoint?.();
    const run: { dispose?: () => void } = {};
    pending.current = run;
    setPlaying(true);
    const finish = (confirmed: boolean) => {
      if (pending.current !== run) return;
      pending.current = null;
      setPlaying(false);
      if (confirmed) commit();
      run.dispose?.();
    };
    const complete = () => finish(true);
    try {
      run.dispose = controller.start({ mode, overnight, onComplete: complete, onSkip: complete, onCancel: () => finish(false) });
      if (pending.current !== run) run.dispose();
    } catch {
      // A failed presentation never confirms a night. The player can inspect the bed again.
      finish(false);
    }
    // The engine closes the inspect pose immediately on true, including for touch.
    return !controller.holdsInspection;
  }, [bridge, store, scenario]);
  return { start, playing };
}
