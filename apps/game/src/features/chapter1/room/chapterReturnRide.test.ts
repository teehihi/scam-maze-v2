import { describe, expect, it } from "vitest";
import * as T from "three";
import { LAST_SUBMISSION_SCENARIO } from "../../../game/narrative/chapter1/lastSubmission";
import { startInterview } from "../../../game/narrative/chapter1/mission03";
import { mission03V6Lines } from "../../../game/narrative/chapter1/mission03V6Lines";
import { ALLEY_SHOULDER, MARKET_SHOULDER, returnLine, type ReturnAction } from "../../../game/narrative/chapter1/returnRide";
import { chapterReducer, createInitialState } from "../../../game/narrative/reducer";
import { mission02VoiceUrl } from "../voice/mission02Voice";
import { SaigonRoadGraph } from "../../testbus/openworld/traffic/roadGraph";
import type { OpenWorldEngine } from "../../testbus/openworld/world/OpenWorldEngine";
import { createChapterReturnRide, returnCheckpoint } from "./chapterReturnRide";

const scenario = LAST_SUBMISSION_SCENARIO;
function run(extra: boolean, balance = 300_000, neighbor?: T.Vector3, refused = false) {
  let state = chapterReducer(createInitialState(scenario), { type: "START_CHAPTER" }, scenario).state;
  state.story = { ...startInterview(), phase: "leavingMarket", line: null };
  state.device.location = "district5";
  state.resources.cash = balance;
  if (extra) {
    state.persistent.ridePaidOffPlatform = true;
    state.device.items["ride.wrong-stop"] = { arrivedAtMinute: 30, read: true, readAtMinute: 30, done: ["pay-extra"] };
  }
  if (refused) state.device.items["ride.wrong-stop"] = { arrivedAtMinute: 30, read: true, readAtMinute: 30, done: ["walk"] };
  const origin = structuredClone(state);
  const actions: ReturnAction[] = [];
  const host = {
    returnState: () => state,
    sendReturn: (action: ReturnAction) => {
      const out = chapterReducer(state, action, scenario);
      if (out.accepted) { state = out.state; actions.push(action); }
      return out.accepted;
    },
  };
  const graph = new SaigonRoadGraph();
  const root = new T.Group();
  let lamp = "green";
  const world = {
    playing: true, onBus: false,
    feet: new T.Vector3(MARKET_SHOULDER.x, .16, MARKET_SHOULDER.z),
    storyNpcs: { getActiveDialogue: () => null },
    requestHudSnapshotOnNextFrame() {},
    traffic: { graph, signals: { getAxisState: () => ({ lamp }) }, vehicles: [] },
  } as unknown as OpenWorldEngine;
  const create = (keepStandingFeet = false) => createChapterReturnRide(world, root, host, () => {}, () => neighbor, keepStandingFeet);
  let trip = create();
  const heard = new Set<string>(), voiced = new Set<string>();
  function tick(n = 1, dt = .05) {
    for (let i = 0; i < n; i++) trip.step(dt, 0, 0, true, false);
  }
  function matching() {
    const d = trip.dialogue;
    const r = state.story?.returnRide;
    if (!d || !r) throw Error("No live speech");
    const id = returnLine(r)!;
    heard.add(id);
    if (d.currentVoiceId) {
      expect(d.currentText).toEqual(mission03V6Lines[id]);
      expect(d.currentVoiceId).toEqual(id);
      expect(mission02VoiceUrl(id, "vi")).toContain(id + ".mp3");
      if (id.includes(".driver.")) expect(mission02VoiceUrl(id, "en")).toContain(id + ".mp3");
      voiced.add(id);
    }
    return d;
  }
  function choose(reply: string) {
    const d = matching();
    const i = d.turn.replies.findIndex(item => item.id === reply);
    expect(i, reply).toBeGreaterThanOrEqual(0);
    expect(trip.advance(d.lineKey)).toBe(false);
    expect(trip.choose(i, d.lineKey)).toBe(true);
    expect(trip.choose(i, d.lineKey)).toBe(false);
  }
  function next() {
    for (let i = 0; i < 2_000; i++) {
      tick();
      if (state.story?.phase === "backHome") return;
      if (!trip.dialogue) continue;
      const d = matching();
      if (d.turn.replies.length) return d.turn.replies.map(option => option.id);
      expect(trip.advance(d.lineKey - 1)).toBe(false);
      expect(trip.advance(d.lineKey)).toBe(true);
      expect(trip.advance(d.lineKey)).toBe(false);
    }
    throw Error("Return trip stalled");
  }
  function replay(restoredFeet?: T.Vector3) {
    state = (JSON.parse(JSON.stringify(actions)) as ReturnAction[]).reduce((s, a) => {
      const out = chapterReducer(s, a, scenario);
      expect(out.accepted).toBe(true);
      return out.state;
    }, origin);
    if (restoredFeet) world.feet.copy(restoredFeet);
    else world.feet.set(MARKET_SHOULDER.x, .16, MARKET_SHOULDER.z);
    trip = create(Boolean(restoredFeet));
  }
  return {
    root, world, heard, voiced, host, next, choose, tick, replay, get state() { return state; },
    get trip() { return trip; }, red(on: boolean) { lamp = on ? "red" : "green"; },
  };
}

describe("Chapter 1 V6 · Super Cub at Bình Tây", () => {
  it("uses the alternate recorded question for the prior wrong-stop walk without repeating it", () => {
    const t = run(false, 300_000, undefined, true);
    expect(t.next()).toEqual(["continue", "walk"]);
    expect(t.heard.has("m03.s09.driver.09")).toBe(true);
    expect(t.heard.has("m03.s09.driver.05")).toBe(false);
    t.choose("continue");
    expect(t.next()).toEqual(["ask", "walk", "bus"]);
    t.choose("ask");
    expect(t.state.story?.returnRide?.index).toBe(1);
    expect(returnLine(t.state.story!.returnRide!)).toBe("m03.s09.alex.05");
  });

  it("reaches the exact final milestone even when (distance * 5) / 5 rounds up", () => {
    const distance = 244.464599835684;
    expect(distance * 5 / 5).toBeGreaterThan(distance);
    expect(returnCheckpoint(distance, 5)).toBe(distance);
  });

  it("ignores other sidewalks, paused frames, premature arrival and skipped road milestones", () => {
    const t = run(false);
    t.world.feet.x = 1;
    t.tick();
    expect(t.state.story?.phase).toBe("leavingMarket");
    t.world.feet.x = MARKET_SHOULDER.x;
    t.tick(1, 0);
    expect(t.state.story?.phase).toBe("leavingMarket");
    t.tick();
    expect(t.state.story?.phase).toBe("returning");
    expect(t.host.sendReturn({ type: "STORY_RETURN", step: "arrive" })).toBe(false);
    expect(t.host.sendReturn({ type: "STORY_RETURN", step: "pass", leg: 4 })).toBe(false);
  });

  it.each(["walk", "bus"])("declining to %s never moves Alex to District 10 or charges a fare", route => {
    const t = run(false);
    expect(t.next()).toEqual(["ask", "walk", "bus"]);
    t.choose(route);
    t.next();
    expect(t.heard.has("m03.s09.driver.18")).toBe(true);
    expect(t.state.story?.returnRide?.route).toBe(route);
    expect(t.state.story?.phase).toBe("backHome");
    expect(t.state.device.location).toBe("district5");
    expect(t.state.resources.cash).toBe(300_000);
    expect(t.state.persistent.homewardJourney).toBe(true);
    expect(t.host.sendReturn({ type: "STORY_RETURN", step: "meet" })).toBe(false);
  });

  it("keeps refusal available if Alex can't pay, and does not let the player board on credit", () => {
    const t = run(false, 39_999);
    t.next(); t.choose("ask");
    expect(t.next()).toEqual(["walk"]);
    expect(t.host.sendReturn({ type: "STORY_RETURN", step: "heard", line: "m03.s09.alex.24", reply: "board" })).toBe(false);
    t.choose("walk"); t.next();
    expect(t.state.resources.cash).toBe(39_999);
  });

  it.each(["pay", "insist", "neighbor"])("rides, dismounts and settles %s once, including after replay", resolution => {
    const t = run(true);
    expect(t.next()).toEqual(["continue", "walk"]);
    t.choose("continue"); t.next(); t.choose("ask");
    expect(t.next()).toEqual(["board", "walk"]);
    t.choose("board");
    t.tick(3);
    expect(t.state.resources.cash).toBe(300_000);
    expect(t.trip.canFastForward).toBe(false);
    expect(t.next()).toEqual(["pay", "insist", "neighbor"]);
    expect(t.state.device.location).toBe("district10");
    expect(t.world.feet.x).toBeCloseTo(ALLEY_SHOULDER.x);
    expect(t.world.feet.z).toBeCloseTo(ALLEY_SHOULDER.z);
    expect(t.state.resources.cash).toBe(300_000);
    t.choose(resolution); t.replay(); t.next();
    expect(t.voiced).toEqual(t.heard);
    const fare = resolution === "pay" ? 100_000 : 40_000;
    expect(t.state.story?.returnRide).toMatchObject({ route: "cub", resolution, farePaid: fare });
    expect(t.state.resources.cash).toBe(300_000 - fare);
    expect(t.state.device.ledger.filter(x => x.label === "return-ride")).toHaveLength(1);
    expect(t.state.device.ledger.filter(x => x.category === "loss").map(x => x.amount)).toEqual(resolution === "pay" ? [-60_000] : []);
    expect(t.state.story?.phase).toBe("backHome");
    t.replay();
    expect(t.state.resources.cash).toBe(300_000 - fare);
    expect(t.state.story?.phase).toBe("backHome");
  });

  it("keeps the exact validated standing position on Continue at the market and after dismount", () => {
    const t = run(false);
    expect(t.next()).toEqual(["ask", "walk", "bus"]);
    const market = new T.Vector3(MARKET_SHOULDER.x - .35, .182, MARKET_SHOULDER.z + .6);
    t.replay(market);
    expect(t.next()).toEqual(["ask", "walk", "bus"]);
    expect(t.world.feet.toArray()).toEqual(market.toArray());
    t.choose("ask"); t.next(); t.choose("board");
    expect(t.next()).toEqual(["pay", "insist", "neighbor"]);
    const alley = new T.Vector3(ALLEY_SHOULDER.x + .28, .165, ALLEY_SHOULDER.z - .56);
    t.replay(alley);
    expect(t.next()).toEqual(["pay", "insist", "neighbor"]);
    expect(t.world.feet.toArray()).toEqual(alley.toArray());
    expect(t.root.position.distanceTo(alley)).toBeGreaterThan(.5);
    t.choose("insist"); t.next();
    expect(t.state.resources.cash).toBe(260_000);
    expect(t.state.device.ledger.filter(x => x.label === "return-ride")).toHaveLength(1);
  });

  it("does not drag Alex away from the neighbor to follow a vanished driver during his final thought", () => {
    const t = run(false, 300_000, new T.Vector3(.87, .16, -12.95));
    t.next(); t.choose("ask"); t.next(); t.choose("board"); t.next(); t.choose("neighbor");
    for (let i = 0; i < 100 && !t.state.story?.returnRide?.farePaid; i++) {
      t.tick();
      if (t.trip.dialogue) expect(t.trip.advance(t.trip.dialogue.lineKey)).toBe(true);
    }
    expect(t.state.story?.returnRide?.farePaid).toBe(40_000);
    t.tick(70);
    expect(t.trip.dialogue?.currentVoiceId).toBe("m03.s09.alex.23");
    expect(t.trip.advance(t.trip.dialogue!.lineKey)).toBe(true);
    t.tick(100);
    expect(t.root.visible).toBe(false);
    expect(t.trip.dialogue?.currentVoiceId).toBe("m03.s09.neighbor.04");
    // He is still addressing Alex; only the *next* line yields camera control.
    const listening = t.trip.step(.05, -.1, -.09, true, false)!;
    expect(listening.yaw).toBeGreaterThan(-.1);
    expect(listening.pitch).toBeLessThan(-.09);
    expect(t.trip.advance(t.trip.dialogue!.lineKey)).toBe(true);
    const view = t.trip.step(.05, .39, -.09, true, false);
    expect(t.trip.dialogue?.currentVoiceId).toBe("m03.s09.alex.15");
    expect(view).toMatchObject({ yaw: .39, pitch: -.09, riding: false });
    expect(t.trip.advance(t.trip.dialogue!.lineKey)).toBe(true);
    expect(t.state.story?.phase).toBe("backHome");
    expect(t.state.resources.cash).toBe(260_000);
  });

  it("resumes the last physical leg facing forward, retains free look and finishes outstanding speech", () => {
    const t = run(false);
    t.next(); t.choose("ask"); t.next(); t.choose("board");
    t.tick(1300);
    expect(t.state.story?.returnRide).toMatchObject({ scene: "riding", leg: 5, index: 0 });
    t.replay();
    const first = t.trip.step(.05, 1, -.7, true, false)!;
    expect(Math.cos(first.yaw - t.root.rotation.y)).toBeCloseTo(-1);
    expect(first.pitch).toBeCloseTo(-.075);
    const second = t.trip.step(.05, .28, .15, true, false)!;
    expect(second.yaw).toBeCloseTo(.28);
    expect(second.pitch).toBeCloseTo(.15);
    expect(t.next()).toEqual(["pay", "insist", "neighbor"]);
    expect(t.heard.has("m03.s09.driver.13")).toBe(true);
    expect(t.state.resources.cash).toBe(300_000);
  });

  it("waits for a green signal, permits fast travel only in the quiet leg, and resumes progress after a reload", () => {
    const t = run(false, 73_000);
    t.next(); t.choose("ask"); t.next(); t.choose("board");
    t.red(true); t.tick(300);
    expect(t.root.position.z).toBeLessThan(-100.6);
    expect(t.root.position.z).toBeGreaterThan(-104);
    expect(t.trip.canFastForward).toBe(false);
    for (let i = 0; i < 5; i++) {
      expect(t.trip.advance(t.trip.dialogue!.lineKey)).toBe(true);
      t.tick();
    }
    expect(t.trip.canFastForward).toBe(true);
    t.trip.fastForward(); t.tick(30);
    expect(t.root.position.z).toBeLessThan(-100.6);
    t.red(false); t.tick(145);
    const leg = t.state.story?.returnRide?.leg;
    expect(leg).toBeGreaterThan(1);
    t.replay(); t.tick();
    expect(t.state.story?.returnRide?.leg).toBe(leg);
    expect(t.root.position.z).toBeGreaterThan(-40);
    expect(t.next()).toEqual(["insist", "neighbor"]);
    expect(t.voiced.has("m03.s09.alex.16")).toBe(false);
    expect(t.voiced.has("m03.s09.driver.11")).toBe(false);
    t.choose("neighbor"); t.next();
    expect(t.state.resources.cash).toEqual(33_000);
  });
});
