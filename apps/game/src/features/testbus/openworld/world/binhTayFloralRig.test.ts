// @vitest-environment node
import {readFileSync} from "node:fs";
import {describe,expect,it,vi} from "vitest";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import { FISH_SORT_BENCH } from "./binhTayFishBench";
import { loadBinhTayFishWorker, BINH_TAY_FLORAL_SORTER, BINH_TAY_WET_STALL_WEIGHER } from "./binhTayFishWorker";

const asset = new URL("../../../../../public/assets/saigon/binh-tay/fixtures/fish-seller-floral-rig.glb",import.meta.url);
const wetAsset = new URL("fish-seller-striped-boots-rig.glb",asset);
function glbForMotion(url = asset){
  const file=readFileSync(url);
  expect(file.byteLength).toBeLessThan(1_200_000);
  const jsonLen=file.readUInt32LE(12);
  const j=JSON.parse(file.subarray(20,20+jsonLen).toString().trimEnd());
  expect(j.materials).toHaveLength(1);
  expect(j.images).toHaveLength(3);
  expect(j.skins).toHaveLength(1);
  expect(j.skins[0].joints).toHaveLength(22);
  expect(j.meshes[0].primitives[0].attributes).toHaveProperty("TEXCOORD_0");
  // For CPU-only motion QA keep the identical inverse binds, skin weights and
  // geometry bytes; omit image decoding since Node has no WebGL image surface.
  for(const k of ["materials","textures","images","samplers","extensionsUsed","extensionsRequired"])delete j[k];
  for(const mesh of j.meshes)for(const primitive of mesh.primitives)delete primitive.material;
  const source=Buffer.from(JSON.stringify(j));
  const size=Math.ceil(source.length/4)*4;
  const bin=file.subarray(20+jsonLen);
  const out=Buffer.alloc(20+size+bin.length,32);
  file.copy(out,0,0,20);
  out.writeUInt32LE(out.length,8);out.writeUInt32LE(size,12);
  source.copy(out,20);bin.copy(out,20+size);
  return Uint8Array.from(out).buffer;
}

describe("real Bình Tây vendor skins",()=>{
 it.each([[0,0,0],[-15.6,-.011,-64.8]])("loads both replacement rigs, animates hands, and keeps standing feet planted (offset %f,%f,%f)",async(ox,oy,oz)=>{
  const loaded=await new GLTFLoader().parseAsync(glbForMotion(),"");
  const wet=await new GLTFLoader().parseAsync(glbForMotion(wetAsset),"");
  const parse=vi.spyOn(GLTFLoader.prototype,"loadAsync").mockImplementation(async url=>url.includes("-striped-boots-")?wet:loaded);
  try {
   const parent=new T.Group(), {x,z}=BINH_TAY_FLORAL_SORTER;
   parent.position.set(ox,oy,oz);
   const tick=await loadBinhTayFishWorker(parent,new AbortController().signal);
   expect(tick).toBeDefined();
   expect(parse.mock.calls[0][0]).toContain("fish-seller-floral-rig.glb");
   expect(parse.mock.calls[1][0]).toContain("fish-seller-striped-boots-rig.glb");
   expect(parent.children).toHaveLength(2);
   const actor=parent.children[0],hand=actor.getObjectByName("RightHand")!,
     foot=actor.getObjectByName("RightFoot")!;
   expect(hand).toBeInstanceOf(T.Bone);expect(foot).toBeInstanceOf(T.Bone);
   const positions:T.Vector3[]=[],feet:T.Vector3[]=[],distances:number[]=[];
   for(let i=0;i<34;i++){
     const t=i*.1;
     tick!(9,t,x,z);
     positions.push(hand.getWorldPosition(new T.Vector3()));
     feet.push(foot.getWorldPosition(new T.Vector3()));
     const cycle=.5-.5*Math.cos((t*.31%1)*Math.PI*2),lift=Math.sin(Math.PI*cycle),f=FISH_SORT_BENCH;
     const target=new T.Vector3(f.x+.122+ox,f.top+.112+lift*.106+oy,f.z-.10-cycle*.224+oz);
     distances.push(positions.at(-1)!.distanceTo(target));
   }
   expect(Math.max(...positions.map(p=>p.distanceTo(positions[0])))).toBeGreaterThan(.14);
   expect(Math.max(...feet.map(p=>p.distanceTo(feet[0])))).toBeLessThan(.01);
   expect(feet[0].y).toBeGreaterThan(.18);
   expect(feet[0].y).toBeLessThan(.28);
   expect(Math.max(...distances)).toBeLessThan(.13);
   const weigher=parent.getObjectByName("BinhTay-fish-weigher")!, wrist=weigher.getObjectByName("RightHand")!, shoe=weigher.getObjectByName("RightFoot")!;
   expect(weigher.getObjectByName("BinhTay-fish-canvas-apron")).toBeUndefined();
   const wristStarts:number[][]=[],feetStarts:T.Vector3[]=[];
   for(let i=0;i<=48;i++){
      tick!(9,5+i*.1,BINH_TAY_WET_STALL_WEIGHER.x,BINH_TAY_WET_STALL_WEIGHER.z);
      wristStarts.push(wrist.getWorldPosition(new T.Vector3()).toArray());
      feetStarts.push(shoe.getWorldPosition(new T.Vector3()));
   }
   expect(Math.max(...wristStarts.map(([a,b,c])=>Math.hypot(a-wristStarts[0][0],b-wristStarts[0][1],c-wristStarts[0][2])))).toBeGreaterThan(.17);
   expect(Math.max(...feetStarts.map(p=>p.distanceTo(feetStarts[0])))).toBeLessThan(.01);
   expect(weigher.visible).toBe(true);
   tick!(19,12,x,z);
   expect(weigher.visible).toBe(false);
   expect(actor.visible).toBe(false);
  } finally{parse.mockRestore();}
 });
});
