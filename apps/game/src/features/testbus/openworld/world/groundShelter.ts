import { Vector4, type DataTexture } from "three";
import type { CityRainShelterField } from "./cityRainShelterField";

/** Reuse the rain renderer's moving roof field. The rain system owns its lifetime.
 * Keep the uniform objects stable for compiled materials and their masked clones. */
export const groundShelterUniforms = {
  uGroundCover: { value: null as DataTexture | null },
  uGroundBounds: { value: new Vector4() },
};

export function setGroundShelter(field?: CityRainShelterField) {
  groundShelterUniforms.uGroundCover.value = field?.texture ?? null;
  groundShelterUniforms.uGroundBounds.value = field?.bounds ?? new Vector4();
}

export const groundShelterGLSL = /* glsl */ `
  #ifndef SAIGON_GROUND_SHELTER
  #define SAIGON_GROUND_SHELTER
  uniform sampler2D uGroundCover;
  uniform vec4 uGroundBounds;
  float groundExposure(vec3 p) {
    if (uGroundBounds.z <= 0.0 || p.y >= uGroundBounds.w) return 1.0;
    vec2 uv = (p.xz - uGroundBounds.xy) * uGroundBounds.z;
    float edge = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
    if (edge >= 0.5) return 1.0;
    float roof = texture2D(uGroundCover, uv).r * uGroundBounds.w;
    // Fade the edge of the local field before the next 8 m camera snap.
    return roof > max(p.y, 0.0) ? smoothstep(0.34, 0.49, edge) : 1.0;
  }
  #endif
`;
