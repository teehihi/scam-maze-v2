// @vitest-environment node
import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AtmosphereSystem } from "./AtmosphereSystem";
import { buildBoardingHouse, COURTYARD_Y, FLOOR2_Y, STAIR } from "./boardingHouse";

// Keep the actual building, fixtures, night envelope, and outdoor slot selection.
// Only browser-only materials and asynchronous model loading are omitted.
vi.mock("./pbrTextures", () => {
  const paint = () => new T.MeshStandardMaterial();
  return { createCeramicTilePBR: paint, createCorrugatedTinPBR: paint,
    createWorldFacadePBR: paint, createWeatheredStuccoPBR: paint };
});
vi.mock("./exteriorFinishes", () => ({
  enamelledSteel: (m: T.MeshStandardMaterial) => m,
  stainedOak: () => new T.MeshStandardMaterial(),
}));
vi.mock("./foliageAndProps", () => ({buildRealisticPottedPlants: () => {}}));
vi.mock("../simulation/scene-kit", async original => {
  const paint = () => new T.MeshBasicMaterial();
  return {...await original<typeof import("../simulation/scene-kit")>(), label: paint, textLabel: paint, contactMaterial: paint};
});

// Three's punctual attenuation and the cosine on an upward-facing landing.
// This is direct illumination, not a claim about final rendered brightness.
function direct(lights: T.PointLight[], x: number, y: number, z: number) {
  let sum = 0;
  for (const l of lights) {
    const dy = l.position.y - y;
    if (dy <= 0 || !l.intensity) continue;
    const d = Math.hypot(l.position.x - x, dy, l.position.z - z);
    const window = Math.max(0, 1 - (d / l.distance) ** 4);
    sum += l.intensity * window ** 2 / Math.max(d ** l.decay, .01) * dy / d;
  }
  return sum;
}

describe.each([1, 3])("%i outdoor slot(s)", count => {
  it("covers the boarding walk", () => {
    const load = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValue(new Error("offline"));
    const house = buildBoardingHouse(new T.Scene(), undefined, true);
    try {
      const lights = Array.from({length: count}, () => new T.PointLight());
      const pool = {streetLamps: lights, software: count === 1, state: {nightFactor: 1, wetness: 0}};
      house.setEnvironment(1, 0, 0);
      const sample = (x: number, y: number, z: number) => {
        AtmosphereSystem.prototype.updateOutdoorLightPool.call(pool as unknown as AtmosphereSystem,
          house.lightSpecs, new T.Vector3(x, y + 1.62, z), false);
        return direct(lights, x, y, z);
      };
      const routes = [
        ["yard", -10.6, 13.8, 31, COURTYARD_Y, .05],
        ["bike aisle", -9.45, 13.8, 31, COURTYARD_Y, .05],
        ["desk", -8.9, 13.8, 19.8, COURTYARD_Y, .05],
        ["under balcony", -13.55, 19.7, 31, COURTYARD_Y, .45],
        ["hall", -13.55, 19.2, 31, FLOOR2_Y, .55],
        ["stairs", -13.55, 14, 19.2, null, .55],
      ] as const;
      for (const [name, z, a, b, h, minimum] of routes) {
        const samples = [];
        for (let x: number = a; x <= b + .001; x += .1) {
          const fraction = T.MathUtils.clamp((x - STAIR.xBottom) / (STAIR.xTop - STAIR.xBottom), 0, 1);
          const y = h ?? T.MathUtils.lerp(COURTYARD_Y, FLOOR2_Y, fraction);
          samples.push(sample(x, y, z));
        }
        expect(Math.min(...samples), name).toBeGreaterThan(minimum);
        expect(Math.max(...samples), name).toBeLessThan(3.2);
      }
      // A lamp illuminating the camera floor alone can still leave the
      // stairs and parked scooters ahead completely dark in single-slot mode.
      sample(14.8, COURTYARD_Y, -11.8);
      expect(direct(lights, 17.2, 2.0, -13.6)).toBeGreaterThan(.4);
      sample(20.8, COURTYARD_Y, -10.6);
      expect(direct(lights, 25.4, COURTYARD_Y, -8)).toBeGreaterThan(.55);
      // Running the pool after entering a room or at noon must clear stale slots.
      expect(sample(23, FLOOR2_Y, -16)).toBe(0);
      expect(sample(24, COURTYARD_Y, -4)).toBe(0);
      house.setEnvironment(0, 0, 0);
      expect(sample(18.5, COURTYARD_Y, -8)).toBe(0);
      expect(house.lightSpecs.every(s => s.intensity === 0)).toBe(true);
    } finally {
      house.dispose();
      load.mockRestore();
    }
  });
});

it("keeps the diffusers below the soffit and over 2.3 m above the actual treads", () => {
  const load = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValue(new Error("offline"));
  const house = buildBoardingHouse(new T.Scene(), undefined, true);
  try {
    house.root.updateMatrixWorld(true);
    let stairs = 0, ground = 0;
    house.root.traverse(mesh => {
      if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshStandardMaterial) ||
          mesh.material.emissive.getHex() !== 0xffe3bf) return;
      const point = new T.Vector3();
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const {x,y,z} = point.fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
        if (z < STAIR.z0 || z > STAIR.z1 || x < STAIR.xBottom) continue;
        if (x < STAIR.xTop) {
          const tread = 1 + Math.floor(STAIR.steps * (x - STAIR.xBottom) / (STAIR.xTop - STAIR.xBottom));
          const height = T.MathUtils.lerp(COURTYARD_Y, FLOOR2_Y, tread / STAIR.steps);
          expect(y - height).toBeGreaterThan(2.3);
          stairs++;
        } else if (y < FLOOR2_Y) {
          expect(y).toBeLessThan(FLOOR2_Y - .22);
          ground++;
        }
      }
    });
    expect(stairs).toBeGreaterThan(0);
    expect(ground).toBeGreaterThan(0);
  } finally {
    house.dispose();
    load.mockRestore();
  }
});

it("lights the visible desk-to-store route without charging an extra software slot", () => {
  const load = vi.spyOn(GLTFLoader.prototype, "loadAsync").mockRejectedValue(new Error("offline"));
  const house = buildBoardingHouse(new T.Scene(), undefined, true);
  try {
    const key = new T.PointLight();
    const view = new T.Vector3();
    const pool = { streetLamps: [key], software: true, softwareView: view, state: {nightFactor: 1, wetness: 0} };
    const focus = (x: number, y: number, z: number, ax: number, az: number, indoors = false) => {
      const eye = new T.Vector3(x, y, z);
      view.set(ax, 1.06, az).sub(eye).normalize();
      AtmosphereSystem.prototype.updateOutdoorLightPool.call(pool as unknown as AtmosphereSystem,
        house.lightSpecs, eye, indoors);
    };
    house.setEnvironment(1, 0, 0);

    // At the exit from behind the chair the old source was less than
    // 60 cm from the head. It must also continue to cover the ledger.
    focus(19.62, 1.73, -10.36, 17.05, -8.01);
    expect(key.position.distanceTo(new T.Vector3(17.05, 1.78, -8.01))).toBeGreaterThan(.85);
    expect(direct([key], 18.30, .937, -8.05)).toBeGreaterThan(1.2);
    focus(17.23, 1.59, -8.57, 18.45, -7.76); // close over the ledger
    expect(direct([key], 18.30, .937, -8.05)).toBeGreaterThan(2.3);
    const desk = key.position.clone();
    focus(16.39, 1.94, -10.12, 18.2, -7.79); // same desk from the other side
    expect(key.position.distanceTo(desk)).toBeLessThan(.03);
    const d = desk.distanceTo(new T.Vector3(18.46, 1.30, -7.76));
    // Keep the sconce close to its seated-face calibration (3.84),
    // but avoid inverse-square glare under it even with three slots.
    expect(key.intensity / d ** key.decay).toBeCloseTo(3.84, 0);
    expect(key.intensity / .5 ** key.decay).toBeLessThan(12);

    // Actual reverse views from the soffit and the desk. The lamp
    // nearest the eye is not necessarily the one lighting the visible path.
    focus(18.58, 1.72, -12.04, 16.77, -9.55);
    expect(direct([key], 16.77, .16, -9.55)).toBeGreaterThan(.3);
    focus(19.31, 1.63, -8.61, 21.85, -11.89);
    expect(direct([key], 21.85, .16, -11.89)).toBeGreaterThan(.16);
    focus(20.35, 1.54, -14.1, 19.19, -13.14);
    expect(key.position.x).toBeGreaterThan(20); // from outside the leaf
    expect(direct([key], 19.19, 1.15, -13.14)).toBeGreaterThan(1);

    // Moving through the middle must not swap to a lamp ~5 m away.
    const previous = new T.Vector3();
    for (let i = 0; i <= 80; i++) {
      focus(18.6, 1.7, -9 - i * .045, 18.75, -10.75);
      if (i) expect(previous.distanceTo(key.position)).toBeLessThan(.5);
      previous.copy(key.position);
    }
    focus(18.6, 1.7, -10, 18.75, -11, true);
    expect(key.intensity).toBe(0);
    focus(23, FLOOR2_Y + 1.6, -16, 19, -10);
    expect(key.intensity).toBe(0);
    house.setEnvironment(0, 0, 0);
    focus(19.31, 1.63, -8.61, 21.85, -11.89);
    expect(key.intensity).toBe(0);
    expect(pool.streetLamps).toEqual([key]);
  } finally {
    house.dispose();
    load.mockRestore();
  }
});
