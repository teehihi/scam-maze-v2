import { MeshStandardMaterial } from "three";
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

/** Weathering from a persistent damp waterline and runoff below the cap.
 * Use the same moisture film as the path on both sides of the canal. */
export function canalMasonry(wetness: { value: number }, bounds: CityRect) {
  const material = new MeshStandardMaterial({ roughness: .9, metalness: 0 });
  material.customProgramCacheKey = () => "thi-nghe-tide-mark-v1";
  material.onBeforeCompile = shader => {
    shader.uniforms.uBankWet = wetness;
    shader.uniforms.uBankLimits = {value: [bounds.z0, bounds.z1]};
    shader.vertexShader = "varying vec3 vBankPoint;\n" + shader.vertexShader.replace("#include <project_vertex>", `
      #include <project_vertex>
      vec4 bankPoint = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        bankPoint = instanceMatrix * bankPoint;
      #endif
      vBankPoint = (modelMatrix * bankPoint).xyz;
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec3 vBankPoint;
      uniform float uBankWet;
      uniform vec2 uBankLimits;
      float cementGrain(vec2 p) {
        vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
    ` + shader.fragmentShader.replace("#include <roughnessmap_fragment>", /* glsl */ `
      #include <roughnessmap_fragment>
      vec3 w = vBankPoint;
      float bankFleck = cementGrain(floor(vec2(w.x + w.y, w.z - w.y) * 198.));
      float detail = 1. - smoothstep(.003, .016, length(fwidth(w)));
      float waterSide = 1. - smoothstep(-.064, .15, w.y + .017 * sin(w.x*2.13));
      waterSide *= step(uBankLimits.x, w.z) * step(w.z, uBankLimits.y);
      float leak = cementGrain(floor(vec2(w.x * 12., w.z * .8)));
      float damp = max(waterSide, uBankWet * mix(.58, .93, leak));
      diffuseColor.rgb *= mix(vec3(1.), vec3(.42,.47,.36), waterSide)
                        * (1.-.22*damp) * (1.+.17*(bankFleck-.5)*detail);
      roughnessFactor = mix(roughnessFactor, .45, damp);
    `);
  };
  return material;
}
