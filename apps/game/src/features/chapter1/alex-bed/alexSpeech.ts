import { createHauTrack, type HauTrack } from "../../citymap/saigonCentre/hauVisemes";

// Visual keys on the existing Mission 01 Vietnamese thesisStart recording's
// playback clock. The caller owns the audio, locale, pause, stop and seek.
export const ALEX_THESIS_START_VI: HauTrack = createHauTrack(4833, [
  // Được rồi.
  [0, "SIL"], [97, "SIL"], [156, "DD"], [210, "Ư"], [263, "Â/Ơ"], [301, "KK", .52],
  [352, "RR"], [439, "OH", .89], [521, "IH", .83], [613, "IH", .31], [698, "SIL"],
  // Cứ hoàn thành từng phần một.
  [1334, "SIL"], [1400, "KK"], [1460, "Ư"], [1534, "OU"], [1593, "AA", .83],
  [1653, "NN"], [1705, "TH"], [1774, "AA", .8], [1851, "NN"], [1901, "DD"],
  [1968, "Ư"], [2011, "NN"], [2060, "FF"], [2120, "Â/Ơ"], [2177, "NN"],
  [2213, "PP"], [2241, "PP"], [2313, "OH", .79], [2378, "DD", .72], [2440, "SIL"],
  // Audible breath between sentences.
  [2840, "SIL"], [2920, "OU", .56], [3000, "OU", .83], [3110, "OU", .47], [3230, "SIL"],
  // Mình làm được mà.
  [3570, "SIL"], [3640, "PP"], [3707, "IH"], [3750, "NN"], [3788, "LL"],
  [3846, "AA", .92], [3910, "PP"], [3936, "PP"], [3968, "DD"], [4020, "Â/Ơ"],
  [4082, "KK", .62], [4128, "PP"], [4167, "PP"], [4255, "AA"], [4363, "AA", .74],
  [4440, "AA", .32], [4525, "SIL"], [4833, "SIL"],
]);
