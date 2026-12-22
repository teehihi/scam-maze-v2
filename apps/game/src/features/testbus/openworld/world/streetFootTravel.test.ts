import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { OpenWorldEngine, type PlayInput } from "./OpenWorldEngine";

// Use the real play step and locomotion, omitting weather, audio, GPU drawing
// and the approximately 4,300 buildings in the standalone Saigon renderer.
function fixture() {
  const feet = new Vector3();
  const mode = { dialogue: false, floor: 0, wall: false, push: 0, place: 0 };
  const world = Object.assign(Object.create(OpenWorldEngine.prototype) as
    Pick<OpenWorldEngine, "stepPlay" | "onBus"> & { stepLocomotion(dt: number): void }, {
    external: {}, elapsed: 0, feet, keys: new Set<string>(), camera: { position: new Vector3() },
    playOut: { position: new Vector3() }, onBus: false, activeModal: null as string | null,
    benchSeat: null as { vehicleName: string; x: number; z: number } | null,
    eyeHeight: 1.6, bumpVx: 0, bumpVz: 0, bob: 0, stepDist: 0, audio: { started: false },
    boardingHouse: { gate: { step() {} } }, storyNpcs: { getActiveDialogue: () => mode.dialogue },
    traffic: { resolvePlayerCollision: () => ({ hitVehicle: false }) },
    humanPresence: { resolvePlayerCollision() {} },
    applyLens() {}, isInsideRoom: () => false, tryWalkOnBus() {},
    stepOnBus() { this.busWalked = 0.2; feet.x += 0.2; }, busWalked: 0,
    getFloorHeight: () => mode.floor,
    resolveCollisions: (x: number, z: number) => ({ x, z: mode.wall ? feet.z : z + mode.push }),
    frame(this: { stepLocomotion(dt: number): void }, dt: number) { this.stepLocomotion(dt); feet.x += mode.place; },
  });
  const input: PlayInput = { keys: new Set(), pitch: 0, yaw: 0, door: 0, aspect: 1, fov: 70, near: 0.1, far: 100 };
  const step = (keys: string[], dt = .05, canRun = true) => world.stepPlay(dt, { ...input, keys: new Set(keys), canRun });
  return { world, feet, step, mode };
}

describe("embedded Saigon foot travel", () => {
  it.each([20, 30, 60, 120, 144])("counts actual grounded distance at %i Hz, including diagonals and a sprint lock", fps => {
    const { step, feet } = fixture();
    const travel = (keys: string[], canRun = true) => {
      const start = feet.clone();
      let total = 0;
      for (let i = 0; i < fps * 4; ++i) total += step(keys, 1 / fps, canRun).footMetres ?? 0;
      expect(total).toBeCloseTo(feet.distanceTo(start), 6);
      return total;
    };
    expect(travel(["KeyW"])).toBeCloseTo(16.8, 6);
    expect(travel(["KeyW", "KeyD", "ShiftLeft"])).toBeCloseTo(35.2, 6);
    expect(travel(["KeyW", "ShiftRight"], false)).toBeCloseTo(16.8, 6);
  });

  it("keeps idle distinct from pushing walls and counts only the residual wall slide", () => {
    const { step, mode } = fixture();
    expect(step([]).footMetres).toBe(0);
    mode.wall = true;
    expect(step(["KeyW", "ShiftLeft"]).footMetres).toBeUndefined();
    expect(step(["KeyW", "KeyD"]).footMetres).toBeCloseTo(4.2 * 0.05 / Math.sqrt(2));
  });

  it("rejects forced motion and camera, ride, bench, pause, dialogue, placement or floor corrections", () => {
    const { world, step, mode, feet } = fixture();
    const walk = () => step(["KeyW"]).footMetres;
    expect(walk()).toBeGreaterThan(0);
    world.onBus = true;
    expect(walk()).toBeUndefined();
    world.onBus = false;
    world.benchSeat = { vehicleName: "parked", x: 2, z: 10 };
    expect(walk()).toBeUndefined();
    world.benchSeat = null;
    feet.y = 0;
    world.activeModal = "phone";
    expect(walk()).toBeUndefined();
    world.activeModal = null;
    mode.dialogue = true;
    expect(walk()).toBeUndefined();
    mode.dialogue = false;
    expect(step([], 0).footMetres).toBeUndefined();
    mode.place = 20;
    expect(walk()).toBeUndefined();
    mode.place = 0;
    mode.push = .6;
    expect(walk()).toBeUndefined();
    mode.push = 0;
    world.bumpVx = 2;
    expect(step([]).footMetres).toBeUndefined();
    world.bumpVx = 0;
    feet.y = 3;
    expect(walk()).toBeUndefined();
    feet.set(-80, 0, -125);
    expect(step([]).footMetres).toBe(0);
    expect(walk()).toBeCloseTo(.21, 6);
  });
});
