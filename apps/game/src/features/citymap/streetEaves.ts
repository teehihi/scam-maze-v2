import { DataTexture, NearestFilter, RGBAFormat, Vector2 } from "three";
import type { CityRect } from "./cityGen";

/** Horizontal envelope of a surveyed balcony slab, cornice or awning. */
export type StreetEave = CityRect & { soffit: number };
export interface EaveSurvey { roadWidth: number; slabs: readonly StreetEave[] }

const ROWS = 192;
const COLUMNS = 1024;
const FLOOR = 8; // samples per vertical metre
const REACH = 6.35;
const clampByte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));

/**
 * Elevation sections of both sides of the street. Each texel gives the
 * clearance to the nearest slab above, both edges measured from the curb and
 * the distance to its nearest end. Stepped setbacks and irregular floor heights
 * are preserved across material batching. The 1.5 MiB chart is static.
 */
export function buildEaveSection({roadWidth, slabs}: EaveSurvey) {
  if (!slabs.length) return;
  const start = Math.floor(Math.min(...slabs.map(b=>b.z0))) - 1;
  const end = Math.ceil(Math.max(...slabs.map(b=>b.z1))) + 1;
  const step = (end - start) / COLUMNS;
  const data = new Uint8Array(COLUMNS * ROWS * 2 * 4);
  for (const b of slabs) {
    const west = b.x1 < 0;
    const front = west ? -b.x1 - roadWidth : b.x0;
    const back = west ? -b.x0 - roadWidth : b.x1;
    const x0 = Math.ceil((b.z0 - start) / step - .5);
    const x1 = Math.floor((b.z1 - start) / step - .5);
    const base = west ? ROWS : 0;
    const lo = Math.max(0, Math.ceil((b.soffit - REACH) * FLOOR - .5));
    const hi = Math.min(ROWS-1, Math.floor(b.soffit * FLOOR - .5));
    for (let i=x0; i<=x1; ++i) {
      const z = start + (i+.5) * step;
      const edge = clampByte(Math.min(z-b.z0,b.z1-z)*40);
      for (let j=lo; j<=hi; ++j) {
        const k = 4 * (i + (j+base)*COLUMNS);
        const gap = Math.max(1,Math.round((b.soffit - (j+.5)/FLOOR)*40));
        if (data[k] && (data[k]<gap || (data[k]===gap && data[k+1]<=front*20))) continue;
        data[k] = gap;
        data[k+1] = clampByte(front*20);
        data[k+2] = clampByte(back*20);
        data[k+3] = edge;
      }
    }
  }
  const texture = new DataTexture(data,COLUMNS,ROWS*2,RGBAFormat);
  texture.name = "street-eave-section";
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return {
    uStreetEaves: {value:texture},
    uEaveRange: {value:new Vector2(start,1/(end-start))},
    uEaveWidth: {value:roadWidth},
  };
}

export const EAVE_GLSL = /* glsl */ `
  uniform sampler2D uStreetEaves;
  uniform vec2 uEaveRange;
  uniform float uEaveWidth;
`;

/** The lost sky aperture increases with the subtended angle of the slab.
 * Ambient occlusion and a warm floor return apply in both rendering paths.
 * Only compatibility mode needs an analytic substitute for direct shadows. */
export const EAVE_LIGHT = /* glsl */ `
  float streetSide = sign(vFacadePoint.x);
  float curbDistance = abs(vFacadePoint.x) - (streetSide < 0. ? uEaveWidth : 0.);
  vec2 elevationUV = vec2((vFacadePoint.z-uEaveRange.x)*uEaveRange.y, vFacadePoint.y/24.);
  if (elevationUV.x > 0. && elevationUV.x < 1. && elevationUV.y > 0. && elevationUV.y < 1.
       && curbDistance > 1. && curbDistance < 12. && length(vViewPosition) < 72.) {
    elevationUV.y = .5*elevationUV.y + (streetSide < 0. ? .5 : 0.);
    vec4 slab = texture2D(uStreetEaves,elevationUV) * 255.;
    float projection = curbDistance - slab.g*.05;
    float inset = curbDistance - slab.b*.05;
    if (slab.r > .5 && projection > 0. && inset < 2.) {
      float gap = max(.02,slab.r*.025 + (.5-fract(vFacadePoint.y*8.))*.125);
      float endClearance = slab.a*.025;
      float fade = (1. - smoothstep(46.,72.,length(vViewPosition))) * (1. - smoothstep(1.42,2.,inset));
      float aperture = projection * inversesqrt(gap*gap + projection*projection);
      float fringe = mix(.51,1.,smoothstep(.0, .14+.9*gap,endClearance));
      float cover = fade * fringe * aperture * (1.-smoothstep(4.65,6.3,gap));
      reflectedLight.indirectDiffuse *= 1.-vec3(.54,.61,.685)*cover;
      reflectedLight.indirectSpecular *= 1.-.52*cover;
      // Pavers below a balcony still receive sky and direct sun.
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.123,.081,.049)
        * cover * uFacadeDomain.w * smoothstep(.05,1.25,gap);
      #ifndef USE_SHADOWMAP
        float towardsRoad = streetSide * uFacadeProjection.x;
        if (towardsRoad > .015 && uFacadeDomain.w > .01) {
          // Project to the actual height, then check the span at the solar
          // intercept. Light from beside a short awning can reach the bay.
          float hit = curbDistance - towardsRoad * gap;
          vec2 above = elevationUV - vec2(uFacadeProjection.y*gap*uEaveRange.y,0.);
          vec4 edge = texture2D(uStreetEaves,above) * 255.;
          float penumbra = .03 + .016*gap;
          float mask = smoothstep(-penumbra,penumbra,min(hit-edge.g*.05,edge.b*.05-hit))
                     * (1.-smoothstep(1.,4.,abs(edge.r-slab.r))) * step(.5,edge.r);
          float beam = 1. - .94*mask*fade*uFacadeDomain.w;
          reflectedLight.directDiffuse *= beam;
          reflectedLight.directSpecular *= beam;
        }
      #endif
    }
  }
`;
