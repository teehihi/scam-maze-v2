import { mission02VoiceUrl } from "../../../chapter1/voice/mission02Voice";
import { landlordTracks } from "./landlordTracks.generated";
import { createSpeechPose, sampleSpeechPose, type SpeechPose } from "./visemeSampler";

export type LandlordViseme = SpeechPose;
export const createLandlordViseme = createSpeechPose;

/** Choose the *recording*, not the UI language. A reused dialogue key alone is insufficient. */
export function landlordTrackId(voiceId?: string | null, clipUrl?: string): string | undefined {
  if (!voiceId || !clipUrl || !Object.hasOwn(landlordTracks, voiceId)) return undefined;
  if (clipUrl === mission02VoiceUrl(voiceId, "vi")) return voiceId;
  if (clipUrl === mission02VoiceUrl(voiceId, "en")) return "en:" + voiceId;
  return undefined;
}

export function sampleLandlordViseme(id: string | undefined, playbackSeconds: number | undefined, out: LandlordViseme): LandlordViseme {
  const track = id && Object.hasOwn(landlordTracks, id) ? landlordTracks[id] : undefined;
  return sampleSpeechPose(track, playbackSeconds, out);
}
