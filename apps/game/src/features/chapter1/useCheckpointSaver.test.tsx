// Integration tests for the Checkpoint_Saver hook (re-enabled in task 12.4 with the rebuilt scenario).
// Requirements 17.6 and 17.7 of chapter-01-double-deception (checkpoints and restore).
//
// The hook runs against a real Chapter_Store and an in-memory SaveGameSource, so every write
// goes through `encodeProgress` and can be replayed with `restoreProgress`.

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../game/narrative/reducer";
import { createChapterStore, type ChapterStore } from "../../game/narrative/store";
import { LAST_SUBMISSION_SCENARIO } from "../../game/narrative/chapter1/lastSubmission";
import { makeLabSession } from "../../dev/chapterLabSessions";
import { reachEndingA } from "../../test/chapterRuns";
import type { CoreAction } from "../../game/narrative/types";
import { restoreProgress } from "../../game/saves/chapterProgress";
import {
  SAVE_FORMAT_VERSION_V3,
  type SaveGameSource,
  type SaveReadResult,
  type SavedGameV3,
  type SavedPlayerPose,
} from "../../game/saves/saveGame";
import { DEBRIEF_CHECKPOINT_ID, objectiveCheckpointId, useCheckpointSaver } from "./useCheckpointSaver";

/** A complete accepted run of the rebuilt chapter: START_CHAPTER ... FINISH_CHAPTER. */
const RUN: readonly CoreAction[] = reachEndingA().actions;
const START: CoreAction = { type: "START_CHAPTER" };
const RING_ALEX: CoreAction = { type: "RING_CALL", callId: "call.alex", reason: "first-interaction" };

/** In-memory save source. `setWritable(false)` makes writes fail like blocked storage. */
function createMemorySaveSource() {
  let saved: SavedGameV3 | null = null;
  let writable = true;
  const source = {
    read: vi.fn((): SaveReadResult => (saved ? { status: "valid", save: saved } : { status: "none" })),
    write: vi.fn((save: SavedGameV3) => {
      if (!writable) return false;
      saved = save;
      return true;
    }),
    clear: vi.fn(() => {
      saved = null;
      return true;
    }),
  } satisfies SaveGameSource;
  return {
    source,
    saved: () => saved,
    setWritable: (value: boolean) => {
      writable = value;
    },
  };
}

function setup(pose: SavedPlayerPose | null = null, state = createInitialState(), scenario?: typeof LAST_SUBMISSION_SCENARIO) {
  const store = createChapterStore(state, scenario);
  const memory = createMemorySaveSource();
  const onWriteFailure = vi.fn();
  const poseGetterRef = { current: pose ? () => pose : null };
  const hook = renderHook(() =>
    useCheckpointSaver({
      store,
      saveSource: memory.source,
      poseGetterRef,
      chapterId: "chapter-1",
      sceneId: "apartment",
      onWriteFailure,
    }),
  );
  return { store, memory, onWriteFailure, hook };
}

function dispatchAll(store: ChapterStore, actions: readonly CoreAction[]) {
  act(() => {
    for (const action of actions) {
      const result = store.dispatch(action);
      if (!result.accepted) throw new Error(`Rejected ${JSON.stringify(action)}: ${result.reason}`);
    }
  });
}

const writeCount = (memory: ReturnType<typeof createMemorySaveSource>) => memory.source.write.mock.calls.length;
const lastWrite = (memory: ReturnType<typeof createMemorySaveSource>) => {
  const call = memory.source.write.mock.calls.at(-1);
  if (!call) throw new Error("Nothing was written");
  return call[0];
};
const callInProgress = (store: ChapterStore) => {
  const status = store.getState().call.status;
  return status === "ringing" || status === "active";
};

describe("useCheckpointSaver", () => {
  it("starts from a run that begins with START_CHAPTER and ends with FINISH_CHAPTER", () => {
    expect(RUN[0]).toEqual(START);
    expect(RUN.at(-1)).toEqual({ type: "FINISH_CHAPTER" });
  });

  it("writes nothing before START_CHAPTER", () => {
    const { store, memory } = setup();
    // A rejected action does not notify; a replace to the initial state does.
    act(() => {
      store.dispatch({ type: "END_CALL" });
      store.replace(createInitialState());
    });
    expect(writeCount(memory)).toBe(0);
  });

  it("writes a replayable Checkpoint on START_CHAPTER", () => {
    const { store, memory } = setup();
    dispatchAll(store, [START]);
    expect(writeCount(memory)).toBe(1);
    const first = lastWrite(memory);
    expect(first).toMatchObject({ formatVersion: SAVE_FORMAT_VERSION_V3, chapterId: "chapter-1", sceneId: "apartment" });
    expect(first.progress.checkpointId).toBe(objectiveCheckpointId(store.getState()));
    const restored = restoreProgress(first.progress);
    if (!restored.ok) throw new Error(restored.reason);
    expect(restored.state.objectives).toEqual(store.getState().objectives);
  });

  it("never writes during a call, and the last Checkpoint matches the objectives once the call is over", () => {
    const { store, memory } = setup();
    let writesDuringCalls = 0;
    for (const action of RUN.slice(0, -1)) {
      const before = writeCount(memory);
      dispatchAll(store, [action]);
      if (callInProgress(store)) {
        writesDuringCalls += writeCount(memory) - before;
        continue;
      }
      const restored = restoreProgress(lastWrite(memory).progress);
      if (!restored.ok) throw new Error(restored.reason);
      // The deferred difference of a call is written as soon as the call is over.
      expect(restored.state.objectives).toEqual(store.getState().objectives);
    }
    expect(writesDuringCalls).toBe(0);
    expect(writeCount(memory)).toBeGreaterThan(1);
  });

  it("automatically checkpoints a V6 order, selected stool, delivered plate and individual bites", () => {
    const { state } = makeLabSession({
      scene: "06", light: "authored", meal: "empty", dish: "braised", paidDeposit: false,
    }).restored!;
    const { store, memory } = setup(null, state, LAST_SUBMISSION_SCENARIO);
    const storedMeal = () => {
      const progress = lastWrite(memory).progress;
      const restored = restoreProgress(JSON.parse(JSON.stringify(progress)), LAST_SUBMISSION_SCENARIO);
      if (!restored.ok) throw Error(restored.reason);
      return restored.state.riceMeal?.order;
    };
    expect(writeCount(memory)).toBe(0);
    dispatchAll(store, [{ type: "RICE_MEAL", step: "order", id: 1, dish: "braised" }]);
    expect(storedMeal()).toMatchObject({ id: 1, dish: "braised", seat: null, served: false, bites: 0, paid: false });
    expect(writeCount(memory)).toBe(1);
    dispatchAll(store, [{ type: "RICE_MEAL", step: "sit", id: 1, seat: 2 }]);
    expect(storedMeal()).toMatchObject({ seat: 2, served: false });
    dispatchAll(store, [{ type: "RICE_MEAL", step: "serve", id: 1 }]);
    expect(storedMeal()).toMatchObject({ seat: 2, served: true, bites: 0 });
    dispatchAll(store, [{ type: "RICE_MEAL", step: "bite", id: 1, bite: 1 }]);
    expect(storedMeal()).toMatchObject({ seat: 2, served: true, bites: 1, paid: false });
    const before = writeCount(memory);
    dispatchAll(store, [{ type: "RICE_MEAL", step: "bite", id: 1, bite: 2 }]);
    expect(storedMeal()).toMatchObject({ bites: 2, paid: false });
    act(() => {
      const duplicate = store.dispatch({ type: "RICE_MEAL", step: "bite", id: 1, bite: 2 });
      expect(duplicate.accepted).toBe(false);
    });
    expect(writeCount(memory)).toBe(before + 1);
  });

  it.each([["pork", "01"], ["chicken", "02"], ["braised", "03"], ["egg", "04"]] as const)(
    "restores the next original %s order and serving line without duplicate saves", (dish, number) => {
    const { state } = makeLabSession({scene:"06", light:"authored", meal:"empty", dish, paidDeposit:false}).restored!;
    const {store, memory} = setup(null, state, LAST_SUBMISSION_SCENARIO);
    const send = (action: CoreAction, ok = true) => {
      const count = writeCount(memory);
      act(() => { expect(store.dispatch(action).accepted).toBe(ok); });
      const restored = restoreProgress(JSON.parse(JSON.stringify(lastWrite(memory).progress)), LAST_SUBMISSION_SCENARIO);
      if (!restored.ok) throw Error(restored.reason);
      expect(restored.state.riceMeal).toEqual(store.getState().riceMeal);
      act(() => store.replace(restored.state));
      expect(writeCount(memory)).toBe(count + Number(ok));
      return restored.state.riceMeal!.order!;
    };
    const base = {type:"RICE_MEAL", id:1} as const;
    const order = [`m03.s06.alex.${number}`, "m03.s06.rice_vendor.04", "m03.s06.alex.05", "m03.s06.rice_vendor.05"];
    const offer = ["m03.s06.rice_vendor.06", "m03.s06.rice_vendor.07"];
    const finish = (lines: string[]) => lines.forEach((line, i) => {
      const heard = {...base, step:"heard", line} as const;
      expect(send(heard).cue).toBe(lines[i+1] ?? null);
      send(heard, false);
    });
    expect(send({...base, step:"order", dish, dialogue:true}).cue).toBe(order[0]);
    send({...base, step:"sit", seat:1}, false);
    send({...base, step:"heard", line:order[1]}, false);
    finish(order);
    send({...base, step:"sit", seat:1});
    expect(send({...base, step:"serve"}).cue).toBe(offer[0]);
    send({...base, step:"pay"}, false);
    send({...base, step:"bite", bite:1}, false);
    const pour = {...base, step:"sauce", ml:1, bites:0} as const;
    send(pour,false); // not until the serving exchange is heard
    finish(offer);
    expect(send(pour).sauceMl).toBe(1);
    send(pour,false);
    expect(send({...base, step:"bite", bite:1}).bites).toBe(1);
    send({...pour, ml:2},false); // stale contact against the previous mouthful
    expect(send({...pour,ml:2,bites:1}).sauceByBite).toEqual([1,1,0,0,0,0]);
    expect(send({...base, step:"pay"}).paid).toBe(true);
    send({...pour,ml:3,bites:1},false);
    expect(send({...base, step:"order", dish, dialogue:true, id:2}).sauceMl).toBeUndefined();
    send({...base, step:"heard", line:order[0]}, false);
  });

  it.each([
    ["confide", "m03.s08.alex.06"],
    ["private", "m03.s08.alex.09"],
  ] as const)("restores the unanswered rice-stall question and persists the %s choice", (reply, firstLine) => {
    const { state } = makeLabSession({
      scene: "08", light: "authored", meal: "empty", dish: "pork", paidDeposit: false,
    }).restored!;
    const { store, memory } = setup(null, state, LAST_SUBMISSION_SCENARIO);
    const savedChoice = () => {
      const progress = lastWrite(memory).progress;
      const restored = restoreProgress(JSON.parse(JSON.stringify(progress)), LAST_SUBMISSION_SCENARIO);
      if (!restored.ok) throw Error(restored.reason);
      return restored.state.story?.riceTalk;
    };
    dispatchAll(store, [{ type: "STORY_RICE", step: "approach" }]);
    for (let i = 0; i < 3; i++) {
      const line = store.getState().story?.riceTalk?.line;
      if (!line) throw new Error("Missing original dialogue cue");
      dispatchAll(store, [{ type: "STORY_RICE", step: "heard", line }]);
    }
    expect(savedChoice()).toMatchObject({ line: null });
    expect(savedChoice()?.reply).toBeUndefined();
    dispatchAll(store, [{ type: "STORY_RICE", step: "answer", reply }]);
    expect(savedChoice()).toMatchObject({ line: firstLine, reply });
  });

  it('writes checkpoint "debrief" once after FINISH_CHAPTER', () => {
    const { store, memory } = setup();
    dispatchAll(store, RUN.slice(0, -1));
    const before = writeCount(memory);

    dispatchAll(store, RUN.slice(-1));
    expect(writeCount(memory)).toBe(before + 1);
    expect(lastWrite(memory).progress.checkpointId).toBe(DEBRIEF_CHECKPOINT_ID);
    const restored = restoreProgress(lastWrite(memory).progress);
    expect(restored.ok && restored.state.status).toBe("finished");

    // Further notifications in the finished state do not write again.
    act(() => store.replace(store.getState()));
    expect(writeCount(memory)).toBe(before + 1);
  });

  it("reports a write failure once per failure streak and keeps going", () => {
    const { store, memory, onWriteFailure } = setup();
    memory.setWritable(false);
    dispatchAll(store, [START]);
    expect(writeCount(memory)).toBe(1);
    expect(onWriteFailure).toHaveBeenCalledTimes(1);
    expect(store.getState().status).toBe("playing");

    // A success ends the streak; the next failure is reported again.
    memory.setWritable(true);
    dispatchAll(store, RUN.slice(1, -1));
    expect(memory.saved()).not.toBeNull();
    expect(onWriteFailure).toHaveBeenCalledTimes(1);

    memory.setWritable(false);
    dispatchAll(store, RUN.slice(-1));
    expect(onWriteFailure).toHaveBeenCalledTimes(2);
  });

  it("saveNow writes the current state and pose only while playing with no call in progress", () => {
    const pose: SavedPlayerPose = { position: [1, 0, 2], yaw: 0.5 };
    const { store, memory, hook } = setup(pose);

    expect(hook.result.current.saveNow()).toBe(false);
    expect(writeCount(memory)).toBe(0);

    dispatchAll(store, [START]);
    const before = writeCount(memory);
    let ok = false;
    act(() => {
      ok = hook.result.current.saveNow();
    });
    expect(ok).toBe(true);
    expect(writeCount(memory)).toBe(before + 1);
    expect(lastWrite(memory).progress.checkpointId).toBe(objectiveCheckpointId(store.getState()));
    expect(lastWrite(memory).progress.playerPose?.yaw).toBe(0.5);

    dispatchAll(store, [RING_ALEX]);
    expect(hook.result.current.saveNow()).toBe(false);
    expect(writeCount(memory)).toBe(before + 1);
  });
});

describe("free-roam saves", () => {
  const TICK: CoreAction = { type: "ADVANCE_TIME", minutes: 5 };

  it("saves about every 15 simulated minutes of free roam, not on every tick", () => {
    const { store, memory } = setup();
    // The first tick leaves the 15-minute window of the start time, so it saves once.
    dispatchAll(store, [START, TICK]);
    const base = writeCount(memory);
    expect(base).toBeGreaterThan(0);
    dispatchAll(store, [TICK, TICK]);
    expect(writeCount(memory)).toBe(base);
    dispatchAll(store, [TICK, TICK, TICK]);
    expect(writeCount(memory)).toBe(base + 1);
    const restored = restoreProgress(memory.saved()!.progress);
    expect(restored.ok && restored.state.resources.timeMinutes).toBe(72 * 60 - 20); // the state at the last automatic save
  });

  it("saves the latest state when the room is left, so Continue keeps the time that passed", () => {
    const { store, memory, hook } = setup();
    dispatchAll(store, [START, TICK]);
    const before = writeCount(memory);
    hook.unmount();
    expect(writeCount(memory)).toBe(before + 1);
    const restored = restoreProgress(memory.saved()!.progress);
    expect(restored.ok && restored.state.resources.timeMinutes).toBe(72 * 60 - 5);
  });

  it("writes nothing on leaving before the chapter started", () => {
    const { memory, hook } = setup();
    hook.unmount();
    expect(writeCount(memory)).toBe(0);
  });
});