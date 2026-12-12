import { MathUtils } from "three";

/** Authored accents on exact clauses, not on audio envelope/visemes.
 * Each accent starts and ends relaxed; unknown lines stay ungestured. */
const accents = {
  "m03.s03.landlord.01": [0.05, .27, .51, .86, .28],
  "m03.s03.landlord.02": [.12, .52, .89, 1.35, .78],
  "m03.s03.landlord.03": [1.36, 1.74, 2.11, 2.68, .87],
  "m03.s03.landlord.04": [.05, .34, .65, 1.18, .61],
  "m03.s03.landlord.05": [.48, .84, 1.25, 1.77, .57],
  "m03.s03.landlord.06": [.83, 1.15, 1.45, 1.87, .50],
} as const;

export function sampleLandlordHandAccent(voiceId?: string, seconds?: number) {
  const cue = accents[voiceId as keyof typeof accents];
  if (!cue || typeof seconds !== "number" || !Number.isFinite(seconds)) return 0;
  const [inAt, holdAt, releaseAt, outAt, weight] = cue;
  return weight * MathUtils.smoothstep(seconds, inAt, holdAt)
    * (1 - MathUtils.smoothstep(seconds, releaseAt, outAt));
}

export function createLandlordBodyActing() {
  let acknowledgment = 0, arm = 0;
  return (dt:number, engaged:boolean, speaking:boolean, voiceId?:string, seconds?:number) => {
    const step = MathUtils.clamp(dt,0,.15);
    // One smooth redistribution on the change of speaker, not periodic motion.
    acknowledgment = MathUtils.damp(acknowledgment, engaged ? (speaking ? .62 : -1) : 0, 3.7, step);
    arm = MathUtils.damp(arm, engaged && speaking ? sampleLandlordHandAccent(voiceId, seconds) : 0, 13, step);
    return { stance: acknowledgment, arm };
  };
}
