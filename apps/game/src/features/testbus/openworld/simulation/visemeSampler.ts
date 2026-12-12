/** Normalised facial controls, independent of skeleton, rig library and dialogue owner. */
export interface SpeechPose {
  jawOpen: number;
  mouthClose: number;
  mouthPucker: number;
  mouthFunnel: number;
  mouthStretch: number;
  mouthPress: number;
  upperLipRaise: number;
  lowerLipDown: number;
}

export function createSpeechPose(): SpeechPose {
  return { jawOpen: 0, mouthClose: 0, mouthPucker: 0, mouthFunnel: 0, mouthStretch: 0,
    mouthPress: 0, upperLipRaise: 0, lowerLipDown: 0 };
}

const rest = createSpeechPose();
const channels = Object.keys(rest) as (keyof SpeechPose)[];

// Jaw, lip contact, rounding, protrusion and width are independent. In particular
// ư and ơ are NOT rounded u/o, and a final m/p must actually bring the lips together.
const shapes = {
  "-": rest,
  A: { ...rest, jawOpen: .82, mouthStretch: .15, upperLipRaise: .18, lowerLipDown: .34 },
  E: { ...rest, jawOpen: .48, mouthStretch: .52, upperLipRaise: .25, lowerLipDown: .14 },
  I: { ...rest, jawOpen: .22, mouthStretch: .76, upperLipRaise: .23 },
  O: { ...rest, jawOpen: .54, mouthPucker: .46, mouthFunnel: .70, lowerLipDown: .09 },
  U: { ...rest, jawOpen: .24, mouthPucker: .86, mouthFunnel: .49 },
  Ư: { ...rest, jawOpen: .25, mouthStretch: .19, mouthPress: .10 },
  Ơ: { ...rest, jawOpen: .49, mouthStretch: .08, lowerLipDown: .15 },
  m: { ...rest, mouthClose: 1, mouthPress: .65 }, // m, b, p
  v: { ...rest, jawOpen: .12, mouthPress: .45, upperLipRaise: .54 }, // ph, v, f
  l: { ...rest, jawOpen: .34, mouthStretch: .24, upperLipRaise: .19 },
  t: { ...rest, jawOpen: .18, mouthStretch: .16, upperLipRaise: .12 },
  s: { ...rest, jawOpen: .12, mouthStretch: .42, upperLipRaise: .36 },
  x: { ...rest, jawOpen: .19, mouthPucker: .25, mouthFunnel: .38, upperLipRaise: .24 },
};

export interface VisemeTrack {
  readonly sha256: string;
  readonly durationMs: number;
  readonly keys: readonly (readonly [ms: number, pose: keyof typeof shapes, weightPercent: number])[];
}

/** Pure clip-time lookup. Seeking, large frame gaps and replays require no state reset. */
export function sampleSpeechPose(track: VisemeTrack | undefined, seconds: number | undefined, out: SpeechPose): SpeechPose {
  const ms = seconds === undefined ? NaN : seconds * 1000;
  const keys = track?.keys;
  if (!keys || keys.length < 2 || !Number.isFinite(ms) || ms <= keys[0][0] || ms >= keys[keys.length - 1][0]) {
    return Object.assign(out, rest);
  }
  let low = 0, high = keys.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >>> 1;
    if (ms < keys[mid][0]) high = mid;
    else low = mid;
  }
  const from = keys[low], to = keys[high];
  const t = (ms - from[0]) / (to[0] - from[0]);
  const blend = t * t * (3 - 2 * t);
  const a = (1 - blend) * from[2] / 100, b = blend * to[2] / 100;
  for (const key of channels) out[key] = shapes[from[1]][key] * a + shapes[to[1]][key] * b;
  return out;
}
