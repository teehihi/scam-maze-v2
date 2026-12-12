// @vitest-environment node
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, it } from "vitest";
import { BINH_TAY_EXPANSION_WINGS } from "./binhTayExpansionPlan";
import { installBinhTayVendorKit } from "./binhTayVendorKit";
import { binhTayVendorSlots, VENDOR_MODELS } from "./binhTayVendorLayout";

it("loads the actual Blender export as four instanced draws and clears the aisle",async()=>{
  const raw=readFileSync("public/assets/saigon/binh-tay/fixtures/annex-vendor-kit.glb");
  expect(raw.byteLength).toBeLessThan(250_000);
  const data=new Uint8Array(raw).buffer;
  const {scene}=await new GLTFLoader().parseAsync(data,"");
  const root=new T.Group();
  expect(installBinhTayVendorKit(root,scene)).toBe(true);
  const kit=root.getObjectByName("BinhTay-annex-vendor-kit")!;
  expect(kit.children).toHaveLength(4);
  const trans=new T.Matrix4(), bounds=new T.Box3();
  const {x1,z0,z1}=BINH_TAY_EXPANSION_WINGS.canopy;
  for(const kind of VENDOR_MODELS){
    const node=kit.getObjectByName(kind) as T.InstancedMesh;
    expect(node).toBeInstanceOf(T.InstancedMesh);
    expect(node.geometry.getAttribute("color").count).toBeGreaterThan(0);
    const slots=binhTayVendorSlots().filter(s=>s.kind===kind);
    expect(node.count).toBe(slots.length);
    node.geometry.computeBoundingBox();
    slots.forEach((s,i)=>{
      if(s.kind==="taped-carton")return;
      node.getMatrixAt(i,trans);
      bounds.copy(node.geometry.boundingBox!).applyMatrix4(trans);
      expect(bounds.min.x).toBeGreaterThan(-35.1);
      expect(bounds.max.x).toBeLessThan(x1-.11);
      expect(bounds.min.z).toBeGreaterThan(z0+.16);
      expect(bounds.max.z).toBeLessThan(z1-.16);
    });
  }
});
