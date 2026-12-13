import { useCallback, useEffect, useState } from "react";
import { lineVoiceClock, lineVoiceKey } from "../device/lineVoice";

/** Reveal the current line from its own recording clock, including after a pause. */
export function useVoiceProgressiveSubtitle(
  text: string,
  key: string,
  durationSeconds: number | null,
  enabled: boolean,
  fallback: boolean,
) {
  const characters = Array.from(text);
  const identity = `${key}\0${text}`;
  const [reveal, setReveal] = useState({ identity, count: enabled && !fallback ? 0 : characters.length });
  const count = reveal.identity === identity ? reveal.count : enabled && !fallback ? 0 : characters.length;

  useEffect(() => {
    if (!enabled || fallback || !durationSeconds) {
      setReveal({ identity, count: characters.length });
      return;
    }
    setReveal({ identity, count: 0 });
    let heardClip = false;
    let timer: number | undefined;
    const tick = () => {
      const clock = lineVoiceClock(key);
      if (clock) {
        heardClip = true;
        const seconds = clock.duration ?? durationSeconds;
        const next = Math.min(characters.length, Math.floor(clock.time / seconds * characters.length));
        setReveal(current => {
          const count = current.identity === identity ? Math.max(current.count, next) : next;
          return current.identity === identity && current.count === count ? current : { identity, count };
        });
      } else if (heardClip && lineVoiceKey() !== key) {
        setReveal(current => current.identity === identity && current.count === characters.length
          ? current : { identity, count: characters.length });
        window.clearInterval(timer);
      }
    };
    tick();
    timer = window.setInterval(tick, 30);
    return () => window.clearInterval(timer);
  }, [text, key, durationSeconds, enabled, fallback, identity]);

  const revealNow = useCallback(() => setReveal({ identity, count: characters.length }), [identity, text]);
  return { shown: characters.slice(0, count).join(""), done: count === characters.length, revealNow };
}
