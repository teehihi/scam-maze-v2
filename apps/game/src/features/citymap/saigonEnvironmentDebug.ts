import { ShaderMaterial, type Mesh } from "three";
import type { OpenWorldEngine } from "../testbus/openworld/world/OpenWorldEngine";
import { roadPuddleDepth } from "../testbus/openworld/world/roadDrainage";
import { WEATHER_TARGETS, type WeatherPreset } from "../testbus/openworld/world/saigonClimate";
import { reflectionStats } from "./saigonPlanarPass";

export interface EnvironmentInspection {
  day?: number;
  seed?: number;
  hour?: number;
  /** Game minutes per simulation second. Zero freezes the existing world clock. */
  rate?: number;
  weather?: WeatherPreset | "auto";
}

export function inspectionQuery(query: URLSearchParams, defaultHour?: number): EnvironmentInspection {
  const num = (key: string) => {
    const raw = query.get(key)?.trim();
    return raw && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
  };
  const weather = query.get("weather");
  return {
    day: num("day"), seed: num("seed"), hour: num("hour") ?? defaultHour, rate: num("rate"),
    weather: weather && (weather === "auto" || Object.hasOwn(WEATHER_TARGETS, weather))
      ? weather as EnvironmentInspection["weather"] : undefined,
  };
}

/** Opt-in inspection of the shared world. Never replace the Chapter 1 clock. */
export function inspectAt(engine: OpenWorldEngine, options: EnvironmentInspection) {
  const a = engine.atmosphere;
  const { hour, rate, day, seed, weather } = options;
  if (Number.isInteger(day) || Number.isInteger(seed) || weather === "auto") {
    a.setClimate(Number.isInteger(day) ? day! : a.state.dayOfYear,
      Number.isInteger(seed) ? seed! : a.state.weatherSeed);
  }
  if (weather && weather !== "auto" && Object.hasOwn(WEATHER_TARGETS, weather))
    a.setWeather(weather, { immediate: true });
  if (hour !== undefined && hour >= 0 && hour < 24) {
    engine.setAutoCycle(false);
    engine.setTimeOfDay(hour);
  }
  if (rate !== undefined && rate >= 0 && rate <= 600) {
    if (rate > 0) a.state.cycleSpeed = rate;
    engine.setAutoCycle(rate > 0);
  }
}

/** Called on demand. Avoid scene traversal and GPU queries in the game loop. */
export function readEnvironment(engine: OpenWorldEngine) {
  const { atmosphere, renderer, feet, camera, scene } = engine;
  const state = atmosphere.state;
  const { memory, render, programs } = renderer.info;
  function water(name: string) {
    const mesh = scene.getObjectByName(name) as Mesh | undefined;
    if (!(mesh?.material instanceof ShaderMaterial)) return null;
    const u = mesh.material.uniforms;
    return {
      clock: (u.clock ?? u.poolTime)?.value, rain: (u.rain ?? u.poolRain)?.value,
      windAndCloud: (u.air ?? u.poolWind)?.value.toArray(),
      reflectionReady: Boolean((u.reflectionReady ?? u.poolReflectionReady)?.value),
    };
  }

  return {
    ...atmosphere.diagnostics(),
    audio: engine.traffic.audio.rainDiagnostics(),
    budget: engine.cityRenderBudget,
    camera: { eye: camera.position.toArray(), feet: feet.toArray(), yaw: engine.yaw, pitch: engine.pitch },
    lighting: {
      sun: atmosphere.sunDir.toArray(), key: atmosphere.sunLight.intensity,
      sky: atmosphere.hemiLight.intensity, probe: scene.environmentIntensity,
      fog: atmosphere.fog.density, exposure: renderer.toneMappingExposure,
    },
    water: {
      // Road relief at the current XZ, before rejecting non-road geometry.
      basin: roadPuddleDepth(feet.x, feet.z, state.puddles),
      canal: water("thi-nghe-canal-surface"), pool: water("residence-pool-25m-water"),
    },
    passes: {
      shadowMap: renderer.shadowMap.enabled, planar: reflectionStats(renderer),
      probesPending: atmosphere.skyProbePending, pipeline: engine.presentationPasses(),
    },
    frame: { ...render, width: renderer.domElement.width, height: renderer.domElement.height },
    resources: { ...memory, programs: programs?.length ?? 0 },
    streaming: { landmarksReady: engine.streamer.landmarksReady, ...engine.streamer.hydrationStats() },
  };
}
