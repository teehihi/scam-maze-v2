import type { MainStory } from "./mission03";
import type { Mission03V6LineId } from "./mission03V6Lines";
import type { RiceMeal } from "./riceMeal";

type RiceLine = Extract<Mission03V6LineId, `m03.s08.${string}`>;
const question = "m03.s08.rice_vendor.03";
const responses = {
  paid: [
    "m03.s08.alex.02", "m03.s08.rice_vendor.04", "m03.s08.alex.03",
    "m03.s08.rice_vendor.05", "m03.s08.alex.04", "m03.s08.rice_vendor.06",
    "m03.s08.rice_vendor.07", "m03.s08.alex.05", "m03.s08.rice_vendor.08",
  ],
  unpaid: [
    "m03.s08.alex.06", "m03.s08.rice_vendor.09", "m03.s08.alex.07",
    "m03.s08.rice_vendor.10", "m03.s08.alex.08",
  ],
  private: ["m03.s08.alex.09", "m03.s08.rice_vendor.11"],
} as const satisfies Record<string, readonly RiceLine[]>;

export type RiceReply = "confide" | "private";
export interface RiceTalk {
  // A null line before a reply means the question has finished playing. It
  // must remain silent on Continue and wait indefinitely for a real choice.
  line: RiceLine | null;
  reply?: RiceReply;
}
export type RiceTalkAction = { type: "STORY_RICE" } & (
  | { step: "approach" }
  | { step: "heard"; line: string }
  | { step: "answer"; reply: RiceReply }
);

export function atRiceConversation(story?: MainStory): boolean {
  return story?.phase === "waiting" && story.deposit?.phase === "unreachable";
}

/** Interactions are issued only at the actual table. Replay cannot depend on a 3D renderer. */
export function progressRiceTalk(story: MainStory, meal: RiceMeal | undefined, action: RiceTalkAction): MainStory | null {
  if (!atRiceConversation(story) || (meal?.order && !meal.order.paid)) return null;
  const talk = story.riceTalk;
  const speak = (line: RiceLine | null, reply = talk?.reply): MainStory =>
    ({ ...story, riceTalk: { line, reply } });
  if (action.step === "approach") {
    if (talk) return null;
    // Seeing the menu or paying for an untouched dish isn't the same as eating.
    return speak(meal?.ateHere ? "m03.s08.rice_vendor.01" : "m03.s08.rice_vendor.02");
  }
  if (!talk) return null;
  const branch = (reply: RiceReply): readonly RiceLine[] =>
    reply === "private" ? responses.private : story.deposit?.paidAt != null ? responses.paid : responses.unpaid;
  if (action.step === "answer") {
    if (talk.line || talk.reply) return null;
    return speak(branch(action.reply)[0], action.reply);
  }
  if (!talk.line || action.line !== talk.line) return null;
  if (!talk.reply) {
    if (talk.line === question) return speak(null);
    if (talk.line === "m03.s08.alex.01") return speak(question);
    return speak("m03.s08.alex.01");
  }
  const sequence = branch(talk.reply);
  const index = sequence.indexOf(talk.line);
  if (index < 0) return null;
  if (index + 1 < sequence.length) return speak(sequence[index + 1]);
  return { ...speak(null), phase: "leavingMarket" };
}
