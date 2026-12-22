import { useEffect, useRef, useState } from "react";
import { CINE } from "../theme";
import type { RoomCare } from "./roomCare";

export const REST_CUE_DELAY = 1200;
export const REST_CUE_DURATION = 12000;

/** A changing input must settle first. A mild reminder expires once per sustained level. */
export function useRestReminder(signal: RoomCare | null, available: boolean) {
  const [stable, setStable] = useState(signal);
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    if (signal === stable) return;
    if (!signal) {
      setStable(null);
      setElapsed(false);
      return;
    }
    const settle = window.setTimeout(() => {
      setStable(signal);
      setElapsed(false);
    }, REST_CUE_DELAY);
    return () => window.clearTimeout(settle);
  }, [signal, stable]);
  useEffect(() => {
    if (!available || !stable || stable === "sleep" || elapsed || signal !== stable) return;
    const dismiss = window.setTimeout(() => setElapsed(true), REST_CUE_DURATION);
    return () => window.clearTimeout(dismiss);
  }, [available, elapsed, stable, signal]);
  return available && signal === stable && !elapsed ? stable : null;
}

// Keep the full reading time between the two transitions. The hook owns dismissal.
export const REST_EXIT_AT_MS = CINE.motion.slideMs + 4800;
export const REST_EXIT_MS = 160;
const INDOOR_HINT_MS = REST_EXIT_AT_MS + REST_EXIT_MS;
const SETTLE_MS = 1800;

/** A quiet stretch starts the hint. Only sustained recovery arms a new one. */
export function useIndoorRestHint(tired: boolean, available: boolean) {
  // Continue restores the existing episode silently. A new crossing can still show once.
  const alreadyShown = useRef(tired);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (tired) return;
    const reset = window.setTimeout(() => { alreadyShown.current = false; }, SETTLE_MS);
    return () => window.clearTimeout(reset);
  }, [tired]);
  useEffect(() => {
    if (!available || !tired || alreadyShown.current) {
      setVisible(false);
      return;
    }
    let hide: number | undefined;
    const show = window.setTimeout(() => {
      alreadyShown.current = true;
      setVisible(true);
      hide = window.setTimeout(() => setVisible(false), INDOOR_HINT_MS);
    }, SETTLE_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [available, tired]);
  return visible && available && tired;
}
