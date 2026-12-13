/** The world bridge already plays the incoming ringtone. These short device-only tones are
 * independent of the spoken line channel. Never request a microphone or an external call. */
export function rentalTone(kind: "ringback" | "end", level: number) {
  if (level <= 0 || typeof AudioContext === "undefined" || document.hidden) return;
  let ctx: AudioContext;
  try { ctx = new AudioContext(); } catch { return; }
  const stop = () => {
    document.removeEventListener("visibilitychange", stop);
    window.clearTimeout(timeout);
    if (ctx.state !== "closed") void ctx.close().catch(() => {});
  };
  const timeout = window.setTimeout(stop, 1500);
  document.addEventListener("visibilitychange", stop);
  const notes = kind === "ringback" ? [[425, 0, .83]] : [[640, 0, .07], [480, .10, .19]];
  notes.forEach(([hz, start, end], index) => {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime;
    osc.frequency.value = hz;
    amp.gain.setValueAtTime(0, t + start);
    amp.gain.linearRampToValueAtTime(.055 * Math.min(1, level), t + start + .014);
    amp.gain.setValueAtTime(.055 * Math.min(1, level), t + end - .018);
    amp.gain.linearRampToValueAtTime(0, t + end);
    osc.connect(amp).connect(ctx.destination);
    if (index === notes.length - 1) osc.onended = stop;
    osc.start(t + start);
    osc.stop(t + end);
  });
  return stop;
}
