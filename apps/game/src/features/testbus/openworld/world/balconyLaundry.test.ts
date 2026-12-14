// @vitest-environment node
import { expect, it, vi } from "vitest";
import { Group, ShaderLib, type MeshStandardMaterial, type WebGLRenderer } from "three";
import { balconyLaundry, laundryGeometry } from "./balconyLaundry";
import { mergeStaticMeshesByMaterial } from "./meshBatcher";
import { windField } from "./windField";
import { windShelterUniforms } from "./windShelter";

it("attaches the cloth to the balcony line with folded hems and two rigid pegs per piece", () => {
  const geometry = laundryGeometry();
  const { position, normal, color, uv } = geometry.attributes;
  expect(color.count).toBe(position.count);
  const atLine = new Set<number>();
  let high = -Infinity, low = Infinity, upperDepth = 0, lowerDepth = 0, pegs = 0;
  for (let i=0;i<position.count;++i) {
    const y = position.getY(i), depth = Math.abs(position.getZ(i));
    if (y > .02) {
      expect(uv.getY(i)).toBe(1);
      pegs++;
    }
    if (y === 0) {
      atLine.add(Math.round(position.getX(i) / .88));
      upperDepth = Math.max(upperDepth,depth);
      expect(uv.getY(i)).toBe(1);
    }
    if (uv.getY(i) === 0) lowerDepth = Math.max(lowerDepth,depth);
    high = Math.max(high,y);
    low = Math.min(low,y);
    expect(Number.isFinite(normal.getX(i))).toBe(true);
  }
  expect([...atLine]).toEqual([0,1,2,3,4]);
  expect(pegs).toBe(10*12);
  expect(upperDepth).toBe(0);
  expect(lowerDepth).toBeGreaterThan(.018);
  expect(low).toBeGreaterThan(-.89);
  expect(high).toBeLessThan(.06);
  geometry.dispose();
});

it("retains one material batch and identical lee and gust inputs in the shadow pass", () => {
  const wind = {time:{value:1},amp:{value:.45}};
  const mesh = balconyLaundry(5.35,wind);
  const root = new Group();
  root.add(mesh);
  mergeStaticMeshesByMaterial(root);
  expect(root.getObjectByName(mesh.name)).toBe(mesh);
  expect(mesh.geometry.hasAttribute("color")).toBe(true);
  const depth = mesh.customDepthMaterial!;
  for (const [material,lib] of [[mesh.material,ShaderLib.standard],[depth,ShaderLib.depth]] as const) {
    const shader = { ...lib, uniforms: {} } as Parameters<MeshStandardMaterial["onBeforeCompile"]>[0];
    material.onBeforeCompile(shader,{} as WebGLRenderer);
    expect(shader.uniforms.uWindShelter).toBe(windShelterUniforms.uWindShelter);
    expect(shader.uniforms.uStreetWind).toBe(windField);
    expect(shader.uniforms.uLaundryTime).toBe(wind.time);
    expect(shader.vertexShader).toContain("transformed.xz += swing");
  }
  const release = vi.spyOn(depth,"dispose");
  mesh.geometry.dispose();
  mesh.material.dispose();
  expect(release).toHaveBeenCalledOnce();
});
