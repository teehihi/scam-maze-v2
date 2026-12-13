import * as T from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../game/narrative/reducer";
import { makeLabSession } from "../../../dev/chapterLabSessions";
import type { RoomStreetSnapshot } from "../../roomv2/game/outside";
import type { OpenWorldEngine } from "../../testbus/openworld/world/OpenWorldEngine";
import { mountChapterSuperCub } from "./chapterSuperCub";

const load = vi.hoisted(() => vi.fn((_url: string) => new Promise(() => {})));
vi.mock("three/addons/loaders/GLTFLoader.js", () => ({
  GLTFLoader: class {
    setMeshoptDecoder() { return this; }
    loadAsync(url: string) { return load(url); }
  },
}));

const assets = [
  ["/assets/chapter1/vehicles/super-cub-rig.glb"],
  ["/assets/testbus/ow/models/npc-driver.optimized.glb"],
];

function scene(id: "03" | "05" | "06" | "09" | "11") {
  return makeLabSession({ scene:id, light:"authored", meal:"empty", dish:"pork", paidDeposit:false }).restored!.state;
}

function start(initial: RoomStreetSnapshot | undefined, pending = false) {
  const world = {outdoorRoot: new T.Group(), playing:true, feet:new T.Vector3()} as unknown as OpenWorldEngine;
  let current = initial;
  const handle = mountChapterSuperCub(world, {
    returnState:()=>current, canStart:()=>false, depart:()=>{}, arrive:()=>false, pending:()=>pending,
    canChoose:()=>false, choose:()=>false, cancel:()=>{},
  });
  return {
    handle, world,
    advance(state: RoomStreetSnapshot | undefined) { current=state; handle.step(.016, 0, 0); },
  };
}

beforeEach(() => { load.mockClear(); });

describe("moving Super Cub asset demand", () => {
  it("skips the hidden moving actor in an early restored room and warms it once by the market appointment", () => {
    const atRoom = scene("03"), atAppointment = scene("05");
    expect(atRoom.persistent.interviewCompleted).toBe(true);
    const test = start(undefined);
    test.advance(atRoom);
    test.advance(atRoom);
    expect(load).not.toHaveBeenCalled();
    expect(test.world.outdoorRoot.children[0].visible).toBe(false);
    test.advance(atAppointment);
    test.advance(scene("06"));
    expect(load.mock.calls).toEqual(assets);
    test.handle.dispose();
  });

  it("keeps the original outbound path and restores a pending older roadside choice", () => {
    const outgoing = start(createInitialState());
    expect(load.mock.calls).toEqual(assets);
    outgoing.handle.dispose();

    load.mockClear();
    const pending = start(scene("03"), true);
    expect(load.mock.calls).toEqual(assets);
    pending.handle.dispose();
  });

  it("starts a directly restored return at once and avoids the rig after the trip", () => {
    const returning = start(scene("09"));
    expect(load.mock.calls).toEqual(assets);
    returning.handle.dispose();
    load.mockClear();
    const home = start(scene("11"));
    expect(load).not.toHaveBeenCalled();
    home.handle.dispose();
    home.advance(scene("09"));
    expect(load).not.toHaveBeenCalled();
  });
});
