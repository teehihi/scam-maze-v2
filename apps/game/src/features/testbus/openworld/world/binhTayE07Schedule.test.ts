import { describe, expect, it } from "vitest";
import { e07Activity, e07WorkPosition } from "./binhTayE07Schedule";
import { makeIndoorStall } from "./binhTayIndoorStalls";

const stall = makeIndoorStall("E07", "dry-goods", 2, -1, -57.18, -68.5187, 3.8);
const near = [stall.buyer.x, stall.buyer.z] as const;

describe("Bình Tây E07 merchant", () => {
  it("works behind her own shutter and faces a reachable aisle", () => {
    const position = e07WorkPosition(stall);
    expect((position.x - stall.x) * stall.facing).toBeCloseTo(-.52);
    expect((stall.buyer.x - stall.x) * stall.facing).toBeGreaterThan(1);
    expect(Math.abs(position.z - stall.z)).toBeLessThan(stall.width / 2);
  });

  it("switches between checking stock and waiting in trading hours", () => {
    expect(e07Activity(stall, 9, 20, ...near)).toBe("stock");
    expect(e07Activity(stall, 9, 5, ...near)).toBe("idle");
    expect(e07Activity(stall, stall.closes - .04, 5, ...near)).toBe("stock");
  });

  it("keeps the shutter clear during closing, nighttime, arrival and opening", () => {
    for (const hour of [stall.closes, stall.closes + .08, 22, 3, stall.opens - .06, stall.opens + .02]) {
      expect(e07Activity(stall, hour, 20, ...near)).toBeNull();
    }
    expect(e07Activity(stall, stall.opens + .10, 20, ...near)).toBe("stock");
  });

  it("never displays this merchant at another stall or out of range", () => {
    expect(e07Activity({ ...stall, id: "E08" }, 12, 20, ...near)).toBeNull();
    expect(e07Activity({ ...stall, merchantId: null }, 12, 20, ...near)).toBeNull();
    expect(e07Activity(stall, 12, 20, stall.x - 23, stall.z)).toBeNull();
  });
});
