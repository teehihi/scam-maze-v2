import { createHauTrack, sampleHauPose, type HauPose } from './hauVisemes.ts';

// Adaptation of the existing stopped-GoGi greeting and table-indication track.
// The duration, cue times/weights, listening beat and customer gate are the
// same. This local track never starts any sound, TTS, UI or engine plugin.
export const HAU_SERVICE_SECONDS = 3.46;
export const HAU_SERVICE_RANGE = 4.8;

export const HAU_SERVICE_TRACK = createHauTrack(3460, [
  [0, 'SIL', 0], [384, 'SIL', 0],
  // “Dạ, em chào anh chị.”
  [436,'AA',.99], [494,'AA',.95], [539,'SIL',0],
  [578,'EE',.86], [618,'EE',.86], [654,'PP',1], [695,'PP',1],
  [728,'CH',.78], [770,'AA',.98], [807,'AA',.96], [851,'OH',.99], [887,'OH',.96],
  [927,'AA',.80], [977,'NN',.58], [1007,'CH',.62], [1055,'IH',.92], [1100,'IH',.82],
  [1165,'SIL',0],
  [1786,'SIL',0],
  // “Mời anh chị qua bàn này.” Ơ stays unrounded; the /w/ in qua briefly rounds.
  [1842,'PP',1], [1888,'PP',1], [1941,'Â/Ơ',.96], [1982,'Â/Ơ',.91], [2024,'IH',.77],
  [2071,'AA',.86], [2113,'NN',.65], [2154,'CH',.71], [2197,'IH',.91],
  [2263,'OU',1], [2322,'OU',.96], [2381,'AA',.96],
  [2434,'PP',1], [2472,'PP',1], [2527,'AA',.98], [2568,'AA',.94],
  [2613,'NN',.69], [2644,'NN',.65], [2686,'AA',.90], [2734,'AA',.85],
  [2782,'IH',.84], [2835,'IH',.64], [2904,'SIL',0], [3460,'SIL',0],
]);

export function sampleHauServicePose(
  remainingSeconds: number, customerPresent: boolean, out: HauPose,
): HauPose {
  const active = customerPresent && remainingSeconds > 0 && remainingSeconds <= HAU_SERVICE_SECONDS;
  return sampleHauPose(active ? HAU_SERVICE_TRACK : undefined, HAU_SERVICE_SECONDS - remainingSeconds, out);
}
