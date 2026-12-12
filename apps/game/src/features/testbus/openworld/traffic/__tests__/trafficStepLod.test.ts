import { describe, expect, it, vi } from "vitest";
import { SaigonTrafficManager } from "../TrafficManager";

const far = { dt: 1 / 60, playerX: 500, playerZ: 500, playerY: 5, playerYaw: 0, wetness: 0 };
const near = { ...far, playerX: -3, playerZ: -175 };
const sedan = { id: "lead", category: "car" as const, edgeId: "LTT_N_NB",
  halfWidth: 0.92, halfLength: 2.2, s: 14, speed: 5 };

function drive(dts: number[]) {
  const traffic = new SaigonTrafficManager();
  const car = traffic.spawnVehicle(sedan);
  car.hornCooldown = 10;
  for (let i = 0; i < 30; i++) {
    for (const dt of dts) traffic.step({ ...far, dt });
  }
  traffic.step(near); // flush the last pending frame, whichever phase the car ran on
  return { clock: traffic.getTelemetry().simTime, carTime: 10 - car.hornCooldown, travel: car.s - sedan.s };
}

describe("city traffic time and scheduling beyond the visual range", () => {
  it("tracks the clock regardless of which frame in each pair stutters", () => {
    const slowFirst = drive([1 / 20, 1 / 60]);
    const slowLast = drive([1 / 60, 1 / 20]);
    if (process.env.SCAMMAZE_REPLAY_BENCH === "1") {
      process.stdout.write(JSON.stringify({ slowFirst, slowLast }) + "\n");
    }
    expect(slowFirst.carTime).toBeCloseTo(slowFirst.clock, 8);
    expect(slowLast.carTime).toBeCloseTo(slowLast.clock, 8);
    expect(slowFirst.travel).toBeCloseTo(slowLast.travel, 1);
  });

  it("spreads distant planning over both frames, then updates all nearby cars immediately", () => {
    const traffic = new SaigonTrafficManager();
    const nodes = ["CTY_J_0", "CTY_J_1"];
    for (const [index, id] of nodes.entries()) {
      const x = index * 20;
      traffic.graph.addCityIntersection({
        id, name: id, center: { x, z: -250 }, signalized: false,
        phaseOffset: 0, nsGreenSec: 30, ewGreenSec: 30, amberSec: 0, allRedSec: 0,
      });
      for (let i = 0; i < 3; i++) {
        const edgeId = id + "_" + i;
        traffic.graph.addCityEdge({ id: edgeId, fromNode: "source", toNode: id,
          streetName: edgeId, axis: "ns", start: { x: x + i * 6, z: -150 }, end: { x, z: -250 } });
        traffic.spawnVehicle({ ...sedan, id: edgeId, edgeId });
      }
    }
    traffic.registerCityIntersections(nodes);
    const forecast = vi.spyOn(traffic.collisions, "forecastHazards");
    const groups = [far, far, near].map((input) => {
      forecast.mockClear();
      traffic.step(input);
      return forecast.mock.calls.map(([v]) => v.id);
    });
    if (process.env.SCAMMAZE_REPLAY_BENCH === "1") process.stdout.write(JSON.stringify({ groups }) + "\n");
    expect(groups[0]).toEqual(["CTY_J_0_0", "CTY_J_0_1", "CTY_J_0_2"]);
    expect(groups[1]).toEqual(["CTY_J_1_0", "CTY_J_1_1", "CTY_J_1_2"]);
    expect(groups[2]).toEqual([...groups[0], ...groups[1]]);
  });

  it("does not replay an old frame after external control, or charge a vehicle for time before spawn", () => {
    const traffic = new SaigonTrafficManager();
    const first = traffic.spawnVehicle(sedan);
    first.hornCooldown = 10;
    traffic.step(far);
    const remaining = first.hornCooldown;
    first.externalControl = true;
    const second = traffic.spawnVehicle({ ...sedan, id: "second", s: 45 });
    second.hornCooldown = 10;
    traffic.step(far);
    first.externalControl = false;
    traffic.step(near);
    expect(first.hornCooldown).toBeCloseTo(remaining - near.dt, 8);
    expect(second.hornCooldown).toBeCloseTo(10 - far.dt - near.dt, 8);
  });
});
