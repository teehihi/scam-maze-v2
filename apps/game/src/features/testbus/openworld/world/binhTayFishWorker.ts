import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene } from "../simulation/scene-kit";
import { BINH_TAY_FRESH_BAYS, BINH_TAY_FRESH_BENCH_X, fishShiftOpen } from "./binhTayVendorLayout";
import { FISH_SORT_BENCH } from "./binhTayFishBench";
import { upgradeHumanMaterials } from "../simulation/humanRealism";
import { attachHumanGroundShadow } from "../simulation/humanGroundShadow";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";

const row=BINH_TAY_FRESH_BAYS[1];
const scale={ x:BINH_TAY_FRESH_BENCH_X-.27, y:row.top+.17, z:row.z+.53-row.d*.45 };
const GROUND=BINH_TAY_ANNEX_DATUM;
type Station = {
  id: "sorter" | "weigher";
  x: number; z: number; height: number; yaw: number; radius: number;
  model: string;
  localAsset?: boolean;
};
export const BINH_TAY_FISH_STATIONS = [
  {id:"sorter", x:-31.50, z:-77.57, height:1.56, yaw:-Math.PI/2, radius:18,
    model:"banhmi-vendor.optimized.glb"},
  // At the *end* of the seafood bench, rather than occupying the shallow
  // gap between its rear legs and the stock shelf.
  {id:"weigher", x:-31.81, z:-81.44, height:1.54, yaw:-.93, radius:15,
    model:"npc-linh.optimized.glb"},
] as const satisfies readonly Station[];

export const BINH_TAY_FLORAL_SORTER = {
  ...BINH_TAY_FISH_STATIONS[0], height:1.54,
  model:"assets/saigon/binh-tay/fixtures/fish-seller-floral-rig.glb", localAsset:true,
} as const satisfies Station;

export const BINH_TAY_WET_STALL_WEIGHER = {
  ...BINH_TAY_FISH_STATIONS[1], height:1.57, x:-31.92, z:-81.23, radius:28,
  model:"assets/saigon/binh-tay/fixtures/fish-seller-striped-boots-rig.glb", localAsset:true,
} as const satisfies Station;

export function fishWorkerActive(time:number,x:number,z:number,station:Station=BINH_TAY_FISH_STATIONS[0]) {
  return fishShiftOpen(time) && Math.hypot(x-station.x,z-station.z)<station.radius;
}

type WorkingArm = { upper:T.Bone; fore:T.Bone; hand:T.Bone };
export interface DeliveryPose {
  yaw: number;
  lean: number;
  pitch: number;
  glance: number;
  balance?: number;
  left: T.Vector3;
  right: T.Vector3;
  leftGrip: T.Quaternion;
}
type Rig = { holder:T.Group; spine:T.Bone; head:T.Bone; left:WorkingArm; right:WorkingArm; delivery?: DeliveryPose; applyDelivery?: (cue: DeliveryPose) => void };

// Both directors can stream independently. A delivery borrows this world's actual
// weigher, including her existing skin, feet and collision anchor.
const wetStall = new WeakMap<T.Object3D, Rig>();
function worldOf(node: T.Object3D) {
  while (node.parent) node = node.parent;
  return node;
}
export function wetStallWorker(node: T.Object3D) {
  const world = worldOf(node);
  const rig = wetStall.get(world);
  return rig && worldOf(rig.holder) === world ? rig : undefined;
}
const find=(actor:T.Object3D,...names:string[])=>names.map(name=>actor.getObjectByName(name))
  .find((object):object is T.Bone=>object instanceof T.Bone);
const arm=(actor:T.Object3D,side:"Left"|"Right"):WorkingArm|null=>{
  const suffix=side==="Left"?"l":"r";
  const upper=find(actor,side+"Arm","upperarm_"+suffix);
  const fore=find(actor,side+"ForeArm","lowerarm_"+suffix);
  const hand=find(actor,side+"Hand","hand_"+suffix);
  return upper&&fore&&hand?{upper,fore,hand}:null;
};

function wearWorkApron(scene:T.Group,spine:T.Bone) {
  // A sewn shape (not a solid block) helps the vendor read separately from
  // the base character. Keep it on the rig rather than sliding in world space.
  const g=new T.PlaneGeometry(.38,.56,9,8);
  const pos=g.getAttribute("position");
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i);
    pos.setXYZ(i,x*(y>.1?.83:1),y,.028-.30*x*x+.010*Math.sin(x*37+y*10));
  }
  g.computeVertexNormals();
  const piece=new T.Mesh(g,new T.MeshStandardMaterial({
    color:0x4a6661,roughness:.95,metalness:0,side:T.DoubleSide,
  }));
  piece.name="BinhTay-fish-canvas-apron";
  // npc-linh's body and bones are metre-space after the authored container
  // transform; use the inverse actor-to-bone matrix instead of guessing its scale.
  scene.updateMatrixWorld(true);
  const world=new T.Vector3(0,.63,.11).applyMatrix4(scene.matrixWorld);
  spine.worldToLocal(world);
  piece.position.copy(world);
  spine.add(piece);
}

/** Reuse owned market-adjacent rigs, keeping mission actors independent. */
export function installFishWorker(scene:T.Group,station:Station=BINH_TAY_FISH_STATIONS[0]):Rig|null {
  const left=arm(scene,"Left"), right=arm(scene,"Right"),
    spine=find(scene,"Spine","spine_01"),head=find(scene,"Head","head");
  if(!left || !right || !spine || !head) return null;
  const bread=scene.getObjectByName("BaguetteProp");
  if(bread){bread.removeFromParent();disposeScene(bread);}
  const shape = new T.Box3().setFromObject(scene,true), h=shape.max.y-shape.min.y;
  if(!Number.isFinite(h)||h<.1)return null;
  const scale=station.height/h;
  if(station.id==="weigher"&&!station.localAsset)wearWorkApron(scene,spine);
  scene.scale.multiplyScalar(scale);
  scene.position.set(-scale*(shape.min.x+shape.max.x)*.5,-shape.min.y*scale,0);
  upgradeHumanMaterials(scene);
  scene.traverse(o=>{
    if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=true;}
  });
  const holder=new T.Group();
  holder.name="BinhTay-fish-"+station.id;
  holder.position.set(station.x,GROUND,station.z);
  holder.rotation.y=station.yaw;
  holder.add(scene);
  attachHumanGroundShadow(holder, {sheltered:true, width:.66, length:.55});
  return {holder,spine,head,left,right};
}

export function closestHand(arm:WorkingArm) {
  // Solve two segments in world space with the elbow pointed down and a little
  // sideways; do not pull the mesh or alter its rest-lengths.
  const s=new T.Vector3(),e=new T.Vector3(),h=new T.Vector3(), dir=new T.Vector3(),
    aim=new T.Vector3(),pole=new T.Vector3(), delta=new T.Quaternion(),q=new T.Quaternion();
  const turn=(bone:T.Bone,from:T.Vector3,to:T.Vector3)=>{
    bone.parent!.getWorldQuaternion(q).invert();
    bone.quaternion.premultiply(delta.setFromUnitVectors(from.normalize().applyQuaternion(q),to.normalize().applyQuaternion(q)));
    bone.updateWorldMatrix(false,true);
  };
  const upperRest = arm.upper.quaternion.clone(), foreRest = arm.fore.quaternion.clone();
  return (target:T.Vector3,side:number,yaw?:number)=>{
    // Full-body turns change elbow poles. Always start a two-handed lift from
    // the same bind pose, avoiding accumulated wrist twist after a long pause.
    if (yaw !== undefined) {
      arm.upper.quaternion.copy(upperRest);
      arm.fore.quaternion.copy(foreRest);
    }
    arm.upper.getWorldPosition(s);arm.fore.getWorldPosition(e);arm.hand.getWorldPosition(h);
    const a=s.distanceTo(e),b=e.distanceTo(h);
    if(a<.005||b<.005)return;
    aim.copy(target).sub(s);
    const l=T.MathUtils.clamp(aim.length(),Math.abs(a-b)+.006,a+b-.006);
    aim.normalize();
    const x=(a*a-b*b+l*l)/(2*l),y=Math.sqrt(Math.max(0,a*a-x*x));
    if (yaw === undefined) pole.set(.13,-1,side*.52);
    else pole.set(-side*.52*Math.cos(yaw)-.26*Math.sin(yaw),-1,side*.52*Math.sin(yaw)-.26*Math.cos(yaw));
    pole.addScaledVector(aim,-pole.dot(aim)).normalize();
    dir.copy(aim).multiplyScalar(x).addScaledVector(pole,y);
    turn(arm.upper,e.sub(s),dir);
    arm.fore.getWorldPosition(e);arm.hand.getWorldPosition(h);
    turn(arm.fore,h.sub(e),dir.copy(s).addScaledVector(aim,l).sub(e));
  };
}

// Three batches, then pause with the pan steady to check the dial and
// look back up the aisle. Sample absolute time so streaming never resets work.
export function fishWeighingBeat(time: number) {
  const period = 3 / .21;
  const elapsed = time % (period + 3);
  const hold = elapsed - period;
  return {
    phase: (Math.min(elapsed, period) * .21 + .18) * Math.PI * 2,
    glance: T.MathUtils.smoothstep(hold, .55, 1.1) - T.MathUtils.smoothstep(hold, 2.15, 2.85),
  };
}

function makeVendorTick(rig:Rig,station:Station) {
  const left=closestHand(rig.left), right=closestHand(rig.right);
  const leftTarget=new T.Vector3(),rightTarget=new T.Vector3();
  const spineRest=rig.spine.quaternion.clone(),headRest=rig.head.quaternion.clone();
  const euler=new T.Euler(),delta=new T.Quaternion();
  const pose=(bone:T.Bone,rest:T.Quaternion,x:number,y:number,z:number)=>{
    delta.setFromEuler(euler.set(x,y,z));
    bone.quaternion.copy(rest).multiply(delta);
  };
  const handRest=rig.left.hand.quaternion.clone(), parentQ=new T.Quaternion();
  rig.applyDelivery=(cue)=>{
    rig.holder.rotation.y=cue.yaw;
    pose(rig.spine,spineRest,cue.lean,0,cue.balance ?? 0);
    pose(rig.head,headRest,cue.pitch,cue.glance,0);
    rig.holder.updateWorldMatrix(true,true);
    left(cue.left,-1,cue.yaw);
    right(cue.right,1,cue.yaw);
    rig.left.hand.parent!.getWorldQuaternion(parentQ).invert();
    rig.left.hand.quaternion.copy(parentQ.multiply(cue.leftGrip));
    rig.left.hand.updateWorldMatrix(false,true);
  };
  let lastTick=-1;
  const f=FISH_SORT_BENCH;
  return (hour:number,time:number,x:number,z:number)=>{
    const cue = rig.delivery;
    rig.holder.visible=!!cue || fishWorkerActive(hour,x,z,station);
    if(!rig.holder.visible||cue)return;
    // Off-camera distances and repeated RAF do not tick a mixer or rebuild anything.
    const distant = station === BINH_TAY_WET_STALL_WEIGHER && (x-station.x)**2 + (z-station.z)**2 > 15**2;
    const tick=Math.floor(time*(distant ? 5 : 20));
    if(tick===lastTick)return;
    lastTick=tick;
    rig.holder.rotation.y = station.yaw;
    rig.left.hand.quaternion.copy(handRest);
    if(station.id==="sorter"){
      const cycle=.5-.5*Math.cos((time*.31%1)*Math.PI*2), lift=Math.sin(Math.PI*cycle);
      pose(rig.spine,spineRest,(station.localAsset?.94:.73)+.105*lift,.018*Math.sin(time*1.3),.019);
      pose(rig.head,headRest,-.25+.14*lift,.09*Math.cos(time*.85),0);
      if(station.localAsset){
        leftTarget.set(f.x+.145,f.top+.116,f.z+.11+Math.sin(time*2.1)*.021);
        rightTarget.set(f.x+.122,f.top+.112+lift*.106,f.z-.10-cycle*.224);
      }else{
        leftTarget.set(f.x+.151,f.top+.079,f.z-.035+Math.sin(time*2.1)*.023);
        rightTarget.set(f.x+.105,f.top+.038+lift*.135,f.z+.205-cycle*.392);
      }
    }else{
      // One hand steadies the pan; the other alternates between the nearby fish
      // tray and the scale, including a brief look down at the dial.
      const beat = station.localAsset ? fishWeighingBeat(time) : null;
      const glance = beat?.glance ?? 0;
      const sweep=T.MathUtils.smootherstep(.5-.5*Math.cos(beat?.phase ?? (time*.21+.18)*Math.PI*2),.15,.86);
      const lift=Math.sin(Math.PI*sweep);
      pose(rig.spine,spineRest,(station.localAsset ? .67 : .30)+.115*lift,-.062*Math.sin(time),-.036);
      pose(rig.head,headRest,.22+.067*sweep-.49*glance,.12-.13*lift+.33*glance,.048);
      if(station.localAsset){
        leftTarget.set(scale.x+.25,scale.y+.12,scale.z+.04);
        rightTarget.set(scale.x+.22-.06*sweep,scale.y+.125+lift*.15,scale.z+.05+.32*(1-sweep));
      }else{
        leftTarget.set(scale.x+.19,scale.y-.018,scale.z-.088);
        rightTarget.set(scale.x+.128-sweep*.10,scale.y+.026+lift*.14,scale.z+.38*(1-sweep));
      }
    }
    rig.holder.updateWorldMatrix(true,true);
    // Targets are authored in the workspace model's coordinates, not the world. The canonical
    // hall mounts this reviewed workspace under a translated parent without retuning the reach.
    rig.holder.parent?.localToWorld(leftTarget);
    rig.holder.parent?.localToWorld(rightTarget);
    left(leftTarget,-1);
    right(rightTarget,1);
  };
}

export async function loadBinhTayFishWorker(parent:T.Group,signal:AbortSignal,prototype=false) {
  if(signal.aborted)return undefined;
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const stations: readonly Station[]=prototype?BINH_TAY_FISH_STATIONS:[BINH_TAY_FLORAL_SORTER,BINH_TAY_WET_STALL_WEIGHER];
  const ticks=await Promise.allSettled(stations.map(async station=>{
    const url=station.localAsset?station.model:"assets/testbus/ow/models/"+station.model;
    const {scene}=await loader.loadAsync(`${import.meta.env.BASE_URL}${url}`);
    if(signal.aborted){disposeScene(scene);return undefined;}
    const rig=installFishWorker(scene,station);
    if(!rig){disposeScene(scene);return undefined;}
    return {rig,station,tick:makeVendorTick(rig,station)};
  }));
  const workers=ticks.flatMap(r=>r.status==="fulfilled" && r.value?[r.value]:[]);
  if(signal.aborted){workers.forEach(({rig})=>disposeScene(rig.holder));return undefined;}
  for (const { rig, station } of workers) {
    rig.holder.visible = false;
    parent.add(rig.holder);
    if (station === BINH_TAY_WET_STALL_WEIGHER) wetStall.set(worldOf(parent), rig);
  }
  if(!workers.length)return undefined;
  return (hour:number,time:number,x:number,z:number)=>{
    for(const {tick} of workers)tick(hour,time,x,z);
  };
}
