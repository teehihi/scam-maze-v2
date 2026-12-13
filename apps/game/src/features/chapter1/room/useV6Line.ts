import type { GameLocale } from "@scammaze/shared-types";
import { useEffect, useRef, useState } from "react";
import { mission03V6Lines, type Mission03V6LineId } from "../../../game/narrative/chapter1/mission03V6Lines";
import { lineVoiceKey, playLineVoice, stopLineVoice } from "../device/lineVoice";
import { mission02VoiceUrl } from "../voice/mission02Voice";
import { casualRiceReply } from "../../../game/narrative/chapter1/riceMeal";
import { streetBeat, STREET_BEAT_MS, subtitleReadMs } from "./streetBeat";

/** One recorded screenplay line. The checkpoint owns the current ID, not a wall-clock offset.
 * Returning to a scene or switching locale restarts the same line, never an earlier choice. */
export function useV6Line<T extends Mission03V6LineId | typeof casualRiceReply.id>(
  id: T | undefined,
  locale: GameLocale,
  gain: number,
  paused: boolean,
  heard: (id: T) => void,
) {
  const callback = useRef(heard);
  callback.current = heard;
  const beat = useRef<ReturnType<typeof streetBeat> | null>(null);
  const latestPause = useRef(paused);
  latestPause.current = paused;
  const [fallback, setFallback] = useState(false);
  useEffect(() => { beat.current?.hold(paused); }, [paused]);
  useEffect(() => {
    setFallback(false);
    if (!id) return;
    const ctrl = new AbortController();
    const key = "v6:" + id;
    const text = id === casualRiceReply.id ? casualRiceReply[locale] : mission03V6Lines[id as Mission03V6LineId][locale];
    const advance = (silent: boolean) => {
      if (ctrl.signal.aborted || beat.current) return;
      setFallback(silent);
      // V6: take a quiet beat before the deposit arrives and at the vendor's revelation.
      const silence = id === "m03.s07.renter.03" ? 2400 : id === "m03.s08.rice_vendor.06" ? 1800 : STREET_BEAT_MS;
      beat.current = streetBeat(silence + (silent ? subtitleReadMs(text) : 0), latestPause.current, () => {
        if (!ctrl.signal.aborted) callback.current(id);
      });
    };
    const url = gain > 0 && mission02VoiceUrl(id, locale);
    if (!url) advance(true);
    else void playLineVoice(key, text, locale, url, {
      synthetic: false, signal: ctrl.signal, gain, onEnded: () => advance(false), onFailed: () => advance(true),
    }).then(result => { if (result === "none") advance(true); }, () => advance(true));
    return () => {
      ctrl.abort();
      beat.current?.dispose();
      beat.current = null;
      if (lineVoiceKey() === key) stopLineVoice();
    };
  }, [id, locale, gain]);
  return fallback;
}
