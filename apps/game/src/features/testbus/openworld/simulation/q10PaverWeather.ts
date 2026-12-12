import type { Material } from "three";

type Wetness = { value: number };

/**
 * The survey and city meshes both carry Q10 UVs in metres × 0.66. Never
 * fract() before computing wear: the 4 × 4 fan atlas repeats every 1.52 m,
 * but the cement, fading and retained water should not repeat with it.
 * Also used on the masked native paving at Alex's alley.
 */
export function installQ10PaverWeather(material: Material, wetness: Wetness, overlay = false) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + (overlay ? "|q10-overlay-v1" : "|q10-pavers-v1");
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.uPaverWet = wetness;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `
        #include <common>
        uniform float uPaverWet;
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
        #ifdef USE_MAP
        ${overlay ? "if (alexWalk)" : ""}
        {
          vec2 paver = ${overlay ? "vec2(vAlexWalkPos.x,-vAlexWalkPos.z)*0.66" : "vMapUv"};
          // Fade discrete tile-to-tile variation at a distance instead of aliasing.
          float detail = 1.0 - smoothstep(6.0, 21.0, vViewPosition.z);
          float lot = mix(.5, paverHash(floor(paver * 4.0)), detail);
          float wear = paverWear(paver * mat2(.73,-.42,.42,.73));
          float cement = smoothstep(.58, .97, wear * .76 + lot * .24);
          vec3 pigment = mix(vec3(.69,.36,.34),vec3(.73,.51,.45),cement);
          float retention = smoothstep(.24, .79, wear * .88 + (1.0 - lot) * .12);
          float damp = smoothstep(.05, .84, uPaverWet);
          float film = smoothstep(.54, 1.0, uPaverWet) * retention;
          diffuseColor.rgb *= pigment * (.79 + .16 * lot + .18 * wear)
                             * (1.0 - damp * .32 - film * .17);
          pavementRoughness = .94 - .07 * lot - .24 * damp - .34 * film;
        }
        #endif
        #include <color_fragment>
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
