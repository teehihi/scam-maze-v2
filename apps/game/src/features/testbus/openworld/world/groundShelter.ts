import { Vector4, type DataTexture } from "three";
import type { CityRainShelterField } from "./cityRainShelterField";

/** Reuse the rain renderer's moving roof field. The rain system owns its lifetime.
 * Keep the uniform objects stable for compiled materials and their masked clones. */
export const groundShelterUniforms = {
  uRiceCanopy: { value: new Vector4(0,0,0,0) },
  uRiceCanopyRise: { value: 0 },
  uGroundCover: { value: null as DataTexture | null },
  uGroundBounds: { value: new Vector4() },
};

export function setGroundShelter(field?: CityRainShelterField) {
  groundShelterUniforms.uRiceCanopy.value.set(0,0,0,0);
  groundShelterUniforms.uRiceCanopyRise.value = 0;
  groundShelterUniforms.uGroundCover.value = field?.texture ?? null;
  groundShelterUniforms.uGroundBounds.value = field?.bounds ?? new Vector4();
}

/** The dish vendor can unfold and move her canvas without rebuilding the
 * street texture. Only the owner of the active roof field can publish it. */
export function setGroundCanopy(field: CityRainShelterField | undefined, cone: Vector4, rise: number) {
  if (!field || groundShelterUniforms.uGroundCover.value !== field.texture) return;
  groundShelterUniforms.uRiceCanopy.value.copy(cone);
  groundShelterUniforms.uRiceCanopyRise.value = rise;
}

export function releaseGroundShelter(field?: CityRainShelterField) {
  if (field && groundShelterUniforms.uGroundCover.value === field.texture) setGroundShelter();
}

export const vendorCanopyGLSL = /* glsl */ `
  uniform vec4 uRiceCanopy;
  uniform float uRiceCanopyRise;
  bool underRiceCanopy(vec3 p) {
    float inner=uRiceCanopy.w*.92387953;
    if(inner<=0.) return false;
    vec2 d=abs(p.xz-uRiceCanopy.xy);
    float edge=max(dot(d,vec2(.92387953,.38268343)),dot(d,vec2(.38268343,.92387953)));
    return edge<=inner && p.y<uRiceCanopy.z+uRiceCanopyRise*(1.-edge/inner);
  }
`;

export const groundShelterGLSL = /* glsl */ `
  #ifndef SAIGON_GROUND_SHELTER
  #define SAIGON_GROUND_SHELTER
  ${vendorCanopyGLSL}
  uniform sampler2D uGroundCover;
  uniform vec4 uGroundBounds;
  float groundExposure(vec3 p) {
    if (underRiceCanopy(p)) return 0.0;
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
