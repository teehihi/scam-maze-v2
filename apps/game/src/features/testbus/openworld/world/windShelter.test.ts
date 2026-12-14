import { Vector2 } from "three";
import { expect, it } from "vitest";
import { localWind, WindShelter, windShelterUniforms } from "./windShelter";

const block = { x0: -4, x1: 0, z0: -3, z1: 3, heightM: 9 };
const velocity = (x: number, z: number, wx = 1, wz = 0, y = 1.6) =>
  localWind(new Vector2(), x, y, z, wx, wz);

it("attenuates downwind of a wall, preserves flow along it and reverses without rasterisation", () => {
  const field = new WindShelter([block], []);
  try {
    expect(field.move(1,2)).toBe(true);
    const version = field.texture.version;
    expect(velocity(1,0).x).toBeLessThan(.25);
    expect(velocity(-5,0).x).toBe(1);
    expect(velocity(1,0,-1).x).toBe(-1);
    expect(velocity(-5,0,-1).x).toBeGreaterThan(-.25);
    expect(velocity(1,0,0,1).y).toBe(1);
    expect(velocity(1,0,1,0,16).x).toBe(1);
    expect(velocity(10,0).x).toBeGreaterThan(velocity(1,0).x);
    expect(velocity(18,0).x).toBe(1);
    expect(field.move(5,3)).toBe(false);
    expect(field.texture.version).toBe(version);
    const before = velocity(2.2,0).x;
    expect(field.move(9,0)).toBe(true);
    expect(velocity(2.2,0).x).toBeCloseTo(before, 5);
  } finally { field.dispose(); }
});

it("interpolates across the eave of an open structure while leaving high air alone", () => {
  const roof = { x0: -4, x1: 1, z0: -4, z1: 1, roofY: 3 };
  const field = new WindShelter([{ ...block, walkable: true }], [roof]);
  try {
    field.move(0,0);
    const under = velocity(0,0,0,-1).length();
    expect(under).toBeGreaterThan(.4);
    expect(under).toBeLessThan(.7);
    expect(velocity(1,0).x).toBeCloseTo((1 + under) / 2);
    expect(velocity(2,0).x).toBe(1);
    expect(velocity(0,0,1,0,14).x).toBe(1);
  } finally { field.dispose(); }
});

it("releases only the active texture and defaults to free air on leaving the city", () => {
  const first = new WindShelter([], []), next = new WindShelter([block], []);
  first.move(0,0);
  next.move(0,0);
  first.dispose();
  expect(windShelterUniforms.uWindShelter.value).toBe(next.texture);
  next.dispose();
  expect(windShelterUniforms.uWindShelter.value).toBeNull();
  expect(windShelterUniforms.uWindArea.value.z).toBe(0);
  expect(velocity(2,0,.8,.6).length()).toBeCloseTo(1);
});
