import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { mission03V6Lines } from '../../../../game/narrative/chapter1/mission03V6Lines';
import { riceVendorTracks } from './riceVendorTracks.generated';
import { createSpeechPose, sampleSpeechPose } from './visemeSampler';

it('pins each of the 19 × 2 facial performances to the exact V6 take and words', () => {
  const lines = Object.entries(mission03V6Lines).filter(([id])=>id.includes('.rice_vendor.'));
  expect(lines).toHaveLength(19);
  expect(Object.keys(riceVendorTracks)).toHaveLength(lines.length * 2);
  for (const lang of ['vi','en'] as const) for (const [id,text] of lines) {
    const track = riceVendorTracks[lang+':'+id];
    const audio = readFileSync('public/audio/mission02/'+lang+'/lines/'+id+'.mp3');
    expect(createHash('sha256').update(audio).update(text[lang]).digest('hex')).toBe(track.sha256);
    let last = -1, peak = 0;
    const face = createSpeechPose();
    for (const [ms] of track.keys) {
      expect(ms).toBeGreaterThan(last);
      expect(ms).toBeLessThanOrEqual(track.durationMs);
      peak = Math.max(peak, sampleSpeechPose(track,ms/1000,face).jawOpen);
      last = ms;
    }
    expect(peak).toBeGreaterThan(.1);
    expect(sampleSpeechPose(track,undefined,face)).toEqual(createSpeechPose());
    expect(sampleSpeechPose(track,track.durationMs/1000,face)).toEqual(createSpeechPose());
  }
});
