import type { MainStory } from "./mission03";

export interface RentalCallEntry {
  atMinute: number;
  direction: "outgoing" | "incoming";
  status: "dialing" | "connecting" | "connected" | "answered" | "declined" | "missed" | "cancelled" | "failed";
}

/** Append a simulated attempt, never the number typed into the keypad. This is derived from the
 * accepted story log on Continue, not a separate localStorage record. Newest first. */
export function logCall(story: MainStory, atMinute: number, direction: RentalCallEntry["direction"],
  status: RentalCallEntry["status"]): MainStory {
  return { ...story, rentalCalls: [{ atMinute, direction, status }, ...(story.rentalCalls ?? []).slice(0, 29)] };
}

export function updateCall(story: MainStory, status: RentalCallEntry["status"]): MainStory {
  const [current, ...earlier] = story.rentalCalls ?? [];
  if (!current || current.status === status) return story;
  return { ...story, rentalCalls: [{ ...current, status }, ...earlier] };
}

/** Ending a call early is not equivalent to hearing the last cue. Meeting calls are retryable
 * at the gate. A suspended request is offered again later, from the interrupted line. */
export function controlCall(story: MainStory, step: "hangup" | "connect", now: number): MainStory | null {
  const meeting = story.phase === "calling";
  const d = story.deposit;
  if (!meeting && !(story.phase === "waiting" && d?.phase === "call" &&
      (d.sequence === "request" || d.sequence === "remind"))) return null;
  const status = story.rentalCalls?.[0]?.status;
  if (step === "connect") {
    return status === "dialing" || status === "connecting" ? updateCall(story, "connected") : null;
  }
  const interrupted = updateCall(story, status === "connected" ? "answered" : "cancelled");
  return meeting ? { ...interrupted, phase: "appointment" }
    : { ...interrupted, deposit: { ...d, phase: "deferred", callbackAt: now + 5 } };
}
