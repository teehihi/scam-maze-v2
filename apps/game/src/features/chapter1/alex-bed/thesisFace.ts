import type { GameLocale } from "@scammaze/shared-types";
import type { Mission01VoiceState } from "../voice/useMission01Voice";
import { mission01VoiceUrl } from "../voice/mission01Voice";
import { ALEX_THESIS_START_VI } from "./alexSpeech";
import type { AlexBedPresentation } from "./createAlexBedPresentation";
import { thesisExpression } from "./expressionBeats";

type Voice = Pick<Mission01VoiceState, "current" | "audible" | "recordingUrl" | "positionMs">;
type Face = Pick<AlexBedPresentation, "setSpeech" | "setExpression">;

/** Bind only the fitted recording. The chapter owns audio, pause/resume and the once-per-save queue. */
export function thesisClock(voice: Voice, locale: GameLocale, held: boolean) {
  return !held && locale === "vi" && voice.current === "thesisStart" && voice.audible &&
    voice.recordingUrl === mission01VoiceUrl("thesisStart", "vi")
    ? voice.positionMs : null;
}

/** One read of the same playback handle as the captions, including after a hold or seek.
 * Resetting speech also releases the brows, cheeks, gaze, lids and oral rig. */
export function sampleThesisFace(face: Face, milliseconds: number | null) {
  if (milliseconds === null || !Number.isFinite(milliseconds) || milliseconds < 0 ||
      milliseconds >= ALEX_THESIS_START_VI.durationMs) {
    face.setSpeech();
    return false;
  }
  const seconds = milliseconds / 1000;
  face.setSpeech(ALEX_THESIS_START_VI, seconds);
  face.setExpression(thesisExpression(seconds));
  return true;
}
