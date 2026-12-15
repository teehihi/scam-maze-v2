import { expect, it } from "vitest";
import { saigonExtinction, streetAirDensity } from "./saigonSkyWeather";

const coverage = (density: number, distance: number) => 1 - Math.exp(-((density * distance) ** 2));

it("separates distant humid daylight without flattening the foreground", () => {
  const dry = saigonExtinction(.52, 0, 0);
  const humid = saigonExtinction(.96, 0, 0);
  expect(dry).toBeCloseTo(.00112, 8);
  expect(coverage(humid, 25)).toBeLessThan(.01);
  expect(coverage(humid, 250) - coverage(dry, 250)).toBeGreaterThan(.3);
});

it("keeps stronger extinction in rain and restrains the extra night haze", () => {
  const humid = saigonExtinction(.96, 0, 0);
  expect(saigonExtinction(.96, 1, 0)).toBeGreaterThan(humid);
  expect(saigonExtinction(.96, 0, 1)).toBeLessThan(humid);
});

it("separates blocks at street scale without veiling nearby pedestrians", () => {
  const early = streetAirDensity(.65, 0, 0, .56);
  const noon = streetAirDensity(.65, 0, 0, .94);
  expect(coverage(early, 12)).toBeLessThan(.004);
  expect(coverage(early, 150)).toBeGreaterThan(.24);
  expect(coverage(early, 150)).toBeGreaterThan(coverage(noon, 150));
  expect(coverage(noon, 250)).toBeGreaterThan(.45);
});

it("blends monotonically into rain and hands control back at night", () => {
  for (const humidity of [.48,.62,.81,.96,1]) for (const sun of [.02,.3,.7,1]) {
    let last = 0;
    for (let i=0; i<=20; ++i) {
      const density = streetAirDensity(humidity, i/20, 0, sun);
      expect(density).toBeGreaterThan(last);
      last = density;
    }
    expect(last).toBeCloseTo(saigonExtinction(humidity, 1, 0), 9);
    expect(streetAirDensity(humidity, 0, 1, sun)).toBeCloseTo(saigonExtinction(humidity, 0, 1), 9);
  }
});
