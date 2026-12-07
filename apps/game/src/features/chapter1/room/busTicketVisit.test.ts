import { describe, expect, it, vi } from "vitest";
import { createBusTicketVisit } from "./busTicketVisit";

describe("the Bus 06 conductor", () => {
  const player = { x: -.60, z: 1.3, seated: true };
  it("walks down the aisle only after departure, then collects exactly once", () => {
    const charge = vi.fn(() => true);
    const visit = createBusTicketVisit(charge);
    visit.step(10, false, player);
    expect(visit.visible).toBe(false);
    expect(visit.pay()).toBe(false);
    visit.step(1, true, player);
    expect(visit.view).toBeNull();
    for (let i=0;i<100;i++) visit.step(.08,true,player);
    expect(visit.view).toBe("offer");
    expect(visit.z).toBeCloseTo(player.z-.38);
    expect(visit.pay()).toBe(true);
    expect(visit.pay()).toBe(false);
    expect(visit.view).toBe("paid");
    visit.step(3,true,player);
    expect(visit.view).toBeNull();
    expect(visit.direction).toBe(-1);
    expect(charge).toHaveBeenCalledOnce();
    visit.step(.1,false,null);
    expect(visit.visible).toBe(false);
  });

  it("keeps the fare action available if payment is rejected", () => {
    const charge=vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    const visit=createBusTicketVisit(charge);
    for(let i=0;i<100;i++)visit.step(.08,true,player);
    expect(visit.view).toBe("offer");
    expect(visit.pay()).toBe(false);
    expect(visit.view).toBe("insufficient");
    expect(visit.pay()).toBe(true);
    expect(visit.view).toBe("paid");
  });
});
