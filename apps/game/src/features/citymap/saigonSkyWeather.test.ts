import { expect, it } from "vitest";
import { saigonExtinction } from "./saigonSkyWeather";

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
