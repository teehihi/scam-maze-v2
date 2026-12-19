/**
 * Hậu Stage-2 draft, for after dental fit. This exports the owner's 18 labels
 * in UI order. OVR_VISEME_NAMES preserves the original Meta spellings/order:
 * https://developers.meta.com/vr/documentation/native/audio-ovrlipsync-viseme-reference/
 * LL, Â/Ơ, and Ư are local controls, not Meta visemes. No audio is loaded.
 */
export const OVR_VISEME_NAMES = [
  'sil', 'PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'ih', 'oh', 'ou',
] as const;

export const HAU_VISEME_NAMES = [
  'SIL', 'PP', 'FF', 'TH', 'DD', 'KK', 'CH', 'SS', 'NN',
  'LL', 'RR', 'AA', 'EE', 'IH', 'OH', 'OU', 'Â/Ơ', 'Ư',
] as const;
export type HauViseme = (typeof HAU_VISEME_NAMES)[number];

/** Accept IDs used by the first Hậu prototype and original OVR spellings. */
export const LEGACY_HAU_VISEME_ALIASES = Object.freeze({
  sil: 'SIL', kk: 'KK', nn: 'NN', aa: 'AA', E: 'EE',
  ih: 'IH', oh: 'OH', ou: 'OU', viA: 'Â/Ơ', viU: 'Ư', viL: 'LL',
} satisfies Record<string,HauViseme>);
export type LegacyHauViseme = keyof typeof LEGACY_HAU_VISEME_ALIASES;
export type HauVisemeId = HauViseme | LegacyHauViseme;
const canonicalIds: ReadonlySet<string> = new Set(HAU_VISEME_NAMES);

export function resolveHauViseme(id: string): HauViseme | undefined {
  // NFC accepts imported decomposed Vietnamese labels without weakening the
  // canonical list or treating an unknown mark as a valid key.
  const nfc = id.normalize('NFC');
  if (canonicalIds.has(nfc)) return nfc as HauViseme;
  return Object.hasOwn(LEGACY_HAU_VISEME_ALIASES,nfc)
    ? LEGACY_HAU_VISEME_ALIASES[nfc as LegacyHauViseme]
    : undefined;
}

export interface HauPose {
  /** Depression of mandible around its hinge, not a jaw bone Euler value. */
  jawRotation: number;
  /** Horizontal corner stretch away from the neutral centre. */
  lipWiden: number;
  /** Draw the lip corners inward for a rounded aperture independently of protrusion. */
  lipRound: number;
  /** Forward lip protrusion; keep independent from rounding for Vietnamese Ư. */
  lipPucker: number;
  /** Compress lip rolls; distinguish an intraoral contact from a lip seal. */
  lipPress: number;
  lowerLipDrop: number;
  upperLipRaise: number;
  lipSeal: number;
  /** Lift/retract the lower rim toward upper incisors for F/V (labiodental). */
  lowerLipRaise: number;
  /** Anterior travel of tongue tip in its mouth/jaw-local frame. */
  tongueForward: number;
  /** Tongue tip elevation in the same frame, used for dental/alveolar contact. */
  tongueUp: number;
  /** Independent tongue-dorsum elevation intent. No distance/pivot defined
   * here: it is ignored until the Stage-2 dental and tongue fit is approved. */
  tongueRootUp: number;
}

/** Illustrative full-channel maxima for a human-sized rig. These are not
 * measurements of the model; fit once to the actor's mouth size and jaw pivot.
 */
export const HAU_RIG_LIMITS = Object.freeze({
  jawRotationRadians: 22 * Math.PI / 180,
  lipWidenMmPerCorner: 7.2,
  lipRoundMmPerCorner: 5.2,
  lipPuckerMm: 4.6,
  lipPressMm: 1.7,
  lowerLipDropMm: 3.5,
  upperLipRaiseMm: 2.8,
  lowerLipRaiseMm: 2.7,
  tongueForwardMm: 9.5,
  tongueUpMm: 8.0,
});

const neutral: Readonly<HauPose> = Object.freeze({
  jawRotation: 0, lipWiden: 0, lipRound: 0, lipPucker: 0, lipPress: 0,
  lowerLipDrop: 0, upperLipRaise: 0, lipSeal: 0, lowerLipRaise: 0,
  tongueForward: 0, tongueUp: 0, tongueRootUp: 0,
});

export const HAU_POSE_CHANNELS = Object.freeze(Object.keys(neutral) as (keyof HauPose)[]);

function pose(channels: Partial<HauPose>): Readonly<HauPose> {
  return Object.freeze({ ...neutral, ...channels });
}

/**
 * Visual targets; values are unitless strengths in [0,1]. Cues that look
 * similar at the outer lips stay distinct where the teeth/tongue make contact.
 * Â/Ơ is the relaxed central target (not Ă). Ư is unrounded. LL is distinct
 * raised tongue-tip L; NN remains the narrower raised tip of the OVR family.
 * Existing fitted magnitudes are unchanged. KK's root intent is a unit cue,
 * not a millimetre or degree calibration.
 */
const canonicalPoses = {
  SIL: neutral,
  PP: pose({ lipSeal: 1, lipPress: .83 }),
  FF: pose({ jawRotation: .13, lipWiden: .20, lipPress: .13, lowerLipRaise: .78,
    upperLipRaise: .32 }),
  TH: pose({ jawRotation: .32, lipWiden: .24, tongueForward: .91, tongueUp: .42,
    upperLipRaise: .22 }),
  DD: pose({ jawRotation: .19, lipWiden: .29, upperLipRaise: .28,
    tongueForward: .20, tongueUp: .70 }),
  KK: pose({ jawRotation: .29, lipWiden: .14, lowerLipDrop: .15,
    upperLipRaise: .09, tongueUp: .07, tongueRootUp: 1 }),
  CH: pose({ jawRotation: .24, lipWiden: .08, lipRound: .38, lipPucker: .34,
    upperLipRaise: .27, tongueForward: .18, tongueUp: .37 }),
  SS: pose({ jawRotation: .14, lipWiden: .67, lipPress: .25,
    upperLipRaise: .33, tongueForward: .10, tongueUp: .34 }),
  NN: pose({ jawRotation: .13, lipWiden: .21, upperLipRaise: .13,
    tongueForward: .23, tongueUp: .65 }),
  LL: pose({ jawRotation: .30, lipWiden: .39, upperLipRaise: .22,
    tongueForward: .37, tongueUp: .95 }),
  RR: pose({ jawRotation: .22, lipRound: .33, lipPucker: .30,
    upperLipRaise: .09, tongueUp: .37 }),
  AA: pose({ jawRotation: .86, lipWiden: .19, lowerLipDrop: .26, upperLipRaise: .44 }),
  EE: pose({ jawRotation: .53, lipWiden: .61, lowerLipDrop: .17, upperLipRaise: .25 }),
  IH: pose({ jawRotation: .28, lipWiden: .72, upperLipRaise: .24, lowerLipDrop: .08 }),
  OH: pose({ jawRotation: .62, lipRound: .73, lipPucker: .44,
    lowerLipDrop: .31, upperLipRaise: .12 }),
  OU: pose({ jawRotation: .26, lipRound: .88, lipPucker: .83, lowerLipDrop: .06 }),
  'Â/Ơ': pose({ jawRotation: .43, lipWiden: .19, lowerLipDrop: .19,
    upperLipRaise: .08 }),
  'Ư': pose({ jawRotation: .23, lipWiden: .16, lipRound: .07, lipPucker: .04,
    lipPress: .10, upperLipRaise: .06 }),
} satisfies Record<HauViseme,Readonly<HauPose>>;

// Legacy direct indexing remains valid, but aliases never appear in routine
// gallery enumeration. Alias values reference the same immutable objects.
const compatibilityPoses = { ...canonicalPoses } as typeof canonicalPoses &
  Readonly<Record<LegacyHauViseme,Readonly<HauPose>>>;
for (const id of Object.keys(LEGACY_HAU_VISEME_ALIASES) as LegacyHauViseme[]) {
  Object.defineProperty(compatibilityPoses,id,{
    value: canonicalPoses[LEGACY_HAU_VISEME_ALIASES[id]], enumerable: false,
  });
}
export const HAU_VISEMES = Object.freeze(compatibilityPoses);

export function getHauVisemePose(id: string): Readonly<HauPose> | undefined {
  const canonical = resolveHauViseme(id);
  return canonical === undefined ? undefined : canonicalPoses[canonical];
}

export type HauCue = readonly [timeMs: number, viseme: HauVisemeId, strength?: number];
export type CanonicalHauCue = readonly [timeMs: number, viseme: HauViseme, strength?: number];
export interface HauTrack {
  readonly durationMs: number;
  readonly keys: readonly CanonicalHauCue[];
}

export function createHauPose(): HauPose {
  return { ...neutral };
}

function resetHauPose(out: HauPose): HauPose {
  for (const channel of HAU_POSE_CHANNELS) out[channel] = 0;
  return out;
}

function inUnitInterval(n: number): number {
  return Math.min(1, Math.max(0, n));
}

function smooth01(n: number): number {
  const t = inUnitInterval(n);
  return t * t * (3 - 2 * t);
}

/** Author-time guard: no duplicates, backwards keys, unbounded weight, or
 * unclosed onset/offset. Copies and freezes keys so a live pose is repeatable. */
export function createHauTrack(durationMs: number, keys: readonly HauCue[]): HauTrack {
  const first = keys[0], last = keys[keys.length - 1];
  if (keys.length < 2 || !Number.isFinite(durationMs) || durationMs <= 0 ||
      first[0] !== 0 || resolveHauViseme(first[1]) !== 'SIL' ||
      last[0] !== durationMs || resolveHauViseme(last[1]) !== 'SIL') {
    throw new Error('Hậu viseme track must begin and end neutral at exact clip boundaries');
  }
  let previous = -1;
  const canonical: CanonicalHauCue[] = [];
  for (const [time, viseme, strength] of keys) {
    const id = resolveHauViseme(viseme);
    if (!(time > previous && time <= durationMs) || !Number.isFinite(time) ||
        !id || (strength !== undefined && (!Number.isFinite(strength) || strength < 0 || strength > 1))) {
      throw new Error('Invalid Hậu viseme cue: times must increase and weights stay within [0,1]');
    }
    canonical.push(Object.freeze(strength === undefined ? [time,id] : [time,id,strength]));
    previous = time;
  }
  return Object.freeze({ durationMs, keys: Object.freeze(canonical) });
}

/**
 * Allocation-free, deterministic clip-time coarticulation. Adjacent cues
 * interpolate continuous anatomy controls with zero endpoint velocity;
 * time may seek or rewind without resetting previous state. Two adjacent
 * equal cues create an authored hold. Do not add a second long easing pass
 * in a runtime adapter: it would smear brief PP closures and pauses.
 */
export function sampleHauPose(track: HauTrack | undefined, seconds: number, out: HauPose): HauPose {
  const ms = seconds * 1000;
  if (!track || !Number.isFinite(ms) || ms <= 0 || ms >= track.durationMs) {
    return resetHauPose(out);
  }
  const keys = track.keys;
  let lo = 0, hi = keys.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (ms < keys[mid][0]) hi = mid;
    else lo = mid;
  }
  const from = keys[lo], to = keys[hi];
  const weight = smooth01((ms - from[0]) / (to[0] - from[0]));
  const a = (1 - weight) * (from[2] ?? 1);
  const b = weight * (to[2] ?? 1);
  const p = HAU_VISEMES[from[1]], q = HAU_VISEMES[to[1]];
  for (const channel of HAU_POSE_CHANNELS) out[channel] = p[channel] * a + q[channel] * b;

  // Physical contact wins over a compound silent cue: at a full seal the
  // jaw and lip levels cannot still be open and the tongue cannot poke out.
  const sealed = smooth01((out.lipSeal - .36) / .64);
  out.jawRotation *= 1 - sealed;
  out.lowerLipDrop *= 1 - sealed;
  out.upperLipRaise *= 1 - sealed;
  out.tongueForward *= 1 - sealed;
  out.tongueUp *= 1 - sealed;
  out.tongueRootUp *= 1 - sealed;
  return out;
}
