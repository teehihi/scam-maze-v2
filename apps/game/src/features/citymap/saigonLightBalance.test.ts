import { describe, expect, it } from "vitest";
import { adaptExposure, saigonLightBalance, saigonIrradiance, streetExposure } from "./saigonLightBalance";

describe("Saigon sunlight and sky balance", () => {
  it("gives clear sun definition without lighting shaded surfaces like direct sun", () => {
    const clear = saigonLightBalance(.75, .18, 0);
    const cloudy = saigonLightBalance(.75, .87, 0);
    expect(clear.key).toBeGreaterThan(1);
    expect(clear.sky).toBeLessThan(cloudy.sky);
    expect(clear.shadow).toBeGreaterThan(cloudy.shadow);
    expect(cloudy.key).toBeLessThan(1);
  });
  it("is continuous at twilight and doesn't boost the key or sky at night", () => {
    expect(saigonLightBalance(-.25, .72, 1)).toEqual({key:1, sky:1, shadow:.62});
    expect(Math.abs(saigonLightBalance(.06, .3, .18).key - saigonLightBalance(.061, .3, .18).key)).toBeLessThan(.01);
  });
});

it("keeps morning wall light distinct from road incidence and hands off in twilight", () => {
  const morning = saigonIrradiance(.35,.12,0,0,.6);
  const noon = saigonIrradiance(.95,.12,0,0,.6);
  const storm = saigonIrradiance(.95,.96,0,1,.96);
  expect(morning.key).toBeGreaterThan(noon.key * .55);
  expect(morning.key).toBeLessThan(noon.key);
  expect(morning.sunset).toBeGreaterThan(noon.sunset);
  expect(storm.key).toBeLessThan(noon.key * .1);
  expect(storm.sky).toBeGreaterThan(storm.key);
  expect(storm.probe).toBeLessThan(noon.probe);
  for (const y of [-.03, 0, .003]) expect(saigonIrradiance(y,.1,.5,0,.5).key).toBe(0);
  expect(streetExposure(0,0,1)).toBeGreaterThan(streetExposure(0,0,0));
});

it("adapts faster on exit and converges equally across different frame steps", () => {
  const shade = streetExposure(0, 0, 1), road = streetExposure(0, 0, 0);
  const entering = adaptExposure(road, shade, .2);
  const leaving = adaptExposure(shade, road, .2);
  expect(entering).toBeGreaterThan(road);
  expect(entering).toBeLessThan(shade);
  expect(shade - leaving).toBeGreaterThan(entering - road);
  expect(adaptExposure(adaptExposure(road, shade, .12), shade, .08)).toBeCloseTo(entering, 9);
});

it("warms low clear sun without tinting moonlight, storms or overcast noon", () => {
  const light = (elevation:number, cover:number, rain=0) => saigonIrradiance(elevation,cover,elevation<0?1:0,rain,.72);
  expect(light(.5,.18).amber).toBeGreaterThan(.8);
  expect(light(.5,.18).amber).toBeGreaterThan(light(.72,.18).amber);
  expect(light(.97,.18).amber).toBe(0);
  expect(light(-.2,.1).amber).toBe(0);
  expect(light(.5,.98).amber).toBe(0);
  expect(light(.5,.48,1).amber).toBe(0);
});
