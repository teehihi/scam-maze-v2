import { describe, expect, it } from "vitest";
import { chapterReducer, createInitialState } from "../reducer";
import type { ChapterState, CoreAction } from "../types";
import { LAST_SUBMISSION_SCENARIO as scenario } from "./lastSubmission";
import { MISSION_01_OFFERS_CONFIG } from "./mission01Offers";
import { chapterStreetPeers, STREET_PEER_ITEM } from "./chapterStreetPeers";
import { resolveStoryNpcDialogue, type StoryNpcId } from "./storyCast";

const start = { type: "START_CHAPTER" } as const;
const use = (itemId: string, actionId: string): CoreAction => ({ type: "USE_DEVICE_ITEM", itemId, actionId });
const run = (...actions: CoreAction[]) => [start, ...actions].reduce((state, action) => {
  const result = chapterReducer(state, action, scenario);
  expect(result.accepted, result.reason).toBe(true);
  return result.state;
}, createInitialState(scenario));
const turn = (state: ChapterState, id: StoryNpcId) => resolveStoryNpcDialogue(id, {
  elapsedMinutes: scenario.initial!.resources.timeMinutes - state.resources.timeMinutes,
  thesisProgress: state.resources.thesisProgress, fatigue: state.resources.fatigue,
  money: state.resources.cash, flags: state.persistent, chapterStreetPeers: chapterStreetPeers(state),
});

describe("Chapter 1 outdoor Minh and Linh use canonical contact history", () => {
  it("uses ordered device timestamps to distinguish an after-breach Minh call", () => {
    const state = createInitialState(scenario);
    state.device.items["contact.minh"] = {
      arrivedAtMinute: 0, read: false, readAtMinute: null, done: ["call"], doneAt: { call: 151 },
    };
    state.device.items["page.fee"] = {
      arrivedAtMinute: 0, read: false, readAtMinute: null, done: ["enter-code"], doneAt: { "enter-code": 150 },
    };
    expect(chapterStreetPeers(state).minhCallAfterBreach).toBe(true);

    state.device.items["contact.minh"].doneAt = { call: 149 };
    expect(chapterStreetPeers(state).minhCallAfterBreach).toBe(false);
  });

  it("does not mistake a ring, reading Minh's SMS, or declining for a connected phone call", () => {
    const cold = run();
    const declined = run(use("contact.minh", "decline"), { type: "OPEN_DEVICE_ITEM", itemId: "msg.m02-minh-reminder" });
    const called = run(use("contact.minh", "call"));
    expect(turn(cold, "minh").lines[0].vi).toContain("Vụ khóa luận tới đâu rồi?");
    expect(turn(declined, "minh").lines[0].vi).toContain("có hẹn Cô Ba");
    expect(turn(declined, "minh").openingVoiceId).toBe("m02.minh.interview.reminder");
    expect(turn(called, "minh").lines[0].vi).toContain("điện thoại");
    expect(turn(called, "minh").openingVoiceId).toBe("m02.minh.after-call");
    expect(chapterStreetPeers(called).linhPhone).toBe("none");
  });

  it("recognizes only replies in Linh's phone chat, and distinguishes declining from asking", () => {
    const delivery = { type: "ADVANCE_TIME", minutes: MISSION_01_OFFERS_CONFIG.easyMoneyAtMinute } as const;
    const read = { type: "OPEN_DEVICE_ITEM", itemId: "msg.easy-money" } as const;
    const openOnly = run(delivery, read, use("msg.easy-money", "open-link"));
    const asked = run(delivery, read, use("msg.easy-money", "ask-linh"));
    const declined = run(delivery, use("msg.easy-money", "decline"));
    expect(chapterStreetPeers(openOnly).linhPhone).toBe("none");
    expect(turn(openOnly, "linh").lines[0].vi).toContain("có thử cái app");
    expect(turn(asked, "linh").lines[0].vi).toContain("300 nghìn");
    expect(turn(declined, "linh").lines[0].vi).toContain("bận làm khóa luận");
    expect(chapterStreetPeers(asked).minhPhone).toBe(false);
  });

  it("persists the explicitly selected reply through the canonical action log; Minh only opens M2 for interview topics", () => {
    const forRoute = use(STREET_PEER_ITEM.minh, "minh_m02_route");
    const warning = use(STREET_PEER_ITEM.minh, "minh_scam_warn");
    const a = run(forRoute);
    const b = run(warning);
    expect(a.world.missions["m02.the-ride"].status).toBe("open");
    expect(a.persistent.rideVerifiedIndependently).toBe(false);
    expect(b.world.missions["m02.the-ride"].status).toBe("locked");
    expect(turn(run(forRoute), "minh").lines).toEqual(turn(a, "minh").lines);
    expect(turn(a, "minh").lines[0].vi).toContain("Buýt 06");
    expect(turn(b, "minh").lines[0].vi).toContain("cổng UEH");
    expect(turn(a, "minh").replies.map((choice) => choice.id)).not.toContain("minh_m02_route");
    const twice = turn(run(forRoute, use(STREET_PEER_ITEM.minh, "minh_m02_coba")), "minh");
    expect(twice.replies.map((choice) => choice.id)).not.toContain("minh_m02_route");
    expect(twice.lines[0].vi).toContain("biên lai giả");
    expect(chapterReducer(a, forRoute, scenario).accepted).toBe(false);
    expect(chapterReducer(a, use(STREET_PEER_ITEM.minh, "linh_leave"), scenario).accepted).toBe(false);
  });

  it("Linh changes her later response to the chosen advice, without touching Minh's history", () => {
    const a = run(use(STREET_PEER_ITEM.linh, "linh_pushback"));
    const b = run(use(STREET_PEER_ITEM.linh, "linh_leave"));
    expect(turn(a, "linh").lines[0].vi).toContain("nghĩ lại lời bạn nói");
    expect(turn(b, "linh").lines[0].vi).toContain("không rủ");
    expect(chapterStreetPeers(a).minhReply).toBeNull();
  });
});

describe("Minh voice follows the live chapter context", () => {
  const peerContext = (overrides: Partial<NonNullable<Parameters<typeof resolveStoryNpcDialogue>[1]["chapterStreetPeers"]>> = {}) => ({
    minhPhone: false,
    linhPhone: "none" as const,
    minhReply: null,
    linhReply: null,
    ...overrides,
  });
  const resolveMinh = (flags: Partial<ChapterState["persistent"]> = {}, peers = peerContext(), thesisProgress = 60, fatigue = 12) =>
    resolveStoryNpcDialogue("minh", {
      elapsedMinutes: 0,
      thesisProgress,
      fatigue,
      money: 2_500_000,
      flags,
      chapterStreetPeers: peers,
    });
  const reply = (id: string, turn = resolveMinh()) => turn.replies.find((option) => option.id === id);

  it("uses a first greeting and a casual opening before any related story event", () => {
    const turn = resolveMinh();
    expect(turn.ambientVoiceId).toBe("m02.minh.proximity.first");
    expect(turn.openingVoiceId).toBe("m02.minh.street.casual");
  });

  it("does not bring up the suspicious email before it arrives", () => {
    expect(resolveMinh().replies.map((option) => option.id)).not.toContain("minh_scam_warn");
  });

  it("waits for Minh's call or reminder message before offering appointment directions", () => {
    expect(resolveMinh().replies.map((option) => option.id)).not.toContain("minh_m02_route");
    expect(resolveMinh().replies.map((option) => option.id)).not.toContain("minh_m02_coba");
    const reminder = resolveMinh({}, peerContext({ minhReminderRead: true }));
    expect(reminder.replies.map((option) => option.id)).toContain("minh_m02_route");
    expect(reminder.replies.map((option) => option.id)).toContain("minh_m02_coba");
  });

  it("uses the recorded voice for each thesis and interview choice", () => {
    expect(reply("minh_focus_tip")?.voiceId).toBe("m02.minh.thesis.flow");
    expect(reply("minh_leave")?.voiceId).toBe("m02.minh.thesis.encouragement");

    const interview = resolveMinh({ draftFinished: true }, peerContext({ minhReminderRead: true }));
    expect(interview.openingVoiceId).toBe("m02.minh.interview.reminder");
    expect(reply("minh_m02_route", interview)?.voiceId).toBe("m02.minh.minh_m02_route");
    expect(reply("minh_m02_coba", interview)?.voiceId).toBe("m02.minh.minh_m02_coba");
  });

  it("only plays account breach lines while the account is compromised", () => {
    const turn = resolveMinh({ accountCompromised: true, accountEverCompromised: true, loginCredentialsExposed: true });
    expect(turn.openingVoiceId).toBe("m02.minh.account.breach");
    expect(reply("minh_admit", turn)?.voiceId).toBe("m02.minh.account.containment");
    expect(reply("minh_check_backup", turn)?.voiceId).toBe("m02.minh.backup.reassurance");
    expect(reply("minh_leave", turn)?.voiceId).toBe("m02.minh.training-office");
  });

  it("uses the post-call security line only when the call followed the account breach", () => {
    const flags = { accountCompromised: true, accountEverCompromised: true, loginCredentialsExposed: true };
    expect(resolveMinh(flags).openingVoiceId).toBe("m02.minh.account.breach");
    expect(resolveMinh(flags, peerContext({ minhCallAfterBreach: true })).openingVoiceId).toBe("m02.minh.account.after-call");
  });

  it("uses a repeated greeting and a separate natural goodbye after a prior choice", () => {
    const turn = resolveMinh({}, peerContext({ minhReplies: ["minh_focus_tip"] }));
    expect(turn.ambientVoiceId).toBe("m02.minh.proximity.repeat");
    expect(reply("minh_leave_return", turn)?.voiceId).toBe("m02.minh.conversation.goodbye");
  });

  it("shows the backup answer only after the suspicious email arrives", () => {
    expect(reply("minh_check_backup")).toBeUndefined();
    const turn = resolveMinh({}, peerContext({ clearanceEmailArrived: true }));
    expect(reply("minh_check_backup", turn)?.voiceId).toBe("m02.minh.backup.reminder");
    expect(reply("minh_scam_warn", turn)?.voiceId).toBe("m02.minh.email.warning");
  });

  it.each([
    ["minh_m02_route", "m02.minh.route.follow-up"],
    ["minh_m02_coba", "m02.minh.receipt.follow-up"],
    ["minh_scam_warn", "m02.minh.email.follow-up"],
    ["minh_focus_tip", "m02.minh.thesis.check-in"],
  ])("uses the matching follow-up after %s", (priorReply, expectedVoiceId) => {
    const turn = resolveMinh({}, peerContext({ minhReminderRead: true, clearanceEmailArrived: true, minhReply: priorReply }));
    expect(turn.openingVoiceId).toBe(expectedVoiceId);
  });

  it("asks about account security after recovery, then stops using the breach warning", () => {
    const turn = resolveMinh({ accountEverCompromised: true, accountCompromised: false, loginCredentialsExposed: true });
    expect(turn.openingVoiceId).toBe("m02.minh.account.status");
    expect(turn.lines[0].en).toContain("any luck securing the account");
    expect(turn.lines[0].en).not.toContain("type our student portal password");
  });

  it("does not repeat a pre-interview reminder after the interview is completed", () => {
    const turn = resolveMinh({ draftFinished: true, interviewCompleted: true }, peerContext({ minhReminderRead: true, minhReply: "minh_m02_route" }));
    expect(turn.openingVoiceId).toBe("m02.minh.interview.completed");
    expect(turn.replies.map((option) => option.id)).not.toContain("minh_m02_route");
  });

  it("mentions a missed or rescheduled interview only when that state is recorded", () => {
    const beforeMiss = resolveMinh({ draftFinished: true }, peerContext({ minhReminderRead: true }));
    expect(beforeMiss.openingVoiceId).toBe("m02.minh.interview.reminder");
    const missed = resolveMinh({ interviewMissed: true }, peerContext({ minhPhone: true }));
    const rescheduled = resolveMinh({ interviewRescheduled: true });
    expect(missed.openingVoiceId).toBe("m02.minh.interview.recovery");
    expect(rescheduled.openingVoiceId).toBe("m02.minh.interview.recovery");
  });
});
