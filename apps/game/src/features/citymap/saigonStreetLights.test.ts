import { Group, Vector3 } from "three";
import { expect, it } from "vitest";
import { StreetNightLights } from "./saigonStreetLights";
import { StreetIrradiance } from "./streetIrradiance";

function vehicle(x: number, visible = true) {
  const root = new Group();
  root.visible = visible;
  return {
    x, z: 1, yaw: Math.PI / 2, halfWidth: 1, halfLength: 2.3, brakeLevel: .85, category: "car" as const,
    rig: { root, chassis: root, wheels: [], wheelRadius: .4 },
  };
}

it("gates warm and cool lamp pools independently of rain without refreshing the map per frame", () => {
  const sky = new StreetIrradiance([], []);
  sky.lights.sources.push(
    { x: 0, z: 0, height: 3, output: .7 },
    { x: 10, z: 0, height: 3, output: -.55 },
  );
  const sun = new Vector3(1, .001, 0).normalize();
  const k = (128 + 128 * 256) * 4;
  const data = sky.texture.image.data;
  const pixels = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  sky.lights.update(0, 0, 0, 1, []);
  sky.update(0, 0, sun, .3, false);
  expect(pixels[k + 2]).toBe(0);
  sky.lights.update(0, 0, 1, 0, []);
  expect(sky.update(0, 0, sun, .3, false)).toBe(true);
  expect(pixels[k + 2]).toBeGreaterThan(168);
  expect(pixels[k + 3]).toBe(0);
  expect(pixels[k + 40 * 4 + 3]).toBeGreaterThan(125);
  expect(sky.lights.uniforms.uWetLamps.value.every(v => v === 0)).toBe(true);
  sky.lights.update(0, 0, 1, .65, []);
  expect(sky.update(0, 0, sun, .3, false)).toBe(false);
  expect(sky.lights.uniforms.uWetLamps.value[3]).toBeCloseTo(.7);
  expect(sky.lights.uniforms.uWetLamps.value[7]).toBeCloseTo(-.55);
  sky.lights.update(0, 0, 0, 1, []);
  expect(sky.lights.uniforms.uStreetLight.value.x).toBe(0);
  expect(sky.update(0, 0, sun, .3, false)).toBe(true);
  expect(pixels[k + 2]).toBe(0);
});

it("tracks visible traffic, motorcycle headlights and brake intensity with the real yaw", () => {
  const lights = new StreetNightLights();
  lights.update(0, 0, 1, .8, [vehicle(-1, false), vehicle(5), {...vehicle(-3), category: "moto"}, vehicle(-43)]);
  const { uRoadCars, uCarLamps } = lights.uniforms;
  expect(uRoadCars.value[0]).toBe(-3);
  expect(uRoadCars.value[2]).toBeCloseTo(1);
  expect(uRoadCars.value[3]).toBeCloseTo(0);
  expect(uCarLamps.value[1]).toBe(0);
  expect(uCarLamps.value[2]).toBeCloseTo(.54);
  expect(uRoadCars.value[4]).toBe(5);
  expect(uCarLamps.value[5]).toBeCloseTo(.73);
  expect(uCarLamps.value[7]).toBeCloseTo(.85);
  expect(uCarLamps.value[10]).toBe(0);
  lights.update(0, 0, 1, .8, []);
  expect(uCarLamps.value.every(v => v === 0)).toBe(true);
});

it("sorts into four persistent slots and fades the last emitter as the fifth approaches", () => {
  const lights = new StreetNightLights();
  const emitters = lights.uniforms.uCarLamps.value;
  lights.update(0, 0, 1, .7, [12, 8, 14, 3, 19, 1].map(x => vehicle(x)));
  expect(lights.uniforms.uCarLamps.value).toBe(emitters);
  expect([0, 4, 8, 12].map(j => lights.uniforms.uRoadCars.value[j])).toEqual([1, 3, 8, 12]);
  expect(emitters[14]).toBeGreaterThan(0);
  expect(emitters[14]).toBeLessThan(1);
  lights.update(0, 0, 1, .7, [8, -12, 12, 3, 1].map(x => vehicle(x)));
  expect(emitters[14]).toBe(0);
});

it("follows moving tyres through daylight without relighting fixtures or re-uploading the block", () => {
  const sky = new StreetIrradiance([], []);
  sky.lights.sources.push({ x: 0, z: 2, height: 4, output: .62 });
  const { uCarLamps, uStreetLight, uVehicleShadow, uWetLamps, uRoadCars } = sky.lights.uniforms;
  const sun = new Vector3(1, 1, 0).normalize();
  sky.lights.update(0, 0, 0, .7, [vehicle(-2, false), vehicle(8)]);
  sky.update(0, 0, sun, .15, false);
  expect(uStreetLight.value.x).toBe(0);
  expect(uWetLamps.value.every(v => v === 0)).toBe(true);
  expect(uCarLamps.value[2]).toBe(1);
  expect(uRoadCars.value[0]).toBe(8);
  expect(uVehicleShadow.value.x).toBeCloseTo(-1);
  expect(uVehicleShadow.value.y).toBeCloseTo(0);
  const fallback = uVehicleShadow.value.z;
  const version = sky.texture.version;
  sky.lights.update(0, 0, 0, .7, [vehicle(7)]);
  expect(sky.update(0, 0, sun, .15, false)).toBe(false);
  expect(sky.texture.version).toBe(version);
  expect(uRoadCars.value[0]).toBe(7);
  sky.update(0, 0, sun, .15, true);
  expect(uVehicleShadow.value.z).toBeLessThan(fallback);
  sky.lights.update(0, 0, 0, 0, []);
  expect(uCarLamps.value[2]).toBe(0);
  sky.texture.dispose();
});
