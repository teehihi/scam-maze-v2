import { createWorldFacadePBR } from "../testbus/openworld/world/pbrTextures";
import type { CityRect } from "./cityGen";
import type { Part } from "./cityMesh";

/** Guard the existing water edge from inside its blocked strip. Leave the
 * actual deck reservations and the road level untouched, including future
 * crossings supplied by the city plan. */
export function canalBankParts(canal: CityRect, decks: readonly CityRect[]) {
  const stone: Part[] = [], rail: Part[] = [];
  for (const side of [-1, 1]) {
    const edge = side === 1 ? canal.z1 : canal.z0;
    const z = edge - side * .19;
    let spans = [[canal.x0 + .15, canal.x1 - .15]];
    for (const deck of decks) {
      if (deck.z1 < edge - 2 || deck.z0 > edge + 2) continue;
      spans = spans.flatMap(([a, b]) => deck.x0 >= b || deck.x1 <= a ? [[a, b]]
        : [[a, Math.min(deck.x0 - .17, b)], [Math.max(deck.x1 + .17, a), b]]);
    }
    for (const [a, b] of spans) {
      if (b - a < 1.2) continue;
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
          {x:center, y:-.119, z:edge + side * 1.02, sx:span - .009, sy:.102, sz:2.08, color:concrete},
          {x:center, y:-.18, z, sx:span, sy:.32, sz:.38, color:"#716f61"},
          {x:center, y:.14, z, sx:span - .008, sy:.074, sz:.378, color:concrete},
        );
        for (const h of [.44, .7, .98]) {
          const d = h > .9 ? .063 : .041;
          rail.push({ x:center, y:h, z, sx:span, sy:d, sz:d, color:h>.9 ? "#537674" : "#3f625f" });
        }
      }
    }
  }
  return { stone, rail };
}

/** The bank uses the same concrete scan as the city, projected in metres.
 * The low course is horizontal and collects water. The inner face carries a
 * persistent band of algae and seepage from the cap joints. */
export function canalMasonry(bounds: CityRect) {
  const material = createWorldFacadePBR("concrete_wall_007", "#ffffff", 2.35, .62, .91, "floor");
  const weather = material.onBeforeCompile;
  material.customProgramCacheKey = () => "thi-nghe-tide-mark-v2";
  material.onBeforeCompile = (shader, renderer) => {
    weather.call(material, shader, renderer);
    shader.uniforms.uBankLimits = { value: [bounds.z0, bounds.z1] };
    shader.vertexShader = "varying vec2 vJointX;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vJointX = vec2(position.x,.5);
      #ifdef USE_INSTANCING
        vJointX *= length(instanceMatrix[0].xyz);
      #endif
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec2 vJointX;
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
    `);
  };
  return material;
}
