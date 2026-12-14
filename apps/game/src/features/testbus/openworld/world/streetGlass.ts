import type { MeshStandardMaterial } from "three";
import { groundShelterGLSL, groundShelterUniforms } from "./groundShelter";
import { SAIGON_SHADER_UNIFORMS } from "./pbrTextures";

/**
 * A single pane with an existing room or dark recess behind it. Use the
 * scene probe for reflection and normal alpha compositing for the view
 * through the pane. Both sides of a bus shelter can receive driving rain.
 */
export function streetGlass(material: MeshStandardMaterial) {
  material.metalness = 0;
  if (material.transparent) material.forceSinglePass = true;
  material.customProgramCacheKey = () => "saigon-architectural-glass-v1";
  material.onBeforeCompile = shader => {
    const weather = SAIGON_SHADER_UNIFORMS;
    Object.assign(shader.uniforms, groundShelterUniforms, {
      uPaneWater: weather.uFilm,
      uPaneWind: weather.uSurfaceWind,
      uPaneRain: weather.uRain,
      uPaneTime: weather.uTime,
    });
    const varying = "varying vec3 vPanePoint, vPaneNormal;\n";
    shader.vertexShader = varying + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 paneVertex = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        paneVertex = instanceMatrix * paneVertex;
      #endif
      vPanePoint = (modelMatrix * paneVertex).xyz;
      vPaneNormal = inverseTransformDirection(transformedNormal,viewMatrix);
    `);
    shader.fragmentShader = varying + /* glsl */ `
      ${groundShelterGLSL}
      uniform float uPaneWater, uPaneRain, uPaneTime;
      uniform vec2 uPaneWind;
      float paneHash(float x) {
        float h = fract(x * .1083);
        h *= h + 33.33;
        return fract(h * (h + h));
      }
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", /* glsl */ `
      #include <roughnessmap_fragment>
      float paneWet = 0.;
      vec2 beadSlope = vec2(0.);
      vec2 paneAxis = vec2(vPaneNormal.z, -vPaneNormal.x);
      float footprint = length(fwidth(vPanePoint));
      if (uPaneWater > .002 && abs(vPaneNormal.y) < .25 && footprint < .036) {
        vec3 outside = vPaneNormal * .45;
        float windward = dot(uPaneWind,vPaneNormal.xz);
        float frontWet = groundExposure(vPanePoint + outside) * (.23 + max(0.,-windward));
        float backWet = groundExposure(vPanePoint - outside) * (.23 + max(0.,windward));
        paneWet = uPaneWater * min(1.,max(frontWet,backWet)) * (1. - smoothstep(.010,.036,footprint));
        if (paneWet > .01) {
          // Narrow tracks in the plane of the glass. Phase and speed vary
          // by rivulet. Individual drops resolve only within a few metres.
          float x = dot(vPanePoint.xz,paneAxis) * 16.7;
          float seed = paneHash(floor(x));
          float phase = vPanePoint.y * 1.89 + seed * 9.3 + uPaneTime * (.08 + seed*.52);
          float sideways = dot(paneAxis,uPaneWind);
          float along = fract(phase) - .12;
          float dx = fract(x) - (.18 + .64 * paneHash(seed*171.))
                    + .045 * sin(vPanePoint.y*15.+seed*19.) + sideways * along*.08;
          vec2 head = vec2(dx, along*5.5);
          float drop = 1. - smoothstep(.025,.105,length(head));
          float trace = (1.-smoothstep(.012,.076,abs(dx))) * smoothstep(-.02,.02,along)
                      * (1. - smoothstep(.02,.81,along));
          float runoff = (.18 + .82*uPaneRain) * paneWet;
          beadSlope = runoff * (head * drop * 5. + vec2(dx,0.) * trace * 5.);
          roughnessFactor = mix(roughnessFactor,.07,paneWet*.47) + runoff*(.16*trace+.24*drop);
        }
      }
    `).replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      vec3 bead = vec3(beadSlope.x * paneAxis.x, beadSlope.y, beadSlope.x * paneAxis.y);
      normal = normalize(normal + faceDirection * (viewMatrix * vec4(bead,0.)).xyz);
    `).replace("#include <opaque_fragment>", `
      #ifndef OPAQUE
        // Alpha would otherwise attenuate the probe reflection twice.
        float grazing = 1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.);
        diffuseColor.a += (1. - diffuseColor.a) * (.06 * paneWet + .91 * pow(grazing,5.));
        outgoingLight += (reflectedLight.directSpecular + reflectedLight.indirectSpecular)
                       * (.68 * (1. - diffuseColor.a) / max(.12,diffuseColor.a));
      #endif
      #include <opaque_fragment>
    `);
  };
}
