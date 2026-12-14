// Hạnh loads only when S06 provisions a meal. The original studio export is not shipped.
import { Bone, Object3D, PropertyBinding, Quaternion, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { disposeScene } from './scene-kit';
import { bindRiceMerchant, type RiceMerchant, type RiceVendorStation } from './riceVendor';
import { backAtCart, sampleRiceService, type RiceServicePose } from './riceVendorMotion';
import { ricePushAnchor, ricePushTurn, riceTarpGripSpread } from './riceClosing';
import { kitchenAt } from '../world/riceKitchen';

interface Header {
  bones: string[];
  clips: string[];
  frames: number;
  fps: number;
  stride: number;
}
export function readHanhStudy(bytes: ArrayBuffer) {
  const size = new DataView(bytes).getUint32(0,true);
  const header: Header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,size)));
  const data = new Float32Array(bytes,4+size);
  const {bones,clips,frames,fps,stride} = header;
  if (fps !== 30 || frames !== Math.ceil(backAtCart * fps)+1 ||
      bones.length !== 49 || bones[0] !== 'pelvis' || new Set(bones).size !== bones.length ||
      stride !== 3+4*bones.length+24 || data.length !== clips.length*frames*stride ||
      !data.every(Number.isFinite)) throw Error('Incompatible Hạnh study data');
  return {header,data};
}

// Match hanh_grip.py continuously. Arm-key interpolation alone crosses the lip
// between frames because the tray turns while the fingers remain in contact.
const profile = [[43.2,33.5],[45.1,36.3],[46.6,39.6],[47.7,42.9],[47.9,46.2],
  [47.5,50.5],[45.9,54.8],[43.9,58.1],[41.3,61.9],[38.2,65.2],[38.1,62.5]];
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1);

/** Keep the baked pelvis on the operator route when switching takes or yaw.
 * The bake's root is more than two metres from the scene node's origin. */
export function pinHanhPelvis(pelvis:Vector3,yaw:number,x:number,z:number) {
  const offset=pelvis.clone().applyAxisAngle(Y,yaw);
  return new Vector3(x-offset.x,0,z-offset.z);
}

function aim(bone:Bone, delta:Quaternion) {
  const parent=bone.parent!.getWorldQuaternion(new Quaternion());
  bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));
  bone.updateWorldMatrix(false,false);
}

function support(actor:Object3D, hand:Bone, sign:number, seat:number, pose:RiceServicePose) {
  const {position,quaternion}=pose.tray;
  const floor=position.z>1.5 ? .8415 : .737;
  const t0=Math.min(1,Math.max(0,(.115-(position.y-floor))/.095));
  const t=t0*t0*(3-2*t0), i=Math.min(9,Math.floor(t*10)), f=t*10-i;
  const out=profile[i][0]*(1-f)+profile[i+1][0]*f-(sign>0 ? .52 : 1.57)-1.15*Math.max(0,1-t*3.4)**2;
  const h=profile[i][1]*(1-f)+profile[i+1][1]*f;
  const tray=quaternion.clone();
  if (seat<0) tray.multiply(new Quaternion().setFromAxisAngle(Y,Math.PI));
  const goal=new Vector3(-.166,h*.001,-sign*(.1505+.010*seat*sign+out*.001))
    .applyQuaternion(tray).add(position).applyMatrix4(actor.matrixWorld);
  const fore=hand.parent as Bone,upper=fore.parent as Bone;
  const shoulder=upper.getWorldPosition(new Vector3());
  const elbow=fore.getWorldPosition(new Vector3());
  const wrist=hand.getWorldPosition(new Vector3());
  const a=elbow.distanceTo(shoulder), b=wrist.distanceTo(elbow);
  const axis=goal.clone().sub(shoulder);
  const distance=axis.length();
  if (distance<.00001) return;
  // A slightly different support height must not abort the order.
  const d=Math.min(a+b-1e-6,Math.max(Math.abs(a-b)+1e-6,distance));
  axis.multiplyScalar(1/distance);
  const hinge=(a*a+d*d-b*b)/(2*d);
  const pole=elbow.clone().sub(shoulder);
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const bend=shoulder.clone().addScaledVector(axis,hinge).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-hinge*hinge)));
  aim(upper,new Quaternion().setFromUnitVectors(elbow.sub(shoulder).normalize(),bend.clone().sub(shoulder).normalize()));
  const actual=hand.getWorldPosition(wrist).sub(fore.getWorldPosition(elbow)).normalize();
  aim(fore,new Quaternion().setFromUnitVectors(actual,goal.sub(elbow).normalize()));
  // Calibrated against the approved 51-joint scan, not another character.
  const rest=sign>0 ? new Quaternion(.59824121,.61312401,-.37077221,.35876787)
    : new Quaternion(.37077218,.35876790,-.59824127,.61312401);
  const rad=sign*Math.PI/180;
  hand.quaternion.copy(fore.getWorldQuaternion(new Quaternion()).invert())
    .multiply(actor.getWorldQuaternion(new Quaternion())).multiply(tray)
    .multiply(new Quaternion().setFromAxisAngle(Y,rad*(-2+2*t)))
    .multiply(new Quaternion().setFromAxisAngle(Z,-Math.PI/180*(18-8*t)))
    .multiply(new Quaternion().setFromAxisAngle(X,rad*(5+74*t))).multiply(rest).normalize();
}

// Bind before creating the vendor controller. The same controller owns order
// time, pause, handoff and return; the service has no second ticker.
export function bindHanhVendor(station: Pick<RiceVendorStation,"surface"|"table"|"dish">, actor: Object3D, cache: ReturnType<typeof readHanhStudy>) {
  const {surface} = station;
  let {table,dish}=station;
  const kitchen = kitchenAt(surface)?.rig;
  if (!kitchen || actor.parent) throw Error('Expected a mounted kitchen and unattached actor');
  const height = surface.position.y-kitchen.root.position.y;
  let east = table.position.x > 0;
  const {data,header:{clips,frames,fps,stride,bones}} = cache;
  let clip=-1;
  const configure=(nextTable:Object3D,nextDish:RiceVendorStation['dish'])=>{
    const nextEast=nextTable.position.x>0;
    const nextClip=clips.indexOf(nextDish+(nextEast?'.east':'.west'));
    if(nextClip<0||Math.abs(height-.737)>.015||Math.abs(nextTable.position.z)>.0001||
      Math.abs(nextTable.position.x-(nextEast?.110:-.176))>.0001||
      Math.abs(nextTable.rotation.y-(nextEast?1:-1)*Math.PI/2)>.0001)throw Error('Not a surveyed Hạnh seat');
    table=nextTable;dish=nextDish;east=nextEast;clip=nextClip;
  };
  configure(table,dish);
  const skins: SkinnedMesh[] = [];
  actor.traverse(node=>{if (node instanceof SkinnedMesh) skins.push(node)});
  const mesh = skins[0];
  if (skins.length!==1 || mesh.skeleton.bones.length!==51) throw Error('Expected the measured Hạnh skin');
  const joints = bones.map(name=>{
    const b = mesh.skeleton.getBoneByName(PropertyBinding.sanitizeNodeName(name));
    if (!b) throw Error('Missing joint '+name);
    return b;
  });
  const morph = mesh.morphTargetDictionary;
  const weights = mesh.morphTargetInfluences;
  if (!morph || !weights || ['Hanh.JawOpen','Hanh.Blink.L','Hanh.Blink.R'].some(k=>morph[k]===undefined))
    throw Error('Hạnh face controls absent');
  const q = new Quaternion();
  const gaze = new Quaternion(), turnAxis=new Vector3(), toFocus=new Vector3(), headWorld=new Vector3();
  let walk = 0, strideDistance=0, heading=0, reach=0;
  const arm = (end:Bone, goal:Vector3, side:number, jointPole?:Vector3) => {
    const fore=end.parent as Bone, upper=fore.parent as Bone;
    const shoulder=upper.getWorldPosition(new Vector3()), elbow=fore.getWorldPosition(new Vector3());
    const wrist=end.getWorldPosition(new Vector3()), a=shoulder.distanceTo(elbow), b=elbow.distanceTo(wrist);
    const axis=goal.clone().sub(shoulder);
    const raw=axis.length();
    if(raw<.001)return;
    const d=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.002,raw));
    axis.multiplyScalar(1/raw);
    const mid=(a*a-b*b+d*d)/(2*d);
    const pole=(jointPole??new Vector3(.24,-.86,side*.66)).applyQuaternion(actor.quaternion);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const hinge=shoulder.clone().addScaledVector(axis,mid).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-mid*mid)));
    aim(upper,q.setFromUnitVectors(elbow.clone().sub(shoulder).normalize(),hinge.clone().sub(shoulder).normalize()));
    fore.getWorldPosition(elbow);
    const actual=end.getWorldPosition(wrist).sub(elbow).normalize();
    aim(fore,q.setFromUnitVectors(actual,goal.clone().sub(hinge).normalize()));
  };
  const leftHand=joints[bones.indexOf('hand.L')], rightHand=joints[bones.indexOf('hand.R')];
  const chest=joints[bones.indexOf('spine')];
  const shoulderLeft=new Vector3(),shoulderRight=new Vector3();
  const aimedForward=new Vector3(), anatomicalForward=new Vector3(),cartLocal=new Vector3();
  // Keep the approved take for stepping, but don't keep the torso turn or
  // the tray-carrying gesture while shoving a stationary object.
  function groundedPushUpperBody(){
    const start=clip*frames*stride+3;
    for(let i=0;i<joints.length;i++){
      if(!/thigh|shin|foot|toe/i.test(bones[i]))joints[i].quaternion.fromArray(data,start+i*4);
    }
  }
  let alive = true;
  const driver: RiceMerchant = {
    configure,
    act(pose, clearing, returningGlass, glassGripWeight=0) {
      if (!alive) return;
      actor.position.set(0,-height,0);
      actor.rotation.y=0;
      const sample = Math.max(0,Math.min(backAtCart,pose.serviceTime))*fps;
      const i = Math.min(frames-2,Math.floor(sample));
      // Last authored interval can be shorter than 1/fps.
      const alpha = Math.min(1,(sample-i)/Math.min(1,backAtCart*fps-i));
      const lo = (clip*frames+i)*stride, hi = lo+stride;
      const root = joints[0].position;
      for (let n=0;n<3;n++) root.setComponent(n,data[lo+n]+alpha*(data[hi+n]-data[lo+n]));
      for (let j=0;j<joints.length;j++) {
        const off=3+j*4;
        joints[j].quaternion.fromArray(data,lo+off).slerp(q.fromArray(data,hi+off),alpha);
      }
      if(clearing){
        actor.updateWorldMatrix(true,true);
        for(const [sign,end] of [[1,leftHand],[-1,rightHand]] as const){
          const shoulder=end.parent!.parent!.getWorldPosition(new Vector3());
          const wrist=shoulder.clone().add(new Vector3(.035,-.51,sign*.045));
          const rim=new Vector3(-(east?1:-1)*.066,.015,-.01-(east?1:-1)*sign*.149)
            .applyQuaternion(pose.tray.quaternion).add(pose.tray.position);
          rim.y-=height;surface.localToWorld(rim);
          if(clearing==='grip')wrist.lerp(rim,pose.carrying);
          if(returningGlass&&sign===1)wrist.lerp(returningGlass,glassGripWeight);
          arm(end,wrist,sign);
        }
        if(pose.carrying===1&&clearing==='grip'){
          support(actor,leftHand,1,east?1:-1,pose);
          support(actor,rightHand,-1,east?1:-1,pose);
        }
        const head=joints[bones.indexOf('head')];
        const target=pose.tray.position.clone();target.y-=height;
        surface.localToWorld(target);
        if(returningGlass)target.copy(returningGlass);
        head.getWorldPosition(headWorld);
        toFocus.copy(target).sub(headWorld).normalize();
        const eyes=new Vector3(Math.sin(pose.heading),-.16,Math.cos(pose.heading)).normalize();
        turnAxis.crossVectors(eyes,toFocus);
        if(turnAxis.lengthSq()>.0001)aim(head,gaze.setFromAxisAngle(turnAxis.normalize(),Math.min(.37,eyes.angleTo(toFocus)*.66)));
      }else if (pose.carrying===1) {
        actor.updateWorldMatrix(true,true);
        support(actor,leftHand,1,east?1:-1,pose);
        support(actor,rightHand,-1,east?1:-1,pose);
      }
      // Only authored moments during work; never modulate head with voice.
      const t=pose.serviceTime;
      const delta=Math.min(Math.abs(t-1.72),Math.abs(t-5.012),Math.abs(t-8.27),Math.abs(t-12.08));
      weights[morph['Hanh.Blink.L']]=weights[morph['Hanh.Blink.R']]=Math.max(0,1-delta/.085)**2;
    },
    ambient(grip, focus, seconds, dt, hands, atGrill, closing) {
      if (!alive) return;
      const atStove=!!(grip&&!hands||atGrill);
      const target=atStove ? 1.04 : 0;
      const direction=Math.sign(target-walk);
      const step=Math.min(Math.abs(target-walk),dt*.88);
      walk+=direction*step;
      strideDistance+=step;
      const walking=closing?closing.travelling:step>.0001 && Math.abs(target-walk)>.045;
      // Reuse the approved walk cycles, but remove their displacement before
      // staging the steps on the narrow operator-side strip behind the cart.
      const tick=walking?6.77+((closing?.distance??strideDistance)%.72)/.72*1.02:0;
      const walkHeading=direction<0?0:Math.PI;
      const film=sampleRiceService(tick,{x:table.position.x,z:0,height,yaw:table.rotation.y,dish});
      const stopHeading=atStove?-.13:0;
      const desired=closing?.facing??(walking?walkHeading:stopHeading);
      heading+=Math.atan2(Math.sin(desired-heading),Math.cos(desired-heading))*Math.min(1,dt*7);
      driver.act(film);
      const braced=closing?.action==='push'&&!!grip;
      if(braced)groundedPushUpperBody();
      actor.updateWorldMatrix(true,true);
      const posedPelvis=actor.worldToLocal(joints[0].getWorldPosition(new Vector3()));
      const x=closing?.x??-.012, z=closing?.z??(2.05+walk);
      let yaw=heading;
      if(braced&&grip&&leftHand.parent?.parent&&rightHand.parent?.parent){
        leftHand.parent.parent.getWorldPosition(shoulderLeft);
        rightHand.parent.parent.getWorldPosition(shoulderRight);
        anatomicalForward.subVectors(shoulderLeft,shoulderRight).cross(Y);
        surface.worldToLocal(cartLocal.copy(grip));
        aimedForward.set(cartLocal.x-x,0,cartLocal.z-z).normalize();
        if(anatomicalForward.lengthSq()>.0001){
          const facing=ricePushTurn(anatomicalForward.x,anatomicalForward.z,aimedForward.x,aimedForward.z);
          // Be square before the wheels move, then turn away after release.
          yaw+=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))*
            Math.min(1,.28+1.25*(closing?.contact??0));
        }
      }
      const anchor=pinHanhPelvis(posedPelvis,yaw,x,z);
      actor.position.x=anchor.x;
      actor.position.z=anchor.z;
      actor.rotation.y=yaw;
      actor.updateWorldMatrix(true,true);
      if(closing?.action==='pick-cutlery'&&closing.crouch){
        const bend=closing.crouch;
        const feet=['.L','.R'].map((side,index)=>{
          const end=joints[bones.indexOf('foot'+side)];
          return end&&{end,index,pos:end.getWorldPosition(new Vector3()),
            rotation:end.getWorldQuaternion(new Quaternion())};
        });
        // Lower the pelvis, lean forward and solve both knees toward the
        // anatomical forward while retaining the two planted foot sockets.
        joints[0].position.y-=.39*bend;
        actor.updateWorldMatrix(true,true);
        for(const f of feet)if(f&&f.end.parent?.parent){
          arm(f.end,f.pos,f.index===0?1:-1,new Vector3(.95,.10,f.index===0?.12:-.12));
          f.end.quaternion.copy(f.end.parent.getWorldQuaternion(new Quaternion()).invert().multiply(f.rotation));
        }
        if(chest){
          const forward=new Vector3(1,0,0).applyQuaternion(actor.quaternion);
          turnAxis.crossVectors(Y,forward).normalize();
          aim(chest,q.setFromAxisAngle(turnAxis,.43*bend));
        }
        actor.updateWorldMatrix(true,true);
      }
      if(braced&&chest&&closing){
        turnAxis.crossVectors(Y,aimedForward);
        if(turnAxis.lengthSq()>.001)aim(chest,q.setFromAxisAngle(turnAxis.normalize(),.13*closing.contact));
      }
      if(hands==='push'||hands==='tarp'){
        leftHand.parent?.parent?.getWorldPosition(shoulderLeft);
        rightHand.parent?.parent?.getWorldPosition(shoulderRight);
      }
      const head=joints[bones.indexOf('head')];
      if(focus&&head){
        head.getWorldPosition(headWorld);
        toFocus.copy(focus).sub(headWorld).normalize();
        const forward=new Vector3(1,-.10,0).applyAxisAngle(Y,yaw).normalize();
        turnAxis.crossVectors(forward,toFocus);
        if(turnAxis.lengthSq()>.0001)aim(head,gaze.setFromAxisAngle(turnAxis.normalize(),Math.min(.52,forward.angleTo(toFocus)*.69)));
      }
      let contact:Vector3|undefined;
      const canReach=!!grip&&(closing?closing.contact>0:!walking&&Math.abs(walk-target)<.18);
      reach+=(Number(canReach)-reach)*Math.min(1,dt*10);
      if(grip&&canReach){
        const motion=closing?closing.contact:1-Math.pow(1-reach,2);
        // The authored kitchen take grips the tongs with her left hand.
        for(const suffix of hands==='push'||hands==='tarp'?['.L','.R']:[hands==='right'?'.R':'.L']){
        const hand=joints[bones.indexOf('hand'+suffix)];
        const knuckle=joints[bones.indexOf('middle1'+suffix)];
        if(hand&&knuckle) {
          const sample=3.89*fps, index=Math.floor(sample);
          const base=(clip*frames+index)*stride;
          for(const [i,name] of bones.entries()){
            if(!name.endsWith(suffix)||! /^(hand|thumb|index|middle|ring|little)/.test(name))continue;
            joints[i].quaternion.slerp(q.fromArray(data,base+3+i*4),motion);
          }
          const centre=()=>{
            const wrist=hand.getWorldPosition(new Vector3());
            return wrist.lerp(knuckle.getWorldPosition(new Vector3()),.56);
          };
          const goal=grip.clone();
          if(hands==='push'||hands==='tarp'){
            const leftSide=shoulderLeft.z>shoulderRight.z?1:-1;
            goal.z+=(suffix==='.L'?leftSide:-leftSide)*(hands==='push'?ricePushAnchor.spread:riceTarpGripSpread);
          }
          const desiredGrip=centre().lerp(goal,motion);
          for(let i=0;i<2;i++){
            const wrist=hand.getWorldPosition(new Vector3());
            arm(hand,desiredGrip.clone().sub(centre().sub(wrist)),suffix==='.L'?1:-1);
          }
          contact=centre();
        }
        }
      }
      const blink=Math.max(0,1-Math.abs(seconds%5.62-2.3)/.085)**2;
      weights[morph['Hanh.Blink.L']]=weights[morph['Hanh.Blink.R']]=blink;
      return contact;
    },
    say({face,line}) {
      if (!alive) return;
      weights[morph['Hanh.JawOpen']]=line?Math.min(1,face.jawOpen*(1-face.mouthClose)):0;
    }
  };
  const unbind = bindRiceMerchant(surface,driver);
  actor.position.set(0,-height,0);
  actor.traverse(node => {
    if (node instanceof SkinnedMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
      // Three.js computes bounds at export rest; surface bounds cannot contain
      // both the cart and table. Use the scene’s own lifecycle for culling.
      node.frustumCulled = false;
    }
  });
  surface.add(actor);
  driver.act(sampleRiceService(0,{x:table.position.x,z:table.position.z,height,yaw:table.rotation.y,dish}));
  return {driver, dispose() {
    if (!alive) return;
    alive=false;
    unbind();
    actor.removeFromParent();
  }};
}


const assetRoot = import.meta.env.BASE_URL + 'assets/chapter1/rice/';
const fetchBytes = async (name: string, signal: AbortSignal, packed = false) => {
  const reply = await fetch(assetRoot + name,{signal});
  if (!reply.ok) throw Error('Could not load ' + name);
  const bytes = await reply.arrayBuffer();
  if (!packed) return bytes;
  if (typeof DecompressionStream === 'undefined') throw Error('Compressed merchant poses are not supported');
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
};

// Only the nearby stall or the active local meal owns this actor, never both.
// The scene puts no character asset on the New Game loading path.
export async function loadHanhVendor(station: Pick<RiceVendorStation,"surface"|"table"|"dish">, outerSignal: AbortSignal) {
  const cancel = new AbortController(), signal = cancel.signal;
  const onCancel = () => cancel.abort();
  if (outerSignal.aborted) return null;
  outerSignal.addEventListener('abort', onCancel, {once:true});
  const timeout = window.setTimeout(onCancel, 6000);
  let actor: Object3D | undefined;
  const abort = new Promise<null>(resolve => signal.addEventListener('abort', () => resolve(null), {once:true}));
  const work = (async () => {
    const [mesh, motion] = await Promise.all([
      fetchBytes('hanh-vendor.glb',signal),
      fetchBytes('hanh-service.bin',signal,true),
    ]);
    const cache = readHanhStudy(motion);
    actor = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(mesh,assetRoot)).scene;
    for (let i=0;i<18&&!signal.aborted&&!kitchenAt(station.surface)?.rig;i++)
      await new Promise(resolve => window.setTimeout(resolve,100));
    if (signal.aborted || !kitchenAt(station.surface)?.rig) {
      disposeScene(actor);
      return null;
    }
    const binding = bindHanhVendor(station,actor,cache);
    const model = actor;
    return {dispose() {binding.dispose();disposeScene(model);}};
  })().catch(error => {
    if (actor) disposeScene(actor);
    if (!signal.aborted) console.warn('Could not place the S06 rice vendor',error);
    return null;
  });
  try {
    return await Promise.race([work,abort]);
  } finally {
    window.clearTimeout(timeout);
    outerSignal.removeEventListener('abort',onCancel);
  }
}
