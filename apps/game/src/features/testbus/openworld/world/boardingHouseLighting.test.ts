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
    createVietnameseBrickPBR: paint, createWeatheredStuccoPBR: paint };
});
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
