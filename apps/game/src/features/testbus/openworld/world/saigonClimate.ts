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
 * Rounded art-direction estimates for HCMC, not station observations.
 * Rows specify month length, typical rainy days, precipitation (mm), min/max °C.
 * Blend adjacent mid-month values, including across the turn of the year.
 */
const MONTHS = [
  [31, 2, 14, 22, 32], [28, 1, 5, 23, 33], [31, 2, 12, 25, 34],
  [30, 5, 50, 26, 35], [31, 17, 220, 25, 34], [30, 19, 310, 25, 33],
  [31, 21, 295, 24, 32], [31, 21, 270, 24, 32], [30, 23, 330, 24, 32],
  [31, 21, 265, 24, 32], [30, 12, 115, 24, 32], [31, 7, 50, 23, 32],
] as const;

export function saigonSeason(day: number) {
  let d = calendarDay(day) - .5;
  let month = 0;
  while (d >= MONTHS[month][0]) d -= MONTHS[month++][0];
  const a = MONTHS[month];
  const offset = d - a[0] / 2;
  const b = MONTHS[(month + (offset < 0 ? 11 : 1)) % 12];
  const t = Math.abs(offset) * 2 / (a[0] + b[0]);
  return {
    rainChance: mix(a[1] / a[0], b[1] / b[0], t),
    rainPerEvent: mix(a[2] / a[1], b[2] / b[1], t),
    low: mix(a[3], b[3], t),
    high: mix(a[4], b[4], t),
  };
}

/** Stable independent channels for storm timing, cover, wind and lightning. */
export function weatherSample(seed: number, day: number, channel: number) {
  let h = seed ^ Math.imul(day, 0x9e3779b1) ^ Math.imul(channel, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 0x100000000;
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
  const duration = .55 + 2.2 * sample(3) + (sample(5) < .11 ? 2.6 : 0);
  const intensity = rainy ? clamp(.22 + sample(6) ** 1.6 * season.rainPerEvent / 14) : 0;
  return {
    ...season, day, heading, intensity, duration, start: peak - duration * .43,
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
    let rain = 0, damp = 0, film = 0, pools = 0;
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
      const pulse = smooth(0, .21, progress) * (1 - smooth(.68, 1, progress));
      rain = Math.max(rain, peak * pulse * (.92 + .08 * Math.cos(12 * (progress - .43))));
      if (age <= 0) continue;
      const deposit = peak * Math.min(age, event.duration) * smooth(0, .22, progress);
      // A draining pool disappears before moisture in the pore network.
      // Residual moisture fades continuously even across a calendar rollover.
      const drying = Math.max(0, after);
      const sun = Math.max(0, Math.sin((event.start + event.duration - 6) * TAU / 24));
      const rate = .58 + sun * (1 - event.clouds * .7) + event.breeze;
      const retained = 1 - smooth(8, 10, drying);
      damp = Math.max(damp, retained * clamp(deposit * 7) * Math.exp(-drying * rate * .48));
      film = Math.max(film, retained * clamp(deposit * 2.3) * Math.exp(-drying * rate * 1.04));
      pools = Math.max(pools, retained * smooth(.12, .94, deposit) * Math.exp(-drying * (1 + rate * .75)));
    }
    if (manual) {
      s.rainIntensity = mix(s.rainIntensity, manual.rain, 1 - Math.exp(-dt * 1.4));
      if (manual.rain === 0 && s.rainIntensity < .001) s.rainIntensity = 0;
      s.cloudCover = mix(s.cloudCover, manual.clouds, 1 - Math.exp(-dt * .9));
      s.windStrength = mix(s.windStrength, manual.wind * (1 + gust), 1 - Math.exp(-dt * 1.2));
    } else {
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
    s.temperatureC = mix(mix(today.low, other.low, blend), mix(today.high, other.high, blend),
      heat * (1 - .26 * s.cloudCover - .34 * s.rainIntensity));
    if (manual) stepManualWater(s, dt, daylight);
  }
}
