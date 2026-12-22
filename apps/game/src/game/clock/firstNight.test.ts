import { describe, expect, it } from "vitest";
import { encodeProgress, restoreProgress } from "../saves/chapterProgress";
import { LAST_SUBMISSION_SCENARIO as chapter } from "../narrative/chapter1/lastSubmission";
import { MISSION_01_CONFIG } from "../narrative/chapter1/mission01";
import { MISSION_02_CONFIG } from "../narrative/chapter1/mission02";
import { chapterReducer, createInitialState, isCoreAction } from "../narrative/reducer";
import { minutesFromStart, simulatedClock } from "../narrative/resources";
import { elapsedMinutes } from "../narrative/world";
import type { ChapterState, CoreAction, ScenarioDefinition } from "../narrative/types";

const sleep: CoreAction = { type: "REST", mode: "sleep", until: "first-morning" };
const start: CoreAction = { type: "START_CHAPTER" };
const use = (itemId: string, actionId: string): CoreAction => ({ type: "USE_DEVICE_ITEM", itemId, actionId });
const read: CoreAction = { type: "OPEN_DEVICE_ITEM", itemId: "mail.clearance" };
const draft: CoreAction = { type: "COMPLETE_THESIS_TASK", taskId: "draft.final" };
const pass = (minutes: number): CoreAction => ({ type: "ADVANCE_TIME", minutes });
function play(actions: CoreAction[], scenario: ScenarioDefinition = chapter): ChapterState {
  return actions.reduce((before, action) => {
    const result = chapterReducer(before, action, scenario);
    expect(result.accepted, result.reason).toBe(true);
    return result.state;
  }, createInitialState(scenario));
}

function replay(state: ChapterState) {
  const save = encodeProgress(state, null, "start")!;
  const restored = restoreProgress(JSON.parse(JSON.stringify(save)), chapter);
  expect(restored.ok && restored.state).toEqual(state);
}

describe("first night in Room 6.07", () => {
  it.each([[false, false], [true, false], [false, true], [true, true]])(
    "mail read=%s, draft done=%s: wakes before the interview with actual work and no invented exposure",
    (mail, wrote) => {
      const state = play([start, pass(10), ...(mail ? [read] : []), ...(wrote ? [draft] : []), sleep]);
      expect(simulatedClock(state.resources.timeMinutes)).toMatchObject({ isoWeekday: 3, hour: wrote ? 6 : 9, minute: 0 });
      expect(elapsedMinutes(state, chapter)).toBeLessThan(MISSION_02_CONFIG.travelFromMinute);
      expect(state.world.missions["m01.missing-access"].status).toBe(wrote ? "completed" : "failed");
      expect(state.world.missions["m01.final-submission"].status).toBe("open");
      expect(state.world.missions["m02.the-ride"]).toMatchObject({ status: "open", path: "booking" });
      expect(state.device.items["cal.m02-interview"]).toBeDefined();
      expect(state.world.thesisTasksDone).toEqual(wrote ? ["draft.final"] : []);
      expect(state.device.items["mail.clearance"]).toMatchObject({ read: mail, done: [] });
      expect(state.device.items["page.fee"]).toBeUndefined();
      expect(state.device.ledger).toHaveLength(0);
      expect(state.resources).toMatchObject({ cash: 2_500_000, thesisProgress: wrote ? 67 : 60, digitalSecurity: 100 });
      expect(state.persistent).toMatchObject({ draftFinished: wrote, overnightWork: !wrote, loginCredentialsExposed: false,
        accountCompromised: false, verificationCodeExposed: false, interviewStarted: false, interviewCompleted: false, tuanSpoken: false });
      expect(state.world.nightsChecked).toBe(1);
      expect(chapterReducer(state, sleep, chapter).accepted).toBe(false);
      replay(state);
    },
  );

  it("delivers unopened mail during sleep and settles the interval the late draft spent", () => {
    const morning: ScenarioDefinition = { ...chapter, deviceItems: [...chapter.deviceItems!, {
      id: "mail.test-alarm", title: "Reminder", app: "mail", body: "Scheduled", arrives: { atMinute: minutesFromStart(3, 8) },
    }] };
    const state = play([start, sleep], morning);
    expect(state.device.items["mail.clearance"].read).toBe(false);
    expect(state.device.items["mail.test-alarm"].read).toBe(false);
    expect(state.world.missions["m01.missing-access"].closedAtMinute).toBe(MISSION_01_CONFIG.draftDeadlineMinute);
  });

  it("honors an actual prior compromise and settles each timed transfer exactly once", () => {
    const state = play([start, pass(10), read, use("mail.clearance", "open-link"), use("page.fee", "sign-in"),
      use("page.fee", "pay-card"), use("page.fee", "enter-code"), sleep]);
    expect(state.resources.cash).toBe(200_000);
    expect(state.persistent.accountCompromised).toBe(true);
    expect(state.device.ledger).toHaveLength(4);
    expect(state.events.filter(entry => entry.action.type === "REST")).toHaveLength(1);
    replay(state);
  });

  it("does not wrap to another day at 05:59, and rejects an alarm on a nap or an arbitrary time", () => {
    const state = play([start, pass(MISSION_01_CONFIG.draftDeadlineMinute - 1), sleep]);
    expect(simulatedClock(state.resources.timeMinutes)).toMatchObject({ isoWeekday: 3, hour: 9, minute: 0 });
    expect(state.world.nightsChecked).toBe(1);
    expect(isCoreAction({ ...sleep, mode: "nap" })).toBe(false);
    expect(isCoreAction({ ...sleep, until: 999 })).toBe(false);
  });

  it("replays legacy REST unchanged and clips sleep at the Friday deadline", () => {
    const legacy = play([start, { type: "REST", mode: "nap" }, { type: "REST", mode: "sleep" }]);
    expect(elapsedMinutes(legacy, chapter)).toBe(390);
    replay(legacy);
    const morning = play([start, sleep]);
    const late = play([start, sleep, pass(morning.resources.timeMinutes - 2), { type: "REST", mode: "sleep" }]);
    expect(late.resources.timeMinutes).toBe(0);
    expect(late.persistent.submissionDeadlineMissed).toBe(true);
    replay(late);
  });
});
