/** Private QA aid; do not import it into the live Hậu actor. */
export interface HauQABlinkCue {
  /** Clip time at start of closing. */
  readonly startSeconds: number;
  readonly closeSeconds: number;
  readonly holdSeconds: number;
  readonly reopenSeconds: number;
  /** 1 is fully closed; smaller values deliberately keep the blink subtle. */
  readonly closure: number;
}

function smooth01(n: number): number {
  const t = Math.max(0,Math.min(1,n));
  return t * t * (3 - 2 * t);
}

/** Stateless eyelid cue. Timing comes from private QA metadata, not audio,
 * random sampling, lip weights or gameplay frame count. Invalid cues are ignored.
 */
export function sampleHauQABlink(seconds: number, cues: readonly HauQABlinkCue[]): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  let closure = 0;
  for (const cue of cues) {
    const { startSeconds, closeSeconds, holdSeconds, reopenSeconds, closure: weight } = cue;
    if (!Number.isFinite(startSeconds) || startSeconds < 0 ||
        !Number.isFinite(closeSeconds) || closeSeconds <= 0 ||
        !Number.isFinite(holdSeconds) || holdSeconds < 0 ||
        !Number.isFinite(reopenSeconds) || reopenSeconds <= 0 ||
        !Number.isFinite(weight) || weight < 0 || weight > 1) continue;
    const age = seconds - startSeconds;
    if (age <= 0 || age >= closeSeconds + holdSeconds + reopenSeconds) continue;
    const close = smooth01(age / closeSeconds);
    const reopen = smooth01((age - closeSeconds - holdSeconds) / reopenSeconds);
    closure = Math.max(closure,weight * close * (1 - reopen));
  }
  return closure;
}
