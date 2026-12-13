import type { MainStory } from "./mission03";
import type { Mission03V6LineId } from "./mission03V6Lines";
import { RENT_MEETING_MINUTE } from "./rentalMeeting";

export const RENT_DEPOSIT = 2_000_000;
export const LAST_CALL_MINUTE = RENT_MEETING_MINUTE + 4 * 60;
export const DEPOSIT_WAIT = 30;
export const depositSequences = {
  request: ["m03.s07.renter.01", "m03.s07.alex.01", "m03.s07.renter.02", "m03.s07.alex.02", "m03.s07.renter.03"],
  remind: ["m03.s07.renter.04", "m03.s07.alex.05", "m03.s07.renter.05", "m03.s07.alex.06", "m03.s07.renter.06", "m03.s07.alex.07", "m03.s07.renter.07"],
  paid: ["m03.s07.alex.03", "m03.s07.alex.04"],
  late: ["m03.s07.alex.08", "m03.s07.operator.01", "m03.s07.alex.09"],
  final: ["m03.s07.alex.10"],
} as const satisfies Record<string, readonly Mission03V6LineId[]>;

export interface Deposit {
  phase: "call" | "choose" | "deferred" | "linger" | "receipt" | "confirmSent" | "checkMessage" | "retry" | "unreachable";
  sequence?: keyof typeof depositSequences;
  index?: number;
  requestAt?: number;
  callbackAt?: number;
  paidAt?: number;
  messageAt?: number;
  unavailableAt?: number;
}
export const depositSteps = ["wait", "answer", "later", "heard", "pay", "defer", "confirm", "dial", "text", "retry"] as const;
export type DepositAction = { type: "STORY_DEPOSIT"; step: typeof depositSteps[number]; line?: string };

/** No new payment can be initiated when the unanswered appointment expires.
 * Do not interrupt a call, dismiss a receipt or skip a first request. */
export function depositExpired(d: Deposit | undefined, now: number) {
  return now >= LAST_CALL_MINUTE && d?.requestAt != null && d.paidAt == null &&
    (d.phase === "choose" || d.phase === "deferred" || d.phase === "linger");
}

/** Display-only, non-routable sample account. The game connects to no bank. */
export const RENT_DEPOSIT_ACCOUNT = "SIM-0421";

export function depositCanOpenBank(d: Deposit | undefined, now: number) {
  return d?.requestAt != null && d.paidAt === undefined && !depositExpired(d, now) &&
    (d.phase === "choose" || d.phase === "deferred" || d.phase === "linger");
}

export function depositDue(story: MainStory | undefined, now: number) {
  return !depositExpired(story?.deposit, now) && callbackDue(story, now);
}

// Previously accepted v3 logs can contain late callbacks/transfers. Keep
// replay deterministic; the live phone also checks the clock at dispatch.
function callbackDue(story: MainStory | undefined, now: number) {
  if (story?.phase !== "waiting" || story.waitStartedAt === undefined) return false;
  const deposit = story.deposit;
  if (!deposit) return now >= story.waitStartedAt + DEPOSIT_WAIT;
  return deposit.phase === "deferred" && now >= (deposit.callbackAt ?? Infinity);
}
/** Optional player-initiated wait. Never skips a call, choice or outstanding bill. */
export function rentalWaitMinutes(story: MainStory, now: number): number {
  if (story.phase !== "waiting" || story.waitStartedAt == null) return 0;
  const d = story.deposit;
  const next = !d ? story.waitStartedAt + DEPOSIT_WAIT : d.phase === "deferred" ? d.callbackAt
    : d.phase === "linger" ? LAST_CALL_MINUTE : undefined;
  return Math.max(0, Math.min(30, (next ?? now) - now));
}
export function depositLine(deposit?: Deposit) {
  if (deposit?.phase !== "call" || !deposit.sequence) return undefined;
  return depositSequences[deposit.sequence][deposit.index ?? 0];
}

export function progressDeposit(story: MainStory, action: DepositAction, now: number, available: number): MainStory | null {
  if (story.phase !== "waiting") return null;
  const d = story.deposit;
  const change = (patch: Partial<Deposit> & Pick<Deposit, "phase">): MainStory =>
    ({ ...story, deposit: { ...d, sequence: undefined, index: undefined, ...patch } });
  const call = (sequence: keyof typeof depositSequences) => change({ phase: "call", sequence, index: 0 });
  switch (action.step) {
    case "answer":
      return callbackDue(story, now) ? call(d?.requestAt == null ? "request" : "remind") : null;
    case "later":
      return callbackDue(story, now) ? change({ phase: "deferred", callbackAt: now + 5 }) : null;
    case "heard": {
      if (!d?.sequence || !action.line || action.line !== depositLine(d)) return null;
      const index = (d.index ?? 0) + 1;
      if (index < depositSequences[d.sequence].length) return change({ phase: "call", sequence: d.sequence, index });
      switch (d.sequence) {
        case "request": return change({ phase: "choose", requestAt: now });
        case "remind": return change({ phase: "linger" });
        case "late": return change({ phase: "checkMessage" });
        case "final":
        case "paid": return change({ phase: "unreachable", unavailableAt: now });
      }
      return null;
    }
    case "pay":
      if (!d || d.requestAt === undefined || d.paidAt !== undefined || available < RENT_DEPOSIT ||
        !["choose", "deferred", "linger"].includes(d.phase) || (d.phase === "linger" && now >= LAST_CALL_MINUTE)) return null;
      return change({ phase: "receipt", paidAt: now });
    case "defer":
      return d?.phase === "choose" ? change({ phase: "deferred", callbackAt: now + DEPOSIT_WAIT }) : null;
    case "confirm":
      return d?.phase === "receipt" ? change({ phase: "confirmSent", messageAt: now }) : null;
    case "dial":
      if (d?.phase === "confirmSent") return call("paid");
      return depositExpired(d, now) ? call("late") : null;
    case "text":
      return d?.phase === "checkMessage" ? change({ phase: "retry", messageAt: now }) : null;
    case "retry":
      return d?.phase === "retry" ? call("final") : null;
    default: return null;
  }
}
