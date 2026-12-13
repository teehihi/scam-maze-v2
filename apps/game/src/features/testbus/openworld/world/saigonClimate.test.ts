// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  calendarDay, planSaigonDay, saigonSun, saigonSeason, SAIGON_START_DAY,
  SAIGON_WEATHER_SEED, SaigonClimate, setWeatherNow, WEATHER_TARGETS, type SaigonClimateState,
} from "./saigonClimate";

function at(dayOfYear: number, timeOfDay: number, weatherSeed = SAIGON_WEATHER_SEED, x = 0, z = 0) {
  const state: SaigonClimateState = {
    dayOfYear, timeOfDay, weatherSeed, weather: "clear", temperatureC: 0,
    humidity: 0, windX: 0, windZ: 0, cloudCover: 0, windStrength: 0,
    rainIntensity: 0, wetness: 0, waterFilm: 0, puddles: 0,
  };
  new SaigonClimate().sample(state, 0, 0, x, z);
  return state;
}

describe("Saigon local time and storm history", () => {
  it("uses map east, west and seasonal noon azimuth at latitude 10.8N", () => {
    const sun = {x: 0, y: 0, z: 0};
    saigonSun(80, 6, sun);
    expect(sun.x).toBeGreaterThan(.99);
    expect(Math.abs(sun.y)).toBeLessThan(.04);
    saigonSun(80, 18, sun);
    expect(sun.x).toBeLessThan(-.99);
    saigonSun(172, 12, sun);
    expect(sun.z).toBeLessThan(-.2);
    expect(sun.y).toBeGreaterThan(.96);
    saigonSun(355, 12, sun);
    expect(sun.z).toBeGreaterThan(.52);
    expect(Math.hypot(sun.x, sun.y, sun.z)).toBeCloseTo(1, 12);
  });

  it("keeps the wet season probabilistic and weighted towards afternoon cells", () => {
    const events = (day: number) => Array.from({length: 1000}, (_, seed) =>
      planSaigonDay(day, seed)).filter(event => event.intensity > 0);
    expect(events(15).length).toBeLessThan(120);
    const wet = events(258);
    expect(wet.length).toBeGreaterThan(650);
    expect(wet.length).toBeLessThan(900);
    expect(wet.filter(e => e.duration > 1 && e.duration < 3).length).toBeGreaterThan(500);
    expect(wet.filter(e => e.start >= 14 && e.start <= 19).length).toBeGreaterThan(500);
    expect(calendarDay(366)).toBe(1);
    expect(Math.abs(saigonSeason(120).rainChance - saigonSeason(121).rainChance)).toBeLessThan(.02);
  });

  it("retains the narrated opening shower and uses a different sky the following day", () => {
    expect(at(SAIGON_START_DAY, 17).weather).toBe("drizzle");
    expect(at(SAIGON_START_DAY + 1, 17).weather).toBe("clear");
  });

  it("advects the front with the wind and deposits water only once rain reaches the street", () => {
    const early = at(260, 14), squall = at(260, 15.75);
    expect(squall.windStrength).toBeGreaterThan(early.windStrength);
    expect(squall.cloudCover).toBeGreaterThan(early.cloudCover);
    expect(squall.wetness).toBe(0);
    expect(Math.hypot(squall.windX, squall.windZ)).toBeCloseTo(1, 10);
    const start = planSaigonDay(260, SAIGON_WEATHER_SEED).start;
    expect(at(260, start, SAIGON_WEATHER_SEED, 350, -350).rainIntensity).toBe(0);
    expect(at(260, start, SAIGON_WEATHER_SEED, -350, 350).rainIntensity).toBeGreaterThan(0);
    const peak = at(260, 16.28);
    expect(peak.weather).toBe("monsoon");
    expect(peak.temperatureC).toBeLessThan(early.temperatureC);
    expect(peak.humidity).toBeGreaterThan(early.humidity);
    expect(peak.puddles).toBeLessThan(peak.waterFilm);
    const clearing = at(260, 17.5);
    expect(clearing.weather).toBe("clear");
    expect(clearing.rainIntensity).toBe(0);
    expect(clearing.wetness).toBeGreaterThan(clearing.waterFilm);
    expect(clearing.waterFilm).toBeGreaterThan(clearing.puddles);
    expect(clearing.puddles).toBeGreaterThan(.1);
  });

  it("reconstructs water and fronts after time skips and overnight for multiple seeds", () => {
    const climate = new SaigonClimate();
    for (let seed = 1; seed <= 100; seed++) {
      const state = at(258, 23, seed);
      state.timeOfDay = 24;
      climate.sample(state, 1, 0, 0, 0);
      const midnight = at(259, 0, seed);
      expect(state.rainIntensity).toBeCloseTo(midnight.rainIntensity, 10);
      expect(state.waterFilm).toBeCloseTo(midnight.waterFilm, 10);
      state.dayOfYear = 260;
      state.timeOfDay = 17.5;
      climate.sample(state, 3, 0, 0, 0);
      expect(state).toEqual(at(260, 17.5, seed));
    }
  });

  it("drains manual storms after rain stops even with a paused sun", () => {
    const s = at(15, 12), climate = new SaigonClimate();
    setWeatherNow(s, WEATHER_TARGETS.monsoon);
    for (let i = 0; i < 240; i++) climate.sample(s, 1 / 30, i / 30, 0, 0, WEATHER_TARGETS.clear);
    expect(s.rainIntensity).toBe(0);
    expect(s.puddles).toBeGreaterThan(.1);
    expect(s.waterFilm).toBeGreaterThan(s.puddles);
    expect(s.wetness).toBeGreaterThan(s.waterFilm);
    setWeatherNow(s, WEATHER_TARGETS.overcast);
    expect(s.wetness).toBe(0);
  });
});
