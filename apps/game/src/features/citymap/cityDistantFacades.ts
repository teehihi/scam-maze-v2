import * as T from "three";
import type { CityBuilding, CitySide, CityStreet } from "./cityGen";
import type { MidriseCharacter, TubeCharacter } from "./cityBuildingCharacter";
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
  tubeCharacter?: TubeCharacter;
  midriseCharacter?: MidriseCharacter;
  frontOnly?: boolean;
  /** Use the local matte base, keeping this instance's existing door/window atlas. */
  plaster?: true;
}

const CANAL_PLASTER = ["#e9e4dc", "#c7d3d0", "#d9d8d4", "#ced9df", "#dfd3cb", "#d4cbca"] as const;
const CANAL_TILES = [1, 2, 5, 0, 2, 5] as const;

function isGeneratedFacade(lot: CityBuilding) {
  return /^bd-\d+$/.test(lot.id) && !lot.anchor && !lot.walkable && lot.on !== "anchor" &&
    !["park", "market", "bridge", "metro-site"].includes(lot.kind);
}

function thiNgheCollectors(streets: readonly CityStreet[]) {
  return streets.flatMap<{ side: "n" | "s"; z: number; x0: number; x1: number; halfWidth: number }>((street) => {
    const side: "n" | "s" | undefined = street.id === THI_NGHE_NORTH_ID ? "s" : street.id === THI_NGHE_COLLECTOR_ID ? "n" : undefined;
    if (!side || street.points.length !== 2) return [];
    const [[a,z],[b,zEnd]] = street.points;
    if (z !== zEnd || a === b) return [];
    return [{ side, z, x0: Math.min(a,b), x1: Math.max(a,b), halfWidth: street.widthM / 2 }];
  });
}

/** A material-only reach behind the collector rows, including the north bridge sightline.
 * The narrower canal façade selector below still controls the actual façade treatment. */
export function thiNghePlasterPlan(streets: readonly CityStreet[]) {
  const collectors = thiNgheCollectors(streets);
  return (lot: CityBuilding): boolean => {
    if (!isGeneratedFacade(lot)) return false;
    const x = (lot.x0 + lot.x1) / 2;
    return collectors.some(({side, z, x0, x1, halfWidth}) => {
      const setback = side === "n" ? lot.z0 - z : z - lot.z1;
      return setback <= 68 && ((x >= x0 && x <= x1 && setback >= halfWidth) ||
        (side === "s" && x >= 485 && x <= 696 && setback >= -1.2));
    });
  };
}

/** Dress the canal side even where the original entrance faces an alley or cross street. */
export function thiNgheFacadeBank(streets: readonly CityStreet[]) {
  const collectors = thiNgheCollectors(streets);
  return (lot: CityBuilding, variation: number) => {
    if (!isGeneratedFacade(lot)) return;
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
    const code = distantFacade.midriseCharacter !== undefined ? (distantFacade.frontOnly ? 21 : 15) + 2 * distantFacade.midriseCharacter + Number(Boolean(distantFacade.upperOnly))
      : distantFacade.tubeHouse ? ((distantFacade.tubeCharacter === undefined ? 5 : 7 + 2 * distantFacade.tubeCharacter) + Number(Boolean(distantFacade.upperOnly)))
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
  localPlaster = false,
) {
  const previous = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => localPlaster ? "city-facade-coarse-atlas-matte-v1" : "city-facade-coarse-atlas-district-v8";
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
      varying float vCityTubeStyle;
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
      vCityTubeStyle = -1.0;
      // Backs of ordinary townhouses can face a second street. Their vents
      // and upstairs rooms must survive the transition to close plaster.
      if (canalCode < .5 && dot(normal.xz,frontage) < -.5) {
        vCityTubeStyle = -2.;
        vCityDistantUv.x = uv.x * facadePitch(faceWidth,4.25);
      }
      if (tube > .5) {
        // The same three midrise patterns can also dress just the front of a podium.
        float podium = step(20.5,canalCode);
        vCityTubeStyle = canalCode < 6.5 ? -1.0 : floor((canalCode-7.0)*.5)-3.0*podium;
        bool upperTube = mod(canalCode-5.0,2.0) > .5;
        float midrise = step(3.5,vCityTubeStyle);
        float tubeBay = midrise > .5 ? (vCityTubeStyle < 4.5 ? 5.85 : vCityTubeStyle < 5.5 ? 8.6 : 3.65) : vCityTubeStyle < -.5 ? 4.45 : vCityTubeStyle < .5 ? 4.6 : vCityTubeStyle < 1.5 ? 3.9 : vCityTubeStyle < 2.5 ? 5.1 : 4.0;
        float flank = 1.0-step(.5,abs(dot(normal.xz,frontage)));
        float sideWeight = flank * (1.0-step(.5,abs(normal.y)));
        // Keep the entrance only on the street-facing wall. The wider party walls
        // keep their stucco and get a faint upper window rhythm, never a shop door.
        if (streetFace > .5) {
          vCityDistantUv = vec2(uv.x * facadePitch(faceWidth,tubeBay),uv.y * floorHeight);
          vCityDistantAmount = uCityDistantReady * .94;
          vCityCanalFacade = upperTube ? 3.0 : 2.0;
          vCityDistantTile = mod(aCityDistantFacade.z,6.0);
        } else {
          vCityDistantUv = vec2(uv.x * facadePitch(faceWidth,7.5),uv.y * floorHeight);
          vCityDistantAmount = uCityDistantReady * sideWeight * (1.0-podium) * mix(.29,.54,midrise);
          vCityCanalFacade = upperTube ? 3.0 : 4.0;
          vCityDistantTile = mod(aCityDistantFacade.z+sideTile,6.0);
        }
      }
      #else
      vCityTubeStyle = -1.0;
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
      varying float vCityTubeStyle;
      uniform sampler2D uCityDistantAtlas;
    `).replace("#include <map_fragment>", T.ShaderChunk.map_fragment.replace(
      "diffuseColor *= sampledDiffuseColor;", `
      // Three defines USE_INSTANCING only on the vertex shader. Non-instanced
      // draws supply a zero blend instead of depending on a fragment macro.
      // Variant and weight are per wall instance/face, so mip derivatives stay stable.
      #ifdef SAIGON_FACADE_SURFACE
      if (vCityTubeStyle < -1.5) {
        // The scanned stucco is continuous across the back. No ground-floor
        // shop signs or roller doors. The same opening drives colour, gloss,
        // interior light and the reflection of surrounding buildings.
        vec2 bay = floor(vCityDistantUv);
        vec2 cell = fract(vCityDistantUv);
        vec2 aa = max(vec2(.002),fwidth(vCityDistantUv)*.65);
        float visibleBay = 1.-smoothstep(.10,.25,max(aa.x,aa.y));
        suiteId = bay + vec2(vFacadePosition.w*53.,12.);
        float plan = lotNoise(vec2(suiteId.x,3.));
        float chance = lotNoise(suiteId + vec2(21.,4.));
        bool vent = bay.y < .5 || plan < .24;
        vec2 span = vent ? vec2(.101,.059) : vec2(.128+.062*plan,.196);
        vec2 delta = cell - vec2(.35+.30*plan,vent ? .72 : .54);
        vec2 opening = span-abs(delta);
        float includeBay = visibleBay*smoothstep(.11,.18,chance);
        vec2 frame = smoothstep(-aa,aa,opening+vec2(.018,.022));
        vec2 pane = smoothstep(-aa,aa,opening);
        float frameMask = includeBay*frame.x*frame.y;
        float div = vent ? abs(delta.y) : abs(delta.x);
        float barAA = vent ? aa.y : aa.x;
        float mullion = smoothstep(.008-barAA,.008+barAA,div);
        paneUv = .5+delta/(span*2.);
        paneMask = includeBay*pane.x*pane.y*mullion*(vent ? .27 : .95);
        float sill = 1.-smoothstep(.012,.027+aa.y,abs(delta.y+span.y+.033));
        float drip = smoothstep(-.22,-.05,delta.y+span.y) * (1.-smoothstep(-.04,.0,delta.y+span.y));
        float under = includeBay * (1.-smoothstep(-.03,.016+aa.x,-opening.x));
        sampledDiffuseColor.rgb *= 1.+under*(.21*sill-.28*drip);
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,vec3(.12,.135,.127),frameMask);
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,vec3(.028,.045,.052),paneMask);
      } else
      #endif
      if (vCityDistantAmount > .002) {
        float glassCoverage = 0.;
        vec2 atlasCell = vec2(mod(vCityDistantTile,3.0),1.0-floor(vCityDistantTile/3.0));
        bool upperOnly = vCityCanalFacade > 2.5 && vCityCanalFacade < 3.5;
        bool blindBase = vCityCanalFacade > 3.5;
        float basePitch = vCityTubeStyle > 3.5 ? 3.55 : vCityTubeStyle > 2.5 ? 2.74 : vCityTubeStyle > .5 && vCityTubeStyle < 1.5 ? 3.62 :
          vCityTubeStyle > 1.5 ? 3.42 : 3.15;
        float groundHeight = upperOnly ? 0.0 : min(basePitch,vCityCanalHeight * .62);
        float upperHeight = max(.1,vCityCanalHeight-groundHeight);
        float floorPitch = vCityTubeStyle > 3.5 ? 3.25 : vCityTubeStyle < -.5 ? 2.85 : vCityTubeStyle < .5 ? 3.06 :
          vCityTubeStyle < 1.5 ? 3.16 : vCityTubeStyle < 2.5 ? 3.03 : 2.78;
        float floors = max(1.0,floor(upperHeight/floorPitch+.5));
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
        // The band already spans only the source floor's fraction of
        // the atlas. Use the actual footprint before wrapping at a bay.
        vec2 gradScale = atlasScale * (canal ? vec2(1.0,yScale) : vec2(1.0));
        vec3 faceAlbedo = textureGrad(uCityDistantAtlas,at,dFdx(vCityDistantUv)*gradScale,dFdy(vCityDistantUv)*gradScale).rgb;
        if (vCityTubeStyle > 1.5 && vCityTubeStyle < 2.5 && !blindBase) {
          vec2 f = fract(faceUv);
          float opening = smoothstep(.08,.100,f.x)*(1.0-smoothstep(.88,.91,f.x)) *
            smoothstep(.12,.145,f.y)*(1.0-smoothstep(.89,.92,f.y));
          float pane = smoothstep(.017,.028,abs(fract(f.x*3.0)-.5));
          glassCoverage = opening*pane;
          float interior = .45+.55*smoothstep(.15,.94,f.y);
          vec3 glass = mix(vec3(.073,.115,.129),vec3(.27,.36,.38),interior);
          faceAlbedo = mix(faceAlbedo,mix(vec3(.063,.071,.070),glass,pane),opening*.86);
        }
        if (vCityTubeStyle > 3.5 && !lowerBand) {
          vec2 f = fract(faceUv);
          vec2 aa = max(fwidth(faceUv)*.7,vec2(.018));
          // Analytic gaps reuse the atlas fetch. Fade beyond pixel resolution rather than shimmer.
          float fromCentre = abs(f.x-.5);
          float edge = vCityTubeStyle < 4.5 ? .38 : vCityTubeStyle < 5.5 ? .46 : .24;
          float wide = 1.0-smoothstep(edge-aa.x,edge+aa.x,fromCentre);
          float left = vCityTubeStyle < 4.5 ? .31 : vCityTubeStyle < 5.5 ? .37 : .23;
          float right = vCityTubeStyle < 4.5 ? .83 : vCityTubeStyle < 5.5 ? .72 : .86;
          float slot = smoothstep(left-aa.y,left+aa.y,f.y)*(1.0-smoothstep(right-aa.y,right+aa.y,f.y));
          float divisions = vCityTubeStyle < 4.5 ? 3.0 : vCityTubeStyle < 5.5 ? 6.0 : 1.0;
          float mullion = smoothstep(.034-aa.x,.034+aa.x,abs(fract(f.x*divisions)-.5));
          float readable = 1.0-smoothstep(.12,.35,max(aa.x,aa.y));
          glassCoverage = wide*slot*readable*mullion;
          vec3 dark = vCityTubeStyle < 4.5 ? vec3(.125,.134,.13) : vCityTubeStyle < 5.5 ?
            vec3(.112,.166,.193) : vec3(.152,.139,.122);
          vec3 shell = vCityTubeStyle < 4.5 ? vec3(.49,.46,.41) : vCityTubeStyle < 5.5 ?
            vec3(.51,.54,.55) : vec3(.57,.49,.39);
          vec3 plaster = mix(shell,faceAlbedo,.22);
          float reveal = smoothstep(left,left+.13,f.y);
          float sill = (1.0-smoothstep(.0,.036+aa.y,abs(f.y-(left-.045))))*wide*readable;
          faceAlbedo = mix(plaster, dark*(.63+.33*mullion+.29*reveal),wide*slot*readable) + sill*.058;
        }
        float facadeBlend = vCityDistantAmount * ((blindBase && lowerBand) ? 0.0 : 1.0);
        ${localPlaster ? `// Let the scanned stucco show on pale wall areas, but keep the existing
        // dark windows/gates, including the newer district-specific glazing.
        float wallTone = dot(faceAlbedo,vec3(.2126,.7152,.0722));
        float wallMask = smoothstep(.20,.55,wallTone);
        facadeBlend *= mix(1.0,.48,wallMask);` : ""}
        #ifdef SAIGON_FACADE_SURFACE
          paneUv = fract(faceUv);
          suiteId = floor(faceUv) + vec2(vFacadePosition.w*37.,
            floor(vFacadePosition.y+vFacadeEdge.y+.5) + (ground ? -1. : 0.));
          vec2 blur = max(vec2(.003),fwidth(vCityDistantUv)*gradScale*vec2(3.,2.));
          float residential = shopPane(at,blur)*(1.-smoothstep(.12,.44,faceAlbedo.g));
          bool customPane = (vCityTubeStyle > 1.5 && vCityTubeStyle < 2.5) || vCityTubeStyle > 3.5;
          paneMask = (customPane ? glassCoverage : residential)*facadeBlend;
        #endif
        sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb,faceAlbedo,facadeBlend);
      }
      diffuseColor *= sampledDiffuseColor;`,
    ));
  };
  return material;
}
