import { describe, expect, it } from "vitest";
import { conductorHandoff, conductorVisemes } from "./busConductorPerformance";
import { createBusTicketVisit } from "./busTicketVisit";

describe("conductor performance", () => {
  it("reaches for the fare and only then extends the paper ticket", () => {
    expect(conductorHandoff(.24)).toEqual({ collect: 1, present: 0, ticket: false });
    expect(conductorHandoff(.58)).toEqual({ collect: 0, present: 0, ticket: false });
    expect(conductorHandoff(.99)).toEqual({ collect: 0, present: 1, ticket: true });
    expect(conductorHandoff(2)).toEqual({ collect: 0, present: 0, ticket: false });
  });

  it("fits the viseme animation to a recording duration and rests at the ends", () => {
    expect(conductorVisemes("offer", 0, 3)).toEqual([0, 0, 0]);
    expect(conductorVisemes("offer", .15, 3)[0]).toBeGreaterThan(.1);
    expect(conductorVisemes("offer", 3, 3)).toEqual([0, 0, 0]);
  });

  it("does not trigger the paper handoff on rejected payment and freezes cues during pause", () => {
    const visit = createBusTicketVisit(() => false);
    const passenger = { x: -.6, z: -2.7, seated: true };
    for (let i = 0; i < 40; i++) visit.step(.1, true, passenger);
    expect(visit.view).toBe("offer");
    expect(visit.pay()).toBe(false);
    expect(visit.view).toBe("insufficient");
    expect(visit.cueAge).toBe(0);
    visit.step(.3, true, passenger);
    expect(visit.cueAge).toBeCloseTo(.3);
    visit.step(0, true, passenger);
    expect(visit.cueAge).toBeCloseTo(.3);
  });
});
