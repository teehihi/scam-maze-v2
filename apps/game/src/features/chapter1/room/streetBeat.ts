/** Silence after a recorded turn, not an estimate of its playback duration. */
export const STREET_BEAT_MS = 1000;

export function subtitleReadMs(text: string): number {
  return Math.max(1800, Math.min(14000, Array.from(text.trim()).length * 62));
}

/** A paused menu or hidden tab must not consume the gap between two lines. */
export function streetBeat(delay: number, paused: boolean, done: () => void) {
  let timer: number | undefined;
  let started = 0;
  let remaining = delay;
  function stop() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    remaining = Math.max(0, remaining - (performance.now() - started));
  }
  function sync() {
    if (paused || document.hidden) return stop();
    if (timer !== undefined) return;
    started = performance.now();
    timer = window.setTimeout(() => {
      dispose();
      done();
    }, remaining);
  }
  function dispose() {
    stop();
    document.removeEventListener("visibilitychange", sync);
  }
  document.addEventListener("visibilitychange", sync);
  sync();
  return { dispose, hold(value: boolean) { paused = value; sync(); } };
}
