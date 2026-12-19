import { describe, expect, it } from 'vitest';
import {
  HAU_POSE_CHANNELS, HAU_RIG_LIMITS, HAU_VISEME_NAMES, HAU_VISEMES, OVR_VISEME_NAMES,
  createHauPose, createHauTrack, getHauVisemePose, resolveHauViseme, sampleHauPose,
} from './hauVisemes.ts';
import { HAU_SERVICE_SECONDS, HAU_SERVICE_TRACK, sampleHauServicePose } from './hauServiceSpeech.ts';
import { sampleHauQABlink, type HauQABlinkCue } from './hauVisemeQA.ts';

describe('Hậu catalog', () => {
  it('matches the ordered Meta OVR15 IDs plus three distinct local Vietnamese targets', () => {
    expect(OVR_VISEME_NAMES).toEqual([
      'sil','PP','FF','TH','DD','kk','CH','SS','nn','RR','aa','E','ih','oh','ou',
    ]);
    expect(HAU_VISEME_NAMES).toEqual([
      'SIL','PP','FF','TH','DD','KK','CH','SS','NN','LL','RR','AA','EE','IH','OH','OU','Â/Ơ','Ư',
    ]);
    expect(new Set(HAU_VISEME_NAMES).size).toBe(18);
    expect(Object.keys(HAU_VISEMES)).toEqual([...HAU_VISEME_NAMES]);
    expect(new Set(HAU_VISEME_NAMES.map(id => JSON.stringify(HAU_VISEMES[id]))).size).toBe(18);
    for (const id of HAU_VISEME_NAMES) {
      const pose = HAU_VISEMES[id];
      expect(Object.keys(pose)).toEqual(HAU_POSE_CHANNELS);
      for (const v of Object.values(pose)) expect(Number.isFinite(v) && v >= 0 && v <= 1).toBe(true);
    }
    expect(HAU_RIG_LIMITS.jawRotationRadians).toBeLessThan(Math.PI / 6);
    expect(HAU_VISEMES.KK.tongueRootUp).toBe(1);
    expect(HAU_VISEMES.KK.tongueUp).toBeLessThan(.1);
    expect(HAU_VISEME_NAMES.filter(id => HAU_VISEMES[id].tongueRootUp !== 0)).toEqual(['KK']);
    expect(HAU_VISEMES.LL.tongueUp).toBeGreaterThan(.9);
  });

  it('canonicalizes prior IDs without adding extra rows to the 18-target catalog', () => {
    for (const [previous,canonical] of [
      ['sil','SIL'],['kk','KK'],['nn','NN'],['aa','AA'],['E','EE'],
      ['ih','IH'],['oh','OH'],['ou','OU'],['viA','Â/Ơ'],['viU','Ư'],['viL','LL'],
    ] as const) {
      expect(resolveHauViseme(previous)).toBe(canonical);
      expect(getHauVisemePose(previous)).toBe(HAU_VISEMES[canonical]);
      expect(HAU_VISEMES[previous]).toBe(HAU_VISEMES[canonical]);
      expect(Object.keys(HAU_VISEMES)).not.toContain(previous);
    }
    expect(resolveHauViseme('A\u0302/O\u031b')).toBe('Â/Ơ');
    expect(resolveHauViseme('U\u031b')).toBe('Ư');
    expect(resolveHauViseme('toString')).toBeUndefined();
  });

  it('separates jaw opening, sealing, spreading, rounding, teeth contact and tongue placement', () => {
    const p = HAU_VISEMES;
    expect(p.SIL).toEqual(createHauPose());
    expect(p.PP.lipSeal).toBe(1);
    expect(p.PP.jawRotation).toBe(0);
    expect(p.FF.lowerLipRaise).toBeGreaterThan(.6);
    expect(p.FF.lipSeal).toBe(0);
    expect(p.TH.tongueForward).toBeGreaterThan(p.DD.tongueForward + .5);
    expect(p.DD.tongueUp).toBeGreaterThan(p.KK.tongueUp + .4);
    expect(p.SS.lipWiden).toBeGreaterThan(p.CH.lipWiden + .4);
    expect(p.AA.jawRotation).toBeGreaterThan(p.EE.jawRotation + .25);
    expect(p.EE.jawRotation).toBeGreaterThan(p.IH.jawRotation + .15);
    expect(p.IH.lipWiden).toBeGreaterThan(p.EE.lipWiden);
    expect(p.OH.jawRotation).toBeGreaterThan(p.OU.jawRotation + .25);
    expect(p.OU.lipPucker).toBeGreaterThan(p.OH.lipPucker + .25);
    expect(p['Â/Ơ'].lipRound).toBe(0);
    expect(p['Ư'].lipPucker).toBeLessThan(p.OU.lipPucker - .6);
    expect(p.LL.tongueUp).toBeGreaterThan(p.NN.tongueUp + .2);
    expect(p.LL.tongueForward).toBeLessThan(p.TH.tongueForward);
  });
});

describe('authored mouth track', () => {
  const track = createHauTrack(520, [
    [0,'sil'], [100,'aa'], [200,'aa'], [290,'PP'], [400,'TH'], [520,'sil'],
  ]);

  it('interpolates without overshooting and keeps exact non-sticky pauses under seeks', () => {
    const out = createHauPose();
    expect(sampleHauPose(track,.15,out)).toBe(out);
    expect(out).toEqual(HAU_VISEMES.AA);
    const sample = (s: number) => ({ ...sampleHauPose(track,s,out) });
    expect(sample(.001).jawRotation).toBeLessThan(.002);
    expect(sample(.05).jawRotation).toBeCloseTo(HAU_VISEMES.AA.jawRotation / 2);
    expect(sample(.288).jawRotation).toBeLessThan(.001); // closure suppresses the jaw
    expect(sample(.29)).toEqual(HAU_VISEMES.PP);
    expect(sample(.4)).toEqual(HAU_VISEMES.TH);
    const beforeSeek = sample(.258);
    for (const s of [0,.52,.65,NaN,Infinity,-2]) expect(sample(s)).toEqual(createHauPose());
    expect(sample(.258)).toEqual(beforeSeek);
    expect(sampleHauPose(undefined,.29,out)).toEqual(createHauPose());
    for (let n = 0; n < 520; n++) {
      expect(Object.values(sample(n / 1000)).every(v => v >= 0 && v <= 1)).toBe(true);
    }
  });

  it('normalizes once while preserving independently sampled tongue-root motion', () => {
    const oldTrack = createHauTrack(450,[[0,'sil'],[100,'kk'],[200,'viL'],[300,'PP'],[450,'sil']]);
    const newTrack = createHauTrack(450,[[0,'SIL'],[100,'KK'],[200,'LL'],[300,'PP'],[450,'SIL']]);
    expect(oldTrack.keys).toEqual(newTrack.keys);
    const oldPose = createHauPose(), newPose = createHauPose();
    for (const t of [.3,.12,0,.19,.449,-4,.1,.45,.2,.1]) {
      expect(sampleHauPose(oldTrack,t,oldPose)).toEqual(sampleHauPose(newTrack,t,newPose));
    }
    expect(sampleHauPose(oldTrack,.10,oldPose).tongueRootUp).toBe(1);
    expect(sampleHauPose(oldTrack,.20,oldPose).tongueRootUp).toBe(0);
    expect(oldPose.tongueUp).toBeGreaterThan(.9);
    expect(sampleHauPose(oldTrack,.30,oldPose).tongueRootUp).toBe(0);
  });

  it('rejects unordered or unbounded track data before playback', () => {
    expect(() => createHauTrack(150,[[0,'aa'],[150,'sil']])).toThrow();
    expect(() => createHauTrack(150,[[0,'sil'],[75,'aa'],[75,'PP'],[150,'sil']])).toThrow();
    expect(() => createHauTrack(150,[[0,'sil'],[75,'aa',2],[150,'sil']])).toThrow();
    expect(() => createHauTrack(150,[[0,'sil'],[150,'sil',NaN]])).toThrow();
  });

  it('keeps the existing service beat, natural Vietnamese cues, and silent customer gate', () => {
    const out = createHauPose();
    const at = (time: number, customer = true) =>
      ({ ...sampleHauServicePose(HAU_SERVICE_SECONDS - time,customer,out) });
    expect(HAU_SERVICE_TRACK.keys.some(([,id]) => id === 'TH')).toBe(false);
    expect(HAU_SERVICE_TRACK.keys.some(([,id]) => id === 'LL' || id === 'Ư')).toBe(false);
    expect(at(.46).jawRotation).toBeGreaterThan(.8);
    expect(at(.67).lipSeal).toBe(1);
    expect(at(.866).lipRound).toBeGreaterThan(.7);
    // Hậu's IH was softened after fitting the wider arch: still visibly
    // stretched versus rounded vowels, but not a full grin during speech.
    expect(at(1.07).lipWiden).toBeGreaterThan(.6);
    expect(at(1.07).lipWiden).toBeLessThan(.7);
    expect(at(1.97).lipRound).toBe(0);
    expect(at(2.3).lipPucker).toBeGreaterThan(.79);
    expect(at(2.46).lipSeal).toBe(1);
    for (const t of [0,.22,1.40,1.65,3.10,3.46,5]) expect(at(t)).toEqual(createHauPose());
    expect(at(.46,false)).toEqual(createHauPose());
  });
});


describe('optional private blink QA', () => {
  const cues: readonly HauQABlinkCue[] = [
    { startSeconds:1.34, closeSeconds:.085, holdSeconds:.018, reopenSeconds:.14, closure:.84 },
  ];
  it('is smooth and exact under seek without altering any mouth pose', () => {
    expect(sampleHauQABlink(1.31,cues)).toBe(0);
    expect(sampleHauQABlink(1.425,cues)).toBeCloseTo(.84);
    expect(sampleHauQABlink(1.70,cues)).toBe(0);
    const early = sampleHauQABlink(1.39,cues);
    const late = sampleHauQABlink(1.48,cues);
    expect(early).toBeGreaterThan(0);
    expect(late).toBeGreaterThan(0);
    expect(sampleHauQABlink(NaN,cues)).toBe(0);
    expect(sampleHauQABlink(1.39,cues)).toBe(early);
    expect(sampleHauServicePose(HAU_SERVICE_SECONDS - 1.39,true,createHauPose())).toEqual(createHauPose());
  });
});
