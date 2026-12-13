import * as T from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import type { StreetClips } from "./streetClips";
import { createLandlordArmPose } from "./landlordArmPose";

export interface LandlordMobilityInput {
  mode: "rise" | "walk" | "idle" | "sit";
  /** Normalized rise/sit transition. At 0 a rise is still seated. */
  progress?: number;
  /** Cumulative, non-decreasing world distance travelled during this walk. */
  distance?: number;
  /** Time in seconds for idle. Walk phase is distance-driven, not time-driven. */
  time?: number;
  /** World floor height below the actor. The route/collider owns this value. */
  groundY?: number;
  /** Measured walk speed and seconds since the last sample; omit for clip QA. */
  speed?: number;
  dt?: number;
  /** Optional exact tread surface under an individual foot. */
  groundAt?: (x: number,z: number)=>number|undefined;
  stairDirection?: number;
  /** Stand attentively without a stock idle bob during conversation. */
  quiet?: boolean;
}

/** Root steering limits in metres/sec; the graph still owns clearance.
 * A soft approach speed prevents freezing a full-stride foot at a corner. */
export function landlordMotionPace({distance,angle,corner,stairs,blocked,narrative}:{
  distance:number; angle:number; corner?:number; stairs?:boolean; blocked?:boolean;narrative?:boolean;
}){
  const gait=(stairs ? .56 : .89)*(narrative?1.10:1);
  if(blocked)return 0;
  const softTurn=1-T.MathUtils.smoothstep(Math.abs(angle),.18,1.20);
  const carry=corner===undefined?0:gait*(1-.79*T.MathUtils.smoothstep(Math.abs(corner),.20,1.70));
  const approach=Math.sqrt(carry*carry+2*(stairs ? .88 : 1.48)*Math.max(0,distance-.009));
  return Math.min(gait*softTurn,approach);
}

const clamp = T.MathUtils.clamp;
const smooth = T.MathUtils.smoothstep;
const CAPTURE_FRAMES = 96;
const locomotionBone = /^(pelvis|spine_0[123]|neck_01|head|(?:clavicle|upperarm|lowerarm|hand|thigh|calf|foot|ball)_[lr]|tuan_fore_twist_\d+_[lr]|tuan_(?:thumb|index|middle|ring|pinky)_\d+_[lr])$/;
const sides = ["l", "r"] as const;
function bonesOf(root: T.Object3D) {
  const bones = new Map<string, T.Bone>();
  root.traverse(n => { if (n instanceof T.Bone && locomotionBone.test(n.name)) bones.set(n.name,n); });
  return bones;
}
function ignoreRootMotion(clip: T.AnimationClip, keepBob: boolean, pelvisRest: T.Vector3) {
  const n = clip.clone();
  n.tracks = n.tracks.filter(track => {
    const key=track.name.split(".")[0];
    // The conversation faces are layered on a stable idle neck/head.
    return locomotionBone.test(key) && (keepBob || (key!=="head" && key!=="neck_01"));
  });
  const p = n.tracks.find(track => track.name === "pelvis.position");
  if (p instanceof T.VectorKeyframeTrack) {
    const fromY = p.values[1];
    for (let i=0; i<p.values.length; i+=3) {
      p.values[i] = pelvisRest.x;
      p.values[i+1] = pelvisRest.y + (keepBob ? clamp(p.values[i+1]-fromY, -.033, .033) : 0);
      p.values[i+2] = pelvisRest.z;
    }
  }
  return n;
}
function relaxedDigit(name:string, bone:T.Bone) {
  const label=/^tuan_(thumb|index|middle|ring|pinky)_0([123])_[lr]$/.exec(name);
  if(!label)return null;
  const dir=(bone.children.find(n=>n instanceof T.Bone)?.position??bone.position).clone().normalize();
  const flex=new T.Vector3().crossVectors(dir,new T.Vector3(0,-1,0)).normalize();
  const amount=label[1]==="thumb"?[.06,.09,.07]:[.12,.23,.15];
  return bone.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(flex,amount[+label[2]-1]));
}
function jointMap(rest: T.Object3D, actor: T.Object3D) {
  const target = bonesOf(actor);
  const source = bonesOf(rest);
  return [...source.entries()].flatMap(([name, from]) => {
    const to = target.get(name);
    return to ? [{
      from, to, seatQ:to.quaternion.clone(), seatP:to.position.clone(),
      restQ:from.quaternion.clone(), restP:from.position.clone(),
      relaxed:relaxedDigit(name,from),

    }] : [];
  });
}

interface Stance {
  minHeight: number;
  heightRange: number;
  stroke: number;
  weight: Float32Array;
}
function stanceOf(samples: T.Vector3[]): Stance {
  const size=samples.length;
  const ys=samples.map(p=>p.y);
  const minHeight=Math.min(...ys), heightRange=Math.max(.014,Math.max(...ys)-minHeight);
  const weight=Float32Array.from(samples.map((p,i)=>{
    const velocity=samples[(i+1)%size].z-samples[(i+size-1)%size].z;
    // A stance foot is near the floor and travels backwards relative to
    // the moving torso. A low swing foot must not reacquire a ground lock.
    return (1-smooth(p.y,minHeight+heightRange*.12,minHeight+heightRange*.38))
      * (1-smooth(velocity,-.002,.007));
  }));
  const zs=samples.filter((_,i)=>weight[i]>.64).map(p=>p.z);
  const stroke=zs.length>2?Math.max(...zs)-Math.min(...zs):0;
  return {minHeight,heightRange,stroke,weight};
}

function soleProbes(rest:T.Object3D, posed:T.Object3D, floor:number) {
  const meshes = new Map<T.BufferGeometry,T.SkinnedMesh>();
  posed.traverse(node=>{if(node instanceof T.SkinnedMesh)meshes.set(node.geometry,node);});
  type Probe={mesh:T.SkinnedMesh;idx:number;y:number};
  const probes = [new Map<string,Probe>(),new Map<string,Probe>()];
  const toe: Array<Probe&{z:number}|undefined>=[undefined,undefined];
  const heel: Array<Probe&{z:number}|undefined>=[undefined,undefined];

  const p=new T.Vector3();
  rest.traverse(node=>{
    if(!(node instanceof T.SkinnedMesh))return;
    const instance=meshes.get(node.geometry);
    if(!instance)return;
    const indices=node.geometry.getAttribute("skinIndex"), weights=node.geometry.getAttribute("skinWeight");
    if(!indices||!weights)return;
    const slot=node.skeleton.bones.map(b=>/^(?:foot|ball)_l$/.test(b.name)?0:/^(?:foot|ball)_r$/.test(b.name)?1:-1);
    for(let j=0;j<indices.count;j++){
      let left=0,right=0;
      for(let k=0;k<4;k++){
        const id=slot[indices.getComponent(j,k)], w=weights.getComponent(j,k);
        if(id===0)left+=w;else if(id===1)right+=w;
      }
      if(Math.max(left,right)<.75)continue;
      node.getVertexPosition(j,p).applyMatrix4(node.matrixWorld);
      const side=left>right?0:1,foot=probes[side];
      // Toe and heel sidewalls can be above the lowest bind sole yet still
      // touch a vertical riser during ankle roll. Keep the silhouette tips.
      if(p.y<=floor+.068){
        if(!toe[side]||p.z>toe[side]!.z)toe[side]={mesh:instance,idx:j,y:p.y,z:p.z};
        if(!heel[side]||p.z<heel[side]!.z)heel[side]={mesh:instance,idx:j,y:p.y,z:p.z};
      }
      if(p.y>floor+.027)continue;

      // Keep the lowest true skinned vertex in each small heel/toe cell
      // instead of sampling the whole mesh every game frame.
      const key=`${Math.floor(p.x/.037)}:${Math.floor(p.z/.039)}`;
      if(!foot.has(key)||p.y<foot.get(key)!.y)foot.set(key,{mesh:instance,idx:j,y:p.y});
    }
  });
  return probes.map((m,i)=>[...m.values(),...([toe[i],heel[i]].filter((p): p is Probe&{z:number}=>!!p))]);
}

/** The ankle is near the back of the sole, not its center. Give the heel
 * and the longer toe some landing room on the actual flat part of a tread.
 * Treat the 10 mm terracotta nosing as the same tread, not another riser. */
function treadAnkle(x:number,z:number,direction:number,groundAt:NonNullable<LandlordMobilityInput["groundAt"]>) {
  const y=groundAt(x,z);
  if(y===undefined)return x;
  let hi=x,lo=x;
  for(let i=1;i<=17;i++){
    const p=x+i*.01,h=groundAt(p,z);
    if(h===undefined||Math.abs(h-y)>.095)break;
    hi=p;
  }
  for(let i=1;i<=17;i++){
    const p=x-i*.01,h=groundAt(p,z);
    if(h===undefined||Math.abs(h-y)>.095)break;
    lo=p;
  }
  const min=lo+(direction>0 ? .069 : .138),max=hi-(direction>0 ? .138 : .069);
  if(max<min)return (lo+hi)*.5;
  return clamp(x,min,max);
}

function fitLeg(root: T.Object3D, thigh: T.Bone, calf: T.Bone, foot: T.Bone) {
  const hip=new T.Vector3(), knee=new T.Vector3(), ankle=new T.Vector3(), axis=new T.Vector3();
  const bend=new T.Vector3(), joint=new T.Vector3(), end=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3();
  const q=new T.Quaternion(), inv=new T.Quaternion();
  const turn=(base:T.Bone, from:T.Vector3, to:T.Vector3)=>{
    base.parent!.getWorldQuaternion(inv).invert();
    q.setFromUnitVectors(from.normalize().applyQuaternion(inv),to.normalize().applyQuaternion(inv));
    base.quaternion.premultiply(q).normalize();
    base.updateWorldMatrix(false,true);
  };
  return (target:T.Vector3, orientation:T.Quaternion) => {
    thigh.getWorldPosition(hip);
    calf.getWorldPosition(knee);
    foot.getWorldPosition(ankle);
    const upper=hip.distanceTo(knee), lower=knee.distanceTo(ankle);
    const to=target.distanceTo(hip);
    if (!(upper>.01 && lower>.01 && to>.01)) return;
    const d=clamp(to,Math.abs(upper-lower)+.002,upper+lower-.0005);
    axis.copy(target).sub(hip).normalize();
    bend.copy(knee).sub(hip).addScaledVector(axis,-bend.dot(axis));
    if (bend.lengthSq()<1e-8) {
      root.getWorldQuaternion(q);
      bend.set(0,0,1).applyQuaternion(q).addScaledVector(axis,-bend.dot(axis));
    }
    bend.normalize();
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    joint.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
    end.copy(hip).addScaledVector(axis,d);
    turn(thigh,a.copy(knee).sub(hip),b.copy(joint).sub(hip));
    calf.getWorldPosition(knee);
    foot.getWorldPosition(ankle);
    turn(calf,a.copy(ankle).sub(knee),b.copy(end).sub(knee));
    foot.parent!.getWorldQuaternion(inv).invert();
    foot.quaternion.copy(inv.multiply(orientation)).normalize();
    foot.updateWorldMatrix(false,true);
  };
}

/** Play verified street retarget clips on the C landlord's existing skeleton.
 * A private sampler owns blend weights; the live model never has a second
 * animation mixer competing with the courtyard/face controllers. */
export function createLandlordMobility(model: T.Object3D, restModel: T.Object3D, clips: StreetClips) {
  const sample = cloneSkinned(restModel);
  const map = jointMap(sample,model);
  const origin = model.parent ?? model;
  const source=bonesOf(sample), bones=bonesOf(model);
  sample.updateMatrixWorld(true);
  const baseBox=new T.Box3().setFromObject(sample,true);
  const height=baseBox.getSize(new T.Vector3()).y;
  const pelvis=source.get("pelvis");
  const clipsReady=pelvis &&
    sides.every(s=>source.has(`foot_${s}`) && bones.has(`thigh_${s}`) && bones.has(`calf_${s}`) && bones.has(`foot_${s}`));
  if (!clipsReady || !pelvis) return { canWalk:false, captureSeated(){}, seatLead:()=>0, apply(_input:LandlordMobilityInput){}, dispose(){} };

  const mixer=new T.AnimationMixer(sample);
  const walk=clips.walk && ignoreRootMotion(clips.walk,true,pelvis.position);
  const idle=clips.idle && ignoreRootMotion(clips.idle,false,pelvis.position);
  const walkAction=walk?.duration && mixer.clipAction(walk), idleAction=idle?.duration && mixer.clipAction(idle);
  let current:T.AnimationAction|null=null;
  const evaluate=(action:T.AnimationAction|undefined|0, t:number)=>{
    if (action !== current) {
      current?.stop();
      // An idle clip is optional; resetting all locos also restores walk-
      // omitted helper bones instead of leaking a pose after a state switch.
      for (const item of map) { item.from.quaternion.copy(item.restQ); item.from.position.copy(item.restP); }
      current=action || null;
      current?.reset().play();
    }
    if (current) mixer.setTime(t);
    sample.updateMatrixWorld(true);
  };
  const tmp=new T.Vector3();
  const basis=new T.Quaternion(), rot=new T.Quaternion();
  const probes=soleProbes(sample,model,baseBox.min.y);
  const standingArms=sides.flatMap(side=>{
    const upper=source.get(`upperarm_${side}`),fore=source.get(`lowerarm_${side}`),hand=source.get(`hand_${side}`);
    return upper&&fore&&hand?[{solver:createLandlordArmPose(sample,{upper,fore,hand},side),side,upper,fore,hand}]:[];
  });
  const parts=sides.map(side=>{
    const ref=source.get(`foot_${side}`)!;
    const foot=bones.get(`foot_${side}`)!;
    const thigh=bones.get(`thigh_${side}`)!;
    const calf=bones.get(`calf_${side}`)!;
    const contact=ref.getWorldPosition(new T.Vector3());
    const floorOffset=contact.y-baseBox.min.y;
    return {ref,foot,solve:fitLeg(origin,thigh,calf,foot), floorOffset,
      restForward:contact.z, groundQ:ref.getWorldQuaternion(new T.Quaternion()),
      seatAt:new T.Vector3(), seatQ:new T.Quaternion(), riseAt:new T.Vector3(),
      locked:false, lockAt:new T.Vector3(), lockQ:new T.Quaternion(),
      standAt:new T.Vector3(), stance:null as Stance|null,
    };
  });
  let cycleDistance = walk ? (walk.duration*clips.walkSpeedAt(height)) : 0;
  if (walkAction && walk) {
    for (const p of parts) p.stance=stanceOf(Array.from({length:CAPTURE_FRAMES},(_,i)=>{
      evaluate(walkAction,walk.duration*i/CAPTURE_FRAMES);
      return p.ref.getWorldPosition(new T.Vector3());
    }));
    const measured=parts.reduce((sum,p)=>sum+(p.stance?.stroke??0),0);
    // The juno3 reference kinematics establish cadence, but a wider seated
    // body may have different projected stride length after retarget.
    // Clamp only absurd asset measurements; route still owns all movement.
    if (measured>.25 && cycleDistance>.1)
      cycleDistance=clamp(measured/.86,cycleDistance*.66,cycleDistance*1.25);
  }
  evaluate(idleAction,0);
  const scratch=new T.Vector3(), shoulder=new T.Vector3(), elbow=new T.Vector3();
  const palm=new T.Vector3(), knuckles=new T.Vector3();
  for(const {solver,side,upper,fore,hand} of standingArms){
    const s=side==="l"?1:-1;
    sample.worldToLocal(upper.getWorldPosition(shoulder));
    sample.worldToLocal(fore.getWorldPosition(elbow));
    sample.worldToLocal(hand.getWorldPosition(scratch));
    const arm=shoulder.distanceTo(elbow)+elbow.distanceTo(scratch);
    // Palms face loose toward the thighs, not rigidly face-forward.
    // Leave each arm a different small elbow bend and height.
    scratch.copy(shoulder).add(new T.Vector3(.018*s,-arm*(s>0 ? .96 : .93),s>0 ? .024 : .049));
    solver.solve(scratch,palm.set(-s,-.06,.12),knuckles.set(-s*.07,-.97,.12).normalize());
  }
  const baseIdle=map.map(item=>({q:item.from.quaternion.clone(),p:item.from.position.clone()}));
  let lead=0, mode: LandlordMobilityInput["mode"]|null=null, lastDistance=-1;
  let gaitWeight=0, phaseTurns=0;
  const at=new T.Vector3(), down=new T.Vector3(), footQ=new T.Quaternion();
  const quietFeet=[new T.Vector3(),new T.Vector3()];
  const captured=[new T.Vector3(),new T.Vector3()], stanceScores=[0,0], stanceWeights=[0,0];
  const groundWeights=[0,0];
  const plantedP=[new T.Vector3(),new T.Vector3()], plantedQ=[new T.Quaternion(),new T.Quaternion()];
  const pelvisTo=bones.get("pelvis");
  const trunk=["spine_01","spine_02","spine_03"].map(key=>bones.get(key));
  const leaning=new T.Vector3(1,0,0), hipAdvance=new T.Vector3();
  const deskLean=new T.Quaternion();
  const hipPoint=new T.Vector3(), kneePoint=new T.Vector3(), bodyWorld=new T.Vector3();
  const active=sides.map(s=>[bones.get(`thigh_${s}`)!,bones.get(`calf_${s}`)!] as const);
  const release=()=>{for (const p of parts) p.locked=false;};
  function captureSeated() {
    origin.updateWorldMatrix(true,true);
    for (const item of map) {
      item.seatQ.copy(item.to.quaternion);
      item.seatP.copy(item.to.position);
    }
    for (const p of parts) {
      p.foot.getWorldPosition(p.seatAt);
      p.riseAt.copy(p.seatAt);
      p.foot.getWorldQuaternion(p.seatQ);
    }
    // The knees sit ahead of the pelvis in the approved chair pose. The
    // actor route advances this much while standing to stay over the heels.
    lead=clamp(parts.reduce((sum,p)=>sum+origin.worldToLocal(tmp.copy(p.seatAt)).z-p.restForward,0)/2,0,.30);
    mode=null;
    release();
    gaitWeight=0;
    phaseTurns=0;
    lastDistance=-1;
  }
  function lowerPelvis() {
    if(!pelvisTo?.parent)return;
    let lowerBy=0;
    for(const [i,p] of parts.entries()){
      const [hip,knee]=active[i];
      hip.getWorldPosition(hipPoint);knee.getWorldPosition(kneePoint);
      const reach=hipPoint.distanceTo(kneePoint)+kneePoint.distanceTo(p.foot.getWorldPosition(at))-.001;
      const target=plantedP[i];
      const h=Math.hypot(hipPoint.x-target.x,hipPoint.z-target.z);
      lowerBy=Math.max(lowerBy,hipPoint.y-target.y-Math.sqrt(Math.max(0,reach*reach-h*h)));
    }
    if(lowerBy>0){
      pelvisTo.getWorldPosition(bodyWorld);
      bodyWorld.y-=Math.min(lowerBy,.044);
      pelvisTo.position.copy(pelvisTo.parent.worldToLocal(bodyWorld));
      origin.updateWorldMatrix(true,true);
    }
  }
  function solveFeet() {
    for(const [i,p] of parts.entries()){
      const target=plantedP[i], orientation=plantedQ[i];
      if(target.distanceToSquared(p.foot.getWorldPosition(at))>1e-9||
          orientation.angleTo(p.foot.getWorldQuaternion(rot))>1e-5) p.solve(target,orientation);
    }
  }
  const measured=new T.Vector3();
  const refresh = [...new Set(probes.flatMap(side=>side.map(p=>p.mesh)))];
  function apply(input:LandlordMobilityInput) {
    const next=input.mode, d=Math.max(0,input.distance??0);
    const progress=clamp(input.progress??0,0,1);
    const dt=clamp(input.dt??1/60,0,.12);
    const stair=clamp(input.stairDirection??0,-1,1);
    const easedSpeed=input.speed!==undefined;
    const walkingInPlace=next==="idle"&&gaitWeight>.008&&!input.quiet;
    const groundMotion=next==="walk"||walkingInPlace;
    if ((next!==mode && !(easedSpeed&&(next==="walk"||next==="idle")&&(mode==="walk"||mode==="idle"))) ||
        (next==="walk"&&d<lastDistance)) {
      release();
      if(next==="sit")for(const p of parts)p.foot.getWorldPosition(p.standAt);
    }
    if(next==="walk"&&cycleDistance){
      // Match one left/right swing to two actual .267 m treads, without
      // jumping phase when the root transitions onto the staircase.
      const stride=T.MathUtils.lerp(cycleDistance,.5333,Math.abs(stair));
      const delta=lastDistance<0||d<lastDistance?0:Math.min(.24,d-lastDistance);
      phaseTurns=T.MathUtils.euclideanModulo(phaseTurns+delta/stride,1);
      gaitWeight=easedSpeed?T.MathUtils.damp(gaitWeight,smooth(input.speed!,.035,.44),11,dt):1;
    }else if(next==="idle"&&easedSpeed&&!input.quiet){
      gaitWeight=T.MathUtils.damp(gaitWeight,0,13,dt);
    }else gaitWeight=0;
    mode=next;
    if(next==="walk")lastDistance=d;
    const phase=easedSpeed?phaseTurns:(cycleDistance?T.MathUtils.euclideanModulo(d/cycleDistance,1):0);
    const gaitClipped=groundMotion&&gaitWeight>.008&&!!walkAction&&!!walk;
    if(gaitClipped&&walk)evaluate(walkAction,phase*walk.duration);
    else {
      if(next==="idle")release();
      evaluate(idleAction,next==="idle"&&!input.quiet&&idle?.duration?(input.time??0)%idle.duration:0);
    }
    const phaseBlend=T.MathUtils.smootherstep(progress,0,1);
    const upright=next==="rise"?phaseBlend:next==="sit"?1-phaseBlend:1;
    for(const [i,item] of map.entries()){
      const arm=/^(?:upperarm|lowerarm|hand|tuan_fore_twist_\d+)_[lr]$/.test(item.to.name);
      const q=item.relaxed??(next==="idle"&&!gaitClipped&&arm?baseIdle[i].q:item.from.quaternion);
      if(gaitClipped&&gaitWeight<.999){
        item.to.quaternion.slerpQuaternions(baseIdle[i].q,q,gaitWeight);
        item.to.position.lerpVectors(baseIdle[i].p,item.from.position,gaitWeight);
      }else{
        item.to.quaternion.slerpQuaternions(item.seatQ,q,upright);
        item.to.position.lerpVectors(item.seatP,item.from.position,upright);
      }
    }
    if((next==="rise"||next==="sit")&&progress>0&&progress<1){
      // Raise from the hips only after inclining the trunk over the planted
      // feet; use a shallow hip hinge while lowering back onto the cushion.
      // Envelope lands exactly at zero, preserving the authored C seated pose.
      const lean=next==="rise" ? smooth(progress,.015,.24)*(1-smooth(progress,.44,.94))
        : smooth(progress,.06,.36)*(1-smooth(progress,.63,1));
      for(const [i,spine] of trunk.entries())spine?.quaternion.multiply(deskLean.setFromAxisAngle(leaning,lean*[.105,.087,.048][i]));
      if(pelvisTo?.parent){
        origin.getWorldQuaternion(basis);
        pelvisTo.getWorldPosition(bodyWorld).add(hipAdvance.set(0,-.014,.026).applyQuaternion(basis).multiplyScalar(lean));
        pelvisTo.position.copy(pelvisTo.parent.worldToLocal(bodyWorld));
      }
    }
    origin.updateWorldMatrix(true,true);
    // Progress zero also covers the interval where the chair and still-
    // seated actor slide back together. Plant where the feet actually are
    // after that slide, not under the desk where the transition began.
    if(next==="rise"&&progress<=1e-5){
      for(const p of parts)p.foot.getWorldPosition(p.riseAt);
      return;
    }
    // At the sit endpoint the driver may still return the whole chair.
    if (upright<1e-5) return;
    const weightShift=next==="idle"&&!gaitClipped&&Math.abs(stair)<.1&&pelvisTo?.parent;
    if(weightShift&&pelvisTo?.parent){
      for(const [i,p] of parts.entries())p.foot.getWorldPosition(quietFeet[i]);
      origin.getWorldQuaternion(basis);
      const sway=input.quiet?0:.004*Math.sin((input.time??0)*1.18);
      pelvisTo.getWorldPosition(bodyWorld).add(hipAdvance.set(.021+sway,-.013,.006).applyQuaternion(basis));
      pelvisTo.position.copy(pelvisTo.parent.worldToLocal(bodyWorld));
      trunk[1]?.quaternion.multiply(deskLean.setFromAxisAngle(hipAdvance.set(0,0,1),.022));
      origin.updateWorldMatrix(true,true);
    }
    const floor=input.groundY??origin.getWorldPosition(tmp).y;
    origin.getWorldQuaternion(basis);
    if(groundMotion){
      const scaled=phase*CAPTURE_FRAMES, a=Math.floor(scaled)%CAPTURE_FRAMES;
      for(const [i,p] of parts.entries()){
        p.foot.getWorldPosition(captured[i]);
        const w=p.stance?.weight;
        stanceWeights[i]=w?T.MathUtils.lerp(w[a],w[(a+1)%CAPTURE_FRAMES],scaled%1):0;
        // Retargeting proportional joints can lift both raw ankles between
        // support phases. Preserve the strong authored plant, or select the
        // lower plausible supporting foot; never turn this walk into a hop.
        const tread=input.groundAt?.(captured[i].x,captured[i].z)??floor;
        stanceScores[i]=captured[i].y-tread-stanceWeights[i]*.054;
      }
    }
    const bestSupport=Math.min(...stanceScores);
    for(const [i,p] of parts.entries()){
      p.foot.getWorldPosition(at);
      p.foot.getWorldQuaternion(footQ);
      down.copy(weightShift?quietFeet[i]:at);
      const tread=input.groundAt?.(at.x,at.z)??floor;
      const plane=tread+p.floorOffset;
      if (next==="rise") {
        const support=1-smooth(progress,.85,1);
        down.lerp(p.riseAt,support);
        footQ.slerp(p.seatQ,support);
      } else if (next==="sit") {
        // Any approach error is corrected by a short foot adjustment
        // before bending to the seat, not by dragging both heels at once.
        const step=smooth(progress,.035+i*.06,.32+i*.06);
        down.copy(p.standAt).lerp(p.riseAt,step);
        down.y+=Math.sin(Math.PI*step)*.025;
        footQ.slerp(p.seatQ,step);
      } else if(groundMotion && p.stance) {
        const settled=1-gaitWeight;
        const w=Math.max(stanceWeights[i],1-smooth(stanceScores[i]-bestSupport,.005,.027),settled);
        const walkingLift=clamp(at.y-(floor+p.floorOffset),0,.165);
        groundWeights[i]=w;
        const plant=()=>{
          p.lockAt.copy(at);
          if(Math.abs(stair)>.1&&input.groundAt)p.lockAt.x=treadAnkle(at.x,at.z,stair,input.groundAt);
          p.lockAt.y=(input.groundAt?.(p.lockAt.x,p.lockAt.z)??floor)+p.floorOffset;
        };
        if(!p.locked && w>.50){
          p.locked=true; plant(); p.lockQ.copy(basis).multiply(p.groundQ);
        }
        if (p.locked && w<.09) p.locked=false;
        if(p.locked){
          // Clamp the correction if an obstacle snaps the actor root. On
          // ordinary walking the world-fixed stance foot does not drift.
          if(Math.hypot(p.lockAt.x-at.x,p.lockAt.z-at.z)>.19) plant();
          p.lockAt.y=(input.groundAt?.(p.lockAt.x,p.lockAt.z)??floor)+p.floorOffset;
          // Ease lock weight out with the actual gait blend. Releasing a
          // fully weighted lock on the first idle sample snaps the knee.
          const retention=smooth(gaitWeight,.004,.34);
          down.lerp(p.lockAt,smooth(w,.09,.73)*retention);
          footQ.slerp(p.lockQ,smooth(w,.12,.7)*retention);
        } else {
          const lift=walkingLift * (Math.abs(stair)>.1 ? 1.05 : 1);
          // On a real stair the toe must also clear the next riser; use
          // an ahead probe only while this foot is unplanted.
          const ahead=Math.abs(stair)>.1 ? input.groundAt?.(at.x+.10*Math.sign(stair),at.z) : undefined;
          const heel=Math.abs(stair)>.1 ? input.groundAt?.(at.x-.078*Math.sign(stair),at.z) : undefined;
          down.y=Math.max(plane,(ahead??tread)+p.floorOffset,(heel??tread)+p.floorOffset)+lift;
          if (lift<.025) footQ.slerp(rot.copy(basis).multiply(p.groundQ),1-lift/.025);
        }
      }
      // A planted tread remains authoritative even if the raw clip's
      // unconstrained ankle crosses the next step's world-X boundary.
      const support=groundMotion&&p.locked?((input.groundAt?.(down.x,down.z)??floor)+p.floorOffset):plane;
      down.y=Math.max(down.y,support);
      if(groundMotion&&input.groundAt&&Math.abs(stair)>.1&&groundWeights[i]<.82){
        // As the descending foot leaves the higher tread, keep enough
        // clearance for the trailing heel until the whole shoe passes
        // the nosing. The support foot remains locked to its own tread.
        const toeFloor=input.groundAt(down.x+.11*Math.sign(stair),down.z);
        const heelFloor=input.groundAt(down.x-.078*Math.sign(stair),down.z);
        const needs=Math.max(toeFloor??-Infinity,heelFloor??-Infinity)+p.floorOffset;
        if(needs>down.y)down.y=T.MathUtils.lerp(down.y,needs,1-smooth(groundWeights[i],.52,.82));
      }
      plantedP[i].copy(down); plantedQ[i].copy(footQ);
    }
    if(groundMotion || (next==="idle"&&Math.abs(stair)>.1))lowerPelvis();
    solveFeet();
    if(groundMotion&&(probes[0].length||probes[1].length)){
      for(const mesh of refresh)mesh.updateMatrixWorld(true);
      let changed=false;
      for(const [i,foot] of probes.entries()){
        if(!foot.length)continue;
        let lowest=Infinity, retreat=0;
        const stairs=Math.abs(stair)>.1&&!!input.groundAt;
        const plantFloor=input.groundAt?.(plantedP[i].x,plantedP[i].z)??floor;
        for(const {mesh,idx} of foot){
          mesh.getVertexPosition(idx,measured).applyMatrix4(mesh.matrixWorld);
          const surface=input.groundAt?.(measured.x,measured.z)??floor;
          if(stairs&&surface>plantFloor+.095&&measured.y<surface-.006&&groundWeights[i]>.58){
            // A toe approaching the vertical face may need a few mm of
            // horizontal room, not a sudden lift of the *planted* foot.
            // On this east-rising stair, find the lower tread's east edge.
            let lo=measured.x-.17,hi=measured.x;
            for(let k=0;k<7;k++){
              const x=(lo+hi)*.5,h=input.groundAt?.(x,measured.z)??floor;
              if(h>plantFloor+.095)hi=x;else lo=x;
            }
            retreat=Math.max(retreat,measured.x-lo+.005);
            lowest=Math.min(lowest,measured.y-plantFloor);
          }else lowest=Math.min(lowest,measured.y-surface);
        }
        if(retreat>0){
          const back=Math.min(retreat,.092);
          plantedP[i].x-=back;
          if(parts[i].locked)parts[i].lockAt.x-=back;
          changed=true;
        }
        const correction=lowest<0 ? clamp(-lowest,0,stairs ? .16 : .025)
          : -clamp(lowest,0,.012)*smooth(groundWeights[i],.66,.99);
        if(Math.abs(correction)>.0008){plantedP[i].y+=correction;changed=true;}
      }
      if(changed)solveFeet();
    }
  }
  captureSeated();
  return {canWalk:!!walkAction,captureSeated,seatLead:()=>lead,apply,dispose(){mixer.stopAllAction();mixer.uncacheRoot(sample);}};
}
