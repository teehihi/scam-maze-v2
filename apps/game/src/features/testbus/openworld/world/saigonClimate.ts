/**
 * A local calendar attached to the existing gameplay clock. All hours are
 * Saigon civil time (UTC+7). The daily plans are cheap, deterministic and
 * independent of the order in which the player visits or restores a scene.
 */
export type WeatherPreset = "clear" | "overcast" | "drizzle" | "monsoon";

export interface SaigonClimateState {
  dayOfYear: number;
  weatherSeed: number;
  timeOfDay: number;
  weather: WeatherPreset;
  temperatureC: number;
  humidity: number;
  cloudCover: number;
  windX: number;
  windZ: number;
  windStrength: number;
  rainIntensity: number;
  /** Automatic weather only. Diagnostic units are mm/h and mm respectively. */
  rainRateMmH?: number;
  stormDepthMm?: number;
  /** Normalized moisture in the substrate, surface sheen and standing water. */
  wetness: number;
  waterFilm: number;
  puddles: number;
}

export const SAIGON_START_DAY = 258; // 15 September, a Tuesday in the reference year 2026.
// The story opens at 17:00 to the sound of gentle rain. Use a sequence
// that includes that shower rather than forcing rain at 17:00 every day.
export const SAIGON_WEATHER_SEED = 7054;
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const LAT = 10.8 * RAD;
const SIN_LAT = Math.sin(LAT), COS_LAT = Math.cos(LAT);
const SOLAR_OFFSET_MINUTES = 4 * (106.7 - 7 * 15);
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(start: number, end: number, value: number) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function calendarDay(day: number) {
  return Number.isFinite(day) ? ((Math.trunc(day) - 1) % 365 + 365) % 365 + 1 : SAIGON_START_DAY;
}

/** NOAA fractional-year approximation. Map east = +X, up = +Y, north = -Z. */
export function saigonSun(day: number, hour: number, out: { x: number; y: number; z: number }) {
  const g = TAU / 365 * (day - 1 + (hour - 12) / 24);
  const c = Math.cos(g), s = Math.sin(g), c2 = Math.cos(2*g), s2 = Math.sin(2*g);
  const equationMinutes = 229.18 * (.000075 + .001868*c - .032077*s - .014615*c2 - .040849*s2);
  const declination = .006918 - .399912*c + .070257*s - .006758*c2 + .000907*s2
    - .002697*Math.cos(3*g) + .00148*Math.sin(3*g);
  const angle = (hour - 12 + (equationMinutes + SOLAR_OFFSET_MINUTES) / 60) * 15 * RAD;
  const meridian = Math.cos(declination) * Math.cos(angle);
  const north = Math.sin(declination);
  out.x = -Math.cos(declination) * Math.sin(angle);
  out.y = SIN_LAT * north + COS_LAT * meridian;
  out.z = SIN_LAT * meridian - COS_LAT * north;
}

/**
 * Days, estimated days with a shower, mm, hours with rain, mean °C and
 * estimated diurnal range. Rounded local interpolation of the ITU-R P.837-7
 * and P.1510-1 regional grids. See docs/performance/LIVING_SAIGON.md.
 * The fraction of wet hours is not the probability of a wet day.
 */
const MONTHS = [
  [31,  2,   8.53,  1.51, 25.64, 10], [28,  1,   5.12,   .84, 26.56, 10],
  [31,  2,  14.02,  2.02, 27.97,  9], [30,  5,  51.20,  6.89, 28.74,  9],
  [31, 17, 191.44, 26.99, 28.21,  9], [30, 19, 261.42, 39.67, 27.38,  8],
  [31, 21, 262.84, 41.61, 26.90,  8], [31, 21, 264.64, 42.17, 26.83,  8],
  [30, 23, 298.83, 48.37, 26.65,  8], [31, 21, 255.79, 41.54, 26.61,  8],
  [30, 12, 104.62, 17.01, 26.60,  8], [31,  7,  29.93,  5.21, 25.83,  9],
] as const;

function dailyMean(month: number, column: 2 | 3, t: number) {
  // Integrate a quadratic Bézier curve over one day. Adjacent months
  // share an endpoint and each month's integral equals its table entry.
  const rate = (m: number) => MONTHS[m][column] / MONTHS[m][0];
  const mean = rate(month);
  const boundary = (other: number) => 2 * mean * other / (mean + other);
  const a = boundary(rate((month + 11) % 12));
  const c = boundary(rate((month + 1) % 12));
  const b = 3 * mean - a - c;
  const days = MONTHS[month][0];
  return (1-t)**2*a + 2*t*(1-t)*b + t*t*c + (a-2*b+c)/(12*days*days);
}

export function saigonSeason(day: number) {
  let d = calendarDay(day) - .5;
  let month = 0;
  while (d >= MONTHS[month][0]) d -= MONTHS[month++][0];
  const a = MONTHS[month];
  const offset = d - a[0] / 2;
  const b = MONTHS[(month + (offset < 0 ? 11 : 1)) % 12];
  const t = Math.abs(offset) * 2 / (a[0] + b[0]);
  const rainChance = mix(a[1] / a[0], b[1] / b[0], t);
  const mean = mix(a[4], b[4], t);
  const amplitude = .5 * mix(a[5], b[5], t);
  return {
    rainChance,
    rainPerEvent: dailyMean(month, 2, d/a[0]) / rainChance,
    hoursPerEvent: dailyMean(month, 3, d/a[0]) / rainChance,
    low: mean - amplitude,
    high: mean + amplitude,
  };
}

/** Stable independent channels for storm timing, cover, wind and lightning. */
export function weatherSample(seed: number, day: number, channel: number) {
  let h = seed ^ Math.imul(day, 0x9e3779b1) ^ Math.imul(channel, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
}

// Shape storm rates in log space, as in ITU-R P.837-7. The smaller event
// spread leaves room for variation *within* the cell. Winitzki's inverse-erf
// approximation preserves seed rank and is only evaluated when planning a day.
function rateMultiplier(percentile: number) {
  const x = Math.min(.999999, Math.max(-.999999, 2*percentile-1));
  const logTail = Math.log1p(-x*x);
  const half = 2/(Math.PI*.147) + logTail/2;
  const z = Math.sign(x) * Math.sqrt(2*(Math.sqrt(half*half - logTail/.147) - half));
  const sigma = 1.13;
  return Math.exp(sigma*z - .5*sigma*sigma);
}

// A broad rain band and a more intense core. Each pair of smooth steps
// integrates to the distance between the two ramp midpoints.
const CORE_WEIGHT = .22;
const BAND_AREA = (.68 + 1 - .21) / 2;
const CORE_AREA = (.68 - .21) / 2;
const PULSE_AREA = mix(BAND_AREA, CORE_AREA, CORE_WEIGHT);

function integratedStep(a: number, b: number, x: number) {
  const t = clamp((x-a)/(b-a));
  return (b-a)*t*t*t*(1-.5*t) + Math.max(0,x-b);
}

export function stormRate(peakMmH: number, progress: number) {
  if (progress <= 0 || progress >= 1) return 0;
  const band = smooth(0,.21,progress) - smooth(.68,1,progress);
  const core = smooth(.21,.43,progress) - smooth(.43,.68,progress);
  return peakMmH * mix(band, core, CORE_WEIGHT);
}

/** Analytic integral of stormRate. The same depth is available after a seek. */
export function stormAccumulation(depthMm: number, progress: number) {
  if (progress <= 0) return 0;
  if (progress >= 1) return depthMm;
  const band = integratedStep(0,.21,progress) - integratedStep(.68,1,progress);
  const core = integratedStep(.21,.43,progress) - integratedStep(.43,.68,progress);
  return depthMm * mix(band, core, CORE_WEIGHT) / PULSE_AREA;
}

function visibleRain(mmPerHour: number) {
  // Preserve light showers while keeping extreme downpours within the draw budget.
  return -Math.expm1(-mmPerHour/9);
}

export function planSaigonDay(day: number, seed: number) {
  const season = saigonSeason(day);
  const sample = (channel: number) => weatherSample(seed, day, channel);
  const wetSeason = smooth(.1, .65, season.rainChance);
  // Southwest monsoon travels northeast. The dry-season breeze reverses.
  const heading = mix(2.36, -.79, wetSeason) + (sample(4) - .5) * .88;
  const rainy = sample(0) < season.rainChance;
  // Most convective cells mature in late afternoon. Keep morning showers,
  // short downpours and occasional longer spells in the distribution.
  const peak = sample(1) < .75 ? 15.5 + 3.8 * sample(2) : 2 + 20 * sample(2);
  const span = .55 + 2.2 * sample(3) + (sample(5) < .11 ? 2.6 : 0);
  const duration = season.hoursPerEvent * span / (.55 + 2.2/2 + .11*2.6);
  const meanRate = season.rainPerEvent / season.hoursPerEvent;
  const peakMmH = rainy ? meanRate * rateMultiplier(sample(6)) / PULSE_AREA : 0;
  const depthMm = peakMmH * duration * PULSE_AREA;
  const intensity = visibleRain(peakMmH);
  return {
    ...season, day, heading, intensity, duration, peakMmH, depthMm, start: peak - duration * .43,
    clouds: .16 + wetSeason * .15 + (sample(7) < .1 + wetSeason * .22 ? .41 : sample(8) * .13),
    breeze: .13 + .14 * sample(9) + .07 * wetSeason,
  };
}

type Day = ReturnType<typeof planSaigonDay>;
export type WeatherTarget = {rain: number; wind: number; clouds: number};
export const WEATHER_TARGETS: Record<WeatherPreset, WeatherTarget> = {
  clear:    { rain: 0,   wind: .22, clouds: .18 },
  overcast: { rain: 0,   wind: .42, clouds: .72 },
  drizzle:  { rain: .36, wind: .56, clouds: .78 },
  monsoon:  { rain: 1,   wind: 1,   clouds: .96 },
};

function wetPreset(s: SaigonClimateState, rain: number) {
  s.wetness = clamp(rain * 2.4);
  s.waterFilm = clamp(rain * 1.47);
  s.puddles = smooth(.14, .9, rain);
}

/** Manual weather also supports drying in frozen-hour inspections. */
export function setWeatherNow(s: SaigonClimateState, target: WeatherTarget) {
  s.cloudCover = target.clouds;
  s.windStrength = target.wind;
  s.rainIntensity = target.rain;
  s.rainRateMmH = s.stormDepthMm = undefined;
  wetPreset(s, target.rain);
}

function dryRate(s: SaigonClimateState, daylight: number) {
  return .47 + (1 - s.humidity) * .9 + s.windStrength * .32
    + daylight * (1 - .79 * s.cloudCover) * (s.temperatureC / 30);
}

function stepManualWater(s: SaigonClimateState, dt: number, daylight: number) {
  const rain = s.rainIntensity;
  const evaporation = dryRate(s, daylight);
  // Compressed seconds for the interactive weather controls. Thin films
  // follow the surface, puddles need sustained input and drain separately.
  const damp = clamp(rain * 2.4);
  const sheen = clamp(rain * 1.47);
  const pools = smooth(.14, .9, rain);
  s.wetness = mix(s.wetness, damp, 1 - Math.exp(-dt * (damp > s.wetness ? .58 : .012 * evaporation)));
  s.waterFilm = Math.min(s.wetness, mix(s.waterFilm, sheen, 1 - Math.exp(-dt * (sheen > s.waterFilm ? .24 : .029 * evaporation))));
  s.puddles = Math.min(s.waterFilm, mix(s.puddles, pools, 1 - Math.exp(-dt * (pools > s.puddles ? .105 : .04 + .012 * evaporation))));
}

/**
 * Supplies the existing atmosphere in place. Reconstruct recent water from the
 * local event envelope so a time skip or Continue does not erase a wet road.
 * Cache the previous and next days for events crossing midnight.
 */
export class SaigonClimate {
  private days: Day[] = [];
  private seed = NaN;

  sample(s: SaigonClimateState, dt: number, elapsed: number, x: number, z: number, manual?: WeatherTarget) {
    const day = s.dayOfYear;
    if (day !== this.days[1]?.day || this.seed !== s.weatherSeed) {
      this.seed = s.weatherSeed;
      this.days = [-1, 0, 1].map(delta => planSaigonDay(calendarDay(day + delta), this.seed));
    }
    const h = s.timeOfDay;
    const today = this.days[1], other = this.days[h < 12 ? 0 : 2];
    const blend = Math.abs(h - 12) / 24;
    const angle = mix(today.heading, other.heading, blend);
    s.windX = Math.cos(angle);
    s.windZ = Math.sin(angle);
    const alongWind = x * s.windX + z * s.windZ;
    const phase = elapsed - alongWind * .13;
    const gust = .09 * Math.sin(phase * .71) + .055 * Math.sin(phase * 1.68 + x * .059);
    let cover = mix(today.clouds, other.clouds, blend);
    let breeze = mix(today.breeze, other.breeze, blend);
    let rateMmH = 0, stormDepthMm = 0, damp = 0, film = 0, pools = 0;
    // The storm front advances with the wind at ~6 m/s of local game time.
    const localHour = h - Math.max(-.15, Math.min(.15, alongWind / 21600));
    for (let i = 0; i < 3; i++) {
      const event = this.days[i];
      if (event.intensity === 0) continue;
      const age = localHour + (1 - i) * 24 - event.start;
      const after = age - event.duration;
      if (age <= -1.4 || after >= 10) continue;
      const peak = event.intensity;
      const buildup = smooth(-1.4, -.05, age) * (1 - smooth(-.18, .92, after));
      cover = Math.max(cover, (.74 + .24 * peak) * buildup);
      const squall = smooth(-.54, -.08, age) * (1 - smooth(-.3, .44, after));
      breeze = Math.max(breeze, (.37 + .56 * peak) * squall);
      const progress = age / event.duration;
      if (age <= 0) continue;
      rateMmH += stormRate(event.peakMmH, progress);
      stormDepthMm = stormAccumulation(event.depthMm, progress);
      // A draining pool disappears before moisture in the pore network.
      // Residual moisture fades continuously even across a calendar rollover.
      const drying = Math.max(0, after);
      const sun = Math.max(0, Math.sin((event.start + event.duration - 6) * TAU / 24));
      const rate = .58 + sun * (1 - event.clouds * .7) + event.breeze;
      const retained = 1 - smooth(8, 10, drying);
      // Storage and drainage scales are visual estimates. Millimetres
      // intercepted by a horizontal surface are not the depth of a flood.
      damp = Math.max(damp, retained * clamp(stormDepthMm / 1.6) * Math.exp(-drying * rate * .48));
      film = Math.max(film, retained * clamp(stormDepthMm / 5) * Math.exp(-drying * rate * 1.04));
      pools = Math.max(pools, retained * smooth(1.4, 11, stormDepthMm) * Math.exp(-drying * (1 + rate * .75)));
    }
    s.rainRateMmH = manual ? undefined : rateMmH;
    s.stormDepthMm = manual ? undefined : stormDepthMm;
    if (manual) {
      s.rainIntensity = mix(s.rainIntensity, manual.rain, 1 - Math.exp(-dt * 1.4));
      if (manual.rain === 0 && s.rainIntensity < .001) s.rainIntensity = 0;
      s.cloudCover = mix(s.cloudCover, manual.clouds, 1 - Math.exp(-dt * .9));
      s.windStrength = mix(s.windStrength, manual.wind * (1 + gust), 1 - Math.exp(-dt * 1.2));
    } else {
      const rain = visibleRain(rateMmH);
      s.rainIntensity = rain;
      s.cloudCover = cover;
      s.windStrength = breeze * (1 + gust);
      s.weather = rain > .62 ? "monsoon" : rain > .025 ? "drizzle" : cover > .58 ? "overcast" : "clear";
      s.wetness = damp;
      s.waterFilm = film;
      s.puddles = pools;
    }
    s.windStrength = clamp(s.windStrength);
    const daylight = Math.max(0, Math.sin((h - 6) * TAU / 24));
    const heat = .5 + .5 * Math.cos((h - 14) * TAU / 24);
    const warmSeason = mix(today.rainChance, other.rainChance, blend);
    s.humidity = clamp(.79 + .1 * warmSeason - heat * .23 + s.cloudCover * .11 + s.rainIntensity * .24);
    const air = mix(mix(today.low, other.low, blend), mix(today.high, other.high, blend), heat);
    s.temperatureC = air - (s.cloudCover - .40) * heat * 2.6 - s.rainIntensity * (1.1 + 1.7 * heat);
    if (manual) stepManualWater(s, dt, daylight);
  }
}
