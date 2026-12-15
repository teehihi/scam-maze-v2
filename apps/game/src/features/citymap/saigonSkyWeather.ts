import * as T from "three";

/** The same exponential extinction applies to the distant mesh shaders and built-in fog.
 * Hygroscopic haze builds up nonlinearly near saturation. Rain curtains obscure the
 * far bank much sooner, without washing out the foreground when humidity alone rises. */
export function saigonExtinction(humidity: number, rain: number, night: number) {
  const haze = T.MathUtils.smoothstep(humidity, .52, .96);
  // Additional aerosol scattering near saturation in daylight. Fade the
  // increment under rain, where the existing rain curtain dominates.
  const humidAir = T.MathUtils.smoothstep(humidity, .66, .96) * (1 - .78 * rain) * (1 - .8 * night);
  return .00112 + .00062 * haze + .0013 * humidAir + .00023 * night + .0031 * rain;
}

/** A sunlit urban boundary layer is present even in the dry season.
 * Distances here use the compressed street layout. Combine optical depths
 * in the same exponential-squared law as Three's built-in and custom fog.
 * The rain curtain replaces the sunlit layer, never an extra white veil. */
export function streetAirDensity(humidity: number, rain: number, night: number, sunY: number) {
  const baseline = saigonExtinction(humidity, rain, night);
  const sunrise = T.MathUtils.smoothstep(sunY, .015, .21);
  const path = 1 - T.MathUtils.smoothstep(sunY, .32, .96);
  const moisture = T.MathUtils.smoothstep(humidity, .5, .95);
  const air = (.00285 + .00135 * path + .00062 * moisture)
    * sunrise * (1 - night);
  // As precipitation increases, transition to the heavier rain field
  // without a brief increase in visibility at the start of the shower.
  const clear = saigonExtinction(humidity, 0, night);
  const lit = Math.hypot(clear, air);
  const curtain = saigonExtinction(humidity, 1, night);
  const excess = Math.min(lit - clear, .85 * (curtain - clear));
  return baseline + excess * (1 - rain);
}

/** Bake a small, repeating cloud thickness field once per world. The coarser
 * octaves group cells. Fold the finer ones into billows with soft tops and
 * narrow creases. Mips filter the oblique view toward the horizon. */
export function createSaigonCloudField() {
  const size = 256;
  const values = new Float32Array(size * size);
  const grid = new Float32Array(128 * 128);
  const blend = (x: number) => x * x * (3 - 2 * x);
  let seed = 181;
  let amplitude = .46;
  for (let period = 4; period <= 128; period *= 2) {
    for (let i = 0; i < period * period; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      grid[i] = seed / 4294967296;
    }
    const stride = size / period;
    for (let y = 0; y < size; y++) {
      const iy = Math.floor(y / stride);
      const v = blend(y / stride - iy);
      const row = iy * period, next = ((iy + 1) % period) * period;
      for (let x = 0; x < size; x++) {
        const ix = Math.floor(x / stride), jx = (ix + 1) % period;
        const u = blend(x / stride - ix);
        const a = grid[row + ix] * (1 - u) + grid[row + jx] * u;
        const b = grid[next + ix] * (1 - u) + grid[next + jx] * u;
        const n = a * (1 - v) + b * v;
        const shape = period <= 8 ? n - .5 : .38 - Math.abs(2 * n - 1);
        values[y * size + x] += amplitude * shape;
      }
    }
    amplitude *= .63;
  }
  const map = new T.DataTexture(Uint8Array.from(values, n => T.MathUtils.clamp(128 + 300*n, 0, 255)), size, size, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
