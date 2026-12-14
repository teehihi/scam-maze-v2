import * as T from "three";
import { expect, it } from "vitest";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { approvedBinhTayLayout, BINH_TAY_EXPANSION_WINGS, BINH_TAY_NEW_COURT } from "./binhTayExpansionPlan";
import { BINH_TAY } from "./binhTaySite";
import { binhTayRainRoofs, MARKET_RAIN_ROOF_LIMIT, underMarketRoof } from "./binhTayRainShelter";
import { groundShelterUniforms } from "./groundShelter";
import { RealisticRainSystem } from "./RealisticRainSystem";

function layout() {
  const approved = approvedBinhTayLayout(activeSaigonMap(""));
  if (!approved) throw new Error("Expected the built-in approved market");
  return approved;
}
const midpoint = (r: {x0:number; x1:number; z0:number; z1:number}) => [(r.x0+r.x1)/2, (r.z0+r.z1)/2] as const;

it("shelters pedestrians and floors without covering the open courts or street", () => {
  const approved = layout(), roofs = binhTayRainRoofs(approved);
  const dry = (x: number, z: number, y = 1.7) => underMarketRoof(roofs, x, y, z);
  expect(roofs.length).toBeLessThanOrEqual(MARKET_RAIN_ROOF_LIMIT);
  for (const r of [approved.south, ...Object.values(approved.infill), BINH_TAY_EXPANSION_WINGS.west, BINH_TAY_EXPANSION_WINGS.canopy]) {
    const [x,z] = midpoint(r);
    expect(dry(x,z)).toBe(true);
    expect(dry(x,z,0.03)).toBe(true);
    expect(dry(x,z,8)).toBe(false);
  }
  expect(dry(-25, BINH_TAY.entry - 5)).toBe(true);
  const [sx,sz]=midpoint(approved.south);
  expect(dry(sx,sz,6.15)).toBe(true);
  expect(dry(approved.south.x0-.40,sz,6.15)).toBe(false);
  expect(dry(...midpoint(BINH_TAY.court))).toBe(false);
  expect(dry(...midpoint(BINH_TAY_NEW_COURT))).toBe(false);
  expect(dry(midpoint(approved.south)[0],approved.south.z1+2)).toBe(false);
});

it("shares shelter state across streaks, ground splashes and low mist", () => {
  const scene = new T.Scene();
  const rain = new RealisticRainSystem(scene, true, true);
  const roofs = binhTayRainRoofs(layout());
  rain.setMarketRainRoofs(roofs);
  const masked: T.ShaderMaterial[] = [];
  scene.traverse(obj => {
    const mat = (obj as T.Mesh).material;
    if (mat instanceof T.ShaderMaterial && mat.uniforms.uMarketRoofCount) masked.push(mat);
  });
  expect(masked).toHaveLength(3);
  for (const mat of masked) {
    expect(mat.vertexShader).toContain("vMarketRainWorld = ");
    expect(mat.fragmentShader).toContain("if (underMarketCover(vMarketRainWorld) || underCityCover(vMarketRainWorld) || underRiceCanopy(vMarketRainWorld)) discard;");
    expect(mat.uniforms.uMarketRoofCount.value).toBe(roofs.length);
    expect(mat.uniforms.uMarketRoofEaves.value[0]).toBeCloseTo(roofs[0].eave);
  }
  rain.dispose();
});

it("uses one sheltered instanced draw for spray and its ground wave",()=>{
  const scene = new T.Scene();
  const rain = new RealisticRainSystem(scene, true, true);
  const eye = new T.Vector3(10, 1.78, -8);
  const impacts: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>[] = [];
  scene.traverse(o=>{
    if (o instanceof T.Mesh && o.geometry.getAttribute("aSpOff")) impacts.push(o);
  });
  expect(impacts).toHaveLength(1);
  const [hit] = impacts;
  rain.update(1,eye,1,.8,0,0,.8,.6,.41);
  expect(hit.material.forceSinglePass).toBe(true);
  expect(hit.material.uniforms.uFilm.value).toBe(.41);
  expect(hit.material.vertexShader).toContain("vMarketRainWorld = worldPos");
  expect(hit.geometry.index?.count).toBe(12);
  expect(hit.geometry.instanceCount).toBe(rain.diagnostics().splashes);
  const full = rain.diagnostics().streaks;
  rain.update(1.05,eye,.25,.25,.1,0);
  expect(rain.diagnostics().streaks).toBeLessThan(full/4);
  rain.update(1.10,eye,0,.25,.1,0);
  expect(rain.diagnostics().splashes).toBe(0);
  rain.dispose();
});

it("moves the vendor roof with the actual opening, including after a field rebuild", () => {
  const rain = new RealisticRainSystem(new T.Scene(), true, true);
  const canopy = { x: -113, y: 2.1, z: 231, radius: 1.5, rise: .32 };
  const eye = new T.Vector3(canopy.x, 1.7, canopy.z);
  rain.setRiceRainCover(canopy);
  rain.setCityRainCovers([]);
  rain.update(1, eye, .8, .2, .01, 0);
  expect(rain.diagnostics().roofSurface).toBe("awning");
  expect(rain.covered(canopy.x, 2.29, canopy.z)).toBe(true);
  expect(rain.covered(canopy.x + 1.3, 2.29, canopy.z)).toBe(false);
  expect(rain.covered(canopy.x + 1.45, 1, canopy.z + 1.45)).toBe(false);
  expect(groundShelterUniforms.uRiceCanopy.value.toArray()).toEqual([-113,231,2.1,1.5]);
  rain.setRiceRainCover();
  rain.update(2, eye, .8, .2, .01, 0);
  expect(rain.diagnostics().shelter).toBe(0);
  expect(groundShelterUniforms.uRiceCanopy.value.w).toBe(0);
  rain.dispose();
});

it("does not clear the current cover when an old world finishes disposing", () => {
  const old = new RealisticRainSystem(new T.Scene(), true);
  old.setCityRainCovers([]);
  const live = new RealisticRainSystem(new T.Scene(), true);
  live.setCityRainCovers([]);
  live.setRiceRainCover({ x: -113, y: 2, z: 231, radius: 1.3, rise: .4 });
  const texture = groundShelterUniforms.uGroundCover.value;
  old.dispose();
  expect(groundShelterUniforms.uGroundCover.value).toBe(texture);
  expect(groundShelterUniforms.uRiceCanopy.value.w).toBe(1.3);
  live.dispose();
  expect(groundShelterUniforms.uGroundCover.value).toBeNull();
});

it("preserves district roofs and open gaps when a late awning enters the shared field", () => {
  const rain = new RealisticRainSystem(new T.Scene(), true, true);
  const roof = { x0: -112, x1: -104, z0: 226, z1: 232, roofY: 11, surface: "showroom" } as const;
  const umbrella = { x0: -102, x1: -100, z0: 228, z1: 230, roofY: 2.22, surface: "awning" } as const;
  try {
    rain.setCityRainCovers([roof]);
    const field = groundShelterUniforms.uGroundCover.value;
    rain.addCityRainCovers([]);
    expect(groundShelterUniforms.uGroundCover.value).toBe(field);
    rain.addCityRainCovers([umbrella]);
    expect(rain.diagnostics().canopies).toBe(2);
    expect(rain.covered(-110, 10, 229)).toBe(true);
    expect(rain.covered(-103, 1, 229)).toBe(false);
    expect(rain.covered(-101, 1, 229)).toBe(true);
    expect(rain.covered(-101, 3, 229)).toBe(false);
    rain.update(1, new T.Vector3(-110, 1.7, 229), .8, .3, 0, 0);
    expect(rain.roofSurface).toBe("showroom");
    rain.update(2, new T.Vector3(-101, 1.7, 229), .8, .3, 0, 0);
    expect(rain.roofSurface).toBe("awning");
    rain.setCityRainCovers([]);
    expect(rain.covered(-101, 1, 229)).toBe(false);
  } finally {
    rain.dispose();
  }
});
