import { describe, expect, it } from "vitest";
import * as T from "three";
import { CURB_HEIGHT } from "../simulation/boarding";
import { LANDLORD_STOREROOM, mountLandlordStoreroom } from "./landlordStoreroom";

const create = () => mountLandlordStoreroom(new T.Scene());
const settle = (door: ReturnType<typeof create>) => {
  for (let i=0;i<60;i++) door.step(1/60);
};
const doorCenter = -13.62;
const outside = { x: 19.71, y: CURB_HEIGHT, z: doorCenter };
const inside = { x: 18.73, y: CURB_HEIGHT, z: doorCenter };

describe("Bình Tây story: Tuấn's storage door under the boarding stair", () => {
  it("is a separate under-stair floor plate, not apartment 6.07 or the upstairs ramp", () => {
    const { approach, floorAt, doorwayX } = LANDLORD_STOREROOM;
    expect(approach[0]).toBeGreaterThan(doorwayX+.31);
    expect(approach[1]).toBe(CURB_HEIGHT);
    expect(floorAt(18.5,doorCenter,CURB_HEIGHT)).toBe(CURB_HEIGHT);
    expect(floorAt(18.5,doorCenter,2.71)).toBeUndefined();
    expect(floorAt(14.8,doorCenter,CURB_HEIGHT)).toBeUndefined();
    expect(floorAt(23.2,-14.7,3.2)).toBeUndefined();
  });
  it("makes the keyway on the actual moving door, and uses that same transform for grasping", () => {
    const door = create();
    const keyClosed = door.keyholeWorld();
    expect(keyClosed.toArray()).toEqual([19.2315,1.15,-13.14]);
    expect(door.handleWorld().y).toBeCloseTo(keyClosed.y+.085);
    const relative = keyClosed.distanceTo(door.hinge.position);
    expect(door.requestOpen(true)).toBe(true);
    settle(door);
    const keyOpen = door.keyholeWorld();
    expect(keyOpen.x).toBeLessThan(keyClosed.x-.8);
    expect(keyOpen.y).toBeCloseTo(keyClosed.y);
    expect(keyOpen.distanceTo(door.hinge.position)).toBeCloseTo(relative);
    expect(door.requestOpen(false)).toBe(true);
    settle(door);
    expect(door.keyholeWorld().distanceTo(keyClosed)).toBeLessThan(1e-8);
    door.dispose();
    expect(door.group.parent).toBeNull();
  });
  it("cannot lock with the door open or opening, and cannot move a locked latch", () => {
    const door = create();
    expect(door.setLocked(true)).toBe(true);
    expect(door.requestOpen(true)).toBe(false);
    settle(door);
    expect(door.state()).toEqual({ locked:true,open:false,progress:0 });
    expect(door.setLocked(false)).toBe(true);
    expect(door.requestOpen(true)).toBe(true);
    expect(door.setLocked(true)).toBe(false);
    settle(door);
    expect(door.state().open).toBe(true);
    expect(door.setLocked(true)).toBe(false);
    door.requestOpen(false);
    settle(door);
    expect(door.setLocked(true)).toBe(true);
    expect(door.state()).toEqual({ locked:true,open:false,progress:0 });
  });
  it("tests the animated live leaf, cannot tunnel through it, and never blocks upper-floor feet", () => {
    const door = create();
    const radius = .26;
    expect(door.constrainPlayer(outside,inside,radius).x).toBeGreaterThan(19.43);
    expect(door.constrainPlayer(inside,outside,radius).x).toBeLessThan(18.96);
    expect(door.constrainPlayer({...outside,y:2.8},inside,radius)).toEqual(inside);
    door.requestOpen(true);
    settle(door);
    expect(door.constrainPlayer(outside,inside,radius).x).toBeCloseTo(inside.x);
    expect(door.constrainPlayer(outside,inside,radius).z).toBeCloseTo(inside.z);
    const crossesLeafAtOpen = {...inside,z:-14.36};
    expect(door.constrainPlayer(inside,crossesLeafAtOpen,radius).z).toBeGreaterThan(-13.80);
  });
  it("pauses before hitting a player in the swing arc and continues only when clear", () => {
    const door = create();
    door.requestOpen(true);
    for (let i=0;i<60;i++) door.step(1/60,{x:18.68,y:CURB_HEIGHT,z:-13.49});
    expect(door.state().progress).toBeGreaterThan(.12);
    expect(door.state().progress).toBeLessThan(.55);
    settle(door);
    expect(door.state().open).toBe(true);
  });
});
