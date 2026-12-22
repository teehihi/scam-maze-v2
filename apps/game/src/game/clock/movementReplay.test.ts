import { describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_SCENARIO as scenario, FOUNDATION_SCENARIO } from "../narrative/chapter1/lastSubmission";
import { MISSION_01_CONFIG } from "../narrative/chapter1/mission01";
import { movementFatigueStatus, onRestNeeded } from "../narrative/movementFatigue";
import { chapterReducer, createInitialState, isCoreAction } from "../narrative/reducer";
import { createChapterStore } from "../narrative/store";
import type { ChapterState, CoreAction } from "../narrative/types";
import { gameplayConfig } from "../narrative/world";
import { encodeProgress, restoreProgress } from "../saves/chapterProgress";

const config = gameplayConfig(scenario).fatigue;
const start = { type: "START_CHAPTER" } as const;
const travel = { type: "MOVEMENT_FATIGUE", kind: "travel" } as const;
const breather = { type: "MOVEMENT_FATIGUE", kind: "breather" } as const;
const active = () => chapterReducer(createInitialState(scenario), start, scenario).state;

function replay(state: ChapterState) {
  const progress = encodeProgress(state, null, "test");
  expect(progress).not.toBeNull();
  const saved = restoreProgress(JSON.parse(JSON.stringify(progress)), scenario);
  if (!saved.ok) throw new Error(saved.reason);
  expect(saved.state).toEqual(state);
  return saved.state;
}

function fixture() {
  const store = createChapterStore(active(), scenario);
  const play = (action: CoreAction, count = 1) => {
    for (let i = 0; i < count; ++i) {
      const result = store.dispatch(action);
      expect(result.accepted, result.reason).toBe(true);
    }
    return store.getState();
  };
  const status = () => movementFatigueStatus(store.getState(), config);
  return { store, play, status };
}

describe("Chapter 1 movement fatigue and replay", () => {
  it("keeps the clock, story, missions, objectives and other resources untouched", () => {
    const { play, store } = fixture();
    const before = store.getState();
    const after = play(travel);
    expect(after).toEqual({ ...before, resources: { ...before.resources, fatigue: 21 }, events: after.events });
    expect(after.events.at(-1)?.derived).toEqual({
      resources: { fatigue: 1 }, evidence: [], flags: [], persistent: [],
      objectivesActivated: [], objectivesCompleted: [], debriefTags: [],
    });
    expect(after.world).toBe(before.world);
    expect(after.story).toBe(before.story);
  });

  it("announces only live threshold crossings and restores the lock and used break silently", () => {
    const { store, play, status } = fixture();
    const notify = vi.fn();
    const stop = onRestNeeded(store, config, notify);
    const old = replay(store.getState());
    play(travel, 53);
    expect(notify).toHaveBeenCalledExactlyOnceWith({ fatigue: 70, needsRest: true, canRun: false, canCatchBreath: true });
    const saved = replay(play(breather));
    expect(status()).toEqual({ fatigue: 68, needsRest: true, canRun: false, canCatchBreath: false });
    store.replace(old);
    store.replace(saved);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(store.dispatch(breather).accepted).toBe(false);
    play(travel, 3);
    expect(notify).toHaveBeenCalledTimes(1);
    play({ type: "REST", mode: "nap" });
    expect(status()).toMatchObject({ fatigue: 65, needsRest: false, canRun: true });
    play(travel, 5);
    expect(notify).toHaveBeenCalledTimes(2);
    expect(status().canCatchBreath).toBe(true);
    stop();
    play(breather);
    play(travel, 5);
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it("keeps old v3 thesis, missed sleep and REST replays compatible without a new field in the save", () => {
    const oldActions: CoreAction[] = [start, { type: "WORK_ON_THESIS", minutes: 60 },
      { type: "ADVANCE_TIME", minutes: config.nightChecksAtMinute[0] - 60 },
      { type: "REST", mode: "nap" }];
    const old = restoreProgress({ actions: oldActions, checkpointId: "legacy", playerPose: null }, scenario);
    if (!old.ok) throw new Error(old.reason);
    expect(old.state.resources.fatigue).toBe(20 + config.perThesisHour + config.missedSleepPenalty - config.nap.recovery);
    expect(encodeProgress(old.state, null, "legacy")?.actions).toEqual(oldActions);
    const { store, play, status } = fixture();
    store.replace(old.state);
    play(travel, 35);
    expect(status().needsRest).toBe(true);
    const slept = replay(play({ type: "REST", mode: "sleep" }));
    // Same six-hour sleep and existing overnight draft penalty as a non-walking replay.
    const baseline = chapterReducer(old.state, { type: "REST", mode: "sleep" }, scenario).state;
    expect(slept.resources.timeMinutes).toBe(baseline.resources.timeMinutes);
    expect(slept.resources.fatigue).toBe(old.state.resources.fatigue + 35 - config.sleep.recovery +
      MISSION_01_CONFIG.overnightFatigue);
    expect(status().canRun).toBe(true);
  });

  it("also reports sleep loss and typing that cross exhaustion, once each", () => {
    const { store, play, status } = fixture();
    const notify = vi.fn();
    onRestNeeded(store, config, notify);
    play(travel, 49);
    const afterWork = play({ type: "WORK_ON_THESIS", minutes: 60 });
    expect(status().needsRest).toBe(true);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(afterWork.resources.fatigue).toBeGreaterThanOrEqual(70);
    play({ type: "REST", mode: "nap" }, 3);
    expect(status().needsRest).toBe(false);
    const elapsed = active().resources.timeMinutes - store.getState().resources.timeMinutes;
    replay(play({ type: "ADVANCE_TIME", minutes: config.nightChecksAtMinute[0] - elapsed }));
    expect(status().needsRest).toBe(true);
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it("rejects malformed, premature, disabled and non-playing steps without touching history", () => {
    for (const bad of [{ ...travel, kind: "sprint" }, { ...travel, amount: 80 }, { type: travel.type }]) {
      expect(isCoreAction(bad)).toBe(false);
    }
    const state = active();
    for (const unavailable of [createInitialState(scenario), { ...state, status: "finished" as const },
      { ...state, call: { ...state.call, current: "call.alex" as const } },
      { ...state, resources: { ...state.resources, timeMinutes: 0 } }]) {
      const result = chapterReducer(unavailable, travel, scenario);
      expect(result.accepted).toBe(false);
      expect(result.state).toBe(unavailable);
    }
    expect(chapterReducer(state, travel, FOUNDATION_SCENARIO).accepted).toBe(false);
    expect(chapterReducer(state, breather, scenario).accepted).toBe(false);
  });
});
