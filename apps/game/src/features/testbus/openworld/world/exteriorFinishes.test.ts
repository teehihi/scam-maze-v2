import { Box3, Group, MeshPhysicalMaterial, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from "three";
import { expect, it } from "vitest";
import { addDoorHardware, addYardDrain } from "./boardingSurfaces";
import { enamelledSteel, stainedOak } from "./exteriorFinishes";
import { streetGlass } from "./streetGlass";
import { SAIGON_SHADER_UNIFORMS } from "./pbrTextures";
import { groundShelterUniforms } from "./groundShelter";
import { disposeScene } from "../simulation/scene-kit";

function prepare(material: MeshStandardMaterial) {
  const shader = {
    vertexShader: ShaderLib.physical.vertexShader,
    fragmentShader: ShaderLib.physical.fragmentShader,
    uniforms: {} as Record<string, unknown>,
  };
  material.onBeforeCompile(shader as Parameters<typeof material.onBeforeCompile>[0], {} as WebGLRenderer);
  return shader;
}

it("reads live film, wind and both roof masks on the same non-refracting pane", () => {
  const glass = new MeshPhysicalMaterial({ transparent: true, opacity: .14, depthWrite: false });
  streetGlass(glass);
  const { uniforms, fragmentShader } = prepare(glass);
  expect(glass.transmission).toBe(0);
  expect(glass.opacity).toBe(.14);
  expect(glass.forceSinglePass).toBe(true);
  expect(uniforms.uGroundCover).toBe(groundShelterUniforms.uGroundCover);
  expect(uniforms.uRiceCanopy).toBe(groundShelterUniforms.uRiceCanopy);
  expect(uniforms.uPaneWater).toBe(SAIGON_SHADER_UNIFORMS.uFilm);
  expect(uniforms.uPaneWind).toBe(SAIGON_SHADER_UNIFORMS.uSurfaceWind);
  expect(uniforms.uPaneTime).toBe(SAIGON_SHADER_UNIFORMS.uTime);
  expect(fragmentShader.indexOf("float paneWet")).toBeGreaterThan(0);
  expect(fragmentShader.indexOf("vec3 bead =")).toBeGreaterThan(fragmentShader.indexOf("#include <normal_fragment_begin>"));
  glass.dispose();
});

it("projects oak colour and relief at one scale and keeps paint distinct from exposed steel", () => {
  const oak = stainedOak();
  const steel = enamelledSteel(new MeshStandardMaterial());
  expect(steel.metalness).toBeLessThan(.1);
  expect(steel.customProgramCacheKey()).not.toBe(oak.customProgramCacheKey());
  const a = prepare(oak), b = prepare(steel);
  expect(oak.map).toBe(oak.bumpMap);
  expect(a.vertexShader).toContain("vBumpMapUv = fuv;");
  expect(a.vertexShader).toContain("fuv /= 1.100;");
  expect(b.uniforms.uGroundCover).toBe(groundShelterUniforms.uGroundCover);
  expect(b.fragmentShader.indexOf("float resolveChips")).toBeGreaterThan(b.fragmentShader.indexOf("float microN"));
  oak.map?.dispose();
  oak.dispose();
  steel.dispose();
});

it("keeps the drainage grate and fixed trim within the approved surfaces", () => {
  const yard = new Group(), unit = new Group();
  addYardDrain(yard, .16, new MeshStandardMaterial());
  const grate = new Box3().setFromObject(yard);
  expect(grate.max.y).toBeCloseTo(.178, 5);
  expect(grate.min.x).toBeCloseTo(17.71);
  expect(grate.max.x).toBeCloseTo(18.29);
  expect(grate.min.z).toBeCloseTo(-11.49);
  expect(grate.max.z).toBeCloseTo(-10.91);
  addDoorHardware(unit, 18.2, 3.2, -14.59, .88, new MeshStandardMaterial(), new MeshStandardMaterial(), false);
  const trim = new Box3().setFromObject(unit);
  expect(trim.max.z).toBeLessThan(-14.51);
  expect(trim.min.y).toBeGreaterThan(3.2);
  expect(trim.max.y).toBeLessThan(5.3);
  disposeScene(yard);
  disposeScene(unit);
});
