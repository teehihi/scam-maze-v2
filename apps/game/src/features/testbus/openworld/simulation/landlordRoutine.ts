import { MathUtils } from "three";

/** Ambient courtyard gestures are deterministic and never change mission state. */
export function landlordRoutine(time: number, attention: number) {
  const cycle = MathUtils.euclideanModulo(time + 9, 52);
  const draw = MathUtils.smoothstep(cycle, 33.25, 34.05);
  const lower = MathUtils.smoothstep(cycle, 36.5, 37.45);
  const visible = MathUtils.smoothstep(cycle, 33, 33.35) * (1 - MathUtils.smoothstep(cycle, 37.55, 38.2));
  // Keep the two actions serial: the index must leave the glass before
  // taking a cigarette, and remain clear until the prop is put away.
  const reservingHand = MathUtils.smoothstep(cycle, 32.35, 33.04)
    * (1 - MathUtils.smoothstep(cycle, 38.27, 38.86));
  const free = 1 - attention;
  // Press first, then travel over the glass, then lift before returning.
  // Keep the approved first swipe window; the second has a different duration.
  const first = MathUtils.smoothstep(cycle, 15.18, 15.39) - MathUtils.smoothstep(cycle, 15.99, 16.16);
  const second = MathUtils.smoothstep(cycle, 26.15, 26.31) - MathUtils.smoothstep(cycle, 26.80, 26.97);
  const swipe = Math.max(first, second);
  const stroke = (first > 0 ? MathUtils.smoothstep(cycle, 15.39, 15.99)
    : MathUtils.smoothstep(cycle, 26.31, 26.80));
  const skinContact = Math.pow(Math.max(0, Math.cos(time * 6.8) - .1) / .9, 4);
  const readingPause = MathUtils.smoothstep(cycle, 20.55, 20.95) *
    (1 - MathUtils.smoothstep(cycle, 22.65, 23.15));
  const tapVariation = (.84 + .16 * Math.cos(cycle * .63 - .30)) * (1 - readingPause);
  return {
    smoking: (draw - lower) * free,
    phone: 1 - reservingHand,
    cigarette: visible * (1 - MathUtils.smoothstep(attention, .16, .40)),
    tap: Math.max(skinContact * tapVariation, swipe) * (1 - visible) * free,
    scroll: swipe * (1 - reservingHand) * free,
    stroke: swipe > 0 ? stroke : .5,
  };
}
