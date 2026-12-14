import { Vector3 } from "three";

/** Unit downwind direction in XZ and strength. Written by the existing atmosphere step,
 * including during dry weather. Only the renderer consumes this uniform. */
export const windField = { value: new Vector3(.8, .6, .22) };

/** Coherent gusts moving along a street, with smaller crosswind turbulence.
 * The phase is spatially anchored so nearby instances respond as one crown. */
export const windVertex = /* glsl */ `
  uniform vec3 uStreetWind;
  uniform sampler2D uWindShelter;
  uniform vec3 uWindArea;
  vec2 streetGust(vec3 point, float t, float flutter) {
    vec2 anchor = point.xz;
    vec2 forward = uStreetWind.xy;
    vec2 porosity = vec2(1.);
    if (uWindArea.z > 0. && point.y < 13.) {
      vec2 uv = (anchor - uWindArea.xy) * uWindArea.z;
      float edge = max(abs(uv.x-.5),abs(uv.y-.5)) / uWindArea.z;
      if (edge < 39.) {
        vec4 cover = texture2D(uWindShelter,uv);
        vec2 lee = vec2(forward.x < 0. ? cover.g : cover.r, forward.y < 0. ? cover.a : cover.b);
        porosity -= lee * (1. - smoothstep(25.,39.,edge)) * (1. - smoothstep(2.,13.,point.y));
      }
    }
    vec2 across = vec2(-forward.y, forward.x);
    float crest = sin(dot(anchor, forward) * .24 - t * 1.26);
    float pulse = sin(dot(anchor, vec2(.42, -.29)) + t * 2.37);
    float eddy = sin(dot(anchor, vec2(2.13, 1.91)) - t * 5.82);
    return porosity * (forward * (.47 + .31 * crest + .14 * pulse + .14 * flutter)
         + across * (.14 * eddy + .1 * flutter + .07 * pulse));
  }
`;

/** Convert horizontal gusts to card space before Three applies the instance's
 * rotation. Keeping the blade root pinned avoids floating at the stem. */
export function botanicalWind(amplitude: number, time: string, strength: string) {
  return /* glsl */ `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 branch = (modelMatrix * instanceMatrix[3]).xyz;
      vec2 anchor = branch.xz;
      float tip = uv.y * uv.y;
      float flutter = sin(${time} * 8.1 + dot(anchor, vec2(2.1, 4.2)) + position.x * 4.6);
      vec2 gust = streetGust(branch, ${time} - .28 * tip, flutter * tip);
      float force = mix(${strength}, .22 + 1.55 * uStreetWind.z, .72);
      vec3 flex = vec3(gust.x, flutter * tip * .135, gust.y) * (force * tip * ${amplitude.toFixed(3)});
      mat3 basis = mat3(instanceMatrix);
      vec3 scales = vec3(length(basis[0]),length(basis[1]),length(basis[2]));
      transformed += (flex * basis) / max(scales,vec3(.001));
    #endif
  `;
}
