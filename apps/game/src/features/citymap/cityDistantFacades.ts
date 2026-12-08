import * as T from "three";
import type { CityBuilding, CitySide, CityStreet } from "./cityGen";
import type { Part } from "./cityMesh";
import { FACADE_BAND_UV } from "./cityFacadeBands";
import { THI_NGHE_NORTH_ID } from "./cityThiNgheNorthCollector";
import { THI_NGHE_COLLECTOR_ID } from "./cityThiNgheSouthCollector";

/** Keep near materials unchanged; include the vertical distance when viewing from above. */
export const DISTANT_FACADE_BLEND = { near: 38, full: 104 } as const;
const facing: Record<CitySide, readonly [number, number]> = {
  n: [0,-1], s: [0,1], w: [-1,0], e: [1,0],
};
export interface DistantFacade {
  facing: CitySide;
  tile: number;
  canalFacing?: "n" | "s";
  upperOnly?: boolean;
  tubeHouse?: boolean;
}

const CANAL_PLASTER = ["#e9e4dc", "#c7d3d0", "#d9d8d4", "#ced9df", "#dfd3cb", "#d4cbca"] as const;
const CANAL_TILES = [1, 2, 5, 0, 2, 5] as const;

/** Dress the canal side even where the original entrance faces an alley or cross street. */
export function thiNgheFacadeBank(streets: readonly CityStreet[]) {
  const collectors = streets.flatMap<{ side: "n" | "s"; z: number; x0: number; x1: number; halfWidth: number }>((street) => {
    const side: "n" | "s" | undefined = street.id === THI_NGHE_NORTH_ID ? "s" : street.id === THI_NGHE_COLLECTOR_ID ? "n" : undefined;
    if (!side || street.points.length !== 2) return [];
    const [[a,z],[b]] = street.points;
    return [{ side, z, x0: Math.min(a,b), x1: Math.max(a,b), halfWidth: street.widthM / 2 }];
  });
  return (lot: CityBuilding, variation: number) => {
    if (!/^bd-\d+$/.test(lot.id) || lot.anchor || lot.walkable || lot.on === "anchor" || ["park", "market", "bridge", "metro-site"].includes(lot.kind)) return;
    const x = (lot.x0 + lot.x1) / 2;
    for (const collector of collectors) {
      if (x < collector.x0 || x > collector.x1) continue;
      const setback = collector.side === "n" ? lot.z0 - collector.z : collector.z - lot.z1;
      if (setback < collector.halfWidth || setback > 30) continue;
      const variant = Math.max(0, Math.min(CANAL_TILES.length - 1, Math.floor(variation)));
      return { side: collector.side, tile: CANAL_TILES[variant], plaster: CANAL_PLASTER[variant] };
    }
  };
}

/** Main wall mass only: never dress authored or reserved anchors, roofs, or small utilities. */
export function distantFacadeFor(building: CityBuilding, shellHeight: number, tile: number): DistantFacade | undefined {
  const w = building.x1 - building.x0, d = building.z1 - building.z0;
  return !building.anchor && !building.walkable && building.on !== "anchor" &&
    building.kind !== "market" && building.kind !== "bridge" && building.kind !== "metro-site" &&
    shellHeight >= 5.2 && shellHeight <= 28 && w >= 3 && w <= 25 && d >= 3 && d <= 28
    ? { facing: building.facing, tile: Math.max(0, Math.min(5, Math.floor(tile))) }
    : undefined;
}

/** One static 12-byte flag per wall instance. Still the original two wall/roof batches. */
export function withDistantFacadeData(geometry: T.BufferGeometry, parts: readonly Part[]) {
  const result = geometry.clone();
  const data = new Float32Array(parts.length * 3);
  parts.forEach(({ distantFacade }, i) => {
    if (!distantFacade) return;
    const [x,z] = facing[distantFacade.facing];
    data[i*3] = x;
    data[i*3+1] = z;
    // Codes 1/2 flag the lower canal volumes; 3/4 keep the same finish on setback storeys.
    const bankCode = distantFacade.canalFacing === "n" ? 1 : distantFacade.canalFacing === "s" ? 2 : 0;
    const code = distantFacade.tubeHouse ? (distantFacade.upperOnly ? 6 : 5)
      : bankCode + (bankCode && distantFacade.upperOnly ? 2 : 0);
    data[i*3+2] = distantFacade.tile + 6 * code;
  });
  result.setAttribute("aCityDistantFacade",new T.InstancedBufferAttribute(data,3));
  return result;
}

/**
 * Blend the existing rectified residential atlas into distant shell walls, not roofs.
 * No new wall planes, draw calls, texture request, render pass, shadow cost or CPU LOD scan.
 * Keep an instance's atlas choice fixed and sample a whole existing upper story per floor.
 */
export function addDistantFacadeLayer(
  material: T.MeshStandardMaterial,
  atlas: T.Texture,
  ready: T.IUniform<number>,
) {
  const previous = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => "city-facade-coarse-atlas-v5";
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader,renderer);
    shader.uniforms.uCityDistantAtlas = { value: atlas };
    shader.uniforms.uCityDistantReady = ready;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `
      #include <common>
      varying vec2 vCityDistantUv;
      varying float vCityDistantTile;
      varying float vCityDistantAmount;
      varying float vCityCanalFacade;
      varying float vCityCanalHeight;
      #ifdef USE_INSTANCING
      attribute vec3 aCityDistantFacade;
      uniform float uCityDistantReady;
      #endif
    `).replace("#include <project_vertex>", `
      #include <project_vertex>
      #ifdef USE_INSTANCING
      vec2 frontage = aCityDistantFacade.xy;
      float hasFrontage = dot(frontage,frontage);
      float streetFace = step(.5,dot(normal.xz,frontage));
      vec3 boxCenter = (modelMatrix*vec4(instanceMatrix[3].xyz + vec3(0.0,instanceMatrix[1].y*.5,0.0),1.0)).xyz;
      float d = distance(cameraPosition,boxCenter);
      float canalCode = floor(aCityDistantFacade.z / 6.0);
      float canalNormal = mod(canalCode,2.0) > .5 ? -1.0 : 1.0;
      float canalFront = step(.5,normal.z * canalNormal);
      float canalFlank = step(.5,abs(normal.x));
      float tube = step(4.5,canalCode);
      float wrappedWall = (1.0-tube) * step(.5,canalCode) * max(canalFront,canalFlank);
      vCityCanalHeight = length(instanceMatrix[1].xyz);
      // Match the tile around the corner, but never paint a shop gate on a blind flank
      // or a setback storey. A side with the original entrance keeps its ground bay.
      vCityCanalFacade = wrappedWall * (1.0 + (1.0-step(2.5,canalCode)) * max(canalFront,streetFace));
      vCityDistantAmount = uCityDistantReady * hasFrontage *
        smoothstep(${DISTANT_FACADE_BLEND.near}.0,${DISTANT_FACADE_BLEND.full}.0,d) *
        mix(.66,.87,streetFace) * (1.0-step(.5,abs(normal.y)));
      float bayWidth = mix(6.4,4.8,streetFace);
      float faceWidth = abs(normal.x) > .5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
      float floorHeight = length(instanceMatrix[1].xyz);
      vCityDistantUv = uv * vec2(facadePitch(faceWidth,bayWidth),facadePitch(floorHeight,3.12));
      float sideTile = abs(normal.x) > .5 ? (normal.x > 0.0 ? 2.0 : 4.0) : 1.0;
      vCityDistantTile = mod(aCityDistantFacade.z + (1.0-streetFace)*(1.0-vCityCanalFacade)*sideTile,6.0);
      if (vCityCanalFacade > .5) {
        // Keep aligned horizontal storey bands on the front and both flanks.
        vCityDistantUv = vec2(uv.x * facadePitch(faceWidth,4.1),uv.y * floorHeight);
        vCityDistantAmount = uCityDistantReady * .92;
      }
      if (tube > .5) {
        float flank = 1.0-step(.5,abs(dot(normal.xz,frontage)));
        float sideWeight = flank * (1.0-step(.5,abs(normal.y)));
        // Keep the entrance only on the street-facing wall. The wider party walls
        // keep their stucco and get a faint upper window rhythm, never a shop door.
        if (streetFace > .5) {
          vCityDistantUv = vec2(uv.x * facadePitch(faceWidth,4.45),uv.y * floorHeight);
          vCityDistantAmount = uCityDistantReady * .94;
          vCityCanalFacade = canalCode > 5.5 ? 3.0 : 2.0;
          vCityDistantTile = mod(aCityDistantFacade.z,6.0);
        } else {
          vCityDistantUv = vec2(uv.x * facadePitch(faceWidth,7.5),uv.y * floorHeight);
          vCityDistantAmount = uCityDistantReady * sideWeight * .29;
          vCityCanalFacade = canalCode > 5.5 ? 3.0 : 4.0;
          vCityDistantTile = mod(aCityDistantFacade.z+sideTile,6.0);
        }
      }
      #else
      vCityDistantUv = vec2(0.0);
      vCityDistantTile = 0.0;
      vCityDistantAmount = 0.0;
      vCityCanalFacade = 0.0;
      vCityCanalHeight = 0.0;
      #endif
    `);
    const [upperStart,upperEnd]=FACADE_BAND_UV.upper;
    const [groundStart,groundEnd]=FACADE_BAND_UV.ground;
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      varying vec2 vCityDistantUv;
      varying float vCityDistantTile;
      varying float vCityDistantAmount;
      varying float vCityCanalFacade;
      varying float vCityCanalHeight;
      uniform sampler2D uCityDistantAtlas;
    `).replace("#include <map_fragment>", T.ShaderChunk.map_fragment.replace(
      "diffuseColor *= sampledDiffuseColor;", `
      // Three defines USE_INSTANCING only on the vertex shader. Non-instanced
      // draws supply a zero blend instead of depending on a fragment macro.
      // Variant and weight are per wall instance/face, so mip derivatives stay stable.
      if (vCityDistantAmount > .002) {
        vec2 atlasCell = vec2(mod(vCityDistantTile,3.0),1.0-floor(vCityDistantTile/3.0));
        bool upperOnly = vCityCanalFacade > 2.5 && vCityCanalFacade < 3.5;
        bool blindBase = vCityCanalFacade > 3.5;
        float groundHeight = upperOnly ? 0.0 : min(3.15,vCityCanalHeight * .62);
        float upperHeight = max(.1,vCityCanalHeight-groundHeight);
        float floors = max(1.0,floor(upperHeight/2.85+.5));
        bool canal = vCityCanalFacade > .5;
        bool lowerBand = canal && vCityDistantUv.y < groundHeight;
        bool ground = lowerBand && vCityCanalFacade > 1.5 && !blindBase;
        float yScale = lowerBand ? 1.0/max(.1,groundHeight) : floors/upperHeight;
        vec2 faceUv = canal ? vec2(vCityDistantUv.x,(vCityDistantUv.y-(lowerBand ? 0.0 : groundHeight))*yScale) : vCityDistantUv;
        float bandStart = ground ? ${groundStart}.0 : ${upperStart};
        float bandHeight = ground ? ${groundEnd-groundStart} : ${upperEnd-upperStart};
        vec2 atlasScale = vec2(.958/3.0,.958*bandHeight/2.0);
        vec2 atlasOrigin = (atlasCell+vec2(.021,.021+.958*bandStart))/vec2(3.0,2.0);
        vec2 at = atlasOrigin+fract(faceUv)*atlasScale;
        vec2 gradScale = atlasScale * (canal ? 1.35 * vec2(1.0,yScale) : vec2(1.0));
        vec3 faceAlbedo = textureGrad(uCityDistantAtlas,at,dFdx(vCityDistantUv)*gradScale,dFdy(vCityDistantUv)*gradScale).rgb;
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,faceAlbedo,vCityDistantAmount * ((blindBase && lowerBand) ? 0.0 : 1.0));
      }
      diffuseColor *= sampledDiffuseColor;`,
    ));
  };
  return material;
}
