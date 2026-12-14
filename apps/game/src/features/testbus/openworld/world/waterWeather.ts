import type { AtmosphereState } from "./AtmosphereSystem";
import { Vector4 } from "three";

/** Per-surface bindings only. The atmosphere is the sole source of wind and rain. */
export type WaterWeather = Readonly<Pick<AtmosphereState, "windX" | "windZ" | "windStrength" | "cloudCover" | "rainIntensity"> & Partial<Pick<AtmosphereState, "humidity">>>;

export function initialWaterAir() {
  return new Vector4(.6, .8, .22, .18);
}

export function setWaterAir(air: Vector4, weather?: WaterWeather) {
  if (weather) air.set(weather.windX, weather.windZ, weather.windStrength, weather.cloudCover);
}

/**
 * Analytic normal of a pair of outgoing capillary rings. Each drop lives inside
 * its own jittered cell. A second, rotated grid breaks up cell boundaries at
 * high rain rates. Filter the short wavelengths before the projected footprint
 * becomes larger than a crest. No particles, history or per-camera textures.
 */
export const WATER_IMPACTS = /* glsl */`
  vec2 impactSlope(vec2 p, float time, float rain) {
    vec2 id = floor(p);
    vec3 seed = fract(id.xyx * vec3(.1031,.1030,.0973));
    seed += dot(seed,seed.yxz+33.33);
    vec3 key = fract((seed.xxy+seed.yzz)*seed.zyx);
    float epoch = time*1.5 + key.z;
    float age = fract(epoch);
    // Integer cycles in 1800 seconds keep the pool's clock wrap continuous.
    vec2 jitter = fract(key.xy+mod(floor(epoch), 27.)*vec2(7.,13.)/27.)-.5;
    vec2 delta = fract(p)-.5-jitter*.38;
    float d = length(delta);
    float radial = d - age*.33;
    float envelope = (1.-smoothstep(.19,.30,d))*smoothstep(.0,.06,age)*(1.-smoothstep(.48,1.,age));
    envelope *= 1.-smoothstep(.02,.12,abs(radial));
    float enabled = smoothstep(key.y*.92,key.y*.92+.08,rain);
    return delta/max(.017,d) * (.13*cos(radial*64.)*envelope*enabled);
  }
  vec2 rainSlopes(vec2 world, float time, float rain, float footprint) {
    float visibility = 1.-smoothstep(.014,.067,footprint);
    if(rain < .001 || visibility < .001) return vec2(0.);
    mat2 turn = mat2(.8,-.6,.6,.8);
    vec2 drop = impactSlope(world*2.4, time, rain);
    if(rain>.33) drop += transpose(turn)*impactSlope(turn*world*2.95,time+.38,(rain-.33)*1.49);
    return drop * visibility;
  }
`;
