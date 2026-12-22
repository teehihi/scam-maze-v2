import { act, renderHook } from "@testing-library/react";
import { Vector3 } from "three";
import { useCheckpointSaver } from "../useCheckpointSaver";
import { describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { chapterReducer, createInitialState } from "../../../game/narrative/reducer";
import { createChapterStore } from "../../../game/narrative/store";
import { gameplayConfig } from "../../../game/narrative/world";
import { Engine } from "../../roomv2/game/engine";
import { ROOM } from "../../roomv2/game/apartment";
import { bindMovementFatigue } from "./useMovementFatigue";

const config = gameplayConfig(scenario).fatigue;
function fixture(fatigue = 20) {
  const started = chapterReducer(createInitialState(scenario), { type: "START_CHAPTER" }, scenario).state;
  const store = createChapterStore({ ...started, resources: { ...started.resources, fatigue } }, scenario);
  const keys = new Set(["KeyW", "ShiftLeft"]);
  const engine = Object.assign(Object.create(Engine.prototype) as Engine, {
    keys, seat: "none", opts: {}, yaw: 0, bobPhase: 0, lastStepSign: 0, live: true,
    pos: new Vector3(0, 1.62, 0), vel: new Vector3(), apt: { colliders: [] },
    ui: { locked: true, started: true, cursorMode: false }, audio: { started: false },
  });
  let enabled = true;
  const stop = bindMovementFatigue(engine, store, config, () => enabled);
  const run = (n: number) => {
    for (let i = 0; i < n; ++i) engine.movePlayer(0.05);
  };
  return { engine, keys, store, run, stop, pause(value: boolean) { enabled = !value; } };
}

describe("real room controller and chapter movement connection", () => {
  it("uses resolved travel and excludes repeated wall pressure, coasting and scripted cuts", () => {
    const { engine, store, run, keys } = fixture();
    const meter = vi.spyOn(engine.movement!, "step");
    run(800);
    expect(engine.pos.z).toBeCloseTo(ROOM.z0 + 0.24);
    expect(meter.mock.calls.reduce((sum, [,m]) => sum + m, 0)).toBeCloseTo(-engine.pos.z);
    expect(store.getState().events).toHaveLength(1);
    keys.clear();
    engine.pos.z = 0;
    engine.vel.z = -2;
    engine.movePlayer(0.05);
    expect(engine.pos.z).toBeLessThan(0);
    expect(meter.mock.calls.at(-1)?.[2]).toBe("blocked");
    engine.seat = "seated";
    run(200);
    engine.seat = "none";
    engine.inspect = { id: "laptop" } as NonNullable<Engine["inspect"]>;
    run(200);
    expect(meter.mock.calls.at(-1)?.[2]).toBe("blocked");
    expect(store.getState().resources.fatigue).toBe(20);
  });

  it("locks both shift keys immediately on exhaustion and permits walking and recovery", () => {
    const { engine, store, run, keys } = fixture(69);
    for (let i = 0; i < 79; i++) engine.movement!.step(.05, .4, "run");
    run(9);
    expect(store.getState().resources.fatigue).toBe(70);
    expect(engine.movement!.canRun()).toBe(false);
    keys.delete("ShiftLeft");
    keys.add("ShiftRight");
    const z = engine.pos.z;
    run(12);
    expect(engine.pos.z).toBeLessThan(z);
    expect(engine.walkSpeed).toBeGreaterThan(1);
    expect(engine.running).toBe(false);
    keys.clear();
    run(190);
    expect(store.getState().resources.fatigue).toBe(65);
    expect(engine.movement!.canRun()).toBe(true);
  });

  it("ignores pauses and phone overlays and detaches cleanly", () => {
    const { engine, store, pause, stop } = fixture();
    const listeners = vi.fn();
    store.subscribe(listeners);
    const travel = () => {
      for (let i = 0; i < 800; i++) engine.movement!.step(.05, .4, "run");
    };
    pause(true);
    travel();
    expect(listeners).not.toHaveBeenCalled();
    pause(false);
    store.dispatch({ type: "OPEN_PHONE" });
    travel();
    expect(store.getState().resources.fatigue).toBe(20);
    store.dispatch({ type: "CLOSE_PHONE" });
    travel();
    expect(store.getState().resources.fatigue).toBe(30);
    expect(listeners).toHaveBeenCalledTimes(12);
    stop();
    expect(engine.movement).toBeUndefined();
  });

  it("writes with the real checkpoint saver only when a whole point commits", () => {
    const { engine, store, stop } = fixture();
    const write = vi.fn(() => true);
    const { unmount } = renderHook(() => useCheckpointSaver({
      store, saveSource: { read: () => ({ status: "none" }), write },
      chapterId: "chapter-1", sceneId: "apartment", poseGetterRef: { current: null },
    }));
    const steps = (n: number) => {
      for (let i = 0; i < n; ++i) engine.movement!.step(.05, .4, "run");
    };
    act(() => steps(79));
    expect(write).not.toHaveBeenCalled();
    act(() => steps(1));
    expect(write).toHaveBeenCalledTimes(1);
    act(() => {
      for (let i = 0; i < 1_000; ++i) engine.movement!.step(.05, 0, "walk");
    });
    expect(write).toHaveBeenCalledTimes(1);
    act(() => steps(160));
    expect(write).toHaveBeenCalledTimes(3);
    expect(store.getState().events).toHaveLength(4);
    unmount();
    stop();
  });

  it("drops stored fractional effort on restore and real REST", () => {
    const { engine, store } = fixture();
    const effort = (n: number) => {
      for (let i = 0; i < n; i++) engine.movement!.step(.05, .4, "run");
    };
    const fresh = JSON.parse(JSON.stringify(store.getState()));
    effort(79);
    store.replace(fresh);
    effort(1);
    expect(store.getState().resources.fatigue).toBe(20);
    effort(78);
    store.dispatch({ type: "REST", mode: "nap" });
    effort(1);
    expect(store.getState().resources.fatigue).toBe(14);
  });
});
