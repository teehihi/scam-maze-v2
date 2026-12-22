import { MathUtils } from "three";
import { alexEmotions, type AlexEmotion, type AlexExpression } from "./createAlexExpressions";

function beat(t: number, start: number, peak: number, hold: number, end: number) {
  const ease = MathUtils.smootherstep;
  return ease(t, start, peak) * (1 - ease(t, hold, end));
}

// Keep the eyes a fraction ahead of the mouth. Use absolute recording
// seconds so a reverse seek, a pause or a replay always lands on the same pose.
function stagger(t: number, sample: (time: number) => AlexExpression): AlexExpression {
  return { ...sample(t), brows: sample(t + .094), cheeks: sample(t + .042) };
}

export function thesisExpression(t: number) {
  return stagger(t, s => ({
    // A moment of doubt at the breath, then "Mình làm được mà."
    sadness: .44 * beat(s, 2.32, 2.77, 3.03, 3.54),
    joy: .63 * beat(s, 3.53, 4.08, 4.39, 4.816),
  }));
}

const span = 2.6;
export const expressionDemoDuration = span * alexEmotions.length;
export function expressionDemo(t: number) {
  const i = Math.floor(t / span);
  const name = alexEmotions[i] as AlexEmotion | undefined;
  const local = t - i * span;
  const pose = stagger(local, s => name ? { [name]: beat(s, .38, 1.11, 1.65, 2.39) } : {});
  return { pose, name: local > .286 && local < 2.39 ? name : undefined };
}
