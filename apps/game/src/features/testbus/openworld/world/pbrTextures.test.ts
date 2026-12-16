import { readFileSync } from "node:fs";
import { MeshStandardMaterial, NoColorSpace, ShaderLib, SRGBColorSpace, type WebGLRenderer } from "three";
import { expect, it } from "vitest";
import { createRealTreeBarkPBR, injectTropicalWeathering, SAIGON_SHADER_UNIFORMS } from "./pbrTextures";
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

it("reuses the two street bark images across repeat variants without sharing their UV scales", () => {
  const original = createRealTreeBarkPBR(1, 1);
  const branches = createRealTreeBarkPBR(1, 3);
  const second = createRealTreeBarkPBR(1, 3);
  for (const [slot, file, size, colorSpace] of [
    ["map", "avenue-bark.png", 512, SRGBColorSpace],
    ["normalMap", "avenue-bark-normal.png", 256, NoColorSpace],
  ] as const) {
    const texture = branches[slot]!;
    expect(texture).toBe(second[slot]);
    expect(texture.source).toBe(original[slot]!.source);
    expect(texture.repeat.toArray()).toEqual([1, 3]);
    expect(original[slot]!.repeat.toArray()).toEqual([1, 1]);
    expect(texture.colorSpace).toBe(colorSpace);
    expect(texture.userData.src).toBe("/assets/testbus/ow/images/drive-look/" + file);
    const png = readFileSync("public" + texture.userData.src);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
  for (const material of [original, branches, second]) material.dispose();
});
