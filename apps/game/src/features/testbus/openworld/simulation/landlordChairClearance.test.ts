// @vitest-environment node
import * as T from "three";
import { expect, it } from "vitest";
import { createLandlordChairClearance } from "./landlordChairClearance";
import { createLandlordFurniture } from "./landlordFurniture";
import { disposeScene } from "./scene-kit";

const closed = { drawer: 0, door: 0 };
const both = { drawer: 1, door: 1 };
const slide = { drawer: 1, door: 0 };
const swing = { drawer: 0, door: 1 };

it("opens immediately without moving Tuấn on the authored clear side", () => {
  const state = createLandlordChairClearance();
  const first = state.update(1/60,both);
  expect(first.offsetZ).toBe(0);
  expect(first.door).toBeGreaterThan(0);
  expect(first.drawer).toBeGreaterThan(0);
  expect(state.update(0,closed)).toEqual(first);
  expect(state.update(1,both)).toEqual({offsetZ:0,...both});
  expect(state.update(1,closed)).toEqual({offsetZ:0,...closed});
});

it("moves the physical chair first and holds it clear until both parts close", () => {
  const {chair, desk, drawer, door, setOpen} = createLandlordFurniture();
  const state = createLandlordChairClearance(-.39,-.56);
  const frame = (requests: typeof both) => {
    const shown = state.update(1/30,requests);
    chair.position.set(-.39,0,-.56 + shown.offsetZ);
    setOpen(shown.drawer,shown.door);
    const seat = new T.Box3().setFromObject(chair,true).expandByScalar(.024);
    for (const prop of [drawer, door]) {
      expect(seat.intersectsBox(new T.Box3().setFromObject(prop,true))).toBe(false);
    }
    return shown;
  };
  let last = frame(both);
  expect(last.offsetZ).toBeLessThan(0);
  expect(last.drawer + last.door).toBe(0);
  for (const requests of [both, slide, closed]) {
    for (let i = 0; i < 60; i++) {
      const next = frame(requests);
      if (next.offsetZ !== last.offsetZ) {
        expect(last.drawer + last.door + next.drawer + next.door).toBe(0);
      }
      last = next;
    }
    expect(last).toMatchObject(requests);
    expect(last.offsetZ).toBeCloseTo(requests === closed ? 0 : -.365,4);
  }
  disposeScene(new T.Group().add(chair,desk));
});

it("accounts for the quarter-circle and a second request mid-swing", () => {
  // The drawer reaches this seat, while the edge of the turning door misses.
  const state = createLandlordChairClearance(.04,-.76);
  const half = state.update(.08,swing);
  expect(half.offsetZ).toBe(0);
  expect(half.door).toBeGreaterThan(0);
  expect(half.door).toBeLessThan(1);
  const reversing = state.update(.02,both);
  expect(reversing.offsetZ).toBe(0);
  expect(reversing.drawer).toBe(0);
  expect(reversing.door).toBeLessThan(half.door);
  expect(state.update(1,both)).toEqual({offsetZ:0,...closed});
  const retreat = state.update(.2,both);
  expect(retreat.offsetZ).toBeCloseTo(-.075,5);
  expect(retreat.drawer + retreat.door).toBe(0);
  expect(state.update(1,both)).toEqual({...both,offsetZ:retreat.offsetZ});
  expect(state.update(1,closed)).toEqual({...closed,offsetZ:retreat.offsetZ});
  expect(state.update(1,closed)).toEqual({...closed,offsetZ:0});
});

it("cancels during the retreat and can reverse a return without any ghost opening", () => {
  const state = createLandlordChairClearance(-.31,-.58);
  expect(state.update(.1,slide).offsetZ).toBeCloseTo(-.067);
  expect(state.update(.05,closed).offsetZ).toBeCloseTo(-.0335);
  expect(state.update(.05,swing)).toEqual({...closed, offsetZ:-.067});
  expect(state.update(.2,closed)).toEqual({...closed,offsetZ:0});
});
