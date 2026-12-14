// @vitest-environment node
import { expect, it, vi } from "vitest";
import type { OpenWorldEngine } from "../testbus/openworld/world/OpenWorldEngine";
import { inspectAt, inspectionQuery } from "./saigonEnvironmentDebug";

function host() {
  const atmosphere = {
    state: { dayOfYear: 35, weatherSeed: 7054, cycleSpeed: 1.6 },
    setClimate: vi.fn(), setWeather: vi.fn(),
  };
  return { atmosphere, setAutoCycle: vi.fn(), setTimeOfDay: vi.fn() };
}

it("preserves the chapter defaults when inspection fields are empty or invalid", () => {
  const query = inspectionQuery(new URLSearchParams("weather=constructor&seed=NaN&day=&hour=Infinity&rate=abc"));
  const engine = host();
  inspectAt(engine as unknown as OpenWorldEngine, query);
  expect(engine.atmosphere.setClimate).not.toHaveBeenCalled();
  expect(engine.atmosphere.setWeather).not.toHaveBeenCalled();
  expect(engine.setTimeOfDay).not.toHaveBeenCalled();
  expect(engine.setAutoCycle).not.toHaveBeenCalled();
  expect(inspectionQuery(new URLSearchParams(), 11).hour).toBe(11);
});

it("runs the real local calendar at a reproducible rate and can park on a wet frame", () => {
  const query = inspectionQuery(new URLSearchParams("weather=auto&seed=223&day=260&hour=12.75&rate=600"));
  const engine = host();
  inspectAt(engine as unknown as OpenWorldEngine, query);
  expect(engine.atmosphere.setClimate).toHaveBeenCalledWith(260, 223);
  expect(engine.atmosphere.setWeather).not.toHaveBeenCalled();
  expect(engine.setTimeOfDay).toHaveBeenCalledWith(12.75);
  expect(engine.setAutoCycle).toHaveBeenLastCalledWith(true);
  expect(engine.atmosphere.state.cycleSpeed).toBe(600);
  inspectAt(engine as unknown as OpenWorldEngine, { rate: 0 });
  expect(engine.setAutoCycle).toHaveBeenLastCalledWith(false);
  expect(engine.atmosphere.setClimate).toHaveBeenCalledOnce();
  expect(engine.setTimeOfDay).toHaveBeenCalledOnce();
});

it("rejects out-of-range controls and still applies an explicit manual preset", () => {
  const engine = host();
  inspectAt(engine as unknown as OpenWorldEngine, { rate: -1, day: .5, hour: 24 });
  inspectAt(engine as unknown as OpenWorldEngine, { rate: 601, hour: -.01, weather: "overcast" });
  expect(engine.atmosphere.setClimate).not.toHaveBeenCalled();
  expect(engine.setAutoCycle).not.toHaveBeenCalled();
  expect(engine.setTimeOfDay).not.toHaveBeenCalled();
  expect(engine.atmosphere.setWeather).toHaveBeenCalledWith("overcast", { immediate: true });
});
