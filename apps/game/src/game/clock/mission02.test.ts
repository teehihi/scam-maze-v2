// Mission 02 "THE RIDE": the tracked trip, the unregistered fare, independent confirmation and
// the appointment window. Runs the real reducer on the real mission content.
import { describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_SCENARIO } from "../narrative/chapter1/lastSubmission";
import {
  MISSION_02_CONFIG,
  MISSION_02_DEVICE_ITEMS,
  MISSION_02_EVENTS,
  MISSION_02_LEDGER_LABELS,
  MISSION_02_MISSIONS,
  MISSION_03_HOME,
} from "../narrative/chapter1/mission02";
import { localizeScenario, narrativeTextEntries } from "../narrative/localize";
import { DEPOSIT_WAIT, depositSequences, LAST_CALL_MINUTE, RENT_DEPOSIT, type DepositAction } from "../narrative/chapter1/rentalDeposit";
import { meetingCall, RENT_MEETING_MINUTE } from "../narrative/chapter1/rentalMeeting";
import { storyTurn } from "../narrative/chapter1/mission03";
import { returnChoices, returnLine } from "../narrative/chapter1/returnRide";
import { encodeProgress, restoreProgress } from "../saves/chapterProgress";
import { chapterReducer, createInitialState } from "../narrative/reducer";
import { selectDeviceView, validateDeviceContent } from "../narrative/device";
import { selectClosedMissions, selectOpenMissions, settleWorld, validateWorldContent } from "../narrative/world";
import type { ChapterState, CoreAction, ScenarioDefinition } from "../narrative/types";
import { LAST_SUBMISSION_NARRATIVE_VI } from "../../i18n/narrative/lastSubmission.vi";

// The suite-wide setup replaces the Vietnamese overlay with a fixture; this file checks the real one.
vi.mock("../../i18n/narrative/lastSubmission.vi", async (importOriginal) => importOriginal());

const S = LAST_SUBMISSION_SCENARIO;
/**
 * Mission 02 on its own. The full chapter is validated below, but its Mission 01 deadline
 * (Wednesday 06:00) deducts overnight-work time before Mission 02 opens, which would move the
 * wall clock this suite reasons about. These tests are about the ride, so they run the mission's
 * own events and missions against the real device items and flags.
 */
const M02: ScenarioDefinition = {
  ...S,
  events: (S.events ?? []).filter((event) => MISSION_02_EVENTS.some((def) => def.id === event.id)),
  missions: (S.missions ?? []).filter((mission) => MISSION_02_MISSIONS.some((def) => def.id === mission.id)),
};

const START: CoreAction = { type: "START_CHAPTER" };
const advance = (minutes: number): CoreAction => ({ type: "ADVANCE_TIME", minutes });
const open = (itemId: string): CoreAction => ({ type: "OPEN_DEVICE_ITEM", itemId });
const use = (itemId: string, actionId: string): CoreAction => ({ type: "USE_DEVICE_ITEM", itemId, actionId });
/** Wednesday 11:05: the mission is open and the stop is reachable. */
const OPEN_AT = advance(MISSION_02_CONFIG.opensAtMinute + 5);

function run(actions: CoreAction[], scenario: ScenarioDefinition = M02): ChapterState {
  return actions.reduce((state, action) => {
    const result = chapterReducer(state, action, scenario);
    expect(result.accepted, `${action.type}: ${result.reason ?? ""}`).toBe(true);
    return result.state;
  }, createInitialState(scenario));
}

const mission = (state: ChapterState, scenario: ScenarioDefinition = M02) =>
  selectOpenMissions(state, scenario).find((view) => view.id === "m02.the-ride");

/** Wednesday 11:09: the offer has been heard and the driver's number kept, no money spent yet. */
const MET_DRIVER = [START, OPEN_AT, use("map.bus06-stop", "ask-driver"), use("contact.driver", "save-number")] as const;

describe("Mission 02 content", () => {
  it("is valid world and device content", () => {
    expect(validateWorldContent(S)).toEqual([]);
    expect(validateDeviceContent(S)).toEqual([]);
  });

  it("opens on Wednesday morning with the interview on the calendar", () => {
    const state = run([START, OPEN_AT]);
    const view = mission(state);
    expect(view?.path).toBe("default");
    const calendar = selectDeviceView(state, M02, "phone").apps.calendar;
    expect(calendar.map((item) => item.id)).toContain("cal.m02-interview");
  });

  it("leaves the fare facts and the offer on the phone before any decision", () => {
    const state = run([START, OPEN_AT, open("map.bus06-stop")]);
    const map = selectDeviceView(state, M02, "phone").apps.map;
    expect(map.map((item) => item.id)).toContain("map.bus06-stop");
    // The ride offer only exists after the player asks the driver, never by itself.
    expect(map.map((item) => item.id)).not.toContain("ride.off-platform");
  });

  it("records the offer and the save as evidence only when the player saves them", () => {
    const before = run([START, OPEN_AT, use("map.bus06-stop", "ask-driver")]);
    expect(before.persistent.rideEvidenceSaved).toBe(false);
    const after = run([START, OPEN_AT, use("map.bus06-stop", "ask-driver"), use("msg.m02-driver-offer", "save-offer")]);
    expect(after.persistent.rideEvidenceSaved).toBe(true);
    expect(selectDeviceView(after, M02, "phone").apps.files.map((item) => item.id)).toContain("file.m02-ride-record");
  });

  it("confirms the appointment through the number already in the notes", () => {
    const state = run([START, OPEN_AT, use("contact.coba", "confirm")]);
    expect(state.persistent.rideVerifiedIndependently).toBe(true);
    expect(mission(state)?.path).toBe("verified");
    // Confirming is done; reaching the market office is the step left.
    expect(mission(state)?.current?.id).toBe("arrive");
  });

  it("does not let the player travel before the mission opens", () => {
    const state = run([START, advance(MISSION_02_CONFIG.travelFromMinute - 10), use("map.bus06-stop", "read-board")]);
    const result = chapterReducer(state, use("travel.bus06", "pay-fare"), M02);
    expect(result.accepted).toBe(false);
    expect(result.reason).toBe("This action is not available now.");
    // The early attempt changes nothing.
    expect(result.state).toBe(state);
  });

  it("accepts reaching Cô Ba on foot only once the scheduled slot opens", () => {
    const office = use("travel.coba-office", "arrive");
    const tooEarly = run([START, advance(MISSION_02_CONFIG.interviewStartMinute - 1)]);
    expect(chapterReducer(tooEarly, office, M02).accepted).toBe(false);
    const atMarket = run([START, advance(MISSION_02_CONFIG.interviewStartMinute), office]);
    expect(atMarket.device.location).toBe("district5");
    expect(atMarket.persistent.interviewArrived).toBe(true);
    expect(atMarket.device.items["travel.bus06"].done).toEqual([]);
    const opened = chapterReducer(atMarket, use("interview.coba", "start"), M02);
    expect(opened.accepted).toBe(true);
  });

  it("records tracked arrival before the interview and keeps legacy questions off both devices", () => {
    const actions = [START, OPEN_AT, use("map.bus06-stop", "read-board")];
    const base = run(actions);
    const timeBefore = base.resources.timeMinutes;
    const cashBefore = base.resources.cash;
    const paid = run([...actions, use("travel.bus06", "pay-fare")]);
    const arrived = run([...actions, use("travel.bus06", "pay-fare"), use("travel.bus06", "arrive")]);
    expect(paid.persistent.interviewArrived).toBe(false);
    expect(paid.persistent.interviewCompleted).toBe(false);
    expect(arrived.persistent.interviewArrived).toBe(true);
    expect(arrived.persistent.interviewCompleted).toBe(false);
    expect(arrived.resources.timeMinutes).toBe(timeBefore - MISSION_02_CONFIG.busRideMinutes);
    expect(arrived.resources.cash).toBe(cashBefore - MISSION_02_CONFIG.busFareVnd);
    expect(arrived.device.location).toBe("district5");

    const started = run([
      ...actions,
      use("travel.bus06", "pay-fare"),
      use("travel.bus06", "arrive"),
      use("interview.coba", "start"),
    ]);
    expect(started.persistent.interviewStarted).toBe(true);
    expect(started.persistent.interviewCompleted).toBe(false);
    for (const device of ["phone", "laptop"] as const) {
      expect(selectDeviceView(started, M02, device).apps.files.map((item) => item.id)).not.toContain("interview.coba");
    }
    const replay = chapterReducer(started, use("interview.coba", "ask-transfer"), M02);
    expect(replay.accepted).toBe(true);
    expect(replay.state.resources.evidence).toBe(started.resources.evidence + 1);
    expect(replay.state.story).toMatchObject({ phase: "invitation", asked: ["coba_transfer_check"] });
    expect(chapterReducer(replay.state, use("interview.coba", "ask-process"), M02).accepted).toBe(false);
    expect(replay.state.persistent.interviewCompleted).toBe(false);
    expect(selectClosedMissions(replay.state, M02)).toEqual([]);
  });

  it("charges the unregistered ride in cash, loses more time and ends away from the meeting point", () => {
    const base = run([...MET_DRIVER]);
    const cashBefore = base.resources.cash;
    const timeBefore = base.resources.timeMinutes;
    const state = run([...MET_DRIVER, use("ride.off-platform", "take-ride")]);
    expect(state.persistent.ridePaidOffPlatform).toBe(true);
    expect(state.resources.cash).toBe(cashBefore - MISSION_02_CONFIG.unofficialFareVnd);
    expect(state.resources.timeMinutes).toBe(timeBefore - MISSION_02_CONFIG.unofficialRideMinutes);
    // The trip is not finished: the driver stopped short of the office.
    expect(state.persistent.interviewCompleted).toBe(false);
    expect(mission(state)?.path).toBe("off-platform");
  });

  it("lets the real Super Cub take a Tuesday passenger without opening the interview", () => {
    const met = [START, use("map.bus06-stop", "ask-driver")];
    const base = run(met);
    expect(chapterReducer(base, use("ride.off-platform", "take-ride"), M02).accepted).toBe(false);
    const arrived = run([...met, { type: "ARRIVE_ON_SUPER_CUB", minutesRidden: 3 }]);
    expect(arrived.resources.cash).toBe(base.resources.cash - MISSION_02_CONFIG.unofficialFareVnd);
    const walked = chapterReducer(arrived, { type: "RESOLVE_SUPER_CUB_STOP", choice: "walk" }, M02);
    expect(walked.accepted).toBe(true);
    expect(chapterReducer(walked.state, use("interview.coba", "start"), M02).accepted).toBe(false);
  });

  it("settles only the unplayed minutes of the physical Super Cub ride, once", () => {
    const base = run([...MET_DRIVER]);
    const ridden = { type: "ARRIVE_ON_SUPER_CUB", minutesRidden: 3 } as const;
    const arrived = run([...MET_DRIVER, advance(3), ridden]);
    expect(arrived.resources.cash).toBe(base.resources.cash - MISSION_02_CONFIG.unofficialFareVnd);
    expect(arrived.resources.timeMinutes).toBe(base.resources.timeMinutes - MISSION_02_CONFIG.unofficialRideMinutes);
    expect(arrived.device.items["ride.wrong-stop"]).toBeDefined();
    expect(arrived.persistent.interviewArrived).not.toBe(true);
    expect(chapterReducer(arrived, ridden, M02).accepted).toBe(false);
    expect(chapterReducer(base, { ...ridden, minutesRidden: -1 }, M02).accepted).toBe(false);
    const phone = selectDeviceView(arrived, M02, "phone");
    expect(phone.apps.map.some((item) => item.id.startsWith("ride."))).toBe(false);
    expect(phone.bank.ledger.some((entry) => entry.itemId === "ride.off-platform")).toBe(false);
    expect(chapterReducer(arrived, use("ride.wrong-stop", "pay-extra"), M02).accepted).toBe(false);
    const paid = chapterReducer(arrived, { type: "RESOLVE_SUPER_CUB_STOP", choice: "pay-extra" }, M02);
    expect(paid.accepted).toBe(true);
    expect(paid.state.resources.cash).toBe(arrived.resources.cash - 30_000);
    expect(chapterReducer(paid.state, { type: "RESOLVE_SUPER_CUB_STOP", choice: "walk" }, M02).accepted).toBe(false);
  });

  it("reaches the market office on foot after the wrong stop, and only the internal ledger keeps the cash fare", () => {
    const actions = [...MET_DRIVER, use("ride.off-platform", "take-ride"), use("ride.wrong-stop", "walk")];
    const state = run(actions);
    expect(state.persistent.interviewArrived).toBe(true);
    expect(state.persistent.interviewCompleted).toBe(false);
    const ledger = state.device.ledger;
    expect(ledger.map((entry) => entry.label)).toContain("ledger.unofficial-ride");
    expect(selectDeviceView(state, M02, "phone").bank.ledger).toEqual([]);
    expect(ledger.every((entry) => entry.counterparty !== "")).toBe(true);
    // The interview still has to happen face to face.
    const replay = run([...actions, use("interview.coba", "start"), use("interview.coba", "ask-process")]);
    expect(replay.persistent.interviewCompleted).toBe(false);
    expect(mission(replay)?.path).toBe("invitation");
  });

  it("records a missed appointment at 12:30 without ending the mission", () => {
    const state = run([START, advance(MISSION_02_CONFIG.interviewEndMinute + 1)]);
    expect(state.persistent.interviewMissed).toBe(true);
    // It is recoverable: the mission stays open for the late/rescheduled conversation.
    expect(selectClosedMissions(state, M02)).toEqual([]);
    expect(mission(state)?.id).toBe("m02.the-ride");
  });

  it("keeps an interview already underway open across 12:30", () => {
    const state = run([
      START, OPEN_AT, use("travel.bus06", "pay-fare"), use("travel.bus06", "arrive"),
      use("interview.coba", "start"), advance(75),
    ]);
    expect(state.persistent.interviewMissed).toBe(false);
    expect(mission(state)?.path).toBe("interview-in-progress");
    expect(mission(state)?.current?.id).toBe("ask");
  });

  it("sends in Messages, waits for a reply, then offers the approved interview", () => {
    const late = [START, advance(MISSION_02_CONFIG.interviewEndMinute + 1)];
    const request = { type: "SEND_COBA_RESCHEDULE", roll: 25 } as const;
    const unread = run(late);
    expect(mission(unread)?.current?.id).toBe("request");
    expect(chapterReducer(unread, request, M02).accepted).toBe(false);
    expect(chapterReducer(unread, use("msg.coba-reschedule", "request"), M02).accepted).toBe(false);
    const before = [...late, open("msg.coba-reschedule"), request];
    const pending = run(before);
    expect(pending.persistent.interviewRescheduled).toBe(false);
    expect(mission(pending)?.current?.id).toBe("wait");
    expect(selectDeviceView(pending, M02, "phone").apps.calendar.map((item) => item.id)).toContain("cal.m02-interview");
    expect(selectDeviceView(pending, M02, "phone").apps.calendar.map((item) => item.id)).not.toContain("cal.m02-interview-updated");
    const thread = (state: ChapterState) => selectDeviceView(state, M02, "phone").apps.messages.find((item) => item.id === "msg.coba-reschedule")!;
    expect(thread(pending).conversation.map((line) => line.speaker)).toEqual(["alex"]);
    expect(chapterReducer(pending, request, M02).accepted).toBe(false);
    expect(run([...before, advance(1)]).persistent.interviewMissed).toBe(true);
    const accepted = run([...before, advance(MISSION_02_CONFIG.rescheduleResponseMinutes)]);
    expect(accepted.persistent.interviewRescheduled).toBe(true);
    expect(accepted.persistent.interviewMissed).toBe(false);
    expect(mission(accepted)?.path).toBe("reschedule-replied");
    expect(thread(accepted).conversation.map((line) => line.speaker)).toEqual(["alex", "other"]);
    expect(thread(accepted).conversation.at(-1)?.text).toContain("before 2 pm");
    const calendar = selectDeviceView(accepted, M02, "phone").apps.calendar;
    expect(calendar.map((item) => item.id)).not.toContain("cal.m02-interview");
    expect(calendar.find((item) => item.id === "cal.m02-interview-updated")).toMatchObject({
      startsAtMinute: MISSION_02_CONFIG.interviewEndMinute + 1 + MISSION_02_CONFIG.rescheduleResponseMinutes,
      endsAtMinute: MISSION_02_CONFIG.missionDeadlineMinute,
    });
  });

  it("replays a refusal without rerolling and cancels only the interview mission", () => {
    const actions: CoreAction[] = [
      START, advance(MISSION_02_CONFIG.interviewEndMinute + 1), open("msg.coba-reschedule"),
      { type: "SEND_COBA_RESCHEDULE", roll: 24 }, advance(MISSION_02_CONFIG.rescheduleResponseMinutes),
    ];
    const refused = run(actions);
    expect(refused.status).toBe("playing");
    expect(refused.persistent.interviewCanceled).toBe(true);
    expect(refused.persistent.interviewRescheduled).toBe(false);
    expect(refused.world.missions["m02.the-ride"].status).toBe("failed");
    expect(selectDeviceView(refused, M02, "phone").apps.calendar.filter((item) => item.id.startsWith("cal.m02-interview"))).toEqual([]);
    expect(selectDeviceView(refused, M02, "phone").apps.messages.find((item) => item.id === "msg.coba-reschedule")?.conversation.at(-1)?.text).toContain("cancel");
    expect(run(refused.events.map((entry) => entry.action)).world).toEqual(refused.world);
  });

  it("keeps a rescheduled visit open after the booking deadline", () => {
    const late = run([START, advance(MISSION_02_CONFIG.interviewEndMinute + 1)]);
    expect(late.persistent.interviewMissed).toBe(true);
    const afterArrival = run([
      START,
      advance(MISSION_02_CONFIG.interviewEndMinute + 1),
      use("travel.bus06", "pay-fare"),
      use("travel.bus06", "arrive"),
    ]);
    expect(afterArrival.persistent.interviewArrived).toBe(true);
    expect(afterArrival.persistent.interviewMissed).toBe(true);
    // Missed does not falsely complete the interview.
    expect(afterArrival.persistent.interviewCompleted).toBe(false);
    const rescheduled = run([
      START,
      advance(MISSION_02_CONFIG.interviewEndMinute + 1),
      use("travel.bus06", "pay-fare"),
      use("travel.bus06", "arrive"),
      use("interview.coba", "reschedule"),
    ]);
    expect(rescheduled.persistent.interviewRescheduled).toBe(true);
    expect(rescheduled.persistent.interviewMissed).toBe(false);
    expect(rescheduled.persistent.interviewCompleted).toBe(false);
    const underway = run([
      ...rescheduled.events.map((entry) => entry.action),
      use("interview.coba", "start-rescheduled"),
      use("interview.coba", "ask-exception"),
      advance(90),
    ]);
    expect(underway.persistent.interviewCompleted).toBe(false);
    expect(underway.persistent.interviewMissed).toBe(false);
    expect(mission(underway)).toMatchObject({ path: "invitation", minutesLeft: null });
    expect(selectClosedMissions(underway, M02)).toEqual([]);
  });

  it("still fails at 14:00 if the interview never began", () => {
    const expired = run([START, advance(MISSION_02_CONFIG.missionDeadlineMinute)]);
    expect(expired.persistent.interviewMissed).toBe(true);
    expect(expired.world.missions["m02.the-ride"].status).toBe("failed");
    expect(mission(expired)).toBeUndefined();
  });

  it.each([
    ["en", "A PLACE TO CALL HOME", "Return to the boarding house, compile the interview notes and continue working on the thesis."],
    ["vi", "AN CƯ LẠC NGHIỆP", "Trở về phòng trọ, tổng hợp nội dung phỏng vấn và tiếp tục hoàn thiện khóa luận."],
  ])("settles the market farewell and the trip upstairs in %s", (language, title, objective) => {
    const chapter = language === "vi" ? localizeScenario(S, LAST_SUBMISSION_NARRATIVE_VI) : S;
    const scenario = {
      ...chapter,
      events: M02.events,
      missions: chapter.missions?.filter((m) => m.id === "m02.the-ride" || m.id === MISSION_03_HOME.id),
    };
    const home = (state: ChapterState) => selectOpenMissions(state, scenario).find((m) => m.id === MISSION_03_HOME.id);
    // Feed persistent milestones directly to the clock independently of dialogue pacing.
    const reached = (state: ChapterState, key: keyof ChapterState["persistent"]) =>
      settleWorld({ ...state, persistent: { ...state.persistent, [key]: true } }, scenario).state;
    const started = run([
      START,
      advance(MISSION_02_CONFIG.interviewStartMinute),
      use("travel.coba-office", "arrive"),
      use("interview.coba", "start"),
    ], scenario);
    const walk = reached(started, "marketGuideStarted");
    expect(mission(walk, scenario)?.current?.id).toBe("follow");
    const delivery = reached(walk, "fishStallReached");
    expect(mission(delivery, scenario)?.current?.id).toBe("delivery");
    expect(home(delivery)).toBeUndefined();

    const goodbye = reached(delivery, "interviewCompleted");
    expect(goodbye.world.missions["m02.the-ride"].status).toBe("completed");
    expect(goodbye.world.missions[MISSION_03_HOME.id].openedAtMinute).toBe(goodbye.world.missions["m02.the-ride"].closedAtMinute);
    expect(home(goodbye)).toMatchObject({ title, objective, current: { id: "return-home" } });
    const afterTalk = reached(goodbye, "tuanSpoken");
    expect(home(afterTalk)?.current?.label).toContain("6.07");
    const room = reached(afterTalk, "room607Reached");
    expect(home(room)).toMatchObject({ path: "room", current: { id: "notes" } });
    const later = chapterReducer(room, advance(120), scenario);
    expect(later.accepted).toBe(true);
    expect(home(later.state)).toMatchObject({ title, path: "room", minutesLeft: null });
    expect(later.state.persistent.safeHousing).toBe(false);
  });

  it("never completes the interview from arrival or from a refusal", () => {
    const arrivedOnly = run([START, OPEN_AT, use("travel.bus06", "pay-fare"), use("travel.bus06", "arrive")]);
    expect(arrivedOnly.persistent.interviewCompleted).toBe(false);
    // The physical meeting starts the interview; it still does not complete it.
    const started = chapterReducer(arrivedOnly, use("interview.coba", "start"), M02);
    expect(started.accepted).toBe(true);
    expect(started.state.persistent.interviewStarted).toBe(true);
    expect(started.state.persistent.interviewCompleted).toBe(false);
    // Asking a question without starting the interview is rejected too.
    const noStart = chapterReducer(arrivedOnly, use("interview.coba", "ask-transfer"), M02);
    expect(noStart.accepted).toBe(false);
  });

  it("never forces a fare: opening, reading and confirming cost no cash", () => {
    const state = run([
      START,
      OPEN_AT,
      use("map.bus06-stop", "read-board"),
      use("map.bus06-stop", "ask-driver"),
      use("msg.m02-driver-offer", "save-offer"),
      use("contact.coba", "confirm"),
    ]);
    expect(state.resources.cash).toBe(S.initial?.resources.cash);
    expect(state.persistent.ridePaidOffPlatform).toBe(false);
  });

  it("never calls a ride safe or unsafe and shows no score", () => {
    const state = run([START, OPEN_AT, use("map.bus06-stop", "ask-driver"), use("msg.m02-driver-offer", "save-offer")]);
    // Only Mission 02's own text: Mission 01 and the legacy chapter keep their own wording.
    const ids = new Set(MISSION_02_DEVICE_ITEMS.map((item) => item.id));
    const phone = selectDeviceView(state, M02, "phone");
    const items = Object.values(phone.apps)
      .flat()
      .filter((item) => ids.has(item.id));
    const views = JSON.stringify([
      items,
      selectOpenMissions(state, M02).filter((view) => view.id === "m02.the-ride"),
      MISSION_02_LEDGER_LABELS,
    ]);
    expect(items.length).toBeGreaterThan(0);
    expect(views).not.toMatch(/\b(safe|unsafe|scam|phish|fake|good|bad|score|risk|verdict)\b/i);
  });

  it("has Vietnamese text for every text key of the mission", () => {
    const keys = narrativeTextEntries(S, {} as Parameters<typeof narrativeTextEntries>[1])
      .map(({ key }) => key)
      .filter((key) => key.includes("m02") || key.includes("m03") || key.includes("ride."));
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) expect(LAST_SUBMISSION_NARRATIVE_VI[key], key).toBeTruthy();
    const vi = localizeScenario(M02, LAST_SUBMISSION_NARRATIVE_VI);
    expect(mission(run([START, OPEN_AT], vi), vi)?.title).toBe("CHUYẾN ĐI");
  });
});

describe("V4 interview-to-room checkpoints", () => {
  const ask = ["coba_transfer_check", "coba_process", "coba_exception"];
  const orders = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  const replies = [
    ["extend", "m03.s03.alex.04", "m03.s03.landlord.05"],
    ["tonight", "m03.s03.alex.05", "m03.s03.landlord.06"],
    ["later", "m03.s03.alex.06", "m03.s03.landlord.06"],
  ] as const;
  it.each(orders.flatMap(order => replies.map(([choice, alex, response]) => ({
    order: order.map(i => ask[i]), choice, alex, response,
  }))))("restores $choice after interview order $order without skipping a scene", ({order,choice,alex,response}) => {
    // Use the actual chapter, including Mission 01's 180-minute late-draft
    // penalty, rather than the isolated M02 fixture.
    const scenario = S;
    let state = run([
      START, advance(MISSION_02_CONFIG.interviewStartMinute - 180 + 3),
      use("travel.coba-office","arrive"), use("interview.coba","start"),
    ],scenario);
    const initial = state.resources.evidence;
    const apply = (action:CoreAction) => {
      const result=chapterReducer(state,action,scenario);
      expect(result.accepted,JSON.stringify(action)).toBe(true);
      state=result.state;
    };
    const currentLine = () => state.story?.line;
    const acceptLine = (reply?:string) => {
      const line=currentLine();
      if(!line)throw new Error("No story line to advance");
      apply({type:"STORY_TURN",line,reply});
    };
    const advanceUntil = (line:string) => {
      for(let i=0;i<18&&currentLine()!==line;i++)acceptLine();
      expect(currentLine()).toBe(line);
    };
    const restore = () => {
      const encoded=encodeProgress(state,{position:[18.5,.16,-7.7],yaw:0},"start")!;
      const result=restoreProgress(JSON.parse(JSON.stringify(encoded)),scenario);
      expect(result.ok).toBe(true);
      if(!result.ok)throw new Error(result.reason);
      expect(result.state.story).toEqual(state.story);
      expect(result.state.persistent).toEqual(state.persistent);
      state = result.state;
    };
    advanceUntil("m02.s00.coba.02");
    for(const reply of order) {
      expect(storyTurn(state.story!).replies.map(o=>o.id)).toContain(reply);
      acceptLine(reply);
      for(let i=0;i<3;i++)acceptLine();
      restore();
    }
    expect(state.story?.asked).toEqual(order);
    advanceUntil("m02.s01.coba.03");acceptLine();
    expect(state.story?.phase).toBe("guide");
    expect(state.resources.evidence).toBe(initial+1);
    apply({type:"STORY_WALK",metres:8});restore();
    expect(state.story?.metres).toBe(8);
    expect(state.persistent.interviewCompleted).toBe(false);
    apply({type:"STORY_ARRIVE",place:"fish"});
    advanceUntil("m02.s02.coba.04");restore();
    expect(state.persistent.interviewCompleted).toBe(false);
    acceptLine();
    expect(state.world.missions["m02.the-ride"]?.status).toBe("completed");
    apply({type:"STORY_ARRIVE",place:"courtyard"});
    advanceUntil("m03.s03.landlord.04");
    acceptLine(choice);expect(currentLine()).toBe(alex);restore();
    acceptLine();expect(currentLine()).toBe(response);
    acceptLine();
    expect(state.story?.phase).toBe("upstairs");
    apply({type:"STORY_ARRIVE",place:"room"});restore();
    expect(state.story).toMatchObject({phase:"room",line:null,choice});
    expect(state.world.missions[MISSION_03_HOME.id]?.status).toBe("open");
    expect(chapterReducer(state,{type:"STORY_ARRIVE",place:"courtyard"},scenario).accepted).toBe(false);
    // V6: one explicit send per text. Replay at each transition, including mid-call.
    if (order[0] !== ask[0] || order[1] !== ask[1]) return;
    const rent = (step: "notes" | "reply" | "dial" | "heard", cursor: number): CoreAction =>
      ({ type: "STORY_RENT", step, cursor });
    const blocked = (action: CoreAction) => expect(chapterReducer(state, action, scenario).accepted).toBe(false);
    blocked(rent("reply", 0));
    apply(rent("notes", 0)); restore();
    expect(state.story?.phase).toBe("listing");
    expect(selectDeviceView(state, scenario, "laptop").apps.files.some(i => i.id === "file.m03-findings")).toBe(true);
    blocked(rent("notes", 0));
    for (let cursor = 0; cursor < 4; cursor++) {
      blocked(rent("reply", cursor + 1));
      if (choice === "tonight") {
        const message = { type: "STORY_RENT", step: "sendSms", cursor,
          recipient: "0000160607", text: "Could I visit tomorrow?" } as const;
        if (!cursor) {
          blocked(message);
          apply({ type: "STORY_RENT", step: "viewListing", cursor });
          apply({ type: "STORY_RENT", step: "copyNumber", cursor }); restore();
          expect(state.story?.rentSms?.copied).toBe(true);
          blocked({ ...message, recipient: "0000" });
          blocked({ ...message, text: "  " });
        }
        apply(message); restore(); blocked(message);
        expect(state.story?.rentSms?.edits?.[cursor]).toBe(message.text);
        if (cursor < 3) {
          const receive = { type: "STORY_RENT", step: "receiveSms", cursor } as const;
          const read = { type: "STORY_RENT", step: "readSms", cursor } as const;
          const premature = { ...message, cursor: cursor + 1 };
          blocked(read); blocked(premature);
          apply(receive); restore(); blocked(receive); blocked(premature);
          expect(state.story?.rentSms?.unread).toBe(cursor);
          apply(read); restore(); blocked(read);
        }
      } else {
        apply(rent("reply", cursor)); restore();
      }
      blocked(rent("reply", cursor));
    }
    expect(state.story?.phase).toBe("appointment");
    expect(selectDeviceView(state, scenario, "phone").apps.calendar.find(i => i.id === "cal.m03-room")?.startsAtMinute).toBe(RENT_MEETING_MINUTE);
    blocked(rent("dial", 0));
    apply(advance(RENT_MEETING_MINUTE - (72 * 60 - state.resources.timeMinutes)));
    apply(rent("dial", 0)); restore();
    for (const [cursor] of meetingCall.entries()) {
      expect(state.story?.rentCallIndex).toBe(cursor);
      apply(rent("heard", cursor)); restore();
      blocked(rent("heard", cursor));
    }
    expect(state.story?.phase).toBe("waiting");
    expect(state.persistent.rentalCallDone).toBe(true);
    expect(state.story?.waitStartedAt).toBe(RENT_MEETING_MINUTE);
    blocked(rent("dial", 0));
    const deposit = (step: DepositAction["step"], line?: string): DepositAction => ({ type: "STORY_DEPOSIT", step, line });
    const playCall = (kind: keyof typeof depositSequences) => {
      for (const line of depositSequences[kind]) {
        blocked(deposit("heard", "m03.s07.renter.99"));
        apply(deposit("heard", line));
        blocked(deposit("heard", line));
      }
      restore();
    };
    const wallet = state.resources.cash;
    blocked(deposit("answer")); blocked(deposit("pay"));
    apply(deposit("wait")); restore(); blocked(deposit("wait"));
    apply(deposit("later")); blocked(deposit("answer"));
    apply(advance(5)); apply(deposit("answer")); restore();
    playCall("request");
    expect(state.story?.deposit?.phase).toBe("choose");
    expect(state.persistent.rentalDepositRequested).toBe(true);
    blocked(deposit("wait"));
    expect(state.resources.cash).toBe(wallet);
    if (choice !== "extend") {
      apply(deposit("defer")); blocked(deposit("answer"));
      apply(advance(DEPOSIT_WAIT));
      apply(deposit("answer")); playCall("remind");
    }
    if (choice === "later") {
      blocked(deposit("dial"));
      apply(advance(LAST_CALL_MINUTE - (72 * 60 - state.resources.timeMinutes)));
      blocked(deposit("pay"));
      apply(deposit("dial")); playCall("late");
      apply(deposit("text")); apply(deposit("retry")); playCall("final");
      expect(state.resources.cash).toBe(wallet);
      expect(state.persistent.housingDepositLost).toBe(false);
    } else {
      apply(deposit("pay")); restore(); blocked(deposit("pay"));
      expect(state.resources.cash).toBe(wallet - RENT_DEPOSIT);
      expect(state.device.ledger.filter(e => e.label === "rental-deposit")).toHaveLength(1);
      expect(state.persistent.housingDepositLost).toBe(true);
      apply(deposit("confirm")); apply(deposit("dial")); playCall("paid");
    }
    expect(state.story?.deposit?.phase).toBe("unreachable");
    expect(state.persistent.rentalUnreachable).toBe(true);
    blocked(deposit("pay")); blocked(deposit("answer"));

    // Scene 08: the meal determines the greeting; the transfer, not the
    // earlier landlord reply or the cash on hand, determines Alex's account.
    const approach = { type: "STORY_RICE", step: "approach" } as const;
    const answer = { type: "STORY_RICE", step: "answer", reply: choice === "tonight" ? "private" : "confide" } as const;
    const hear = (...lines: string[]) => {
      for (const suffix of lines) {
        const line = "m03.s08." + suffix;
        expect(state.story?.riceTalk?.line).toBe(line);
        const action = { type: "STORY_RICE", step: "heard", line } as const;
        apply(action);
        blocked(action);
      }
    };
    if (choice === "extend") {
      apply({ type: "RICE_MEAL", step: "order", dish: "pork", id: 1 });
      apply({ type: "RICE_MEAL", step: "sit", seat: 1, id: 1 });
      apply({ type: "RICE_MEAL", step: "serve", id: 1 });
      apply({ type: "RICE_MEAL", step: "bite", id: 1, bite: 1 });
      blocked(approach);
      apply({ type: "RICE_MEAL", step: "pay", id: 1 });
      restore();
    }
    const beforeTalk = state;
    const objective = () => selectOpenMissions(state, scenario).find(m => m.id === MISSION_03_HOME.id)?.current?.id;
    expect(objective()).toBe("by-diner");
    blocked(answer);
    apply(approach); blocked(approach); blocked(answer);
    blocked({ type: "RICE_MEAL", step: "order", dish: "pork", id: choice === "extend" ? 2 : 1 });
    hear(choice === "extend" ? "rice_vendor.01" : "rice_vendor.02", "alex.01", "rice_vendor.03");
    restore();
    expect(state.story?.riceTalk?.line).toBeNull();
    expect(objective()).toBe("by-diner");
    apply(answer); blocked(answer);
    restore();
    if (choice === "tonight") hear("alex.09", "rice_vendor.11");
    else if (choice === "later") hear("alex.06", "rice_vendor.09", "alex.07", "rice_vendor.10", "alex.08");
    else {
      hear("alex.02", "rice_vendor.04", "alex.03", "rice_vendor.05", "alex.04", "rice_vendor.06");
      restore();
      hear("rice_vendor.07", "alex.05", "rice_vendor.08");
    }
    expect(state.story).toMatchObject({ phase: "leavingMarket", riceTalk: { line: null, reply: answer.reply } });
    expect(state.persistent.riceVendorDone).toBe(true);
    expect(state.device.ledger).toEqual(beforeTalk.device.ledger);
    expect(state.resources).toEqual(beforeTalk.resources);
    expect(objective()).toBe("leave-market");
    blocked(approach); blocked(answer);
    restore();

    // Read the real accepted checkpoint actions from opening through the text reply.
    const beforeRide = state.resources.cash;
    const resolution = choice === "later" ? "walk" : choice === "extend" ? "neighbor" : "pay";
    apply({type:"STORY_RETURN",step:"meet"});
    for (let i=0; i<54 && state.story?.phase === "returning"; i++) {
      const ride = state.story.returnRide!;
      const line = returnLine(ride);
      if (line) {
        const candidates = returnChoices(ride,state.resources.cash);
        const reply = candidates.includes(resolution) ? resolution : candidates.find(id => ["continue","ask","board"].includes(id));
        apply({type:"STORY_RETURN",step:"heard",line,...(reply ? {reply} : {})});
      } else if (ride.leg < 5) apply({type:"STORY_RETURN",step:"pass",leg:ride.leg+1});
      else apply({type:"STORY_RETURN",step:"arrive"});
      if (i % 6===0) restore();
    }
    expect(state.story?.phase).toBe("backHome");
    expect(state.resources.cash).toBe(beforeRide-(resolution==="neighbor"?40_000:resolution==="pay"?100_000:0));
    expect(objective()).toBe("back-home");
    apply({type:"STORY_ARRIVE",place:"courtyard"});
    for (let i=0; i<18 && state.story?.line; i++) {
      apply({type:"STORY_TURN",line:state.story.line});
      if (i % 6===0) restore();
    }
    expect(state.story?.phase).toBe("returnUpstairs");
    expect(objective()).toBe("return-room");
    apply({type:"STORY_ARRIVE",place:"room"});
    restore();
    expect(objective()).toBe("referral");
    apply(open("msg.m03-tuan-referral")); apply(use("msg.m03-tuan-referral","thank"));
    blocked(use("msg.m03-tuan-referral","thank"));
    restore();
    expect(state.world.missions[MISSION_03_HOME.id]?.status).toBe("completed");
    expect(state.persistent.safeHousing).toBe(false);
  });
});
