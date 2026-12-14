import { MeshStandardMaterial, ShaderLib, type WebGLRenderer } from "three";
import { describe, expect, it } from "vitest";
import { LTT_EAST_LANDING, LTT_EAST_ZEBRAS } from "../simulation/lttMidblockCrossing";
import { BOULEVARD_ROAD_MIRRORS, roadMirrorEnabled, selectRoadMirror, SURVEY_ROAD_MIRROR } from "./saigonRoadMirrors";
import { installRoadPaint, installSaigonRoadWeather, setSaigonRoadWetness } from "./saigonRoadWeather";

const build = (dryFinish: "city" | "survey", animateRain = true) => {
  const mat = new MeshStandardMaterial();
  const uniforms = { uWetness: { value: 0.65 }, uNight: { value: 0 }, uRain: { value: 0 }, uTime: { value: 0 } };
  installSaigonRoadWeather(mat, uniforms, { dryFinish, animateRain });
  const shader = { vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader, uniforms: {} };
  mat.onBeforeCompile(shader as Parameters<typeof mat.onBeforeCompile>[0], {} as WebGLRenderer);
  return { shader, mat, uniforms };
};

describe("Saigon wet road look", () => {
  it("retains dry differences but shares the saturated material response", () => {
    const city = new MeshStandardMaterial(), survey = new MeshStandardMaterial();
    setSaigonRoadWetness(city, 0, "city");
    setSaigonRoadWetness(survey, 0, "survey");
    expect([city.roughness, city.metalness]).toEqual([0.84, 0.06]);
    expect([survey.roughness, survey.metalness]).toEqual([0.89, 0.02]);
    setSaigonRoadWetness(city, 1, "city");
    setSaigonRoadWetness(survey, 1.1, "survey");
    expect(city.roughness).toBeCloseTo(0.32, 8);
    expect(city.metalness).toBeCloseTo(0.38, 8);
    expect(survey.roughness).toBeCloseTo(city.roughness, 8);
    expect(survey.metalness).toBeCloseTo(city.metalness, 8);
  });

  it("keeps both city quality paths free of axis tracks and contour cracks", () => {
    for (const animateRain of [true, false]) {
      const { shader } = build("city", animateRain);
      expect(shader.fragmentShader).not.toMatch(/trackX|trackZ|tarCrack/);
      expect(shader.fragmentShader).toContain("if (grainWeight > 0.0)");
      expect(shader.fragmentShader).toContain("roadPuddle = smoothstep");
    }
  });

  it("adds one main-pass ripple normal in daylight or night, without a texture read", () => {
    for (const finish of ["city", "survey"] as const) {
      const { shader, uniforms } = build(finish);
      const fragment = shader.fragmentShader;
      expect(shader.uniforms).toMatchObject({ uRoadWet: uniforms.uWetness, uRoadRain: uniforms.uRain });
      expect(shader.vertexShader).toContain("vRoadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz");
      const rippleStart = fragment.indexOf("if (uRoadRain > 0.02 && roadPuddle > 0.08");
      const rippleEnd = fragment.indexOf("#include <clearcoat_normal_fragment_begin>", rippleStart);
      expect(rippleStart).toBeGreaterThan(fragment.indexOf("#include <normal_fragment_maps>"));
      expect(rippleEnd).toBeGreaterThan(rippleStart);
      const ripple = fragment.slice(rippleStart, rippleEnd);
      expect(ripple).toContain("eyeDistSq < 1024.0");
      expect(ripple).toContain("normal = normalize(normal + mat3(viewMatrix)");
      expect(ripple).not.toMatch(/uRoadNight|texture2D|sampler|for \(/);
    }
  });

  it("resolves aggregate in world metres on both tiers before film flattens the grain",()=>{
    for (const animateRain of [true,false]) {
      const {shader} = build("city",animateRain);
      expect(shader.fragmentShader).toContain("textureGrad(uRoadAggregate,stoneUV,stoneDx,stoneDy)");
      expect(shader.fragmentShader).toContain("stoneSlope * (1.-.64*roadFilm) * (1.-roadPuddle)");
    }
  });

  it("keeps basic pooled gloss but compiles out ripple normals on the software fallback", () => {
    const shader = build("city", false).shader.fragmentShader;
    expect(shader).toContain("roadWetRoughness");
    expect(shader).not.toContain("rippleSlope");
    expect(build("city", false).mat.customProgramCacheKey()).not.toBe(build("city").mat.customProgramCacheKey());
    expect(build("survey").shader.fragmentShader).not.toContain("trackX");
  });
});

describe("near-road planar mirror pilot", () => {
  it("only covers actual asphalt on the two authored east boulevard patches", () => {
    for (const [i, region] of BOULEVARD_ROAD_MIRRORS.entries()) {
      const asphalt = LTT_EAST_ZEBRAS[i];
      expect(region.z).toBe(asphalt.z);
      expect(region.width / 2).toBeLessThan(LTT_EAST_LANDING.roadHalfWidth);
      expect(region.x - region.length / 2).toBeGreaterThan(0);
      expect(region.x + region.length / 2).toBeLessThan(50); // before the Hải Triều overlap
      expect(region.eastWest).toBe(true);
    }
  });
  it("retains one owner until leaving the wider exit band and never activates a distant mirror", () => {
    const [d32, dbp] = BOULEVARD_ROAD_MIRRORS;
    expect(selectRoadMirror(-7, -76, undefined, true)).toBe(SURVEY_ROAD_MIRROR);
    expect(selectRoadMirror(32, -76, undefined, true)).toBe(d32);
    expect(selectRoadMirror(32, -147, d32, true)).toBe(dbp);
    expect(selectRoadMirror(54, -76, undefined, true)).toBeUndefined();
    expect(selectRoadMirror(54, -76, d32, true)).toBe(d32);
    expect(selectRoadMirror(56, -76, d32, true)).toBeUndefined();
    expect(selectRoadMirror(32, -76, d32, false)).toBeUndefined();
    expect(selectRoadMirror(430, -390, undefined, true)).toBeUndefined();
  });
  it("does not invoke dynamic reflections when dry, on Low or indoors", () => {
    expect(roadMirrorEnabled(false, true, "medium", 1, 1.6)).toBe(true);
    expect(roadMirrorEnabled(false, true, "medium", 0, 1.6)).toBe(false);
    expect(roadMirrorEnabled(false, true, "low", 1, 1.6)).toBe(false);
    expect(roadMirrorEnabled(true, true, "medium", 1, 1.6)).toBe(false);
    expect(roadMirrorEnabled(false, false, "medium", 1, 1.6)).toBe(false);
    expect(roadMirrorEnabled(false, true, "medium", 1, 0)).toBe(false);
  });
});

it("preserves the native road paint map and shares film and canopy coverage", () => {
  const material = new MeshStandardMaterial();
  const film = { value: .48 };
  const zero = { value: 0 };
  installRoadPaint(material, { uFilm: film, uWetness: zero, uNight: zero, uRain: zero, uTime: zero });
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  expect(shader.uniforms.uPaintFilm.value).toBe(.48);
  expect(shader.fragmentShader).toContain("#include <map_fragment>");
  expect(shader.vertexShader).toContain("instanceMatrix * marking");
  expect(shader.fragmentShader).toContain("groundExposure(vMark)");
  expect(material.userData.saigonGround).toBe(true);
});
