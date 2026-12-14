import { showroomGlassRain, VINFAST_BUILDING, VINFAST_ROOF, VINFAST_X } from "../../../citymap/vinfastShowroomSite";
import { CityRainShelterField } from "../world/cityRainShelterField";
import { expect, it } from "vitest";
import { rainSound } from "./rainSound";

it("distinguishes a sheltered market, a metal roof, tree crowns and open water", () => {
  const road = rainSound(.7, .6, .5, "open", 0, 0, 1);
  const market = rainSound(.7, .6, .5, "market", 0, 0, 1);
  const tin = rainSound(.7, .6, .5, "tin", 0, 0, 1);
  const bank = rainSound(.7, .6, .5, "open", .8, 1, 1);
  expect(road.impacts).toBe(0);
  expect(tin.impacts).toBeGreaterThan(market.impacts);
  expect(tin.impactHz).toBeGreaterThan(market.impactHz);
  expect(tin.returnGain).toBeLessThan(market.returnGain);
  expect(market.streetHz).toBeLessThan(road.streetHz);
  expect(road.ripples + road.foliage).toBe(0);
  expect(bank.ripples).toBeGreaterThan(0);
  expect(bank.foliage).toBeGreaterThan(0);
});

it("allows residual drips after rain and obeys dialogue and room attenuation", () => {
  const wet = rainSound(0, .6, .7, "awning", .8, 1, 1);
  const muted = rainSound(1, .6, .7, "awning", .8, 1, 0);
  expect(wet.ripples + wet.street).toBe(0);
  expect(wet.impacts).toBeGreaterThan(0);
  expect(rainSound(0, .6, 0, "awning", 0, 0, 1).impacts).toBe(0);
  for (const key of ["impacts", "wind", "foliage", "ripples", "street"] as const) {
    expect(muted[key]).toBe(0);
    const ducked = rainSound(.7, .6, .7, "tin", .8, 1, .25);
    expect(ducked[key]).toBeCloseTo(.25 * rainSound(.7, .6, .7, "tin", .8, 1, 1)[key]);
  }
});

it("keeps the covered showroom and its exposed pavement on opposite sides of the glazing", () => {
  const field = new CityRainShelterField([VINFAST_ROOF]);
  const { x0, z0 } = VINFAST_BUILDING;
  expect(field.roofAbove(x0+2,1.7,z0+.6)?.surface).toBe("showroom");
  expect(field.roofAbove(x0+2,1.7,z0-.6)).toBeUndefined();
  expect(field.roofAbove(x0+2,VINFAST_ROOF.roofY+.1,z0+.6)).toBeUndefined();
  field.dispose();
  const toward = showroomGlassRain(x0+2,1.7,z0,0,.75);
  const away = showroomGlassRain(x0+2,1.7,z0,0,-.75);
  expect(toward).toBeGreaterThan(away);
  expect(showroomGlassRain(VINFAST_X,1.7,z0,0,.75)).toBeLessThan(toward);
  expect(showroomGlassRain(x0+2,1.7,z0+10,0,.75)).toBe(0);
  const inner = rainSound(.8,.4,.6,"showroom",0,0,1,toward);
  expect(inner.glass).toBeGreaterThan(0);
  expect(inner.streetHz).toBeLessThan(rainSound(.8,.4,.6,"open",0,0,1).streetHz);
  expect(rainSound(.8,.4,.6,"showroom",0,0,0,toward).glass).toBe(0);
  expect(rainSound(0,.4,0,"showroom",0,0,1,toward).glass).toBe(0);
});
