import { createWorldFacadePBR } from "../testbus/openworld/world/pbrTextures";
import type { CityRect } from "./cityGen";
import type { Part } from "./cityMesh";

const RAIL_HEIGHTS = [.44, .70, .98] as const;
const RAIL_INSET = .19;
const RAIL_SPAN_GAP = .009;
export const BANK_CHUNK_METRES = 72;
export type CanalRailRun = { start: number; end: number; z: number };

/** Guard the existing water edge from inside its blocked strip. Leave the
 * actual deck reservations and the road level untouched, including future
 * crossings supplied by the city plan. */
export function canalBankParts(canal: CityRect, decks: readonly CityRect[]) {
  const stone: Part[] = [], rail: Part[] = [];
  const runs: CanalRailRun[] = [];
  for (const side of [-1, 1]) {
    const edge = side === 1 ? canal.z1 : canal.z0;
    const z = edge - side * RAIL_INSET;
    let spans = [[canal.x0 + .15, canal.x1 - .15]];
    for (const deck of decks) {
      if (deck.z1 < edge - 2 || deck.z0 > edge + 2) continue;
      spans = spans.flatMap(([a, b]) => deck.x0 >= b || deck.x1 <= a ? [[a, b]]
        : [[a, Math.min(deck.x0 - .17, b)], [Math.max(deck.x1 + .17, a), b]]);
    }
    for (const [a, b] of spans) {
      if (b - a < 1.2) continue;
      runs.push({start:a, end:b, z});
      const count = Math.ceil((b - a) / 2.65);
      const span = (b - a) / count;
      for (let i = 0; i <= count; i++) {
        const x = a + span * i;
        const concrete = ["#a9a599", "#a7a396", "#afaa9e", "#a3a095"][i % 4];
        stone.push(
          {x, y:.17, z, sx:.15, sy:.87, sz:.15, color:concrete},
          {x, y:1.04, z, sx:.192, sy:.065, sz:.192, color:"#bfbcb1"},
          {x, y:.19, z, sx:.205, sy:.122, sz:.205, color:"#888579"},
        );
        if (i === count) break;
        const center = x + span / 2;
        stone.push(
          // The low wearing course only fills exposed ground. Approved road
          // and sidewalk faces are higher and remain visible above it.
          {x:center, y:-.119, z:edge + side * 1.02, sx:span - RAIL_SPAN_GAP, sy:.102, sz:2.08, color:concrete},
          {x:center, y:-.18, z, sx:span, sy:.32, sz:.38, color:"#716f61"},
          {x:center, y:.14, z, sx:span - .008, sy:.074, sz:.378, color:concrete},
        );
      }
      // Straight, uncapped pipes have no visible breaks inside the posts.
      // Join up to eight bays, preserving the original culling cell of every
      // bay and the last support on each side of a bridge opening.
      const cell = (i: number) => Math.floor((a + (i + .5) * span) / BANK_CHUNK_METRES);
      for (let first = 0; first < count;) {
        let next = first + 1;
        while (next < count && next - first < 8 && cell(first) === cell(next)) next++;
        const length = span * (next - first);
        const x = a + first * span + length / 2;
        for (const h of RAIL_HEIGHTS) {
          const d = h > .9 ? .063 : .041;
          rail.push({x, y:h, z, sx:length, sy:d, sz:d, color:h>.9 ? "#537674" : "#3f625f"});
        }
        first = next;
      }
    }
  }
  return { stone, rail, runs };
}

/** The bank uses the same concrete scan as the city, projected in metres.
 * The low course is horizontal and collects water. The inner face carries a
 * persistent band of algae and seepage from the cap joints. */
export function canalMasonry(bounds: CityRect, runs = canalBankParts(bounds, []).runs) {
  // One range per uninterrupted section. Stop projected rails at bridge gaps.
  const intervals = new Float32Array(3 * Math.max(1, runs.length));
  runs.forEach(({start,end,z}, i) => intervals.set([start,end,z],3*i));
  const material = createWorldFacadePBR("concrete_wall_007", "#ffffff", 2.35, .62, .91, "floor");
  const weather = material.onBeforeCompile;
  material.customProgramCacheKey = () => `thi-nghe-tide-mark-v4-${runs.length}`;
  material.onBeforeCompile = (shader, renderer) => {
    weather.call(material, shader, renderer);
    shader.uniforms.uBankLimits = { value: [bounds.z0, bounds.z1] };
    shader.uniforms.uBankRun = { value: intervals };
    shader.vertexShader = `
      varying vec4 vJointX;
      uniform vec3 uBankRun[${Math.max(1,runs.length)}];
    ` + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vJointX = vec4(position.x,.5,1.,0.);
      #ifdef USE_INSTANCING
        vJointX.xy *= length(instanceMatrix[0].xyz);
        vec3 centre = (modelMatrix * instanceMatrix[3]).xyz;
        for (int i = 0; i < ${runs.length}; ++i) {
          vec3 run = uBankRun[i];
          if (abs(centre.z-run.z) < 1.5 && centre.x >= run.x && centre.x <= run.y)
            vJointX.zw = run.xy;
        }
      #endif
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec4 vJointX;
      uniform vec2 uBankLimits;
    ` + shader.fragmentShader.replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      vec3 bank = vSaigonWorld;
      float variation = sNoise(vec2(bank.x * .9, bank.z * .64));
      float edgeZ = min(bank.z - uBankLimits.x, uBankLimits.y - bank.z);
      float waterSide = smoothstep(-.04,.012,edgeZ) *
        (1. - smoothstep(-.052,.15,bank.y + .093*(variation-.5)));
      float jointWidth = max(.003, .6 * fwidth(vJointX.x));
      float seam = 1. - smoothstep(.0,.018 + jointWidth,vJointX.y - abs(vJointX.x));
      seam *= step(.32,vJointX.y) * min(1., .02 / jointWidth);
      float toe = exp(-3.8 * abs(edgeZ)) * (1. - smoothstep(.22,.36,bank.y));
      // The scan averages about 0.21 linear. The instances also carry a tint.
      diffuseColor.rgb *= 3.04 * mix(vec3(1.),vec3(.43,.48,.34),waterSide);
      diffuseColor.rgb *= (1. - .39*toe - .24*seam) * (.89 + .22*variation);
    `).replace("#include <lights_physical_fragment>", `
      roughnessFactor = mix(roughnessFactor, .46, waterSide);
      #include <lights_physical_fragment>
    `).replace("#include <aomap_fragment>", /* glsl */ `
      #include <aomap_fragment>
      // Intersect a ray to the sun with the railing plane, on the correct
      // side of this canal. Only course tops receive it. The rods and posts
      // do not enter the shadow camera or require an extra draw.
      #if NUM_DIR_LIGHTS > 0
        vec3 railSun = inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        float toward = railSun.z * (bank.z < .5*(uBankLimits.x + uBankLimits.y) ? 1. : -1.);
        float offset = ${RAIL_INSET} - edgeZ;
        float footprint = max(.002,.5*length(fwidth(bank.xz)));
        if (vJointX.y > .4 && vSaigonNorm.y > .8 && bank.y < .24 && railSun.y > .035 &&
            abs(toward) > .02 && offset*toward > 0.) {
          float travel = offset / toward;
          float crossing = bank.y + railSun.y*travel;
          float angular = length(railSun.yz);
          float blur = footprint + .00465*travel;
          vec3 radius = vec3(.0205,.0205,.0315);
          vec3 distanceYZ = abs(vec3(${RAIL_HEIGHTS.join(",")})-crossing)*abs(toward)/angular;
          vec3 rod = (1. - smoothstep(radius-blur,radius+blur,distanceYZ))*min(vec3(1.),radius/blur);
          float span = 2.*vJointX.y + ${RAIL_SPAN_GAP};
          float along = mod(vJointX.x + travel*railSun.x,span) - .5*span;
          float lateral = abs(along * toward) / max(.04,length(railSun.xz));
          float post = (1.-smoothstep(.078-blur,.078+blur,lateral)) *
                       (1.-smoothstep(1.04-blur,1.10+blur,crossing)) * min(1.,.078/blur);
          float railShade = max(post,max(rod.x,max(rod.y,rod.z)));
          float casterX = bank.x + travel*railSun.x;
          float reach = smoothstep(vJointX.z-.08-blur,vJointX.z-.08+blur,casterX) *
                    (1.-smoothstep(vJointX.w+.08-blur,vJointX.w+.08+blur,casterX));
          float lightAccess = 1.-.94*railShade*reach*(1.-smoothstep(5.,7.,travel));
          reflectedLight.directDiffuse *= lightAccess;
          reflectedLight.directSpecular *= lightAccess;
        }
      #endif
    `);
  };
  return material;
}
