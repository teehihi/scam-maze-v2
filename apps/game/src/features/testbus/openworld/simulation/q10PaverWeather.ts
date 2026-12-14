import type { Material } from "three";
import { groundShelterGLSL, groundShelterUniforms } from "../world/groundShelter";

type Wetness = { value: number };

/**
 * The survey and city meshes both carry Q10 UVs in metres × 0.66. Never
 * fract() before computing wear: the 4 × 4 fan atlas repeats every 1.52 m,
 * but the cement, fading and retained water should not repeat with it.
 * Also used on the masked native paving at Alex's alley.
 */
export function installQ10PaverWeather(material: Material, wetness: Wetness, overlay = false,
    water?: { uFilm: Wetness; uStandingWater: Wetness }) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (overlay ? "|q10-overlay-v2" : "|q10-pavers-v2") + (water ? "-covered" : "");
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.uPaverWet = wetness;
    shader.uniforms.uPaverStanding = water?.uStandingWater ?? wetness;
    shader.uniforms.uPaverFilm = water?.uFilm ?? wetness;
    if (water) Object.assign(shader.uniforms, groundShelterUniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `
        #include <common>
        #define SAIGON_Q10_PAVING
        uniform float uPaverWet;
        uniform float uPaverStanding, uPaverFilm;
        ${water ? groundShelterGLSL : ""}
        float paverHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }
        float paverWear(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(paverHash(i), paverHash(i + vec2(1.,0.)), f.x),
                     mix(paverHash(i + vec2(0.,1.)), paverHash(i + vec2(1.)), f.x), f.y);
        }
      `)
      // Tint before the local Thị Nghè mortar override at <color_fragment>.
      .replace("#include <color_fragment>", `
        float pavementRoughness = 0.94;
        vec2 bevelSlope = vec2(.0);
        float groutWater = .0;
        float paverSheen = 0.;
        #ifdef USE_MAP
        ${overlay ? "if (alexWalk)" : ""}
        {
          vec2 paver = ${overlay ? "vec2(vAlexWalkPos.x,-vAlexWalkPos.z)*0.66" : "vMapUv"};
          // Fade discrete tile-to-tile variation at a distance instead of aliasing.
          float detail = 1.0 - smoothstep(6.0, 21.0, vViewPosition.z);
          float lot = mix(.5, paverHash(floor(paver * 4.0)), detail);
          float wear = paverWear(paver * mat2(.73,-.42,.42,.73));
          // The 38 cm tiles have recessed cement joints and bevels. Resolve
          // the 5 mm edge only while the camera can still sample it cleanly.
          vec2 tile = fract(paver * 4.0) - .5;
          vec2 edge = .5 - abs(tile);
          float seam = min(edge.x,edge.y);
          vec2 footprint = fwidth(paver * 4.0);
          float pixel = max(.001, max(footprint.x, footprint.y));
          float chip = (lot - .5) * .007;
          float grout = (1.0 - smoothstep(.005, .016 + pixel, seam + chip))
                      * (1.0 - smoothstep(.023,.095,pixel));
          float bevel = (1.0 - smoothstep(.012,.034 + pixel,seam))
                      * (1.0 - smoothstep(.025,.085,pixel));
          bevelSlope = sign(tile) * (1.0 - smoothstep(vec2(.008),vec2(.034),edge)) * bevel;
          float cement = smoothstep(.58, .97, wear * .76 + lot * .24);
          vec3 pigment = mix(vec3(.78,.41,.35),vec3(.85,.63,.55),cement);
          pigment = mix(pigment, vec3(.52,.49,.45), grout);
          // A few millimetres of settlement across a 38 cm tile break up
          // long specular streaks. Suppress the slope on distant tiles.
          vec2 tilt = vec2(lot,paverHash(floor(paver*4.)+vec2(11.,28.))) - .5;
          bevelSlope += tilt * (.093*detail);
          float retention = smoothstep(.24, .79, wear * .88 + (1.0 - lot) * .12);
          float exposure = ${water ? "uPaverWet > 0.0 ? groundExposure(vec3(paver.x/.66,.16,-paver.y/.66)) : 1.0" : "1.0"};
          float damp = smoothstep(.015, .87, uPaverWet * exposure * (.93 + grout * .65 + retention * .23));
          float film = min(uPaverWet, uPaverFilm) * exposure;
          groutWater = smoothstep(.83, 1.24, retention * .52 + grout * .29 + uPaverStanding * .63) * film;
          diffuseColor.rgb *= pigment * (.82 + .20 * lot + .16 * wear)
                             * (1.0 - damp * .31 - film * .14 - groutWater * .11);
          pavementRoughness = .94 - .10 * lot - .18 * damp - .27 * film - .24 * groutWater;
          float glaze = mix(.83,.25,cement) * (.53 + .47*retention);
          paverSheen = film * mix(glaze*(1.-.63*grout),.94,groutWater);
        }
        #endif
        #include <color_fragment>
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        ${overlay ? "if (alexWalk)" : ""}
        {
          vec3 raisedNormal = normal + mat3(viewMatrix) * vec3(bevelSlope.x, 0., -bevelSlope.y) * .27;
          normal = normalize(mix(raisedNormal, nonPerturbedNormal, groutWater * .75));
        }
      `)
      .replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        // Cement is dielectric even in a downpour. Only low spots glint.
        ${overlay ? "if (alexWalk)" : ""}
        {
          metalnessFactor = 0.0;
          roughnessFactor = pavementRoughness;
        }
      `);
  };
}
