import { MeshStandardMaterial, ShaderLib, type WebGLRenderer } from "three";
import { expect, it } from "vitest";
import { injectTropicalWeathering, SAIGON_SHADER_UNIFORMS } from "./pbrTextures";
import { groundShelterUniforms } from "./groundShelter";

function build(mode: "wall" | "floor", scale?: number) {
  const mat = new MeshStandardMaterial();
  injectTropicalWeathering(mat, mode, .9, scale);
  const shader = {
    vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader,
    uniforms: {} as Record<string, unknown>,
  };
  mat.onBeforeCompile(shader as Parameters<typeof mat.onBeforeCompile>[0], {} as WebGLRenderer);
  return { ...shader, key: mat.customProgramCacheKey() };
}

it("uses the same transformed point for every plaster texture, including instances", () => {
  const { vertexShader: s, key } = build("wall",2.85);
  expect(s.indexOf("instanceMatrix * surfacePoint")).toBeGreaterThan(0);
  expect(s.indexOf("vSaigonWorld =")).toBeGreaterThan(s.indexOf("instanceMatrix * surfacePoint"));
  expect(s.indexOf("fuv /= 2.850")).toBeGreaterThan(s.indexOf("vSaigonWorld ="));
  for (const uv of ["vMapUv", "vNormalMapUv", "vRoughnessMapUv"]) expect(s).toContain(uv + " = fuv;");
  expect(key).not.toBe(build("wall",2.2).key);
  expect(build("wall").vertexShader).not.toContain("fuv");
});

it("keeps the material film and roof fields live across rain and wind changes", () => {
  const wall = build("wall"), tile = build("floor");
  for (const material of [wall, tile]) {
    expect(material.uniforms.uGroundCover).toBe(groundShelterUniforms.uGroundCover);
    expect(material.uniforms.uSaigonFilm).toBe(SAIGON_SHADER_UNIFORMS.uFilm);
  }
  expect(wall.uniforms.uSurfaceWind).toBe(SAIGON_SHADER_UNIFORMS.uSurfaceWind);
  expect(wall.uniforms.uSaigonStanding).toBeUndefined();
  expect(tile.uniforms.uSaigonStanding).toBe(SAIGON_SHADER_UNIFORMS.uStandingWater);
  expect(tile.uniforms.uSurfaceWind).toBeUndefined();
});
