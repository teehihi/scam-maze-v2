import { useCallback, useEffect, useRef } from "react";
import { canPreloadRoom, peekReadyRoom, startRoomPreload, type RoomPreloadQuality, type RoomPreloadRequest } from "../features/chapter1/room/roomPreloader";
/** Leave the first five visible seconds of the settled menu to its own rendering. */
export const ROOM_PRELOAD_DELAY_MS = 5_000;
export interface InstantNewGameOptions {
  /** True while the main menu is shown and settled: the room may be built in the background. */
  enabled: boolean;
  /** True when the new game goes straight to the apartment (no prologue), so it may skip the loading screen. */
  available: boolean;
  quality: RoomPreloadQuality;
  language: string;
  translate: RoomPreloadRequest["translate"];
  /** The room is ready: go straight into it. */
  onEnterDirect: () => void;
  /** The room is not ready (still building, failed or not possible): use the normal chapter loading screen. */
  onFallback: () => void;
}
export interface InstantNewGame {
  requestNewGame: () => void;
}
/**
 * Builds the Room v2 apartment in the background while the main menu is open (`roomPreloader`) and
 * decides what New Game does: enter at once when the room is ready, otherwise go to the loading
 * screen right away (the menu never waits on New Game).
 */
export function useInstantNewGame(options: InstantNewGameOptions): InstantNewGame {
  const { enabled, quality, language } = options;
  const latest = useRef(options);
  latest.current = options;
  // Build in the background once the menu has settled (and when quality or language change).
  useEffect(() => {
    if (!enabled || !canPreloadRoom()) return undefined;
    let timer: number | undefined;
    let idle: number | undefined;
    let started = false;

    const start = () => {
      idle = undefined;
      if (document.hidden) return;
      started = true;
      startRoomPreload({ quality, language, translate: (key, o) => latest.current.translate(key, o) });
    };
    const cancel = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      timer = idle = undefined;
    };
    const schedule = () => {
      cancel();
      if (started || document.hidden) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        if (document.hidden) return;
        // This is speculative: do not force the work if the menu never yields an idle turn.
        if (typeof window.requestIdleCallback === "function" && typeof window.cancelIdleCallback === "function") {
          idle = window.requestIdleCallback(start);
        } else {
          start();
        }
      }, ROOM_PRELOAD_DELAY_MS);
    };

    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      document.removeEventListener("visibilitychange", schedule);
      cancel();
    };
  }, [enabled, quality, language]);
  const requestNewGame = useCallback(() => {
    const current = latest.current;
    if (current.available && canPreloadRoom() && peekReadyRoom(current.quality, current.language)) current.onEnterDirect();
    else current.onFallback();
  }, []);
  return { requestNewGame };
}
