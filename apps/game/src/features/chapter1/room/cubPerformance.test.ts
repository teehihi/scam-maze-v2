// @vitest-environment node
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { it, expect, vi } from "vitest";
import { poseDriver } from "./chapterSuperCub";
import { cubExpression, cubOfferBeat, marketTake } from "../../testbus/openworld/simulation/marketFace";
import { cubTracks } from "../../testbus/openworld/simulation/cubTracks.generated";
import { mission02VoiceUrl } from "../voice/mission02Voice";

it("binds the 41 authentic takes only; Alex, missing English and ended playback are silent",()=>{
  expect(Object.keys(cubTracks)).toHaveLength(41);
  for(const [key,take] of Object.entries(cubTracks)) {
    const [locale,id] = key.split(":");
    const url=mission02VoiceUrl(id,locale==="vi"?"vi":"en")!;
    expect(createHash("sha256").update(readFileSync("public"+url)).digest("hex")).toBe(take.sha256);
    expect(marketTake("driver",id,{time:.1,clipUrl:url})).toBe(take);
    expect(marketTake("driver",id,null)).toBeUndefined();
    expect(marketTake("driver",id,{time:.2,clipUrl:"alex.mp3"})).toBeUndefined();
    expect(take.keys.at(-1)?.[1]).toBe("-");
    expect(new Set(take.keys.map(k=>k[1])).size).toBeGreaterThan(2);
  }
  expect(marketTake("driver","m02.driver.stop",{time:0,clipUrl:"/en/lines/driver.stop.0.mp3"})).toBeUndefined();
});
it("distinguishes the solicitation, surcharge and Alex's response without bobbing",()=>{
  const id="m02.driver.opening", clipUrl=mission02VoiceUrl(id,"vi")!;
  expect(cubOfferBeat(id,{time:.8,clipUrl})).toBeGreaterThan(.6);
  expect(cubOfferBeat(id,{time:2,clipUrl})).toBe(0);
  expect(cubOfferBeat(id,null)).toBe(0);
  const friendly=cubExpression("m02.driver.opening",true);
  const demanding=cubExpression("m02.driver.stop",true);
  expect(friendly.smile).toBeGreaterThan(0);
  expect(demanding.smile).toBeLessThan(0);
  expect(cubExpression("m02.driver.stop",false).brow).toBeGreaterThan(demanding.brow);
});
it("tracks both grips through steering and plants the actual skinned shoe at rest",async()=>{
  vi.stubGlobal("self",globalThis);
  vi.stubGlobal("Image", class { height=1; onload!:()=>void; set src(_url:string){queueMicrotask(()=>this.onload());} });
  vi.stubGlobal("createImageBitmap",async()=>({width:1,height:1}));
  try {
    const load=async (path:string)=>(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(Uint8Array.from(readFileSync("public/assets/"+path)).buffer,"")).scene;
    const person=await load("testbus/ow/models/npc-driver.optimized.glb");
    const bike=await load("chapter1/vehicles/super-cub-rig.glb");
    const pivot=bike.getObjectByName("steering_pivot")!;
    const inverse=pivot.quaternion.clone().invert();
    const apply=poseDriver(person,pivot);
    if(!apply)throw Error("Driver IK unavailable");
    let max=0;
    for(let i=0;i<=120;i++){
      pivot.rotation.y=.42*(i/60-1);
      apply(0);
      person.updateMatrixWorld(true);
      for(const sign of [-1,1]){
        const hand=person.getObjectByName(sign===1?"hand_l":"hand_r")!;
        const palm=new T.Vector3(sign*.063,-.054,0).applyQuaternion(hand.getWorldQuaternion(new T.Quaternion()))
          .add(hand.getWorldPosition(new T.Vector3()));
        const grip=new T.Vector3(sign*.29,1.07,.33).sub(pivot.position).applyQuaternion(inverse)
          .applyQuaternion(pivot.quaternion).add(pivot.position);
        max=Math.max(max,palm.distanceTo(grip));
      }
    }
    apply(1);
    person.updateMatrixWorld(true);
    const y=new T.Box3().setFromObject(person,true).min.y-new T.Box3().setFromObject(bike,true).min.y;

    expect(max).toBeLessThan(.003);
    expect(Math.abs(y)).toBeLessThan(.002);
  } finally {vi.unstubAllGlobals();}
});
