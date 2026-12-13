import { MathUtils } from "three";
import { LTT_EAST_LANDING, LTT_EAST_ZEBRAS } from "../simulation/lttMidblockCrossing";
import { THD_LINK_Z, THD_LINK_HALF } from "./tranHungDaoLink";

// Actual grate centres along 3/2, Điện Biên Phủ and Hải Triều. Keep the
// catchments, the instanced covers and vehicle spray on the same coordinates.
export const EAST_DRAINS = [14, 26, 38, 72, 88, 104, 118] as const;
export const SOUTH_DRAINS = [-94, -112, -130, -166, -190, -214] as const;
const side = LTT_EAST_LANDING.roadHalfWidth - .35;
const [a, b] = LTT_EAST_ZEBRAS;
const smooth = MathUtils.smoothstep;

function hash(x: number, z: number) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return (n >>> 8) / 16777216;
}
function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z);
  const u = smooth(x-i, 0, 1), v = smooth(z-j, 0, 1);
  return MathUtils.lerp(MathUtils.lerp(hash(i,j), hash(i+1,j), u),
    MathUtils.lerp(hash(i,j+1), hash(i+1,j+1), u), v);
}

/** Drainage relief in relative units. Beyond the surveyed drains only the
 * irregular depressions remain. No change to mesh, navigation or road grade. */
function gutter(x: number, z: number) {
  const along = x >= 0 && x <= a.endX && Math.abs(z-a.z) <= 6 ? a.z :
    x >= 0 && x <= b.endX && Math.abs(z-b.z) <= 6 ? b.z : undefined;
  if (Math.abs(x-56) <= 6 && z > -236 && z < -65.6 && along === undefined) {
    if (x < 56 && Math.abs(z-THD_LINK_Z) < THD_LINK_HALF) return 0;
    return collect(z, Math.abs(Math.abs(x-56)-side), SOUTH_DRAINS);
  }
  if (along !== undefined && Math.abs(x-56) > 6) {
    return collect(x, Math.abs(Math.abs(z-along)-side), EAST_DRAINS);
  }
  return 0;
}
function collect(s: number, d: number, grates: readonly number[]) {
  if (d >= 1.1) return 0;
  let next = Infinity;
  for (const at of grates) next = Math.min(next, Math.abs(at-s));
  return (1-smooth(d, .04, 1.1)) * (.20 - .68 * (1-smooth(next, .33, 1.42)));
}

/** Normalized standing water for wheels. Same two rotated noise octaves and
 * inlet attenuation as the GPU. The caller handles roof cover and grade. */
export function roadPuddleDepth(x: number, z: number, puddles: number) {
  if (!(puddles > 0)) return 0;
  const basin = noise(x*.49+z*.17, z*.32-x*.11) * .72 + noise(x*1.53, z*1.53) * .28;
  return smooth(basin + gutter(x,z) + puddles*.46, .91, 1.17);
}

function nearestGLSL(grates: readonly number[]) {
  return grates.map(value => `abs(s - (${value.toFixed(1)}))`).reduce((m,x) => `min(${m},${x})`);
}

export const roadReliefGLSL = /* glsl */ `
  float roadHash(vec2 cell) {
    uvec2 p = uvec2(ivec2(cell));
    uint n = (p.x * 1597334677u) ^ (p.y * 3812015801u);
    n = (n ^ (n >> 16u)) * 2246822519u;
    return float(n >> 8u) / 16777216.0;
  }
  float roadNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), u.x),
               mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0)), u.x), u.y);
  }
  float roadGutter(vec2 p) {
    float x = p.x, z = p.y;
    float street = x >= 0.0 && x <= ${a.endX}.0 && abs(z - (${a.z}.0)) <= 6.0 ? ${a.z}.0 :
                   x >= 0.0 && x <= ${b.endX}.0 && abs(z - (${b.z}.0)) <= 6.0 ? ${b.z}.0 : 0.0;
    bool south = abs(x - 56.0) <= 6.0;
    if (south) {
      if (z <= -236.0 || z >= -65.6 || street != 0.0 ||
          (x < 56.0 && abs(z - (${THD_LINK_Z}.0)) < ${THD_LINK_HALF})) return 0.0;
    } else if (street == 0.0) return 0.0;
    float d = abs(abs(south ? x - 56.0 : z - street) - ${side});
    if (d >= 1.1) return 0.0;
    float s = south ? z : x;
    float inlet = south ? ${nearestGLSL(SOUTH_DRAINS)} : ${nearestGLSL(EAST_DRAINS)};
    return (1.0 - smoothstep(.04, 1.1, d)) * (.20 - .68 * (1.0 - smoothstep(.33, 1.42, inlet)));
  }
  float roadBasin(vec2 p, float detail) {
    return roadNoise(mat2(.49, -.11, .17, .32) * p) * .72 + detail * .28 + roadGutter(p);
  }
`;

// One expanding wave packet per cell. Both the reflected image and lit
// surface see the same crest, and stop moving when rainfall ends.
export const roadRippleGLSL = /* glsl */ `
  vec2 rainSlope(vec2 p, float clock, float eyeDistSq) {
    vec2 grid = p * 1.65;
    float seed = roadHash(floor(grid));
    float t = clock * (1.15 + seed * .65) + seed;
    float age = fract(t);
    float hit = fract(seed * 23.61 + floor(t) * .618);
    vec2 radial = fract(grid) - .5 - (vec2(hit, fract(hit * 5.71)) - .5) * .24;
    float d = length(radial);
    float phase = d - age * .35;
    float crest = cos(phase * 65.0) * (1.0 - smoothstep(.012, .09, abs(phase)));
    float fade = (1.0 - smoothstep(196.0, 1024.0, eyeDistSq)) *
                 (1.0 - smoothstep(.28, .37, d)) * (1.0 - age) * smoothstep(.0,.09,age);
    return radial / max(d,.012) * crest * fade;
  }
`;

/** Liquid picked up at a rear contact patch. Damp pores alone cannot spray. */
export function tireWater(x: number, z: number, speed: number, film: number, pools: number,
    sheltered: boolean, graded: boolean) {
  if (sheltered || film <= .025 || speed <= 1.3) return 0;
  const depth = graded ? 0 : roadPuddleDepth(x, z, Math.min(pools, film)) * smooth(film, 0, .12);
  return smooth(speed, 1.3, 8) * (.40 * film + .60 * depth);
}
