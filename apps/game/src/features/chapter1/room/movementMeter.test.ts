import { describe, expect, it, vi } from "vitest";
import { LAST_SUBMISSION_SCENARIO as scenario } from "../../../game/narrative/chapter1/lastSubmission";
import { applyMovementFatigue, movementFatigueStatus, syncMovementRest, type MovementFatigueAction } from "../../../game/narrative/movementFatigue";
import { chapterReducer, createInitialState } from "../../../game/narrative/reducer";
import { gameplayConfig } from "../../../game/narrative/world";
import { BREATHER_SECONDS, createMovementMeter, METRES_PER_POINT, type FootStep } from "./movementMeter";

const config = gameplayConfig(scenario).fatigue;
const started = chapterReducer(createInitialState(scenario), { type: "START_CHAPTER" }, scenario).state;
const at = (fatigue: number) => ({ ...started, resources: { ...started.resources, fatigue } });

function setup(fatigue = 20) {
  let state = at(fatigue);
  let active = true;
  const read = () => movementFatigueStatus(state, config);
  const commit = vi.fn((action: MovementFatigueAction) => {
    const next = applyMovementFatigue(state, action, config);
    if (next) state = next;
    return Boolean(next);
  });
  const meter = createMovementMeter(() => active, read, commit);
  const play = (seconds: number, speed: number, gait: FootStep, fps = 30) => {
    for (let frame = 0; frame < seconds * fps; frame++) meter.step(1 / fps, speed / fps, gait);
  };
  return { meter, read, commit, play, setActive(value: boolean) { active = value; } };
}

describe("voluntary on-foot distance", () => {
  it.each([20, 30, 60, 120, 144])("batches the same whole units at %i Hz, paying more for a run", fps => {
    const { play, commit, read } = setup();
    play(40, 4, "walk", fps);
    expect(read().fatigue).toBe(22);
    play(20, 8, "run", fps);
    expect(read().fatigue).toBe(27);
    expect(commit).toHaveBeenCalledTimes(7);
  });

  it("retains fractional progress across mixed gaits and short stops without logging sub-steps", () => {
    const { play, read, commit } = setup();
    play(METRES_PER_POINT.walk / 8, 4, "walk");
    play(2, 0, "idle");
    expect(commit).not.toHaveBeenCalled();
    play(METRES_PER_POINT.run / 16, 8, "run");
    expect(read().fatigue).toBe(21);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("ignores a wall, idle camera, blocked frames, teleports, non-finite deltas and suspended gameplay", () => {
    const { meter, play, read, commit, setActive } = setup();
    play(60, 0, "run");
    play(60, 0, "idle");
    play(60, 6, "blocked");
    play(60, 8, "idle");
    for (const dt of [0, -1, 2, NaN, Infinity, 0.05]) {
      for (const metres of [1000, NaN, Infinity, -5]) meter.step(dt, metres, "run");
    }
    setActive(false);
    play(60, 8, "run");
    expect(commit).not.toHaveBeenCalled();
    expect(read().fatigue).toBe(20);
  });

  it("keeps walking while sprint is locked, waits for uninterrupted stillness and allows a single breather", () => {
    const { meter, play, read, setActive, commit } = setup(69);
    play(4, 8, "run");
    expect(meter.canRun()).toBe(false);
    expect(read()).toEqual({ fatigue: 70, needsRest: true, canRun: false, canCatchBreath: true });
    play(BREATHER_SECONDS - 1, 0, "idle");
    setActive(false);
    play(60, 0, "idle");
    setActive(true);
    play(2, 0, "idle");
    expect(meter.canRun()).toBe(false);
    play(1, 0, "blocked");
    play(BREATHER_SECONDS, 0, "idle");
    expect(read()).toMatchObject({ fatigue: 65, needsRest: false, canRun: true });
    play(20, 8, "run");
    play(20, 4, "walk");
    play(90, 0, "idle");
    expect(read()).toEqual({ fatigue: 71, needsRest: true, canRun: false, canCatchBreath: false });
    expect(commit).toHaveBeenCalledTimes(8);
  });

  it("holds the lock inside the hysteresis band and releases it on real rest", () => {
    const caught = applyMovementFatigue(at(73), { type: "MOVEMENT_FATIGUE", kind: "breather" }, config)!;
    expect(movementFatigueStatus(caught, config)).toMatchObject({ fatigue: 68, needsRest: true, canRun: false });
    const napped = chapterReducer(caught, { type: "REST", mode: "nap" }, scenario).state;
    const rested = syncMovementRest(caught, napped, config, "rest");
    expect(movementFatigueStatus(rested, config)).toMatchObject({ fatigue: 62, needsRest: false, canRun: true });
  });

  it("clears partial strides and idle time across a restore or real rest", () => {
    const { meter, play, read, commit } = setup(69);
    play(3, 8, "run");
    meter.reset();
    play(1, 8, "run");
    expect(commit).not.toHaveBeenCalled();
    play(3, 8, "run");
    expect(read().fatigue).toBe(70);
    play(5, 0, "idle");
    meter.reset();
    play(1, 0, "idle");
    expect(read().fatigue).toBe(70);
  });

  it("does not accumulate hidden debt or emit more actions at the cap", () => {
    const { play, read, commit } = setup(99);
    play(100, 4, "walk");
    expect(read().fatigue).toBe(100);
    expect(commit).toHaveBeenCalledTimes(1);
    play(BREATHER_SECONDS, 0, "idle");
    expect(read()).toMatchObject({ fatigue: 95, needsRest: true, canCatchBreath: false });
  });
});
