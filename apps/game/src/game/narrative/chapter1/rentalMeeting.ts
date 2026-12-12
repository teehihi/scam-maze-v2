import type { MainStory } from "./mission03";

// Elapsed minutes since Tuesday 17:00. There is no authored late-arrival failure.
export const RENT_MEETING_MINUTE = 47 * 60;
export const RENT_GATE = { x: -18.98, z: -139.48 };
export const meetingCall = [
  "m03.s05.renter.01", "m03.s05.alex.01", "m03.s05.renter.02", "m03.s05.alex.02", "m03.s05.renter.03",
] as const;
export type RentStep = "notes" | "reply" | "dial" | "heard";
export type RentAction = { type: "STORY_RENT"; step: RentStep; cursor: number };

export function atMarketGate(p?: { x: number; z: number }): boolean {
  return !!p && Math.hypot(p.x - RENT_GATE.x, p.z - RENT_GATE.z) <= 12;
}

// The world bridge verifies the physical approach to the gate before issuing "dial".
// Persist only authored turns & times: replay does not depend on a mounted street scene.
export function progressRental(story: MainStory, action: RentAction, now: number): MainStory | null {
  if (story.line !== null) return null;
  const { step, cursor } = action;
  if (step === "notes" && story.phase === "room" && cursor === 0) {
    return { ...story, phase: "listing", notesCompiledAt: now, rentReplies: [] };
  }
  if (step === "reply" && story.phase === "listing" && cursor === story.rentReplies?.length && cursor < 4) {
    return { ...story, phase: cursor === 3 ? "appointment" : "listing", rentReplies: [...story.rentReplies, now] };
  }
  if (step === "dial" && story.phase === "appointment" && now >= RENT_MEETING_MINUTE && cursor === 0) {
    return { ...story, phase: "calling", rentCallIndex: 0 };
  }
  if (step === "heard" && story.phase === "calling" && story.rentCallIndex === cursor && meetingCall[cursor]) {
    return cursor === meetingCall.length - 1
      ? { ...story, phase: "waiting", waitStartedAt: now, rentCallIndex: undefined }
      : { ...story, rentCallIndex: cursor + 1 };
  }
  return null;
}
