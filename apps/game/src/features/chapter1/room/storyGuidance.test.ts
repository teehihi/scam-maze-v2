import { describe, expect, it } from "vitest";
import { makeLabSession } from "../../../dev/chapterLabSessions";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { MISSION_02_CONFIG as times } from "../../../game/narrative/chapter1/mission02";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore, type ChapterStore } from "../../../game/narrative/store";
import { elapsedMinutes } from "../../../game/narrative/world";
import { encodeProgress, restoreProgress } from "../../../game/saves/chapterProgress";
import { chapterPoint, storyGuidance, waitAtMarket } from "./storyGuidance";
import type { SaigonRadarData } from "../hud/SaigonMinimap";

const market: SaigonRadarData = { position: { x: -17.35, z: -129 }, headingDeg: 0 };
const away: SaigonRadarData = { position: { x: 90, z: -240 }, headingDeg: 90 };
const now = (store: ChapterStore) => elapsedMinutes(store.getState(), scenario);
const entry = (store: ChapterStore, radar: SaigonRadarData | null = market) =>
  storyGuidance(store.getState(), now(store), radar)?.entry;
function start() {
  const store = createChapterStore(createInitialState(scenario), scenario);
  store.dispatch({ type: "START_CHAPTER" });
  return store;
}
function wake() {
  const store = start();
  expect(store.dispatch({ type: "REST", mode: "sleep", until: "first-morning" }).accepted).toBe(true);
  return store;
}
function advanceTo(store: ChapterStore, target: number) {
  expect(store.dispatch({ type: "ADVANCE_TIME", minutes: target - now(store) }).accepted).toBe(true);
}
function resume(store: ChapterStore) {
  const restored = restoreProgress(JSON.parse(JSON.stringify(encodeProgress(store.getState(), null, "start"))), scenario);
  if (!restored.ok) throw new Error("Could not replay the chapter");
  expect(restored.state).toEqual(store.getState());
  return createChapterStore(restored.state, scenario);
}

describe("Cô Ba's appointment and the 462/14 journal", () => {
  it("keeps Tuesday optional, offers a busy stall and never waits across the draft deadline", () => {
    const store = start();
    const before = store.getState();
    expect(entry(store, null)).toBe("evening");
    expect(entry(store)).toBe("tomorrow");
    expect(waitAtMarket(store, scenario, market)).toBe(false);
    expect(store.getState()).toBe(before);
  });

  it("waits once on foot, runs the real clock, preserves unread mail and still requires an interview", () => {
    const store = wake();
    expect(entry(store, null)).toBe("appointment");
    expect(entry(store, away)).toBe("appointment");
    expect(entry(store)).toBe("busy");
    const before = store.getState();
    for (const radar of [null, away, { ...market, travelMode: "vehicle" as const }, { ...market, dogThreat: { x: 0, z: 0 } }]) {
      expect(waitAtMarket(store, scenario, radar)).toBe(false);
    }
    expect(store.getState()).toBe(before);
    expect(waitAtMarket(store, scenario, market)).toBe(true);
    expect(now(store)).toBe(times.interviewStartMinute);
    expect(waitAtMarket(store, scenario, market)).toBe(false);
    expect(store.getState().events).toHaveLength(before.events.length + 1);
    expect(store.getState().persistent).toMatchObject({ interviewStarted: false, interviewArrived: false, tuanSpoken: false });
    expect(store.getState().device.items["mail.clearance"].read).toBe(false);
    const restored = resume(store);
    expect(entry(restored)).toBe("visit");
    expect(restored.dispatch({ type: "USE_DEVICE_ITEM", itemId: "travel.coba-office", actionId: "arrive" }).accepted).toBe(true);
    expect(restored.dispatch({ type: "USE_DEVICE_ITEM", itemId: "interview.coba", actionId: "start" }).accepted).toBe(true);
    expect(entry(restored)).toBeUndefined();
  });

  it.each([24, 25])("uses the actual Messages response, roll %i", (roll) => {
    const store = wake();
    advanceTo(store, times.interviewEndMinute);
    expect(entry(store)).toBeUndefined();
    expect(store.getState().world.missions["m02.the-ride"].path).toBe("reschedule-needed");
    expect(store.dispatch({ type: "OPEN_DEVICE_ITEM", itemId: "msg.coba-reschedule" }).accepted).toBe(true);
    expect(store.dispatch({ type: "SEND_COBA_RESCHEDULE", roll }).accepted).toBe(true);
    expect(entry(store)).toBeUndefined();
    advanceTo(store, now(store) + times.rescheduleResponseMinutes);
    expect(entry(resume(store))).toBe(roll === 24 ? undefined : "rebooked");
    expect(store.getState().persistent.interviewStarted).toBe(false);
  });

  it("retires the request and the route when a new reply could no longer arrive in time", () => {
    const store = wake();
    advanceTo(store, times.latestRescheduleMinute);
    expect(store.getState().world.missions["m02.the-ride"].path).toBe("reschedule-closed");
    expect(store.dispatch({ type: "SEND_COBA_RESCHEDULE", roll: 25 }).accepted).toBe(false);
    advanceTo(store, times.missionDeadlineMinute);
    expect(entry(resume(store))).toBeUndefined();
  });

  it("waits for the delivery before showing Tuấn and keeps the courtyard goal off-route and on Continue", () => {
    const lab = (scene: "01" | "02" | "03") => createChapterStore(makeLabSession({
      scene, light: "authored", meal: "empty", dish: "pork", paidDeposit: false,
    }).restored!.state, scenario);
    expect(entry(lab("01"))).toBeUndefined();
    expect(entry(lab("02"))).toBeUndefined();
    const store = resume(lab("03"));
    for (const radar of [market, away, null]) expect(entry(store, radar)).toBe("courtyard");
    expect(chapterPoint("courtyard", away)).toMatchObject({ x: 18.5, z: -7.7 });
    expect(store.dispatch({ type: "STORY_ARRIVE", place: "room" }).accepted).toBe(false);
    expect(store.getState().persistent.tuanSpoken).toBe(false);
    expect(store.dispatch({ type: "STORY_ARRIVE", place: "courtyard" }).accepted).toBe(true);
    expect(entry(store)).toBeUndefined();
    expect(store.getState().persistent.tuanSpoken).toBe(false);
    for (let i = 0; i < 24 && store.getState().story?.line; ++i) {
      const line = store.getState().story!.line!;
      expect(store.dispatch({ type: "STORY_TURN", line, ...(line === "m03.s03.landlord.04" && { reply: "tonight" }) }).accepted).toBe(true);
    }
    expect(entry(resume(store), away)).toBe("upstairs");
    expect(store.getState().persistent.tuanSpoken).toBe(true);
  });
});
