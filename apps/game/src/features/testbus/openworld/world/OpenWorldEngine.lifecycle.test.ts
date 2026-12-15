import { describe, expect, it, vi } from "vitest";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { FLOOR2_Y } from "./boardingHouse";
import { OpenWorldEngine } from "./OpenWorldEngine";

const browser = window as Window & { __saigonWorld?: unknown };

function ownedRuntime() {
  const disposable = { dispose: vi.fn() };
  const engine = Object.assign(Object.create(OpenWorldEngine.prototype), {
    external: null, raf: 0, texWarmupQueue: disposable, cleanupListeners: vi.fn(), audio: disposable,
    traffic: disposable, streamer: disposable, atmosphere: disposable,
    districts: disposable, boardingHouse: disposable, street: disposable,
    cast: disposable, storyNpcs: disposable, humanPresence: new Map(),
    cityRT: disposable, warmupRT: disposable, dropTex: disposable, exteriorGlassMat: disposable,
    rainGlassMats: [], renderer: { dispose: vi.fn(), domElement: document.createElement("canvas") },
  }) as Pick<OpenWorldEngine, "dispose"> & { exposeDebugHandle(): void };
  return engine;
}

describe("owned OpenWorldEngine route disposal", () => {
  it("releases the global debug handle that retains the old world", () => {
    const engine = ownedRuntime();
    try {
      engine.exposeDebugHandle();
      expect(browser.__saigonWorld).toBeDefined();
      engine.dispose();
      expect(browser.__saigonWorld).toBeUndefined();
    } finally { delete browser.__saigonWorld; }
  });

  it("makes delayed cleanup ownership-safe during remounts", () => {
    const first = ownedRuntime(), second = ownedRuntime();
    try {
      first.exposeDebugHandle();
      const old = browser.__saigonWorld;
      second.exposeDebugHandle();
      const current = browser.__saigonWorld;
      expect(current).not.toBe(old);
      first.dispose();
      expect(browser.__saigonWorld).toBe(current);
      second.dispose();
      expect(browser.__saigonWorld).toBeUndefined();
    } finally { delete browser.__saigonWorld; }
  });
});

function inCourtyard() {
  const lamps = new Group();
  lamps.visible = false;
  const camera = new PerspectiveCamera();
  camera.position.set(16, 1.78, -10.45);
  return Object.assign(Object.create(OpenWorldEngine.prototype), {
    feet: new Vector3(16, 0.16, -10.45), camera, roomLightsGroup: lamps,
    cityExpansion: true, doorAnim: 0, winAnim: 0, roomFarTimer: 0,
  }) as {
    feet: Vector3; camera: PerspectiveCamera; roomLightsGroup: Group;
    cityExpansion: boolean; doorAnim: number; winAnim: number;
    updateRoomLightSet(dt: number, indoors: boolean): boolean;
  };
}

describe("standalone Room 6.07 lighting", () => {
  it("keeps the street light set along the alley and under the closed apartment", () => {
    const e = inCourtyard();
    for (const x of [16, 20, 24.52]) {
      e.feet.x = e.camera.position.x = x;
      expect(e.updateRoomLightSet(0.1, false)).toBe(false);
      expect(e.roomLightsGroup.visible).toBe(false);
    }
  });

  it.each(["doorAnim", "winAnim"] as const)("admits light through %s and holds the set briefly after closure", (portal) => {
    const e = inCourtyard();
    e[portal] = 0.02;
    expect(e.updateRoomLightSet(0.1, false)).toBe(true);
    expect(e.roomLightsGroup.visible).toBe(true);
    e[portal] = 0;
    expect(e.updateRoomLightSet(1, false)).toBe(false);
    expect(e.roomLightsGroup.visible).toBe(true);
    e.updateRoomLightSet(0.3, false);
    expect(e.roomLightsGroup.visible).toBe(false);
  });

  it("activates on the stairs, resets the delay on re-entry and supports an indoor spawn", () => {
    const e = inCourtyard();
    e.camera.position.y = FLOOR2_Y;
    expect(e.updateRoomLightSet(0, false)).toBe(true);
    e.feet.x = 3;
    e.updateRoomLightSet(1, false);
    e.feet.x = 16;
    e.updateRoomLightSet(0.1, false);
    e.feet.x = 3;
    e.updateRoomLightSet(0.3, false);
    expect(e.roomLightsGroup.visible).toBe(true);
    e.updateRoomLightSet(1, false);
    expect(e.roomLightsGroup.visible).toBe(false);
    const spawn = inCourtyard();
    expect(spawn.updateRoomLightSet(0, true)).toBe(true);
    expect(spawn.roomLightsGroup.visible).toBe(true);
  });

  it("preserves the legacy non-city proximity rule", () => {
    const e = inCourtyard();
    e.cityExpansion = false;
    expect(e.updateRoomLightSet(0, false)).toBe(true);
    expect(e.roomLightsGroup.visible).toBe(true);
  });
});
