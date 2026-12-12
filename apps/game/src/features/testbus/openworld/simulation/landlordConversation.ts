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
  // No hand accent on the shock itself. First prioritise keeping the
  // receipts; later indicate the in-person visit and send Alex upstairs.
  "m03.s10.landlord.06": [3.53, 3.91, 4.46, 5.23, .44],
  "en:m03.s10.landlord.06": [2.31, 2.68, 3.40, 4.12, .44],
  "m03.s10.landlord.08": [1.85, 2.31, 2.86, 3.45, .37],
  "en:m03.s10.landlord.08": [1.59, 2.04, 2.45, 3.12, .37],
  "m03.s10.landlord.10": [.54, .96, 1.24, 1.83, .49],
  "en:m03.s10.landlord.10": [.83, 1.21, 1.58, 2.19, .49],
  "m03.s10.landlord.12": [.05, .48, 1.02, 1.71, .31],
  "en:m03.s10.landlord.12": [.03, .46, .93, 1.56, .31],
  "m03.s10.landlord.13": [1.69, 2.07, 2.32, 2.91, .42],
  "en:m03.s10.landlord.13": [1.80, 2.19, 2.56, 3.19, .42],
} as const;

export function sampleLandlordHandAccent(voiceId?: string, seconds?: number) {
  if (!voiceId || !Object.hasOwn(accents, voiceId)) return 0;
  const cue = accents[voiceId as keyof typeof accents];
  if (!cue || typeof seconds !== "number" || !Number.isFinite(seconds)) return 0;
  const [inAt, holdAt, releaseAt, outAt, weight] = cue;
  return weight * MathUtils.smoothstep(seconds, inAt, holdAt)
    * (1 - MathUtils.smoothstep(seconds, releaseAt, outAt));
}

export function createLandlordBodyActing() {
  let acknowledgment = 0, arm = 0, workBias = 0, workTarget = 0;
  return (dt:number, engaged:boolean, speaking:boolean, voiceId?:string, seconds?:number) => {
    const step = MathUtils.clamp(dt,0,.15);
    // One smooth redistribution on the change of speaker, not periodic motion.
    acknowledgment = MathUtils.damp(acknowledgment, engaged ? (speaking ? .62 : -1) : 0, 3.7, step);
    arm = MathUtils.damp(arm, engaged && speaking ? sampleLandlordHandAccent(voiceId, seconds) : 0, 13, step);
    // Standing by the storeroom, still half attending to the lock as he
    // listens to Alex. Hold the shoulders through "Hả?" then square up
    // once, not on every phrase. Both reactions have their own timing.
    // Listening spans have no clip; keep the previous intent until a new
    // spoken line, disengagement or a skipped scene supersedes it.
    if (!engaged) workTarget = 0;
    else if (speaking && voiceId && seconds !== undefined && Number.isFinite(seconds)) {
      const en = voiceId.startsWith("en:");
      const id = en ? voiceId.slice(3) : voiceId;
      switch (id) {
        case "m03.s10.landlord.01":
        case "m03.s10.landlord.02": workTarget = 1; break;
        case "m03.s10.landlord.03":
          workTarget = 1 - MathUtils.smoothstep(seconds, en ? .69 : 1.02, en ? 1.24 : 1.57);
          break;
        case "m03.s10.landlord.11":
          workTarget = 1 - MathUtils.smoothstep(seconds, .09, en ? 1.05 : 1.20);
          break;
        default: workTarget = 0;
      }
    }
    workBias = MathUtils.damp(workBias, workTarget, 9, step);
    return { stance: acknowledgment, arm, workBias };
  };
}
