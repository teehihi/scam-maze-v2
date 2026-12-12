// @vitest-environment node
import { readFileSync } from "node:fs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { expect, it } from "vitest";
import { activeSaigonMap } from "../../../citymap/draftCityView";
import { approvedBinhTayLayout, BINH_TAY_ANNEX_DATUM, BINH_TAY_EXPANSION_WINGS,
  BINH_TAY_SOUTH_BAYS, BINH_TAY_SOUTH_TRADE_ROWS } from "./binhTayExpansionPlan";
import { installBinhTayVendorKit } from "./binhTayVendorKit";
import { binhTayVendorSlots, VENDOR_MODELS } from "./binhTayVendorLayout";

it("loads the actual Blender export as four instanced draws and clears the aisle",async()=>{
  const raw=readFileSync("public/assets/saigon/binh-tay/fixtures/annex-vendor-kit.glb");
  expect(raw.byteLength).toBeLessThan(250_000);
  const data=new Uint8Array(raw).buffer;
  const {scene}=await new GLTFLoader().parseAsync(data,"");
  const root=new T.Group();
  const {southShift}=approvedBinhTayLayout(activeSaigonMap(""))!;
  const actual=binhTayVendorSlots(southShift);
  const fresh=(s:typeof actual[number])=>s.kind!=="taped-carton";
  expect(actual.filter(fresh)).toEqual(binhTayVendorSlots().filter(fresh));
  expect(installBinhTayVendorKit(root,scene,actual)).toBe(true);
  const kit=root.getObjectByName("BinhTay-annex-vendor-kit")!;
  expect(kit.children).toHaveLength(4);
  const trans=new T.Matrix4(), bounds=new T.Box3();
  const {x1,z0,z1}=BINH_TAY_EXPANSION_WINGS.canopy;
  for(const kind of VENDOR_MODELS){
    const node=kit.getObjectByName(kind) as T.InstancedMesh;
    expect(node).toBeInstanceOf(T.InstancedMesh);
    expect(node.geometry.getAttribute("color").count).toBeGreaterThan(0);
    const slots=actual.filter(s=>s.kind===kind);
    expect(node.count).toBe(slots.length);
    node.geometry.computeBoundingBox();
    let stackTop=0;
    if(kind==="taped-carton")expect(node.count).toBe(3*BINH_TAY_SOUTH_BAYS.length);
    slots.forEach((s,i)=>{
      node.getMatrixAt(i,trans);
      bounds.copy(node.geometry.boundingBox!).applyMatrix4(trans);
      if(s.kind==="taped-carton"){
        const bay=Math.floor(i/3), dry=i%3!==2;
        const center=BINH_TAY_SOUTH_BAYS[bay]+southShift;
        // In the free end of this particular bay, clear of both the worktop
        // and the reserve sacks. Nothing protrudes towards the public spine.
        const side=(dry ? -1 : 1)*(bay%2 ? -1 : 1);
        for (const z of [bounds.min.z,bounds.max.z]){
          expect((z-center)*side).toBeGreaterThan(.43);
          expect((z-center)*side).toBeLessThan(1.2);
        }
        if(dry)expect(bounds.min.x).toBeGreaterThan(BINH_TAY_SOUTH_TRADE_ROWS.dry);
        else expect(bounds.max.x).toBeLessThan(BINH_TAY_SOUTH_TRADE_ROWS.housewares);
        expect(bounds.min.y).toBeCloseTo(i%3===1 ? stackTop : BINH_TAY_ANNEX_DATUM,4);
        stackTop=bounds.max.y;
        return;
      }
      expect(bounds.min.x).toBeGreaterThan(-35.1);
      expect(bounds.max.x).toBeLessThan(x1-.11);
      expect(bounds.min.z).toBeGreaterThan(z0+.16);
      expect(bounds.max.z).toBeLessThan(z1-.16);
    });
  }
});
