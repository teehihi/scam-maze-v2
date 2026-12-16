/**
 * Photorealistic Ho Chi Minh City PBR Material Library
 * Powered by REAL Saigon photographic PBR texture sets (Albedo + Normal + Roughness + Emissive)
 * from `public/images/drive-look/` and `public/images/survey/` — WITH proper async clone upload
 * hooks and subtle world-space tropical weathering (rising wall dampness, plaster variation, wet puddles).
 */
import * as T from "three";
import { initialWaterAir, WATER_IMPACTS } from "./waterWeather";
import { groundShelterGLSL, groundShelterUniforms } from "./groundShelter";
import { installSaigonRoadWeather, setSaigonRoadWetness } from "./saigonRoadWeather";

const loader = new T.TextureLoader();

interface CachedBaseTex {
  base: T.Texture;
  loaded: boolean;
  clones: T.Texture[];
}
const baseCache = new Map<string, CachedBaseTex>();
const texCache = new Map<string, T.Texture>();
const textureLoadedListeners: ((tex: T.Texture) => void)[] = [];

/** Subscribe to newly loaded photographic textures so OpenWorldEngine can gently pre-upload them to VRAM (1/frame). */
export function onPbrTextureLoaded(cb: (tex: T.Texture) => void): () => void {
  textureLoadedListeners.push(cb);
  for (const entry of baseCache.values()) {
    if (entry.loaded) {
      cb(entry.base);
      for (const c of entry.clones) cb(c);
    }
  }
  return () => {
    const idx = textureLoadedListeners.indexOf(cb);
    if (idx >= 0) textureLoadedListeners.splice(idx, 1);
  };
}

function loadPhotoTex(
  relPath: string,
  srgb: boolean,
  repeatX = 1,
  repeatY = 1,
  folder = "/assets/testbus/ow/images/",
): T.Texture {
  const srcUrl = folder + relPath;
  const key = `${srcUrl}|${srgb ? 1 : 0}|${repeatX}|${repeatY}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const baseKey = `${srcUrl}|${srgb ? 1 : 0}`;
  let entry = baseCache.get(baseKey);
  if (!entry) {
    const newEntry: CachedBaseTex = {
      base: null as unknown as T.Texture,
      loaded: false,
      clones: [],
    };
    const base = loader.load(srcUrl, (loadedTex) => {
      newEntry.loaded = true;
      loadedTex.needsUpdate = true;
      for (const cb of textureLoadedListeners) cb(loadedTex);
      // CRITICAL FIX: notify ALL cloned repeat-variant textures the instant the image finishes downloading!
      for (const c of newEntry.clones) {
        c.image = loadedTex.image;
        c.needsUpdate = true;
        for (const cb of textureLoadedListeners) cb(c);
      }
    });
    // `Texture.image` stays null until the async decode lands, so the texture cannot otherwise say
    // which file it is. Anything auditing materials (asset verification, the QA rasteriser) needs
    // this, and a texture that cannot name its own source is not auditable.
    base.userData.src = srcUrl;
    base.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    base.wrapS = T.RepeatWrapping;
    base.wrapT = T.RepeatWrapping;
    base.anisotropy = 8;
    newEntry.base = base;
    entry = newEntry;
    baseCache.set(baseKey, entry);
  }

  if (repeatX === 1 && repeatY === 1) {
    texCache.set(key, entry.base);
    return entry.base;
  }

  const tex = entry.base.clone();
  tex.userData.src = entry.base.userData.src;
  tex.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (entry.loaded) {
    tex.image = entry.base.image;
    tex.needsUpdate = true;
  }
  entry.clones.push(tex);
  texCache.set(key, tex);
  return tex;
}

export const SAIGON_SHADER_UNIFORMS = {
  uSurfaceWind: { value: new T.Vector2() },
  uWetness: { value: 0.86 },
  uStandingWater: { value: 0 },
  uFilm: { value: 0 },
  uNight: { value: 0.95 },
  uTime: { value: 0.0 },
  uRain: { value: 0.36 },
};

/** Photographic wall and slab surfaces, with metre-scale variation. */
export function injectTropicalWeathering(
  mat: T.MeshStandardMaterial,
  mode: "wall" | "floor",
  strength = 1.0,
  worldTile?: number,
) {
  mat.customProgramCacheKey = () => `saigon-weather-v3-${mode}-${strength}-${worldTile ?? "uv"}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSaigonWet = SAIGON_SHADER_UNIFORMS.uWetness;
    Object.assign(shader.uniforms, groundShelterUniforms);
    shader.uniforms.uSaigonFilm = SAIGON_SHADER_UNIFORMS.uFilm;
    if (mode === "floor") shader.uniforms.uSaigonStanding = SAIGON_SHADER_UNIFORMS.uStandingWater;
    else shader.uniforms.uSurfaceWind = SAIGON_SHADER_UNIFORMS.uSurfaceWind;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSaigonWorld;\nvarying vec3 vSaigonNorm;")
      .replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vec4 surfacePoint = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           surfacePoint = instanceMatrix * surfacePoint;
         #endif
         vSaigonWorld = (modelMatrix * surfacePoint).xyz;
         vSaigonNorm = inverseTransformDirection(transformedNormal, viewMatrix);
         ${worldTile ? projectFacadeUV(worldTile) : ""}`,
      );

    const noiseLib = /* glsl */ `
      ${groundShelterGLSL}
      uniform float uSaigonWet, uSaigonFilm;
      ${mode === "floor" ? "uniform float uSaigonStanding;" : "uniform vec2 uSurfaceWind;"}
      varying vec3 vSaigonWorld;
      varying vec3 vSaigonNorm;
      float sHash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float sNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
          mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float sFbm(vec2 p) {
        float v = 0.0;
        v += 0.55 * sNoise(p);
        v += 0.30 * sNoise(p * 2.13 + vec2(17.1, 31.7));
        v += 0.15 * sNoise(p * 4.41 - vec2(9.4, 23.2));
        return v;
      }
    `;

    const fragPatch =
      mode === "wall"
        ? /* glsl */ `
          vec2 wpWall = vec2(vSaigonWorld.x + vSaigonWorld.z, vSaigonWorld.y);
          float macroN = sFbm(wpWall * 0.22);
          float microN = sNoise(wpWall * 1.45);
          float macroVar = 1.0 + ((macroN - 0.5) * 0.24 + (microN - 0.5) * 0.08) * ${strength.toFixed(2)};
          // Capillary stains rise from the ground, never from a UV seam.
          float dampHeight = .42 + .65 * macroN + .23 * microN;
          float baseDamp = 1.0 - smoothstep(.13, dampHeight, vSaigonWorld.y);
          float dripMask = smoothstep(0.54, 0.86, sNoise(vec2((vSaigonWorld.x + vSaigonWorld.z) * 1.35, vSaigonWorld.y * 0.16)));
          float wallVert = 1.0 - abs(vSaigonNorm.y);
          float grime = clamp((baseDamp * (0.38 + uSaigonWet * 0.22) + dripMask * 0.14) * wallVert, 0.0, 0.52) * ${strength.toFixed(2)};
          // Test outside the wall so its roof matters only at an overhang.
          float wallWater = 0.;
          if (uSaigonFilm > .001 && wallVert > .1) {
            float openWall = groundExposure(vSaigonWorld + vSaigonNorm * .23);
            float spray = max(0., -dot(vSaigonNorm.xz, uSurfaceWind));
            wallWater = uSaigonFilm * openWall * wallVert *
              min(1., .18 + .62 * spray + .19 * dripMask + .22 * baseDamp);
          }
          diffuseColor.rgb *= macroVar * mix(vec3(1.0), vec3(0.42, 0.44, 0.39), grime)
                            * (1. - .24 * wallWater);
        `
        : /* glsl */ `
          float slabMacro = sNoise(vSaigonWorld.xz * .34);
          float slabFine = sNoise(vSaigonWorld.xz * 2.7);
          float slabFacing = smoothstep(.72,.99,vSaigonNorm.y);
          float exposed = uSaigonWet > 0.0 ? slabFacing * groundExposure(vSaigonWorld) : .0;
          float moisture = uSaigonWet * exposed * ${strength.toFixed(2)};
          float film = uSaigonFilm * exposed;
          // Low joints fill before the aggregate itself is submerged.
          float joint = 1.0 - smoothstep(.045, .19, dot(diffuseColor.rgb, vec3(.2126,.7152,.0722)));
          float pool = smoothstep(.86, 1.14, slabMacro * .50 + slabFine * .22 + joint * .11
                                    + uSaigonStanding * .39) * exposed;
          diffuseColor.rgb *= (1.0 + (slabMacro - .5) * .24 + (slabFine - .5) * .11)
                            * (1.0 - .26 * moisture - .10 * film - .12 * pool);
        `;

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${noiseLib}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${fragPatch}`);

    if (mode === "wall") {
      shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, min(.32, roughnessFactor), wallWater);`);
    } else {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <metalnessmap_fragment>", `
          #include <metalnessmap_fragment>
          float stone = roughnessFactor;
          #ifdef USE_ROUGHNESSMAP
            stone = .84 * clamp(roughnessFactor / max(.01, roughness), .42, 1.0);
          #endif
          roughnessFactor = mix(max(.18, stone - moisture * .12), .29 + .08 * joint, film);
          roughnessFactor = mix(roughnessFactor, .10, pool);
          metalnessFactor = 0.0;
        `)
        .replace("#include <normal_fragment_maps>", `
          #include <normal_fragment_maps>
          normal = normalize(mix(normal, nonPerturbedNormal, pool * .84));
        `);
    }
  };
}

/** The old photograph includes a damp plinth. Repeating it on every face
 * also repeated that plinth across windows and upper floors. Use the neutral
 * plaster scan and let the metre-scale weathering mask place the stains. */
export function createWeatheredStuccoPBR(baseHex: string): T.MeshStandardMaterial {
  const plaster = createWorldFacadePBR("painted_plaster_wall", baseHex, 2.85, .68, .92);
  plaster.color.multiplyScalar(1.20);
  return plaster;
}

/**
 * District 1 facade material from a Poly Haven CC0 scan (see public/assets/testbus/ow/images/q1/LICENSE.txt).
 * UVs are projected from world space, so one tile always covers `tileMeters` of wall no matter how large the
 * box is. The box meshes in this scene use 0-1 UVs per face, which stretched textures across whole towers.
 */
export function createWorldFacadePBR(
  id: string,
  tintHex = "#ffffff",
  tileMeters = 3.4,
  normalStrength = 1.0,
  roughness = 0.9,
  receiver: "wall" | "floor" = "wall",
): T.MeshStandardMaterial {
  const map = loadPhotoTex(`q1/${id}-map.webp`, true);
  const normalMap = loadPhotoTex(`q1/${id}-normal.webp`, false);
  const roughnessMap = loadPhotoTex(`q1/${id}-rough.webp`, false);
  const mat = new T.MeshStandardMaterial({
    color: new T.Color(tintHex),
    map,
    normalMap,
    normalScale: new T.Vector2(normalStrength, normalStrength),
    roughnessMap,
    roughness,
    metalness: 0.02,
  });
  injectTropicalWeathering(mat, receiver, .9, tileMeters);
  return mat;
}

/** Project after the instance and model transforms so merged trim,
 * stair risers and instanced facades all use the same metre scale. */
function projectFacadeUV(tileMeters: number) {
  return /* glsl */ `
    vec3 fn = abs(vSaigonNorm);
    vec2 fuv = fn.y > .7 ? vSaigonWorld.xz :
      (fn.x > fn.z ? vSaigonWorld.zy : vSaigonWorld.xy);
    fuv /= ${tileMeters.toFixed(3)};
    #ifdef USE_MAP
      vMapUv = fuv;
    #endif
    #ifdef USE_BUMPMAP
      vBumpMapUv = fuv;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv = fuv;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = fuv;
    #endif`;
}

/** Real Vietnamese weathered brick wall with matched photographic normal & roughness maps */
export function createVietnameseBrickPBR(
  tintHex = "#d6c2b4",
  repeatX = 2,
  repeatY = 2,
): T.MeshStandardMaterial {
  const map = loadPhotoTex("drive-look/brick-map.webp", true, repeatX, repeatY);
  const normalMap = loadPhotoTex("drive-look/brick-normal.webp", false, repeatX, repeatY);
  const roughnessMap = loadPhotoTex("drive-look/brick-rough.webp", false, repeatX, repeatY);
  const mat = new T.MeshStandardMaterial({
    color: new T.Color(tintHex),
    map,
    normalMap,
    normalScale: new T.Vector2(1.1, 1.1),
    roughnessMap,
    roughness: 0.92,
    metalness: 0.03,
  });
  injectTropicalWeathering(mat, "wall", 0.85);
  return mat;
}

/** Real Saigon ceramic/concrete paving slabs (courtyard, balcony, sidewalks) with realistic wet-puddle breakup */
export function createCeramicTilePBR(
  tileHex: string,
  _groutHex = "#625c52",
  _tilesPerSide = 6,
  repeatX = 4,
  repeatY = 4,
): T.MeshStandardMaterial {
  const map = loadPhotoTex("drive-look/slab-map.webp", true, repeatX, repeatY);
  const normalMap = loadPhotoTex("drive-look/slab-normal.webp", false, repeatX, repeatY);
  const roughnessMap = loadPhotoTex("drive-look/slab-rough.webp", false, repeatX, repeatY);
  const mat = new T.MeshStandardMaterial({
    color: new T.Color(tileHex),
    map,
    normalMap,
    normalScale: new T.Vector2(0.85, 0.85),
    roughnessMap,
    roughness: 0.82,
    metalness: 0.03,
  });
  injectTropicalWeathering(mat, "floor", 0.9);
  return mat;
}

/** Real Saigon rusted corrugated metal roofing with photographic rib normals */
export function createCorrugatedTinPBR(
  tintHex = "#92a4b2",
  rustHex = "#6b442b",
  repeatX = 4,
  repeatY = 3,
): T.MeshStandardMaterial {
  const map = loadPhotoTex("drive-look/tin-map.webp", true, repeatX, repeatY);
  const normalMap = loadPhotoTex("drive-look/tin-normal.webp", false, repeatX, repeatY);
  const material = new T.MeshStandardMaterial({
    color: new T.Color(tintHex),
    map,
    normalMap,
    normalScale: new T.Vector2(.88, .88),
    roughness: .56,
    metalness: .52,
  });
  const oxide = new T.Color(rustHex);
  material.customProgramCacheKey = () => "saigon-ribbed-sheet-v1";
  material.onBeforeCompile = shader => {
    shader.uniforms.uTinOxide = { value: oxide };
    shader.uniforms.uTinFilm = SAIGON_SHADER_UNIFORMS.uFilm;
    shader.uniforms.uTinMoisture = SAIGON_SHADER_UNIFORMS.uWetness;
    shader.fragmentShader = /* glsl */ `
      uniform vec3 uTinOxide;
      uniform float uTinFilm, uTinMoisture;
    ` + shader.fragmentShader.replace("#include <normal_fragment_begin>", /* glsl */ `
      #include <normal_fragment_begin>
      #ifdef USE_MAP
        // Photograph and relief share a 16-rib sheet. Attenuate the periodic
        // term when its footprint drops below a couple of screen pixels.
        float ribU = vMapUv.x * 16.;
        float trough = .5 + .5 * cos(6.2831853 * ribU) * (1. - smoothstep(.19, .5, fwidth(ribU)));
        vec3 sheetN = inverseTransformDirection(normal, viewMatrix);
        float upward = smoothstep(.15, .84, sheetN.y);
        float upright = 1. - smoothstep(.03, .65, abs(sheetN.y));
        float fleck = 1. - smoothstep(.14, .32, texture2D(map, vMapUv).r);
        float rust = fleck * fleck * (.1 + .52 * trough);
        float damp = uTinMoisture * (upward + .18 * upright);
        float film = uTinFilm * upward * (.54 + .46 * trough);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTinOxide, rust * .58) * (1. - .12 * damp);
        // Enamel and oxide are dielectric. Polished crests retain more zinc.
        metalnessFactor *= (1. - rust) * (1. - .46 * trough) * (1. - .64 * film);
        roughnessFactor = mix(clamp(roughnessFactor + .21 * rust, .2, .93), .18, film);
      #endif
    `);
  };
  return material;
}

/** Real scanned Ho Chi Minh City asphalt (exact Bus Station survey road PBR!) */
export function createSaigonAsphaltPBR(repeatX = 4, repeatY = 14, animateRain = true): T.MeshStandardMaterial {
  const map = loadPhotoTex("survey/map.webp", true, repeatX, repeatY);
  const normalMap = loadPhotoTex("survey/normal.webp", false, repeatX, repeatY);
  const roughnessMap = loadPhotoTex("survey/rough.webp", false, repeatX, repeatY);
  const mat = new T.MeshStandardMaterial({
    color: 0xd8dce0,
    map,
    normalMap,
    normalScale: new T.Vector2(0.9, 0.9),
    roughnessMap,
    roughness: 0.84,
    metalness: 0.05,
  });
  setSaigonRoadWetness(mat, 0);
  installSaigonRoadWeather(mat, SAIGON_SHADER_UNIFORMS, { animateRain });
  return mat;
}

/** Real granite/stone plaza paving for Bitexco & Landmark 81 waterfront */
export function createGranitePlazaPBR(repeatX = 10, repeatY = 10): T.MeshStandardMaterial {
  const map = loadPhotoTex("drive-look/slab-map.webp", true, repeatX, repeatY);
  const normalMap = loadPhotoTex("drive-look/slab-normal.webp", false, repeatX, repeatY);
  const roughnessMap = loadPhotoTex("drive-look/slab-rough.webp", false, repeatX, repeatY);
  const mat = new T.MeshStandardMaterial({
    color: 0xd4cec4,
    map,
    normalMap,
    normalScale: new T.Vector2(0.65, 0.65),
    roughnessMap,
    roughness: 0.68,
    metalness: 0.06,
  });
  injectTropicalWeathering(mat, "floor", 0.65);
  return mat;
}

/** Real photographic Saigon shophouse facade (3-story or 5-story with matched normal, roughness & lit-window emissive!) */
export function createRealSaigonShophousePBR(
  variant: 3 | 5,
  tintHex = "#ffffff",
  repeatX = 1,
): T.MeshStandardMaterial {
  const prefix = variant === 5 ? "drive-look/shop5" : "drive-look/shop3";
  const map = loadPhotoTex(`${prefix}-map.webp`, true, repeatX, 1);
  const normalMap = loadPhotoTex(`${prefix}-normal.webp`, false, repeatX, 1);
  const roughnessMap = loadPhotoTex(`${prefix}-rough.webp`, false, repeatX, 1);
  const emissiveMap = loadPhotoTex(`${prefix}-emissive.webp`, true, repeatX, 1);
  return new T.MeshStandardMaterial({
    color: new T.Color(tintHex),
    map,
    normalMap,
    normalScale: new T.Vector2(0.95, 0.95),
    roughnessMap,
    roughness: 0.86,
    metalness: 0.08,
    emissive: new T.Color(0xffe0ad),
    emissiveMap,
    emissiveIntensity: 0.85,
  });
}

/** Continuous bark shared by the instanced district trees. */
export function createRealTreeBarkPBR(repeatX = 1, repeatY = 3): T.MeshStandardMaterial {
  // Use the existing continuous bark pair. The former map includes a
  // moss boundary that repeated at fixed intervals up every branch.
  const folder = import.meta.env.BASE_URL + "assets/saigon/textures/";
  const map = loadPhotoTex("avenue-bark.png", true, repeatX, repeatY, folder);
  const normalMap = loadPhotoTex("avenue-bark-normal.png", false, repeatX, repeatY, folder);
  return new T.MeshStandardMaterial({
    color: 0xbcb6ac,
    map,
    normalMap,
    normalScale: new T.Vector2(1.25, 1.25),
    roughness: 0.92,
    metalness: 0.02,
  });
}

/** The Landmark reach uses the pool's layered slope / reflected-sky optics without its tile floor. */
function createSaigonRiverWaterMaterial(surface: "legacy" | "landmark"): T.ShaderMaterial {
  const landmark = surface === "landmark";
  return new T.ShaderMaterial({
    name: landmark ? "landmark-alluvial-water" : "saigon-reflecting-water",
    transparent: false,
    defines: landmark ? { LANDMARK_RIVER: 1 } : {},
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.9 },
      uRain: { value: 0.36 },
      uSunDir: { value: new T.Vector3(0.4, 0.5, -0.6).normalize() },
      uFogColor: { value: new T.Color(0x1d1a26) },
      uFogDensity: { value: 0.0022 },
      uSkyHorizon: { value: new T.Color(0x262230) },
      ...(landmark ? {
        uWind: { value: 0.35 },
        uWaterAir: { value:initialWaterAir() },
        uBoatWakes: { value:[new T.Vector4(0,0,0,0), new T.Vector4(0,0,0,0)] },
      } : {}),
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight, uRain, uFogDensity;
      uniform vec3 uSunDir, uFogColor, uSkyHorizon;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      #ifdef LANDMARK_RIVER
      uniform float uWind;
      uniform vec4 uWaterAir;
      uniform vec4 uBoatWakes[2];
      ${WATER_IMPACTS}

      // Compute each wave's slope directly, rather than sampling a height field
      // three times per fragment. Suppress near-subpixel waves at grazing angles.
      float crest(float phase) {
        return cos(phase) * (1.0 - smoothstep(0.65, 2.35, fwidth(phase)));
      }

      vec3 landmarkNormal(vec2 p) {
        const vec2 upstream = vec2(0.962, 0.273);
        const vec2 across = vec2(-0.273, 0.962);
        float along = dot(p, upstream);
        float sideways = dot(p, across);
        float t = uTime;
        float packet = 0.79 + 0.21 * sin(0.71 * along + 0.48 * sideways - 0.42 * t);
        vec2 ripple = upstream * (0.047 * crest(1.55 * along - 1.38 * t)
                                 + 0.092 * crest(6.45 * along + 1.14 * sideways - 3.58 * t)
                                 + 0.039 * crest(14.3 * along - 2.08 * sideways - 5.61 * t))
                    + across * (0.059 * crest(3.21 * sideways - 0.91 * along - 2.15 * t)
                              + 0.034 * crest(10.81 * sideways + 2.37 * along - 4.53 * t));
        float wind = mix(0.72, 1.23, clamp(uWind, 0.0, 1.0));
        ripple *= packet * wind;
        float front = dot(p-vec2(40.,-442.),uWaterAir.xy);
        ripple += uWaterAir.xy*(.057*uWind*crest(front*6.9 - 5.2*t + packet*2.));
        ripple += rainSlopes(p,t,uRain,length(fwidth(p)));
        // Divergent wake and trailing disturbed water follow each real hull,
        // including when it wraps at the end of the navigable reach.
        for(int i=0;i<2;i++) {
          vec4 boat = uBoatWakes[i];
          vec2 q = p-boat.xy;
          float aft = -q.x*sign(boat.z)-.27*abs(boat.z);
          float edge = abs(q.y)-2.55-.31*aft;
          float fade = smoothstep(-1.,3.,aft)*(1.-smoothstep(9.,37.,aft));
          float wave = crest(5.4*edge-1.12*t)*(1.-smoothstep(.3,3.2,abs(edge)));
          ripple += .047*boat.w*fade*wave*vec2(.31*sign(boat.z),sign(q.y));
        }
        ripple += uRain * 0.027 * vec2(crest(19.1 * along + 13.32 * sideways - 9.2 * t),
                                      crest(-8.7 * along + 21.6 * sideways + 8.63 * t));
        return normalize(vec3(ripple.x, 1.0, ripple.y));
      }
      #else
      float waveHeight(vec2 p, float t) {
        float w = sin(p.x * 0.45 + t * 1.45) * 0.35;
        w += sin(p.y * 0.62 - t * 1.15 + p.x * 0.25) * 0.28;
        w += sin((p.x - p.y) * 1.35 + t * 2.4) * 0.14;
        w += sin((p.x + p.y * 1.4) * 2.8 - t * 3.1) * 0.07;
        float r = sin(length(fract(p * 0.85) - 0.5) * 28.0 - t * 9.5) * exp(-length(fract(p * 0.85) - 0.5) * 5.0);
        return w + r * uRain * 0.22;
      }
      #endif

      void main() {
        vec2 p = vWorldPos.xz;
        #ifdef LANDMARK_RIVER
        vec3 N = landmarkNormal(p);
        #else
        float e = 0.09;
        float h = waveHeight(p, uTime);
        float hx = waveHeight(p + vec2(e, 0.0), uTime);
        float hz = waveHeight(p + vec2(0.0, e), uTime);
        vec3 N = normalize(vec3((h - hx) * 1.15, 1.0, (h - hz) * 1.15));
        #endif
        vec3 V = normalize(cameraPosition - vWorldPos);

        #ifdef LANDMARK_RIVER
        float facing = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.0204 + 0.9796 * pow(1.0 - facing, 5.0);
        vec3 ray = reflect(-V, N);
        float altitude = smoothstep(-0.035, 0.84, ray.y);
        // Sediment scatters light near the surface; nothing on the riverbed is visible.
        vec3 deepDay = vec3(0.069, 0.074, 0.046);
        vec3 deepNight = vec3(0.008, 0.014, 0.016);
        float sediment = 0.93 + 0.07 * sin(p.x * 0.043 + p.y * 0.074 + N.x * 1.3);
        float cloud = smoothstep(.23,.9,uWaterAir.w);
        // Ba Son bridge's raised road deck occludes direct light at the water.
        vec2 atDeck = p + uSunDir.xz * (18.32/max(.12,uSunDir.y));
        vec2 bridge = 1.-smoothstep(vec2(6.,55.),vec2(8.,57.),abs(atDeck-vec2(148.,-444.)));
        float deckShade = bridge.x*bridge.y;
        vec3 baseCol = mix(deepDay * sediment * (1.0 - 0.22 * cloud)*(1.-deckShade*.51), deepNight, uNight);
        vec3 horizon = mix(vec3(0.255, 0.33, 0.38), uSkyHorizon, 0.52);
        vec3 zenith = vec3(0.077, 0.168, 0.269);
        vec3 clearSky = mix(horizon, zenith, altitude);
        vec3 rainSky = mix(vec3(0.21, 0.25, 0.26), vec3(0.12, 0.16, 0.18), altitude);
        vec3 nightSky = mix(vec3(0.046, 0.073, 0.1), vec3(0.011, 0.022, 0.046), altitude);
        vec3 reflCol = mix(mix(clearSky, rainSky, max(uRain,cloud*.82)), nightSky, uNight);
        // Project the reflected ray onto the hull before adding the cabin lights.
        for(int i=0;i<2;i++){
          vec4 boat=uBoatWakes[i];
          float toHull=(boat.y-p.y)*sign(ray.z)/max(.04,abs(ray.z));
          vec2 hullHit = vec2(p.x+toHull*ray.x-boat.x,ray.y*toHull);
          float valid = smoothstep(0.,2.,toHull)*smoothstep(0.,1.,boat.w);
          float hull = (1.-smoothstep(.40,.52,abs(hullHit.x)/max(.01,abs(boat.z))))*valid;
          hull *= 1.-smoothstep(2.3,3.5,hullHit.y);
          float cabin = (1.-smoothstep(.21,.37,abs(hullHit.x)/max(.01,abs(boat.z))))
                        *(1.-smoothstep(.34,1.02,abs(hullHit.y-1.95)));
          reflCol = mix(reflCol,vec3(.021,.034,.037)+vec3(1.,.50,.12)*cabin*uNight,hull*.84);
        }
        #else
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 deepDay = vec3(0.11, 0.20, 0.19); // authentic alluvial Saigon River jade-brown tint
        vec3 deepNight = vec3(0.024, 0.038, 0.068);

        vec3 baseCol = mix(deepDay, deepNight, uNight);
        vec3 reflCol = mix(uSkyHorizon * 1.05, vec3(0.11, 0.15, 0.24), uNight * 0.42);
        #endif

        // Authentic shimmering vertical Thủ Thiêm & Ba Son Bridge city-light reflection columns dancing on river ripples!
        float shimmerWave = sin(p.y * 1.45 + uTime * 2.8 + N.x * 16.0) * 0.5 + 0.5;
        float fineGlint = pow(max(0.0, sin(p.y * 3.8 - uTime * 4.2 + N.z * 22.0) * 0.5 + 0.5), 3.0);
        vec3 cols0 = vec3(p.x + 82.0, p.x + 36.0, p.x - 10.0) / vec3(14.0, 16.0, 18.0);
        vec3 cols1 = vec3(p.x - 56.0, p.x - 104.0, p.x - 148.0) / vec3(15.0, 16.0, 12.0);
        float colMask = dot(exp(-cols0 * cols0), vec3(1.0)) + dot(exp(-cols1 * cols1), vec3(1.0, 1.0, 1.25));
        vec3 cityGlow = mix(vec3(1.0, 0.72, 0.36), vec3(0.42, 0.78, 1.0), smoothstep(-0.2, 0.7, sin(p.x * 0.075)));
        float reflRibbon = clamp(colMask, 0.0, 1.3) * (0.35 + 0.65 * shimmerWave + 0.85 * fineGlint) * uNight;
        #ifdef LANDMARK_RIVER
        reflCol += cityGlow * reflRibbon * (0.055 + fresnel * 0.105);
        #else
        reflCol += cityGlow * reflRibbon * (0.48 + fresnel * 0.85);
        #endif

        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        #ifdef LANDMARK_RIVER
        float normalPixelSpan = min(0.19, fwidth(N.x) + fwidth(N.z));
        float gloss = mix(125.0, 48.0, max(clamp(uRain, 0.0, 1.0), normalPixelSpan * 5.0));
        float spec = pow(max(dot(N, H), 0.0), gloss)
          * smoothstep(0.0, 0.17, L.y) * (1.0 - uNight) * (1.0 - 0.93 * cloud) * (1.-deckShade)*.83;
        vec3 specCol = mix(vec3(1.0, 0.68, 0.37), vec3(1.0, 0.93, 0.78), smoothstep(0.0, 0.46, L.y));
        vec3 col = mix(baseCol, reflCol, fresnel) + specCol * spec;
        #else
        float spec = pow(max(dot(N, H), 0.0), 140.0) * (1.0 - uNight * 0.45) * 2.4;
        vec3 specCol = mix(vec3(1.0, 0.94, 0.80), vec3(0.80, 0.88, 1.0), uNight);

        vec3 col = mix(baseCol, reflCol, clamp(0.24 + fresnel * 0.76, 0.0, 1.0)) + specCol * spec;
        #endif
        float fogFactor = 1.0 - exp(-pow(vFogDepth * (uFogDensity * 0.72), 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.88));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Keep time, sky and weather shared without copying uniform values every frame. */
export function createSaigonRiverWaterMaterials() {
  const reflectingPool = createSaigonRiverWaterMaterial("legacy");
  const landmark = createSaigonRiverWaterMaterial("landmark");
  Object.assign(landmark.uniforms, reflectingPool.uniforms);
  return { reflectingPool, landmark };
}
