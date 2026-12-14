import { DataTexture, LinearFilter, RepeatWrapping, Vector4 } from "three";
import { weatherSample } from "../testbus/openworld/world/saigonClimate";
import { cityPlan } from "./cityPlan";

const SAMPLES = 4096;

/** Sky only. Two distant districts outside every playable corner. The inner
 * band contains rows of townhouses and roof rooms, the second has spaced
 * apartment blocks with shorter end bays. RG store metres, BA store shade.
 * Use a fixed seed so the skyline survives both weather and date changes. */
export function createSaigonHorizon() {
  const {x0, x1, z0, z1} = cityPlan.frame;
  const radius = .5 * Math.hypot(x1 - x0, z1 - z0);
  const frame = new Vector4((x0 + x1) / 2, (z0 + z1) / 2, radius + 370, radius + 1340);
  const bytes = new Uint8Array(SAMPLES * 4);
  for (const band of [0, 1]) {
    for (let i = 0; i < SAMPLES;) {
      const sample = (k: number) => weatherSample(18091 + band, i, k);
      const width = 3 + Math.floor(sample(0) * (band ? 11 : 6));
      const cluster = weatherSample(410, Math.floor(i / 76), band);
      const tall = band && sample(1) < .045 + .56 * cluster ** 3;
      const floors = tall ? 12 + Math.floor(25 * sample(2))
        : 2 + Math.floor(sample(2) * (band ? 13 : 3) + 2 * cluster);
      const height = Math.round(1.1 + floors * 3.25);
      const shade = Math.floor(255 * sample(3));
      const top = sample(4) > .56 ? 3 : 0;
      for (let j = 0; j < width && i + j < SAMPLES; ++j) {
        const at = (i + j) * 4 + band;
        const end = j === 0 || j === width - 1;
        bytes[at] = height + (end ? tall ? -6 : 0 : top);
        bytes[at + 2] = end ? shade * .61 : shade;
      }
      i += width;
    }
  }
  const skyline = new DataTexture(bytes, SAMPLES, 1);
  skyline.name = "saigon-outlying-roofs";
  skyline.wrapS = RepeatWrapping;
  skyline.minFilter = skyline.magFilter = LinearFilter;
  skyline.needsUpdate = true;
  return {uSkyDistricts: {value: skyline}, uDistrictFrame: {value: frame}};
}

export const districtHorizonShader = /* glsl */ `
  uniform vec4 uDistrictFrame;
  uniform sampler2D uSkyDistricts;
  // Ray / cylinder exit distances give independent parallax for the two
  // profiles. Reflected cameras see exactly the same buildings.
  vec3 districtHorizon(vec3 col, vec3 ray, float footprint, float humidity, float sunsetSide) {
    if (ray.y > .13 || ray.y < -.38) return col;
    vec2 origin = cameraPosition.xz - uDistrictFrame.xy;
    vec2 axis = normalize(ray.xz);
    float s = dot(origin, axis);
    vec2 radius = uDistrictFrame.zw;
    vec2 depth = sqrt(max(radius * radius + s*s - dot(origin,origin),vec2(1.))) - s;
    vec2 angle = origin + depth.x * axis;
    vec4 nearBlock = texture2D(uSkyDistricts,vec2(atan(angle.y,angle.x)/6.2831853,.5));
    angle = origin + depth.y * axis;
    vec4 farBlock = texture2D(uSkyDistricts,vec2(atan(angle.y,angle.x)/6.2831853,.5));
    vec2 height = vec2(nearBlock.r,farBlock.g)*255.;
    vec2 view = cameraPosition.y + depth * (ray.y / length(ray.xz));
    vec2 edge = .54 + depth * (1.6 * footprint);
    vec2 mask = smoothstep(-edge,edge,height - view) * smoothstep(vec2(-90.),vec2(-3.),view);
    vec2 access = exp(-depth * (.00054 + .00041*humidity + .0027*uRain));
    vec3 haze = mix(vec3(.355,.405,.455),vec3(.053,.058,.076),uNight);
    haze += vec3(.061,.028,.008)*sunsetSide;
    vec3 farTint = haze*(.89 + .36*farBlock.a);
    vec3 nearTint = haze*(.68 + .40*nearBlock.b);
    col = mix(col,farTint,mask.y*access.y);
    return mix(col,nearTint,mask.x*access.x);
  }
`;
