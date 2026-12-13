// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createBoardingObjects, createNpcLife, createTuanLife, type TuanTarget } from "./npcLife";
import { createSmartObjects } from "./smartObjects";

describe("daily life and interruptions", () => {
  it("holds the approved desk for a story, pauses in place for Alex, and resumes the unfinished job", () => {
    const life = createTuanLife();
    const step = { dt: 1.2, hour: 22.9, at: "hall" as const };
    const job = life.update(step);
    expect(job).toMatchObject({ action: "checkHall", target: "hall", elapsed: 1.2 });
    const held = life.update({ ...step, dt: 99, narrative: true, dialogue: true, playerNearby: true });
    expect(held).toMatchObject({ priority: "narrative", target: "desk", gateCommand: null });
    expect(life.update({ ...step, dialogue: true, playerNearby: true })).toMatchObject({ priority: "dialogue", target: null });
    expect(life.update({ ...step, playerNearby: true })).toMatchObject({ priority: "player", target: null });
    expect(life.update({ ...step, at: "desk" })).toEqual(job);
    expect(life.update(step)).toMatchObject({ action: "checkHall", elapsed: 2.4 });
  });

  it("waits for actual arrival and does not count pathfinding or seat transitions as work", () => {
    const life = createTuanLife();
    expect(life.update({ hour: 14, dt: .1, at: "desk" }).action).toBe("browse");
    const route = { hour: 23.3, dt: 74 };
    expect(life.update({ ...route, at: "desk" })).toMatchObject({ target: "yard", elapsed: 0 });
    expect(life.update({ ...route, atTarget: false })).toMatchObject({ target: "yard", elapsed: 0 });
    expect(life.update({ ...route, dt: 1, at: "yard" })).toMatchObject({ target: "yard", elapsed: 1 });
  });

  it("checks the hall and yard before closing after 23:30; never closes in a cutscene or through a player", () => {
    const life = createTuanLife();
    expect(life.update({ hour: 22.75, dt: 10 }).target).toBe("hall");
    expect(life.update({ hour: 23.25, dt: 10 }).target).toBe("yard");
    expect(life.update({ hour: 23.499, dt: 1 }).gateCommand).toBeNull();
    const close = { hour: 23.5, dt: 1.1, gateOpen: true };
    expect(life.update({ ...close, narrative: true })).toMatchObject({ target: "desk", gateCommand: null });
    expect(life.update({ ...close, at: "desk" })).toMatchObject({ target: "gate", gateCommand: null });
    expect(life.update({ ...close, dt: 40, gateBlocked: true }).gateCommand).toBeNull();
    expect(life.update(close).gateCommand).toBe("close");
    expect(life.update({ ...close, dialogue: true }).gateCommand).toBeNull();
    expect(life.update({ ...close, gateOpen: false, dt: 4 }).gateCommand).toBeNull();
    expect(life.update(close).action).toBe("rest");
    expect(life.update({ hour: 24.15, dt: 3 }).action).toBe("rest");
    const morning = { hour: 5.5, dt: 1.1, gateOpen: false };
    expect(life.update(morning).gateCommand).toBe("open");
    expect(life.update({ ...morning, gateOpen: true }).gateCommand).toBe("open");
    life.update({ ...morning, dt: 2 });
    expect(life.update(morning).gateCommand).toBeNull();
  });

  it("can finish a dry evening round and return to the desk without a visible-player timer", () => {
    const life = createTuanLife(46214);
    const sequence: string[] = [];
    let at: TuanTarget = "desk";
    for (let tick = 0; tick < 200 && sequence.length < 4; ++tick) {
      const frame = life.update({ hour: 18.25, dt: .2, at });
      if (sequence.at(-1) !== frame.action) sequence.push(frame.action);
      at = frame.target ?? at;
    }
    expect(sequence).toEqual(["browse", "inspectYard", "inspectGate", "browse"]);
  });

  it("resumes the same decisions after JSON roundtrip with no repeated gate work or clock drift", () => {
    const a = createTuanLife(31), b = createTuanLife(92);
    a.update({ hour: 5.6, dt: 1.2 });
    const checkpoint = JSON.parse(JSON.stringify(a.snapshot()));
    expect(b.restore(checkpoint)).toBe(true);
    checkpoint.recent.push("openGate");
    for (let i = 0; i < 80; i++) {
      const input = { dt: 2.3, hour: 5.6, rain: .5, dialogue: i % 7 === 0 };
      expect(b.update(input)).toEqual(a.update(input));
    }
    expect(b.snapshot()).toEqual(a.snapshot());
    const good = a.snapshot();
    expect(a.restore({ ...good, seed: NaN })).toBe(false);
    expect(a.restore({ ...good, owner: "other" })).toBe(false);
    expect(a.restore({ ...good, elapsed: -1 })).toBe(false);
    expect(a.snapshot()).toEqual(good);
  });

  it("varies timing and selection while reducing exposed work during rain", () => {
    let wet = 0, dry = 0;
    const times = new Set<number>();
    for (const rain of [0, 1]) {
      for (let i = 1; i <= 80; i++) {
        const life = createTuanLife(i * 5317);
        const start = life.update({ dt: 0, hour: 14, rain });
        expect(start.remaining).toBeGreaterThanOrEqual(12);
        expect(start.remaining).toBeLessThanOrEqual(23);
        times.add(start.remaining);
        life.update({ dt: 25, hour: 14, rain });
        const next = life.update({ dt: .1, hour: 14, rain });
        expect(next.action).not.toBe("browse"); // cooldown
        if (next.action.startsWith("inspect")) rain ? wet++ : dry++;
      }
    }
    expect(times.size).toBe(80);
    expect(dry).toBeGreaterThan(wet * 2);
  });
});

describe("smart object ownership", () => {
  it("reserves sets atomically and distinguishes approach from active use", () => {
    const registry = createBoardingObjects();
    const a = createTuanLife(5, { registry });
    a.update({ hour: 17, dt: 3, at: "yard" });
    expect(registry.status("desk")?.state).toBe("reserved");
    expect(registry.reserve("other", ["gate", "chair"])).toBe(false);
    expect(registry.status("gate")).toBeUndefined();
    a.update({ hour: 17, dt: 3, at: "desk" });
    expect(registry.status("phone")?.state).toBe("using");
    expect(registry.describe("phone")?.socket).toBe("hand_l");
    const checkpoint = a.snapshot();
    a.dispose();
    expect(registry.reserve("other", ["desk"])).toBe(true);
    expect(a.restore(checkpoint)).toBe(false);
    expect(registry.status("desk")?.owner).toBe("other");
    registry.release("other");
    expect(a.restore(checkpoint)).toBe(true);
    expect(registry.status("chair")?.state).toBe("using");
    a.dispose();
    expect(registry.snapshot("landlord_q10")).toEqual([]);
  });

  it("is reusable by another cast without sharing behaviours or stealing an occupied station", () => {
    const shop = createSmartObjects([{ id: "A", anchor: "counter", posture: "standing", approach: "front", animation: "sell" }]);
    const vendor = createNpcLife<"serve" | "idle", "counter">({
      owner: "seller", narrative: "serve", idle: "idle",
      jobs: {
        serve: { target: "counter", seconds: [5, 10], cooldown: 0, needs: ["A"] },
        idle: { target: "counter", seconds: [1, 2], cooldown: 0 },
      },
      schedule: [{ hour: 0, weights: { serve: 1 } }],
    }, shop, 5);
    expect(shop.reserve("customer", ["A"])).toBe(true);
    expect(vendor.update({ hour: 9, dt: 1 }).priority).toBe("idle");
    shop.release("customer");
    expect(vendor.update({ hour: 9, dt: 1 }).action).toBe("serve");
  });
});
