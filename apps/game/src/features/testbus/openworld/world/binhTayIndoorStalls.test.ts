import * as T from "three";
import { describe, expect, it } from "vitest";
import type { Solid } from "../simulation/boarding";
import { indoorStallAt, makeIndoorStall, makeIndoorStallRuntime, playerNeedsShutterClear } from "./binhTayIndoorStalls";

const bay = makeIndoorStall("E01", "housewares", 0, 1, -65, -61, 3.2);

describe("authored Bình Tây indoor stall schedules", () => {
  it("reconstructs directly from game time, including overnight", () => {
    expect(indoorStallAt(bay, 2)).toEqual({ phase: "closed", shutter: 1 });
    expect(indoorStallAt(bay, bay.opens - .06).phase).toBe("arriving");
    expect(indoorStallAt(bay, bay.opens + .025)).toMatchObject({ phase: "opening", shutter: expect.closeTo(.5, 7) });
    expect(indoorStallAt(bay, 12)).toEqual({ phase: "trading", shutter: 0 });
    expect(indoorStallAt(bay, bay.closes - .08).phase).toBe("packing");
    expect(indoorStallAt(bay, bay.closes + .025)).toMatchObject({ phase: "closing", shutter: expect.closeTo(.5, 7) });
    expect(indoorStallAt(bay, bay.closes + .085).phase).toBe("leaving");
    expect(indoorStallAt(bay, 47)).toEqual(indoorStallAt(bay, 23));
  });

  it("uses distinct stable identities, staggered hours and marked merchant/customer sides", () => {
    const second = makeIndoorStall("E02", "dry-goods", 1, -1, -57, -61, 3);
    expect(second.opens).not.toBe(bay.opens);
    expect(second.closes).not.toBe(bay.closes);
    expect(second.merchantId).not.toBe(bay.merchantId);
    expect(second.buyer.x).toBeLessThan(second.x);
    expect(second.merchant.x).toBeGreaterThan(second.x);
    expect(makeIndoorStall("D01","backstock",0,1,-72,-140,3).merchantId).toBeNull();
  });

  it("protects a late shopper at both edges of a skew opening without moving the stall or seller", () => {
    const root = new T.Group(), solids: Solid[] = [];
    const control = makeIndoorStallRuntime(root, solids, .171, [new T.MeshBasicMaterial()]);
    const original = structuredClone(bay);
    control.register(bay, 0, { z: bay.z + .35, width: 7.1 });
    const [collider] = solids;
    for (const z of [bay.z-3, bay.z+3.7]) {
      control.update(22, bay.x-.2, z);
      expect(collider.x0).toBe(1e6);
      control.update(22, bay.x+1, z);
      expect(collider.z0).toBeCloseTo(bay.z-3.2);
      expect(collider.z1).toBeCloseTo(bay.z+3.9);
    }
    expect(control.stalls()).toEqual([original]);
  });

  it("moves the existing collider, restores from saved time and lets a customer out", () => {
    const root = new T.Group(), solids: Solid[] = [];
    const control = makeIndoorStallRuntime(root, solids, .171, [new T.MeshBasicMaterial()]);
    control.register(bay, 0);
    const [collider] = solids;
    const node = root.getObjectByName("BinhTay-stall-shutter-E01")!;
    control.update(23, 0, 0);
    expect(node.userData.phase).toBe("closed");
    expect(node.scale.y).toBe(1);
    expect(collider.z0).toBeCloseTo(-62.6);
    expect(playerNeedsShutterClear(bay, -65.4, -61)).toBe(true);
    control.update(23, -65.4, -61);
    expect(node.scale.y).toBe(1);
    expect(node.userData.drop).toBeCloseTo(.17);
    expect(collider.x0).toBe(1e6);
    control.update(23, -64.1, -61);
    expect(collider.x0).toBeCloseTo(-65.0525);
    control.update(9, 0, 0);
    expect(solids[0]).toBe(collider);
    expect(collider.x0).toBe(1e6);
  });
});
