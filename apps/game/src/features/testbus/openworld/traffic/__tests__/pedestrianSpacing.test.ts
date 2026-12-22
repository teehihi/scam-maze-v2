import { Group } from "three";
import { describe, expect, it, vi } from "vitest";
import { createHumanPresenceSystem } from "../../simulation/humanPresence";
import { PLAYER_RADIUS, WALKER_RADIUS, stepFraction, type WalkingBody } from "../../simulation/walkingSpace";
import { SaigonTrafficManager } from "../TrafficManager";
import type { PedestrianBrain } from "../pedestrianBrain";

function walker(brain: PedestrianBrain, x: number, z: number, forward: boolean, canStep?: (x: number, z: number) => boolean) {
  return brain.registerSidewalkWalker({
    id: "walker-" + brain.agents.length, x, z, baseSpeed: 1.2, canCross: false,
    route: [{ x: -20, z }, { x: 20, z }],
    routeIndex: forward ? 1 : 0, routeDirection: forward ? 1 : -1, canStep,
  });
}

const gap = (a: WalkingBody, b: WalkingBody) => Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius;

// Track the minimum clearance across the entire encounter, not just when
// everyone is already past the conflict.
function simulate(brain: PedestrianBrain, seconds: number, fps: number, x = -80, z = -80) {
  let minimumGap = Infinity;
  for (let i = 0; i < seconds * fps; i++) {
    brain.update(1 / fps, x, z, []);
    const bodies = [...brain.agents, ...(brain.walkingObstacles?.() ?? []), { x, z, radius: PLAYER_RADIUS }];
    for (const [j, a] of brain.agents.entries()) {
      for (let k = j + 1; k < bodies.length; k++) minimumGap = Math.min(minimumGap, gap(a, bodies[k]));
    }
  }
  expect(minimumGap).toBeGreaterThanOrEqual(-1e-8);
}

describe("street pedestrian spacing", () => {
  it.each([20, 60, 120])("passes head-on without swapping through or reversing at %i Hz", fps => {
    const brain = new SaigonTrafficManager().pedestrians;
    const a = walker(brain, -3, 0, true);
    const b = walker(brain, 3, 0, false);
    simulate(brain, 6, fps);
    expect(a.x).toBeGreaterThan(2);
    expect(b.x).toBeLessThan(-2);
  });

  it("gets two oncoming groups past each other without overlap", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const east = [-4, -5.1, -6.2].map(x => walker(brain, x, 0, true));
    const west = [4, 5.1, 6.2].map(x => walker(brain, x, 0, false));
    simulate(brain, 13, 30);
    for (const a of east) expect(a.x).toBeGreaterThan(2);
    for (const b of west) expect(b.x).toBeLessThan(-2);
  });

  it("lets two pairs pass on a narrow but usable sidewalk", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const allowed = (_: number, z: number) => Math.abs(z) <= 0.9;
    const east = [-2.95, -4.09].map(x => walker(brain, x, 0, true, allowed));
    const west = [2.95, 4.09].map(x => walker(brain, x, 0, false, allowed));
    simulate(brain, 11, 30);
    for (const a of east) expect(a.x).toBeGreaterThan(2);
    for (const a of west) expect(a.x).toBeLessThan(-2);
  });

  it.each([20, 60, 120])("rounds a corner occupied by Alex in both directions at %i Hz", fps => {
    const brain = new SaigonTrafficManager().pedestrians;
    const route = [{ x: -45, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 45 }];
    const turn = (x: number, z: number, routeDirection: 1 | -1) => brain.registerSidewalkWalker({
      id: "bend-" + routeDirection, x, z, route, routeDirection, routeIndex: 1,
      baseSpeed: 0.95, canCross: false,
      canStep: (px, pz) => (px <= 1.25 && Math.abs(pz) <= 1.25) || (Math.abs(px) < 1.25 && pz >= -1.25),
    });
    const north = turn(-2.95, 0, 1);
    const west = turn(0, 2.95, -1);
    simulate(brain, 14, fps, 0, 0);
    expect(north.z).toBeGreaterThan(2);
    expect(west.x).toBeLessThan(-2);
  });

  it("passes Alex on an open sidewalk and turns back if both sides are blocked", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const open = walker(brain, -3, 0, true);
    const narrow = walker(brain, -3, 4, true, (_, z) => Math.abs(z - 4) <= 0.25);
    const fixed = brain.registerSidewalkWalker({ id: "staff", x: 0, z: 4, baseSpeed: 0, activity: "vendor" });
    fixed.sidewalkIntent = { target: { x: -6, z: 4 }, speed: 1.2 };
    simulate(brain, 8, 30, 0, 0);
    expect(open.x).toBeGreaterThan(2);
    expect(narrow.x).toBeLessThan(-3);
    expect(narrow.routeWaypoint).toBe(0);
    expect(fixed).toMatchObject({ x: 0, z: 4, speed: 0 });
  });

  it("takes a tight turn without cutting across fixtures or moving a seated, scripted or talking actor", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const presence = createHumanPresenceSystem();
    const fixed = new Group();
    fixed.position.set(0.2, -0.23, 1.5);
    const seated = fixed.position.clone();
    const bump = vi.fn();
    presence.register({ id: "passenger", label: { en: "", vi: "" }, radius: 0.42, object: fixed, canSidestep: false, onBump: bump });
    brain.walkingObstacles = presence.walkingObstacles;
    const script = brain.registerSidewalkWalker({ id: "held", x: 1.2, z: 3.4, baseSpeed: 1 });
    script.sidewalkIntent = { target: { x: 9, z: 5 }, speed: 0 };
    const pair = brain.registerSidewalkWalker({ id: "chat", x: -1.1, z: 5, activity: "talking", baseSpeed: 0 });
    const walker = brain.registerSidewalkWalker({
      id: "corner", x: -4, z: 0, baseSpeed: 1.1, canCross: false,
      route: [{ x: -6, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 12 }], routeIndex: 1, routeDirection: 1,
      canStep: (x, z) => (x < 0 && Math.abs(z) < 0.65) || (Math.abs(x) <= 1 && z >= -0.5),
    });
    simulate(brain, 11, 30);
    expect(walker.z).toBeGreaterThan(5);
    expect(fixed.position).toEqual(seated);
    expect(script).toMatchObject({ x: 1.2, z: 3.4, speed: 0 });
    expect(pair).toMatchObject({ x: -1.1, z: 5, speed: 0 });
    expect(bump).not.toHaveBeenCalled();
  });

  it("keeps Alex fixed on late overlap, allows escape, and clips a sprint without a recoil impulse", () => {
    const feet = { x: 0.1, z: 0 };
    const presence = createHumanPresenceSystem(() => feet);
    const fixture = new Group();
    const bump = vi.fn();
    presence.register({ id: "staff", label: { en: "", vi: "" }, object: fixture, canSidestep: false, onBump: bump });
    const stand = presence.resolvePlayerCollision(0.1, 0, 0, PLAYER_RADIUS, 0, 4, 0.05);
    expect(stand).toMatchObject({ x: 0.1, z: 0, bumped: false, impulseX: 0, impulseZ: 0 });
    const escape = presence.resolvePlayerCollision(0.35, 0, 0, PLAYER_RADIUS, 4, 5, 0.05);
    expect(escape.x).toBe(0.35);
    feet.x = -1;
    const sprint = presence.resolvePlayerCollision(1, 0, 0, PLAYER_RADIUS, 8, 7, 0.05);
    expect(sprint.x).toBeCloseTo(-PLAYER_RADIUS - WALKER_RADIUS);
    expect(sprint).toMatchObject({ hitHuman: true, impulseX: 0, impulseZ: 0 });
    expect(bump).not.toHaveBeenCalled();
    expect(fixture.position.toArray()).toEqual([0, 0, 0]);
  });

  it("releases a single-file impasse without cutting through a wall or the other walker", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const lane = (_: number, z: number) => Math.abs(z) <= 0.25;
    const a = walker(brain, -2, 0, true, lane);
    const b = walker(brain, 2, 0, false, lane);
    simulate(brain, 8, 60);
    expect(a.x).toBeLessThan(-3);
    expect(b.x).toBeGreaterThan(3);
    expect(Math.max(Math.abs(a.z), Math.abs(b.z))).toBeLessThanOrEqual(0.25);
  });

  it("retreats along a blocked narrow zebra and never leaves the crossing through traffic", () => {
    const traffic = new SaigonTrafficManager();
    const brain = traffic.pedestrians;
    const strip = traffic.graph.crosswalks.get("CW_LTT_PED")!;
    strip.halfWidth = 0.55;
    const z = strip.a.z;
    const a = brain.registerSidewalkWalker({ id: "zebra", x: -3.5, z, baseSpeed: 1.15 });
    a.phase = "crossing";
    a.crosswalkId = strip.id;
    a.crossFromA = true;
    const blocker = { x: -6.5, z, radius: 0.42 };
    brain.walkingObstacles = () => [blocker];
    let closest = Infinity;
    for (let i = 0; i < 600 && a.phase === "crossing"; i++) {
      const reported = brain.update(1 / 30, 100, 100, []);
      closest = Math.min(closest, gap(a, blocker));
      expect(Math.abs(a.z - z) + a.radius).toBeLessThanOrEqual(strip.halfWidth);
      if (a.phase === "crossing") expect(reported[0]?.inCrosswalkId).toBe(strip.id);
    }
    expect(closest).toBeGreaterThanOrEqual(0);
    expect(a.phase).toBe("sidewalk");
    expect(a.x).toBeGreaterThan(0.7);
  });

  it("ignores Alex above street level and does not double-count a moving visual proxy", () => {
    const brain = new SaigonTrafficManager().pedestrians;
    const presence = createHumanPresenceSystem();
    const a = walker(brain, -2, 0, true);
    const object = new Group();
    presence.register({ id: "visual", label: { en: "", vi: "" }, object, pedestrian: a });
    brain.walkingObstacles = presence.walkingObstacles;
    expect(presence.walkingObstacles()).toHaveLength(0);
    for (let i = 0; i < 120; i++) {
      brain.update(1 / 30, 0, 0, [], false);
      expect(a.z).toBeCloseTo(0, 8);
    }
    expect(a.x).toBeGreaterThan(2);
  });

  it("rejects a grazing path even if both endpoints are clear and releases an initial overlap", () => {
    expect(stepFraction(-1, 0.59, 2, 0, 0, 0, 0.6)).toBeLessThan(0.5);
    expect(stepFraction(-1, 0.61, 2, 0, 0, 0, 0.6)).toBe(1);
    expect(stepFraction(0, 0, 0.1, 0, 0, 0, 0.6)).toBe(1);
    expect(stepFraction(0.4, 0, -0.1, 0, 0, 0, 0.6)).toBe(0);
  });
});
