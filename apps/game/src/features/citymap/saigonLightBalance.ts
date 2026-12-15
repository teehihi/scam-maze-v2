import { MathUtils } from "three";

/** Balance directional light and skylight without adding any light or rendering pass. */
export function saigonLightBalance(sunY: number, cloud: number, night: number) {
  const overcast = MathUtils.smoothstep(cloud, .28, .84);
  const aboveHorizon = MathUtils.smoothstep(sunY, -.035, .12);
  const daylight = (1 - night) * aboveHorizon;
  return {
    key: MathUtils.lerp(1, MathUtils.lerp(1.19, .66, overcast), daylight),
    sky: MathUtils.lerp(1, MathUtils.lerp(.82, 1.06, overcast), daylight),
    shadow: MathUtils.lerp(.62, MathUtils.lerp(.94, .51, overcast), daylight),
  };
}

/** Relative radiances for a single key, a two-lobe hemisphere and the existing
 * sky probes. The surface cosine already lives in the BRDF. Air mass attenuates
 * the incident beam at low angles without darkening east-facing walls at 8 am
 * as much as the horizontal road. Leave a dark interval for the key to change
 * direction between solar and lunar illumination. */
export function saigonIrradiance(elevation: number, cloud: number, night: number, rain: number, humidity: number) {
  const { smoothstep, lerp } = MathUtils;
  const balance = saigonLightBalance(elevation, cloud, night);
  const cover = smoothstep(cloud, .24, .95);
  const haze = smoothstep(humidity, .55, .99);
  const sun = smoothstep(elevation, .004, .105);
  const moon = smoothstep(-elevation, .035, .2);
  const transmission = Math.exp(-(.16 + .085 * haze) * (1 / Math.max(.04, elevation) - 1));
  const beam = sun * (1 - .81 * cover) * (1 - .58 * rain) * transmission;
  // The longer low-angle path selectively attenuates blue far beyond
  // civil twilight. Keep the noon and overcast white points distinct.
  const clearSun = sun * (1 - cover) * (1 - rain) * (1 - night);
  const amber = clearSun * (1 - smoothstep(elevation, .44, .95));
  const twilight = smoothstep(elevation, -.19, .28);
  const diffuse = (.78 + .98 * twilight) * (1 - .44 * rain) * balance.sky;
  return {
    key: 3.85 * beam * balance.key * (1 + .26 * amber) + .48 * moon * (1 - .69 * cover),
    amber,
    shadow: balance.shadow,
    sky: lerp(diffuse * (1 - .12 * clearSun), .65 + .16 * cover, night),
    bounce: (.29 + .71 * twilight) * (1 - .28 * rain),
    probe: lerp(.94 - .25 * cover - .23 * rain - .21 * clearSun, .51, night),
    sunset: (1 - smoothstep(elevation, .02, .42)) * (1 - .86 * cover) * (1 - night),
  };
}

/** Local eye adaptation. Shelter changes the camera, never world radiance. */
export function streetExposure(night: number, rain: number, cover: number) {
  return MathUtils.lerp(1.12 + .13 * rain, 1.44, night) * (1 + cover * (.23 - .13 * night));
}

/** Constrict quickly when stepping out into sun. Recover more slowly in shade.
 * Damping is continuous even when a frame straddles a canopy boundary. */
export function adaptExposure(current: number, target: number, dt: number) {
  return MathUtils.damp(current, target, target < current ? 3.8 : 1.65, dt);
}
