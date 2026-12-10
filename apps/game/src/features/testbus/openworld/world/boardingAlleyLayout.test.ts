import { describe, expect, it } from "vitest";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { ALEX_ALLEY_WALL, alexAlleyWallSpan, boardingAlleyLayout } from "./boardingAlleyLayout";
import { STAIR } from "./boardingHouse";
import { resolveDraftProp } from "../../../citymap/draftGameProps";
import { rect } from "../simulation/boarding";
import { resolveSolids } from "./staticSolidCollision";

describe("Alex boarding-house stair clearing", () => {
  it("shortens the stair-side wall from inside without shifting the street end or the gate", () => {
    const { x, width, depth, northZ, southZ } = ALEX_ALLEY_WALL;
    const plan = activeSaigonMap("");
    const entrance = boardingAlleyLayout(plan)!;
    const point = (originalZ: number) => resolveDraftProp(plan, "alex-alley", "alley-wall", x, originalZ)!.after!.points[0];
    const [northX, nz] = point(northZ);
    const [southX, sz] = point(southZ);
    const north = alexAlleyWallSpan(northX, width, true);
    const south = alexAlleyWallSpan(southX, width, false);
    expect(north.x0).toBeCloseTo(northX - width / 2);
    expect(north.x1 - entrance.gate.x).toBeCloseTo(.10);
    expect(north.x1).toBeLessThan(STAIR.xBottom - .8);
    expect(south.x1).toBeCloseTo(southX + width / 2);
    expect(entrance.width).toBeCloseTo(3.2440158647482638);
    expect(boardingAlleyLayout(activeSaigonMap("?map=base"))).toBeUndefined();

    const before = [rect(northX, nz, width, depth)];
    const after = [rect(north.x, nz, north.width, depth), rect(south.x, sz, south.width, depth)];
    const x0 = entrance.gate.x + .55;
    // Alex crosses from the courtyard toward the lowest step, near the handrail.
    const z0 = STAIR.z1 - .13;
    expect(resolveSolids(STAIR.xBottom, z0, .26, before).z).not.toBeCloseTo(z0, 5);
    for (let k = 0; k <= 30; k++) {
      const px = x0 + (STAIR.xBottom - x0) * (k / 30);
      const sample = resolveSolids(px, z0, .26, after);
      expect(sample.x).toBeCloseTo(px, 5);
      expect(sample.z).toBeCloseTo(z0, 5);
    }
  });
});
