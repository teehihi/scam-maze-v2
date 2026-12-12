// @vitest-environment node
import {readFileSync} from "node:fs";
import {expect,it} from "vitest";
import * as T from "three";
import {landlordFingers} from "./landlordFingers";

it("ships fifteen non-fused digit joints per hand",()=>{
  const bytes=readFileSync("public/assets/testbus/ow/models/npc-tuan.optimized.glb");
  const glb=JSON.parse(bytes.toString("utf8",20,20+bytes.readUInt32LE(12)));
  const joints=new Set(glb.skins[0].joints.map((i:number)=>glb.nodes[i].name));
  for(const s of ["l","r"]) for(const f of ["thumb","index","middle","ring","pinky"]) for(let i=1;i<=3;i++){
    expect(joints.has(`tuan_${f}_0${i}_${s}`)).toBe(true);
  }
  expect(glb.meshes[0].primitives.length).toBeGreaterThanOrEqual(3);
  expect(bytes.length).toBeLessThan(900_000);
});

it("poses the pointing index independently from the resting middle finger",()=>{
  const hand=new T.Bone();
  for(const f of ["thumb","index","middle","ring","pinky"]){
    let parent=hand;
    for(let i=1;i<=3;i++){
      const joint=new T.Bone();
      joint.name=`tuan_${f}_0${i}_r`;joint.position.set(-.025,0,.01);
      parent.add(joint);parent=joint;
    }
  }
  const fingers=landlordFingers(hand,"r")!;
  fingers.apply(0,1,0);
  const start=fingers.tipOffset(new T.Vector3());
  const mid=hand.getObjectByName("tuan_middle_02_r")!.quaternion.clone();
  fingers.apply(0,1,1);
  expect(fingers.tipOffset(new T.Vector3()).distanceTo(start)).toBeGreaterThan(.005);
  expect(hand.getObjectByName("tuan_middle_02_r")!.quaternion.angleTo(mid)).toBeLessThan(.00001);
});
