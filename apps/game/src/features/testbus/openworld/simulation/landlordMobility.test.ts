// @vitest-environment node
import { readFileSync } from "node:fs";
import * as T from "three";
import { expect, it } from "vitest";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { retargetClip, sitClip } from "../../../khupho/world/retarget";
import type { StreetClips } from "./streetClips";
import { createLandlordMobility, landlordMotionPace } from "./landlordMobility";
import { createLandlordNavigation, landlordFootGroundAt } from "./landlordNavigation";
import { createLandlordLivingDriver } from "./landlordLivingDriver";
import { mountLandlordStoreroom } from "../world/landlordStoreroom";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { COURTYARD_Y, FLOOR2_Y, STAIR } from "../world/boardingHouse";

const read = async (name:string) => {
  const bytes=readFileSync(`public/assets/testbus/ow/models/${name}.optimized.glb`);
  const end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString("utf8",20,end));
  json.materials=json.materials.map(()=>({}));
  bytes.fill(32,20,end);
  Buffer.from(JSON.stringify(json)).copy(bytes,20);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(bytes).buffer,"");
};
async function prepare() {
  const [tu,juno]=await Promise.all([read("npc-tuan"),read("juno3")]);
  const clips:StreetClips={walkSpeedAt:h=>h*1.359/1.7};
  for(const name of ["idle","walk"] as const){
    const source=juno.animations.find(clip=>clip.name===name)!;
    expect(source.duration).toBeGreaterThan(.25);
    clips[name]=retargetClip(cloneSkinned(juno.scene),cloneSkinned(tu.scene),source,name);
  }
  const model=tu.scene, rest=cloneSkinned(tu.scene);
  const seat=sitClip(model,.43)!;
  const holder=new T.Group();
  holder.position.set(20,3,-6);
  holder.rotation.y=1.7;
  holder.add(model);
  const mixer=new T.AnimationMixer(model);
  mixer.clipAction(seat).play();
  mixer.update(0);
  const mobility=createLandlordMobility(model,rest,clips);
  mobility.captureSeated();
  const world=(name:string)=>model.getObjectByName(name)!.getWorldPosition(new T.Vector3());
  return {world,rest,holder,model,mobility};
}

it("uses the C rig and authentic retargeted walking clip; restores the exact chair pose", async()=>{
  const {world,holder,model,mobility}=await prepare();
  expect(mobility.canWalk).toBe(true);
  const lead=mobility.seatLead();
  expect(lead).toBeGreaterThan(.17);
  expect(lead).toBeLessThanOrEqual(.30);
  const saved=new Map<T.Bone,{p:T.Vector3;q:T.Quaternion}>();
  model.traverse(n=>{if(n instanceof T.Bone)saved.set(n,{p:n.position.clone(),q:n.quaternion.clone()});});
  const standingHeight=world("pelvis").y+.28;
  const floor=holder.position.y;
  const start=holder.position.clone();
  const offset=new T.Vector3(0,0,lead).applyQuaternion(holder.quaternion);
  const anchors=["foot_l","foot_r"].map(world);
  const boneLength=world("thigh_l").distanceTo(world("calf_l"));
  let maxSlide=0;
  for(let i=0;i<=30;i++){
    const p=i/30;
    holder.position.copy(start).addScaledVector(offset,T.MathUtils.smoothstep(p,0,1));
    mobility.apply({mode:"rise",progress:p,groundY:floor});
    if(p<=.85)for(const [j,name] of ["foot_l","foot_r"].entries()){
      const v=world(name); maxSlide=Math.max(maxSlide,Math.hypot(v.x-anchors[j].x,v.z-anchors[j].z));
    }
    expect(world("thigh_l").distanceTo(world("calf_l"))).toBeCloseTo(boneLength,5);
  }
  expect(maxSlide).toBeLessThan(.030);
  expect(world("pelvis").y).toBeGreaterThan(standingHeight);
  let previous=0, maxLift=[0,0], lift=0;
  const footSpeeds:number[]=[];
  let stored:number[]=[];
  const sample:Array<[T.SkinnedMesh,number[]]>=[], point=new T.Vector3();
  let lowest=Infinity, maxSupportGap=-Infinity;
  model.traverse(n=>{
    if(!(n instanceof T.SkinnedMesh))return;
    const indices=n.geometry.getAttribute("skinIndex"), weights=n.geometry.getAttribute("skinWeight");
    const matches=n.skeleton.bones.map(b=>/^(?:foot|ball)_[lr]$/.test(b.name));
    const picks=[];
    for(let j=0;j<indices.count;j++){
      let mass=0;for(let k=0;k<4;k++)if(matches[indices.getComponent(j,k)])mass+=weights.getComponent(j,k);
      if(mass>=.9)picks.push(j);
    }
    if(picks.length)sample.push([n,picks]);
  });
  const waist=world("pelvis").y;
  const stride=[world("foot_l"),world("foot_r")].map(v=>v.y);
  const path=new T.Vector3(0,0,1).applyQuaternion(holder.quaternion);
  for(let i=0;i<200;i++){
    const d=i/90;
    holder.position.copy(start).add(offset).addScaledVector(path,d);
    mobility.apply({mode:"walk",distance:d,groundY:floor});
    const legs=["foot_l","foot_r"].map(world);
    for(const [j,v] of legs.entries())maxLift[j]=Math.max(maxLift[j],v.y-stride[j]);
    lift=Math.max(lift,Math.abs(world("pelvis").y-waist));
    if(i>1)footSpeeds.push(legs[0].distanceTo(new T.Vector3().fromArray(stored))*90);
    stored=legs[0].toArray();
    holder.updateMatrixWorld(true);
    let localFloor=Infinity;
    for(const [mesh,picks] of sample)for(const j of picks){
      mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld);
      localFloor=Math.min(localFloor,point.y-floor);
    }
    lowest=Math.min(lowest,localFloor);maxSupportGap=Math.max(maxSupportGap,localFloor);
    previous=d;
  }
  expect(lowest).toBeGreaterThan(-.004);
  expect(maxSupportGap).toBeLessThan(.025);
  expect(previous).toBeGreaterThan(2);
  expect(maxLift[0]).toBeGreaterThan(.045);
  expect(maxLift[1]).toBeGreaterThan(.045);
  expect(lift).toBeLessThan(.1);
  const stable=footSpeeds.filter(v=>v<.20).length;
  expect(stable).toBeGreaterThan(20);

  holder.position.copy(start).add(offset);
  mobility.apply({mode:"idle",groundY:floor,time:0});
  for(let i=0;i<=30;i++){
    const p=i/30;
    holder.position.copy(start).addScaledVector(offset,1-T.MathUtils.smoothstep(p,0,1));
    mobility.apply({mode:"sit",progress:p,groundY:floor});
  }
  for(const [bone,{p,q}] of saved){
    expect(bone.position.distanceTo(p)).toBeLessThan(1e-8);
    expect(bone.quaternion.angleTo(q)).toBeLessThan(.001);
  }
  mobility.dispose();
});


it("plants heels at the chair’s post-slide position instead of snapping forward under the desk", async()=>{
  const {world,holder,mobility}=await prepare();
  const floor=holder.position.y;
  const root0=holder.position.clone();
  const along=new T.Vector3(0,0,1).applyQuaternion(holder.quaternion);
  mobility.apply({mode:"rise",progress:0,groundY:floor});
  const before=world("foot_l");
  holder.position.copy(root0).addScaledVector(along,-.30);
  mobility.apply({mode:"rise",progress:0,groundY:floor});
  const newPlant=world("foot_l");
  expect(newPlant.distanceTo(before)).toBeCloseTo(.30,5);
  holder.position.copy(root0).addScaledVector(along,-.30+mobility.seatLead()*.05);
  mobility.apply({mode:"rise",progress:.05,groundY:floor});
  expect(world("foot_l").distanceTo(newPlant)).toBeLessThan(.006);
  mobility.dispose();
});


it("brakes before a tight turn or a stop, without slowing a straight continuation",()=>{
  const walk=landlordMotionPace({distance:3,angle:0});
  expect(walk).toBeCloseTo(.89);
  expect(landlordMotionPace({distance:.05,angle:0})).toBeLessThan(walk*.45);
  expect(landlordMotionPace({distance:.05,angle:0,corner:0})).toBeCloseTo(walk);
  expect(landlordMotionPace({distance:.05,angle:0,corner:1.45})).toBeLessThan(walk*.50);
  expect(landlordMotionPace({distance:3,angle:1.45})).toBe(0);
  expect(landlordMotionPace({distance:3,angle:0,stairs:true})).toBeCloseTo(.56);
});

it("leans through the hips on rising; quiet idle leaves both dialogue joints stable",async()=>{
  const {world,holder,model,mobility}=await prepare();
  const origin=holder.position.clone(),floor=origin.y;
  const direction=new T.Vector3(0,0,1).applyQuaternion(holder.quaternion);
  const lean=()=>world("head").sub(world("pelvis")).normalize().dot(direction);
  const before=lean();
  holder.position.copy(origin).addScaledVector(direction,-.37);
  mobility.apply({mode:"rise",progress:0,groundY:floor});
  holder.position.copy(origin).addScaledVector(direction,-.34);
  mobility.apply({mode:"rise",progress:.30,groundY:floor});
  expect(lean()).toBeGreaterThan(before+.08);
  holder.position.copy(origin).addScaledVector(direction,-.24);
  mobility.apply({mode:"rise",progress:1,groundY:floor});
  mobility.apply({mode:"idle",time:.2,quiet:true,speed:0,groundY:floor});
  const first=["neck_01","head","spine_03","upperarm_l"].map(name=>model.getObjectByName(name)!.quaternion.clone());
  const quietFeet=["foot_l","foot_r"].map(world);
  mobility.apply({mode:"idle",time:1.4,quiet:true,speed:0,groundY:floor});
  for(const [i,n] of ["neck_01","head","spine_03","upperarm_l"].entries())
    expect(first[i].angleTo(model.getObjectByName(n)!.quaternion)).toBeLessThan(.001);
  for(const [i,n] of ["foot_l","foot_r"].entries())expect(world(n).distanceTo(quietFeet[i])).toBeLessThan(.002);
  const bends=["l","r"].map(side=>{
    const shoulder=world(`upperarm_${side}`),elbow=world(`lowerarm_${side}`),wrist=world(`hand_${side}`);
    expect(shoulder.y-wrist.y).toBeGreaterThan(.24);
    return shoulder.sub(elbow).angleTo(wrist.sub(elbow));
  });
  expect(Math.max(...bends)).toBeLessThan(T.MathUtils.degToRad(162));
  expect(Math.abs(bends[0]-bends[1])).toBeGreaterThan(.03);
  mobility.dispose();
});

it("uses visible treads in both directions rather than treating the avatar's whole stair ramp as a ground plane",async()=>{
  const {world,holder,model,mobility}=await prepare();
  const z=(STAIR.z0+STAIR.z1)/2, length=STAIR.xTop-STAIR.xBottom;
  let worst=0, worstSole=0, supported=0, sampled=0;
  const p=new T.Vector3(), soleSamples:Array<[T.SkinnedMesh,number[]]>=[];
  model.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return;
    const tags=node.skeleton.bones.map(b=>/^(foot|ball)_[lr]$/.test(b.name));
    const ix=node.geometry.getAttribute("skinIndex"), w=node.geometry.getAttribute("skinWeight");
    const indices=[];
    for(let k=0;k<ix.count;k++){
      let weight=0;for(let j=0;j<4;j++)if(tags[ix.getComponent(k,j)])weight+=w.getComponent(k,j);
      if(weight>.92)indices.push(k);
    }
    if(indices.length)soleSamples.push([node,indices]);
  });
  for(const dir of [1,-1]){
    holder.rotation.y=Math.PI/2*dir;
    let d=0;
    for(let i=0;i<=500;i++){
      const normalized=i/500;
      const x=STAIR.xBottom+length*(dir>0?normalized:1-normalized);
      const ground=COURTYARD_Y+(FLOOR2_Y-COURTYARD_Y)*(x-STAIR.xBottom)/length;
      holder.position.set(x,ground,z);
      d+=i===0?0:length/500;
      mobility.apply({mode:"walk",distance:d,speed:.56,dt:1/60,groundY:ground,groundAt:(x,z)=>landlordFootGroundAt(x,z,ground),stairDirection:dir});
      let support=Infinity;
      for(const n of ["foot_l","foot_r"]){
        const p=world(n);
        const y=landlordFootGroundAt(p.x,p.z)??ground;
        // Actual ankle pivot above the modeled sandal. This asserts the
        // height of individual feet; skinned sole probes are applied inside
        // the controller after the initial joint solve.
        const gap=p.y-y-.101;
        worst=Math.min(worst,gap);
        support=Math.min(support,Math.abs(gap));
      }
      if(i>20&&i<480){sampled++;if(support<.055)supported++;}
      holder.updateMatrixWorld(true);
      for(const [mesh,indices] of soleSamples)for(const k of indices){
        mesh.getVertexPosition(k,p).applyMatrix4(mesh.matrixWorld);
        const tread=landlordFootGroundAt(p.x,p.z)??ground;
        let delta=p.y-tread;
        if(delta<0){
          // Signed contact depth is the nearer of the tread top or a
          // riser face. A vertex .5 mm past a 169 mm riser is not buried
          // 169 mm into the concrete.
          let lo=p.x-.18,hi=p.x;
          if((landlordFootGroundAt(lo,p.z)??ground)<=p.y){
            for(let k=0;k<10;k++){
              const at=(lo+hi)*.5;
              if((landlordFootGroundAt(at,p.z)??ground)>p.y)hi=at;
              else lo=at;
            }
            delta=Math.max(delta,-(p.x-lo));
          }
        }
        worstSole=Math.min(worstSole,delta);
      }
    }
    expect(model.getObjectByName("thigh_l")!.scale.toArray()).toEqual([1,1,1]);
  }
  expect(worst).toBeGreaterThan(-.012);
  expect(worstSole).toBeGreaterThan(-.014);
  expect(supported/sampled).toBeGreaterThan(.92);
  mobility.dispose();
});


it("stops through a short gait blend instead of snapping from a full swing to idle",async()=>{
  const {holder,model,mobility}=await prepare();
  const start=holder.position.clone(), path=new T.Vector3(0,0,1).applyQuaternion(holder.quaternion);
  const thigh=model.getObjectByName("thigh_l")!;
  let prior=thigh.quaternion.clone(),d=0, stopJump=0;
  for(let i=0;i<180;i++){
    const dt=1/60, speed=i<92?.89:T.MathUtils.lerp(.89,0,T.MathUtils.smoothstep(i,92,147));
    d+=speed*dt;
    holder.position.copy(start).addScaledVector(path,d);
    mobility.apply({mode:i>146?"idle":"walk",groundY:start.y,distance:d,speed,dt,time:i*dt});
    if(i>=135&&i<=158)stopJump=Math.max(stopJump,prior.angleTo(thigh.quaternion));
    prior.copy(thigh.quaternion);
  }
  expect(stopJump).toBeLessThan(.18);
  mobility.dispose();
});

it("keeps both real ankle pivots downstairs through the desk → lock route and turn back to Alex",async()=>{
  const {holder,world,mobility}=await prepare();
  const anchor=STORY_NPC_MAP.landlord_q10.worldAnchor!;
  holder.position.set(anchor.x,anchor.y,anchor.z);
  holder.rotation.y=anchor.yaw;
  const storage=mountLandlordStoreroom(new T.Scene());
  const nav=createLandlordNavigation();
  const actor=createLandlordLivingDriver(holder,nav,mobility,undefined,storage);
  const player=new T.Vector3(20.73,anchor.y,-11.89);
  const dt=1/30;
  let high=-Infinity,low=Infinity,near=0,turn=0,arrived=false;
  const door=new T.Vector3().copy(nav.points.storage);
  for(let frame=1;frame<=1150;frame++){
    storage.step(dt,player);
    actor.tick({dt,time:frame*dt,hour:19.45,player,narrative:false,playerNearby:false,
      rain:0,returnVisit:"meet",engaged:actor.readyForReturn});
    const legs=["foot_l","foot_r"].map(name=>world(name).y-holder.position.y);
    high=Math.max(high,...legs);
    low=Math.min(low,...legs);
    if(holder.position.distanceToSquared(door)<.0001)arrived=true;
    if(arrived)near++;
    if(actor.readyForReturn && ++turn>45)break;
  }
  expect(turn).toBeGreaterThan(45);
  expect(storage.state().locked).toBe(true);
  expect(near).toBeGreaterThan(100);
  expect(high).toBeLessThan(.35);
  expect(low).toBeGreaterThan(.04);
  actor.dispose();
});
