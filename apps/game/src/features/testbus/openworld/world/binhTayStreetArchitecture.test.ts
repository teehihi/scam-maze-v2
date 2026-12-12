// @vitest-environment node
import * as T from "three";
import { expect, it } from "vitest";
import { BINH_TAY_EXPANSION_WINGS } from "./binhTayExpansionPlan";
import { BINH_TAY_FRESH_BAYS } from "./binhTayVendorLayout";
import { binhTayShedHeight, buildBinhTayStreetCanopy, decorateBinhTayArcade } from "./binhTayStreetArchitecture";

it("mounts a sloped, indexed perimeter canopy without invoking any resource loader",()=>{
  const root=new T.Group(), lamp=new T.MeshStandardMaterial();
  const holder=buildBinhTayStreetCanopy(root,BINH_TAY_FRESH_BAYS.map(b=>b.z),lamp);
  const shell=holder.children[0] as T.Mesh;
  const geometry=shell.geometry;
  expect(root.getObjectByName("BinhTay-PhanVanKhoe-steel-shed")).toBe(holder);
  expect(geometry.getIndex()).not.toBeNull();
  expect(geometry.getAttribute("position").count).toBeLessThan(9500);
  expect(geometry.getAttribute("color").count).toBe(geometry.getAttribute("position").count);
  const {x0,x1,z0,z1}=BINH_TAY_EXPANSION_WINGS.canopy;
  expect(binhTayShedHeight(x0)-binhTayShedHeight(x1)).toBeCloseTo(.41);
  const bounds=new T.Box3().setFromObject(holder);
  expect(bounds.min.x).toBeGreaterThan(x0-.3);
  expect(bounds.max.x).toBeLessThan(x1+.4);
  expect(bounds.min.z).toBeGreaterThan(z0-.24);
  expect(bounds.max.z).toBeLessThan(z1+.24);
  // No canopy support or rain hardware is hung into the walking volume.
  expect(bounds.min.y).toBeGreaterThanOrEqual(.255); // two downspouts at the external rail only
  const walkthrough = new T.Box3().setFromPoints([new T.Vector3(-36.75,.17,-90.7),new T.Vector3(-34.2,2.43,-50)]);
  for(const mesh of holder.children)
    expect(new T.Box3().setFromObject(mesh).intersectsBox(walkthrough)).toBe(false);
});

it("keeps all arcade adornments above the pedestrian clearance",()=>{
  const root=new T.Group();
  const mat=new T.MeshStandardMaterial();
  decorateBinhTayArcade(root,-37.25,[-73.4,-68.6,-54.3,-49.0],{lintel:mat,recess:mat,slats:mat,sill:mat});
  expect(new T.Box3().setFromObject(root).min.y).toBeGreaterThan(3.0);
  expect(root.children.length).toBeGreaterThan(70);
});
