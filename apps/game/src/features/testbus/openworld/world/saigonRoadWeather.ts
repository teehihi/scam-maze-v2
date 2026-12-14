import { MathUtils, type MeshStandardMaterial, type ShaderMaterial } from "three";
import { roadAggregateFor } from "./roadAggregate";
import { groundShelterGLSL, groundShelterUniforms } from "./groundShelter";
import { roadReliefGLSL, roadRippleGLSL } from "./roadDrainage";

type Uniform = { value: number };
type RoadWeatherUniforms = {
  uWetness: Uniform; uNight: Uniform; uTime: Uniform; uRain: Uniform;
  uFilm?: Uniform; uStandingWater?: Uniform;
};
type DryRoadFinish = "survey" | "city";
type RoadWeatherOptions = {
  dryFinish?: DryRoadFinish;
  animateRain?: boolean;
};

const dryRoad = {
  survey: { roughness: 0.89, metalness: 0.02 },
  city: { roughness: 0.84, metalness: 0.06 },
} as const;

/** Preserve the wet preview response for consumers without custom shaders.
 * In WebGL, the per-fragment BRDF below uses dielectric water and asphalt. */
export function setSaigonRoadWetness(mat: MeshStandardMaterial, wetness: number, dryFinish: DryRoadFinish = "city") {
  const wet = Number.isFinite(wetness) ? MathUtils.clamp(wetness, 0, 1) : 0;
  const dry = dryRoad[dryFinish];
  mat.roughness = MathUtils.lerp(dry.roughness, 0.32, wet);
  mat.metalness = MathUtils.lerp(dry.metalness, 0.38, wet);
}

export function installSaigonRoadWeather(
  mat: MeshStandardMaterial,
  uniforms: RoadWeatherUniforms,
  { dryFinish = "city", animateRain = true }: RoadWeatherOptions = {},
) {
  let mineralMap: ReturnType<typeof roadAggregateFor> | undefined;
  mat.customProgramCacheKey = () => `saigon-road-weather-v4-${dryFinish}-${animateRain ? "ripples" : "static"}`;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, groundShelterUniforms, {
      uRoadAggregate: { value: mineralMap ??= roadAggregateFor(mat) },
      uRoadWet: uniforms.uWetness, uRoadNight: uniforms.uNight,
      uRoadTime: uniforms.uTime, uRoadRain: uniforms.uRain,
      uRoadFilm: uniforms.uFilm ?? uniforms.uWetness,
      uRoadStanding: uniforms.uStandingWater ?? uniforms.uWetness,
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRoadWorld;\nvarying float vRoadSlope;")
      .replace("#include <worldpos_vertex>", `
        #include <worldpos_vertex>
        #ifdef USE_INSTANCING
          vRoadWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif
        vRoadSlope = inverseTransformDirection(transformedNormal, viewMatrix).y;
      `);

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `
        #include <common>
        #define SAIGON_ROAD_FINISH
        uniform sampler2D uRoadAggregate;
        uniform float uRoadWet, uRoadNight, uRoadTime, uRoadRain, uRoadFilm, uRoadStanding;
        varying vec3 vRoadWorld;
        varying float vRoadSlope;
        ${groundShelterGLSL}
        ${roadReliefGLSL}
        ${animateRain ? roadRippleGLSL : ""}
      `)
      .replace("#include <map_fragment>", `
        #include <map_fragment>
        float roadPuddle = 0.0;
        vec2 roadXZ = vRoadWorld.xz;
        float roadMacro = roadNoise(roadXZ * .18);
        float roadDetail = roadNoise(roadXZ * 1.53);
        float grainWeight = 1.0 - smoothstep(6.0, 23.0, vViewPosition.z);
        float fineGrain = 0.5;
        if (grainWeight > 0.0) fineGrain = roadNoise(roadXZ * 14.0);

        // Rotate the grain independently from the longitudinal tyre scan.
        // Gradients stay continuous even at the edge of the near detail band.
        mat2 turn = mat2(.848,.530,-.530,.848);
        vec2 stoneUV = turn * roadXZ / 1.024;
        vec2 stoneDx = dFdx(stoneUV), stoneDy = dFdy(stoneUV);
        float chip = 0.;
        vec2 stoneSlope = vec2(0.);
        if (grainWeight > 0.0) {
          vec3 mineral = textureGrad(uRoadAggregate,stoneUV,stoneDx,stoneDy).rgb;
          chip = (mineral.r - .51) * grainWeight * (1.05 - .35*roadDetail);
          stoneSlope = transpose(turn) * (mineral.gb - .5) * grainWeight;
        }
        // Old aggregate bleaches towards warm grey. Darker binder survives
        // in irregular repair patches. Keep the tyre traces from the scan.
        float binder = smoothstep(.62, .71, roadMacro * .69 + roadDetail * .24 + fineGrain * .07);
        float grit = (fineGrain - .5) * grainWeight;
        vec3 dust = mix(vec3(1.07,1.025,.95), vec3(.78,.80,.83), binder);
        diffuseColor.rgb *= dust * (.98 + (roadDetail - .5) * .21 + grit * .22 + chip * .90);

        float roadDamp = 0.0, roadFilm = 0.0;
        if (uRoadWet > .0) {
          float exposure = groundExposure(vRoadWorld);
          roadDamp = smoothstep(.0, .84, uRoadWet * exposure * (1.24 - .52 * roadMacro));
          roadFilm = min(uRoadWet, uRoadFilm) * exposure;
          if (roadFilm > .0 && uRoadStanding > .0) {
            float basin = roadBasin(roadXZ, roadDetail);
            roadPuddle = smoothstep(.91, 1.17, basin + min(uRoadStanding, roadFilm) * .46)
                       * smoothstep(.0, .12, roadFilm) * smoothstep(.9975, .9999, vRoadSlope);
          }
          diffuseColor.rgb *= 1.0 - .27 * roadDamp - .07 * roadFilm - .10 * roadPuddle;
        }
      `)
      .replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        // Restore the scan's green channel after the preview material's
        // global roughness multiplier, including under dry awnings.
        float dryGrain = roughnessFactor / max(.01,roughness);
        float dryRoughness = clamp(${dryRoad[dryFinish].roughness} * dryGrain + grit * .14 - .09 * binder, .53, .98);
        float roadWetRoughness = mix(dryRoughness - roadDamp * .09, .32 + grit * .13, roadFilm) + chip * .095;
        roughnessFactor = mix(roadWetRoughness, .085 + .06 * uRoadRain, roadPuddle);
      `)
      .replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        metalnessFactor = 0.0;
      `)
      .replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        #ifdef USE_NORMALMAP
          normal = normalize(mix(normal, nonPerturbedNormal, roadPuddle * .90 + roadFilm * .08));
        #endif
        vec2 aggregate = stoneSlope * (1.-.64*roadFilm) * (1.-roadPuddle) * .63;
        normal = normalize(normal + mat3(viewMatrix) * vec3(aggregate.x,0.,aggregate.y));
        ${animateRain ? `
        if (uRoadRain > 0.02 && roadPuddle > 0.08 && vRoadSlope > 0.7) {
          vec3 eyeOffset = cameraPosition - vRoadWorld;
          float eyeDistSq = dot(eyeOffset, eyeOffset);
          if (eyeDistSq < 1024.0) {
            vec2 rippleSlope = rainSlope(roadXZ, uRoadTime, eyeDistSq) * uRoadRain * roadPuddle * .16;
            normal = normalize(normal + mat3(viewMatrix) * vec3(rippleSlope.x, 0.0, rippleSlope.y));
          }
        }` : ""}
      `);
  };
}

/** Reuse the existing strided, single-owner planar pass. Reflect only the
 * shared low spots. Fade the target borders and nearly vertical views. */
export function installRoadMirrorShader(mat: ShaderMaterial) {
  Object.assign(mat.uniforms, groundShelterUniforms, {
    uRoadStanding: {value: 0}, uRain: {value: 0}, uRainAmp: {value: 0},
  });
  mat.vertexShader = mat.vertexShader
    .replace("varying vec4 vUv;", "varying vec4 vUv; varying vec3 vMirrorWorld; varying vec2 vMirrorEdge;")
    .replace("vUv = textureMatrix", `
      vMirrorWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      vMirrorEdge = uv;
      vUv = textureMatrix`);
  mat.fragmentShader = /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uRoadStanding, uRain, uRainAmp;
    varying vec4 vUv;
    varying vec3 vMirrorWorld;
    varying vec2 vMirrorEdge;
    #include <common>
    #include <logdepthbuf_pars_fragment>
    ${groundShelterGLSL}
    ${roadReliefGLSL}
    ${roadRippleGLSL}
    void main() {
      #include <logdepthbuf_fragment>
      vec3 eye = cameraPosition - vMirrorWorld;
      float distanceSq = dot(eye, eye);
      vec2 p = vMirrorWorld.xz;
      float basin = roadBasin(p, roadNoise(p * 1.53));
      float pool = smoothstep(.91, 1.17, basin + uRoadStanding * .46);
      float coverage = pool * smoothstep(.08,.30,uRoadStanding) * groundExposure(vMirrorWorld);
      if (coverage <= .001 || vUv.w <= .0) discard;
      vec2 slope = uRainAmp > .02 ? rainSlope(p, uRain, distanceSq) * uRainAmp : vec2(.0);
      vec2 uvRoad = vUv.xy / vUv.w + slope * vec2(.007,.012);
      vec2 border = min(min(uvRoad,1.0-uvRoad), min(vMirrorEdge,1.0-vMirrorEdge));
      float edge = smoothstep(.0,.027,min(border.x,border.y));
      float fresnel = .0204 + .9796 * pow(1.0 - clamp(normalize(eye).y,0.0,1.0), 5.0);
      vec3 reflection = texture2D(tDiffuse, uvRoad).rgb;
      gl_FragColor = vec4(reflection, coverage * edge * min(.84, fresnel * 1.35));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
}

/** Abraded thermoplastic paint follows the aggregate below it. Use the same
 * world scale on long stop bars, instanced city zebras and native decals.
 * Filter tiny losses before they turn into sparkling pixels down the street. */
export function installRoadPaint(material: MeshStandardMaterial, uniforms: RoadWeatherUniforms) {
  material.userData.saigonGround = true;
  material.customProgramCacheKey = () => "saigon-markings-v1";
  material.onBeforeCompile = shader => {
    shader.uniforms.uPaintFilm = uniforms.uFilm ?? uniforms.uWetness;
    Object.assign(shader.uniforms, groundShelterUniforms);
    shader.vertexShader = "varying vec3 vMark; varying vec2 vMarkUV;\n" + shader.vertexShader.replace(
      "#include <project_vertex>", `
        #include <project_vertex>
        vec4 marking = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          marking = instanceMatrix * marking;
        #endif
        vMark = (modelMatrix * marking).xyz;
        vMarkUV = uv;
      `);
    shader.fragmentShader = /* glsl */ `
      uniform float uPaintFilm;
      varying vec3 vMark;
      varying vec2 vMarkUV;
      ${groundShelterGLSL}
      ${roadReliefGLSL}
    ` + shader.fragmentShader.replace("#include <map_fragment>", /* glsl */ `
      #include <map_fragment>
      vec2 markEdge = abs(vMarkUV - .5);
      float wornLip = smoothstep(.42, .5, max(markEdge.x, markEdge.y));
      float footprint = max(length(dFdx(vMark.xz)), length(dFdy(vMark.xz)));
      float flecks = 1. - smoothstep(.009, .055, footprint);
      float rubbed = roadNoise(vMark.xz * 2.37);
      float chip = roadNoise(vMark.xz * 53.);
      float loss = smoothstep(.69, .92, .71*chip + .29*rubbed + .12*wornLip);
      loss = mix(.045, loss, flecks);
      float paintFilm = uPaintFilm > 0. ? uPaintFilm * groundExposure(vMark) : 0.;
      diffuseColor.rgb *= (.82 + .12*rubbed - .12*wornLip) * (1.-.14*paintFilm);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.096,.091,.085) * (1.-.41*paintFilm), loss);
    `).replace("#include <roughnessmap_fragment>", /* glsl */ `
      #include <roughnessmap_fragment>
      roughnessFactor = mix(.74 + .13 * loss, .28 + .12 * loss, paintFilm);
    `);
  };
}
