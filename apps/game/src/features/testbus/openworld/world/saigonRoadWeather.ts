import { MathUtils, type MeshStandardMaterial } from "three";

type Uniform = { value: number };
type RoadWeatherUniforms = { uWetness: Uniform; uNight: Uniform; uTime: Uniform; uRain: Uniform };
type DryRoadFinish = "survey" | "city";
type RoadWeatherOptions = {
  dryFinish?: DryRoadFinish;
  animateRain?: boolean;
};

const dryRoad = {
  survey: { roughness: 0.89, metalness: 0.02 },
  city: { roughness: 0.84, metalness: 0.06 },
} as const;

/** Match the saturated survey road without changing either road system's dry texture/tint. */
export function setSaigonRoadWetness(mat: MeshStandardMaterial, wetness: number, dryFinish: DryRoadFinish = "city") {
  const wet = Number.isFinite(wetness) ? MathUtils.clamp(wetness, 0, 1) : 0;
  const dry = dryRoad[dryFinish];
  mat.roughness = MathUtils.lerp(dry.roughness, 0.32, wet);
  mat.metalness = MathUtils.lerp(dry.metalness, 0.38, wet);
}

/** One main-pass material treatment, not a second view of the scene. Stationary world-space
 * pools continue across mesh/UV seams; close rain ripples perturb the lit surface itself. */
export function installSaigonRoadWeather(
  mat: MeshStandardMaterial,
  uniforms: RoadWeatherUniforms,
  { dryFinish = "city", animateRain = true }: RoadWeatherOptions = {},
) {
  mat.customProgramCacheKey = () => `saigon-road-weather-v1-${dryFinish}-${animateRain ? "ripples" : "static"}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRoadWet = uniforms.uWetness;
    shader.uniforms.uRoadNight = uniforms.uNight;
    shader.uniforms.uRoadTime = uniforms.uTime;
    shader.uniforms.uRoadRain = uniforms.uRain;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRoadWorld;\nvarying float vRoadSlope;")
      .replace("#include <worldpos_vertex>", `
        #include <worldpos_vertex>
        vRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vRoadSlope = normalize(mat3(modelMatrix) * objectNormal).y;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `
        #include <common>
        uniform float uRoadWet, uRoadNight, uRoadTime, uRoadRain;
        varying vec3 vRoadWorld;
        varying float vRoadSlope;
        float roadHash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float roadNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), u.x),
                     mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float roadFbm(vec2 p) {
          return 0.55 * roadNoise(p)
               + 0.30 * roadNoise(p * 2.13 + vec2(17.1, 31.7))
               + 0.15 * roadNoise(p * 4.41 - vec2(9.4, 23.2));
        }
      `)
      .replace("#include <map_fragment>", `
        #include <map_fragment>
        float roadPuddle = 0.0;
        float roadMacro = 0.5;
        ${dryFinish === "survey" ? "if (uRoadWet > 0.02) {" : ""}
          roadMacro = roadFbm(vRoadWorld.xz * 0.16);
          float roadDetail = roadNoise(vRoadWorld.xz * 0.95);
          roadPuddle = smoothstep(0.42, 0.76, roadMacro * 0.78 + roadDetail * 0.22)
                     * smoothstep(0.08, 0.85, uRoadWet);
        ${dryFinish === "survey" ? "}" : `
          // Retain the established dry texture breakup on boulevards and generated roads.
          float fineGrain = roadNoise(vRoadWorld.xz * 14.0) * 0.6 + roadNoise(vRoadWorld.xz * 31.0) * 0.4;
          float trackX = pow(abs(sin(vRoadWorld.z * 0.88)), 2.2);
          float trackZ = pow(abs(sin(vRoadWorld.x * 0.88)), 2.2);
          float tarCrack = 1.0 - smoothstep(0.955, 0.992, 1.0 - abs(roadNoise(vRoadWorld.xz * 1.4) - 0.5) * 2.0) * 0.32;
          diffuseColor.rgb *= (1.06 + (roadMacro - 0.5) * 0.24 + (fineGrain - 0.5) * 0.14)
                             * mix(0.84, 1.04, 0.5 * (trackX + trackZ)) * tarCrack;
        `}
        diffuseColor.rgb *= mix(1.0, 0.56, uRoadWet * 0.50 + roadPuddle * 0.42);
      `)
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // Non-pool asphalt remains diffuse; mask the polished response to standing water.
        float roadWetRoughness = mix(0.40, 0.09, roadPuddle);
        roughnessFactor = mix(roughnessFactor, roadWetRoughness, uRoadWet);
      `)
      .replace("#include <lights_fragment_end>", `
        #include <lights_fragment_end>
        if (uRoadWet > 0.22 && uRoadNight > 0.15 && vRoadSlope > 0.7) {
          vec3 viewV = normalize(cameraPosition - vRoadWorld);
          float grazing = pow(1.0 - clamp(viewV.y, 0.0, 1.0), 3.6);
          vec2 projected = vRoadWorld.xz - viewV.xz * (2.2 / max(viewV.y, 0.15));
          float glint1 = pow(roadNoise(vec2(projected.x * 0.55, projected.y * 0.16)), 5.0);
          float glint2 = pow(roadNoise(vec2(projected.x * 0.16, projected.y * 0.55)), 5.0);
          vec3 tint = mix(vec3(1.0, 0.78, 0.46), vec3(0.76, 0.86, 1.0),
                          smoothstep(0.62, 0.88, roadMacro));
          reflectedLight.indirectSpecular += tint * (glint1 + glint2) * grazing
                                            * (0.10 * uRoadWet + roadPuddle * 0.58) * uRoadNight * 0.34;
        }
      `);

    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      #ifdef USE_NORMALMAP
      if (roadPuddle > 0.0) normal = normalize(mix(normal, nonPerturbedNormal, roadPuddle * 0.62));
      #endif
      /* ROAD_RIPPLE_NORMAL */
    `);

    if (animateRain) shader.fragmentShader = shader.fragmentShader.replace("/* ROAD_RIPPLE_NORMAL */", `
      // One deterministic impact per cell, no multi-cell loop or additional texture reads.
      // Fade before the ring reaches its cell boundary, and fade before it becomes subpixel.
      if (uRoadRain > 0.02 && roadPuddle > 0.08 && vRoadSlope > 0.7) {
        vec3 eyeOffset = cameraPosition - vRoadWorld;
        float eyeDistSq = dot(eyeOffset, eyeOffset);
        if (eyeDistSq < 1024.0) {
          vec2 rippleGrid = vRoadWorld.xz * 1.65;
          vec2 rippleCell = floor(rippleGrid);
          float rippleSeed = roadHash(rippleCell);
          vec2 rippleCenter = vec2(0.5) + (vec2(rippleSeed, fract(rippleSeed * 23.61)) - 0.5) * 0.19;
          vec2 radial = fract(rippleGrid) - rippleCenter;
          float d = length(radial);
          float age = fract(uRoadTime * (1.15 + rippleSeed * 0.65) + rippleSeed);
          float phase = d - age * 0.37;
          float crest = cos(phase * 65.0) * (1.0 - smoothstep(0.012, 0.09, abs(phase)));
          float fade = (1.0 - smoothstep(324.0, 1024.0, eyeDistSq)) *
                       (1.0 - smoothstep(0.30, 0.40, d)) * (1.0 - age);
          vec2 rippleSlope = radial / max(d, 0.012) * crest * fade * uRoadRain * roadPuddle * 0.16;
          normal = normalize(normal + mat3(viewMatrix) * vec3(rippleSlope.x, 0.0, rippleSlope.y));
        }
      }
    `);
  };
}
