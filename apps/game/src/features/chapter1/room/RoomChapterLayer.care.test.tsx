import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { restoreProgress, encodeProgress } from "../../../game/saves/chapterProgress";
import { LAST_SUBMISSION_SCENARIO } from "../../../game/narrative/chapter1/lastSubmission";
import { FRIDGE_MEAL } from "../../../game/narrative/fatigue";
import { DEFAULT_SETTINGS } from "../../../app/settingsStorage";
import { createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore, type ChapterStore } from "../../../game/narrative/store";
import type { CoreAction } from "../../../game/narrative/types";
import type { RoomStoryCommands } from "../../roomv2/game/outside";
import { ChapterTimeline } from "../world/chapterTimeline";
import { alexBedController } from "../alex-bed/alexBedController";
import { createAlexSleepGate, type AlexSleepCallbacks } from "../alex-bed/createAlexSleepGate";
import { RoomChapterLayer } from "./RoomChapterLayer";
import type { SavedGameV3 } from "../../../game/saves/saveGame";
import { RoomStoryBridge, type BedController } from "./roomStoryBridge";
import { fakeCommands, finishIntro, nullSaveSource } from "./testHarness";

vi.mock("../../../game/narrative/activeScenario", async (importOriginal) => importOriginal());
vi.mock("../../../i18n/narrative/lastSubmission.vi", async (importOriginal) => importOriginal());

const start: CoreAction = { type: "START_CHAPTER" };
const work = (minutes: number): CoreAction => ({ type: "WORK_ON_THESIS", minutes });

function mountCare(actions: CoreAction[], forceFatigue?: number) {
  const scratch = createChapterStore(createInitialState(LAST_SUBMISSION_SCENARIO), LAST_SUBMISSION_SCENARIO);
  for (const action of actions) expect(scratch.dispatch(action).accepted, JSON.stringify(action)).toBe(true);
  const initial = scratch.getState();
  const state = forceFatigue === undefined ? initial : { ...initial, resources: { ...initial.resources, fatigue: forceFatigue } };
  const bridge = new RoomStoryBridge();
  const watch = vi.fn<NonNullable<RoomStoryCommands["watchTaskMarker"]>>();
  const setFood = vi.fn();
  bridge.commands = { ...fakeCommands(), watchTaskMarker: watch, setFridgeMealAvailable: setFood };
  let store: ChapterStore | null = null;
  const saves: SavedGameV3[] = [];
  const timeline = new ChapterTimeline();
  timeline.setHostPaused(true);
  const { unmount } = render(<RoomChapterLayer
    session={{ chapterId: "chapter-1", chapterNumber: 1, sceneId: "apartment", origin: "saved-game", restored: { state, pose: null } }}
    settings={DEFAULT_SETTINGS} bridge={bridge} saveSource={{ ...nullSaveSource, write: (save) => { saves.push(save); return true; } }} outsideDoor timeline={timeline}
    onStoreReady={(next) => { store = next; }}
  />);
  finishIntro();
  if (!store) throw new Error("chapter store did not initialize");
  return { store: store as ChapterStore, bridge, watch, setFood, saves, unmount };
}

describe("Alex's physical room recovery", () => {
  it.each(["done", "skip", "space", "cancel", "exit"])("holds the full-body inspection and saves once on %s", (outcome) => {
    const { bridge, store, saves } = mountCare([start]);
    const before = store.getState();
    const gate = createAlexSleepGate();
    const calls: AlexSleepCallbacks[] = [];
    gate.mount(callbacks => {
      calls.push(callbacks);
      return { skip: callbacks.onSkip, cancel: vi.fn() };
    });
    let atBed = true;
    bridge.bedController = alexBedController(bridge, gate, () => atBed);
    act(() => bridge.onProp("bed", "inspect-ready"));
    expect(calls).toHaveLength(0);
    expect(store.getState()).toBe(before);
    act(() => { expect(bridge.onInspectKey("bed", "R")).toBe(false); });
    expect(bridge.onInspectKey("bed", "R")).toBe(false);
    expect(bridge.onInspectKey("bed", "F")).toBe(false);
    expect(calls).toHaveLength(1);
    expect(bridge.commands?.closeInspect).not.toHaveBeenCalled();
    expect(restoreProgress(saves.at(-1)!.progress, LAST_SUBMISSION_SCENARIO)).toMatchObject({ ok: true, state: before });
    if (outcome === "skip") fireEvent.click(screen.getByTestId("bed-skip"));
    if (outcome === "space") fireEvent.keyDown(window, { code: "Space" });
    if (outcome === "done") act(() => calls[0].onDone());
    if (outcome === "cancel") fireEvent.click(screen.getByTestId("bed-cancel"));
    if (outcome === "exit") {
      atBed = false;
      act(() => bridge.onProp("bed", "inspect-end"));
    }
    expect(gate.pending).toBe(false);
    expect(screen.queryByTestId("bed-skip")).toBeNull();
    act(() => { calls[0].onDone(); calls[0].onSkip(); calls[0].onCancel(); });
    const cancelled = outcome === "cancel" || outcome === "exit";
    expect(bridge.commands?.closeInspect).toHaveBeenCalledTimes(outcome === "exit" ? 0 : 1);
    expect(store.getState().events.filter(e => e.action.type === "REST").map(e => e.action))
      .toEqual(cancelled ? [] : [{ type: "REST", mode: "sleep", until: "first-morning" }]);
    expect(saves).toHaveLength(cancelled ? 1 : 2);
    expect(restoreProgress(saves.at(-1)!.progress, LAST_SUBMISSION_SCENARIO)).toMatchObject({ ok: true, state: store.getState() });
  });

  it("keeps desk naps short and sends sleep to the bed without finishing the draft", () => {
    const { bridge, store, watch } = mountCare([start]);
    expect(bridge.doorLocked()).toBe(false);
    act(() => bridge.onProp("laptop", "inspect-ready"));
    fireEvent.click(screen.getByTestId("desktop-icon-thesis"));
    const before = store.getState().resources.timeMinutes;
    fireEvent.click(screen.getByTestId("rest-nap"));
    expect(store.getState().resources.timeMinutes).toBe(before - 30);
    fireEvent.click(screen.getByTestId("rest-sleep"));
    expect(bridge.commands?.closeInspect).toHaveBeenCalled();
    act(() => bridge.onProp("laptop", "inspect-end"));
    expect(watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
    expect(store.getState().resources.timeMinutes).toBe(before - 30);
    expect(bridge.onInspectKey("bed", "R")).toBe(false);
    act(() => bridge.onProp("bed", "inspect-ready"));
    expect(bridge.actions("bed")?.find(action => action.key === "R")?.label).toContain("09:00");
    act(() => { expect(bridge.onInspectKey("bed", "R")).toBe(true); });
    expect(store.getState().world.thesisTasksDone).toEqual([]);
    expect(store.getState().events.filter(e => e.action.type === "REST").map(e => e.action)).toEqual([
      { type: "REST", mode: "nap" }, { type: "REST", mode: "sleep", until: "first-morning" },
    ]);
  });

  it.each(["onSkip", "onComplete", "onCancel"] as const)("keeps a replayable checkpoint on %s and ignores late callbacks", (outcome) => {
    const { bridge, store, saves } = mountCare([start, { type: "ADVANCE_TIME", minutes: 20 }]);
    const dispose = vi.fn();
    const scene = vi.fn<BedController["start"]>(() => dispose);
    bridge.bedController = { start: scene };
    const before = store.getState();
    act(() => bridge.onProp("bed", "inspect-ready"));
    act(() => { expect(bridge.onInspectKey("bed", "R")).toBe(true); });
    expect(bridge.onInspectKey("bed", "R")).toBe(false);
    expect(store.getState()).toBe(before);
    expect(scene).toHaveBeenCalledOnce();
    const resume = () => restoreProgress(saves.at(-1)!.progress, LAST_SUBMISSION_SCENARIO);
    expect(resume()).toMatchObject({ ok: true, state: before });
    const controller = scene.mock.calls[0][0];
    expect(controller).toMatchObject({ overnight: true, mode: "sleep" });
    act(() => {
      controller[outcome]();
      controller.onSkip();
      controller.onComplete();
    });
    expect(dispose).toHaveBeenCalledOnce();
    expect(store.getState().events.filter(entry => entry.action.type === "REST")).toHaveLength(outcome === "onCancel" ? 0 : 1);
    expect(saves).toHaveLength(outcome === "onCancel" ? 1 : 2);
    expect(resume()).toMatchObject({ ok: true, state: store.getState() });
  });

  it("keeps a short bed nap independent of an optional overnight controller", () => {
    const rig = mountCare([start]);
    const startScene = vi.fn<BedController["start"]>(() => vi.fn());
    rig.bridge.bedController = { start: startScene };
    act(() => rig.bridge.onProp("bed", "inspect-ready"));
    act(() => { expect(rig.bridge.onInspectKey("bed", "F")).toBe(true); });
    expect(startScene).not.toHaveBeenCalled();
    expect(rig.store.getState().events.filter(e => e.action.type === "REST").map(e => e.action)).toEqual([
      { type: "REST", mode: "nap" },
    ]);
  });

  it("does not spend a night when a supplied controller fails to start", () => {
    const rig = mountCare([start]);
    const before = rig.store.getState();
    rig.bridge.bedController = { start() { throw new Error("scene unavailable"); } };
    act(() => rig.bridge.onProp("bed", "inspect-ready"));
    act(() => { rig.bridge.onInspectKey("bed", "R"); });
    expect(rig.store.getState()).toBe(before);
    expect(rig.saves.flatMap(save => save.progress.actions).some(action => action.type === "REST")).toBe(false);
  });

  it("cancels the presentation on unmount and discards its stale completion", () => {
    const rig = mountCare([start]);
    const dispose = vi.fn();
    const scene = vi.fn<BedController["start"]>(() => dispose);
    rig.bridge.bedController = { start: scene };
    const before = rig.store.getState();
    act(() => rig.bridge.onProp("bed", "inspect-ready"));
    act(() => { expect(rig.bridge.onInspectKey("bed", "R")).toBe(true); });
    rig.unmount();
    scene.mock.calls[0][0].onComplete();
    expect(dispose).toHaveBeenCalledOnce();
    expect(rig.store.getState()).toBe(before);
  });

  it("shows the optional meal only at the fridge and restores the task after eating", () => {
    const rig = mountCare([start, work(240)]);
    const initial = rig.store.getState();
    const storyTask = screen.getByTestId("task-current");
    expect(screen.queryByTestId("room-care-notice")).toBeNull();
    expect(rig.watch).not.toHaveBeenCalledWith("fridge", expect.any(Function));
    expect(rig.bridge.onInspectKey("fridge", "R")).toBe(false);

    act(() => {
      rig.bridge.onProp("fridge", "interact");
      rig.bridge.onFridgeOpen(true);
      rig.bridge.onProp("fridge", "inspect-ready");
    });
    expect(screen.getByTestId("room-care-notice").getAttribute("data-care")).toBe("fridge");
    expect(getComputedStyle(screen.getByTestId("objective-tracker-slot")).visibility).toBe("visible");
    expect(rig.bridge.actions("fridge")).toEqual([expect.objectContaining({ key: "R" })]);
    act(() => rig.bridge.onFridgeOpen(false));
    expect(rig.bridge.onInspectKey("fridge", "R")).toBe(false);
    expect(rig.store.getState().resources).toEqual(initial.resources);
    act(() => rig.bridge.onFridgeOpen(true));
    act(() => { expect(rig.bridge.onInspectKey("fridge", "R")).toBe(true); });
    const after = rig.store.getState();
    expect(after.world.fridgeMealTaken).toBe(true);
    expect(initial.resources.fatigue - after.resources.fatigue).toBe(FRIDGE_MEAL.recovery);
    expect(initial.resources.timeMinutes - after.resources.timeMinutes).toBe(FRIDGE_MEAL.minutes);
    expect(after.resources.thesisProgress).toBe(initial.resources.thesisProgress);
    expect(after.world.sleptMinutes).toBe(0);
    expect(rig.setFood).toHaveBeenCalledWith(false);
    expect(rig.bridge.onInspectKey("fridge", "R")).toBe(false);
    expect(screen.queryByTestId("room-care-notice")).toBeNull();
    act(() => rig.bridge.onProp("fridge", "inspect-end"));
    expect(storyTask.closest("[hidden]")).toBeNull();
    expect(screen.getByTestId("task-current")).toBe(storyTask);

    const restored = restoreProgress(encodeProgress(after, null, "start")!, LAST_SUBMISSION_SCENARIO);
    expect(restored.ok && restored.state.world.fridgeMealTaken).toBe(true);
    expect(restored.ok && restored.state.resources).toEqual(after.resources);
  });

  it("prioritizes sleep when exhausted, requires a deliberate R from bed, then resumes the story", () => {
    const rig = mountCare([start, { type: "COMPLETE_THESIS_TASK", taskId: "draft.final" }], 75);
    const before = rig.store.getState();
    const storyTask = screen.getByTestId("task-current");
    expect(before.resources.fatigue).toBeGreaterThanOrEqual(70);
    expect(screen.queryByTestId("indoor-rest-hint")).toBeNull();
    expect(screen.queryByTestId("journey-cue")).toBeNull();
    expect(rig.watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
    expect(rig.bridge.onInspectKey("bed", "R")).toBe(false);
    act(() => rig.bridge.onProp("bed", "inspect-ready"));
    expect(rig.bridge.actions("bed")).toEqual([expect.objectContaining({ key: "R" })]);
    expect(rig.bridge.onInspectKey("bed", "F")).toBe(false);
    act(() => { expect(rig.bridge.onInspectKey("bed", "R")).toBe(true); });
    expect(rig.store.getState().resources.fatigue).toBeLessThan(before.resources.fatigue);
    // With the draft done, the 06:00 alarm covers 12 hours.
    expect(before.resources.timeMinutes - rig.store.getState().resources.timeMinutes).toBe(12 * 60);
    expect(rig.bridge.onInspectKey("bed", "R")).toBe(false);
    expect(rig.store.getState().events.filter(entry => entry.action.type === "REST")).toHaveLength(1);
    expect(screen.queryByTestId("room-care-notice")).toBeNull();
    act(() => rig.bridge.onProp("bed", "inspect-end"));
    expect(screen.getByTestId("journey-cue").textContent).toContain("11:30");
    expect(storyTask.closest("[hidden]")).not.toBeNull();
    expect(screen.getByTestId("task-current")).toBe(storyTask);
  });

  it("keeps a partially recovered player on the bed break without granting another meal", () => {
    const rig = mountCare([start, work(450), { type: "REST", mode: "meal" }]);
    expect(screen.queryByTestId("room-care-notice")).toBeNull();
    expect(rig.watch).not.toHaveBeenCalledWith("bed", expect.any(Function));
    act(() => {
      rig.bridge.onProp("fridge", "inspect-ready");
      rig.bridge.onFridgeOpen(true);
    });
    expect(rig.bridge.onInspectKey("fridge", "R")).toBe(false);
    act(() => rig.bridge.onProp("bed", "inspect-ready"));
    expect(rig.bridge.actions("bed")).toEqual([expect.objectContaining({ key: "F" }), expect.objectContaining({ key: "R" })]);
    act(() => { expect(rig.bridge.onInspectKey("bed", "F")).toBe(true); });
    expect(screen.queryByTestId("room-care-notice")).toBeNull();
  });
});
