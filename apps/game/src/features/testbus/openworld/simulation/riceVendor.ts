import { MathUtils, Object3D, Quaternion, Vector3 } from 'three';
import type { RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { dirtyTrayDock,kitchenAt, kitchenOffset } from '../world/riceKitchen';
import { createSpeechPose, sampleSpeechPose } from './visemeSampler';
import type { RiceClosingCue } from './riceClosing';
import { teaTrayDock } from './riceTea';
import { riceVendorTracks } from './riceVendorTracks.generated';
import { backAtCart, putDown, returnAt, sampleRiceService, type RiceServicePose } from './riceVendorMotion';

export interface RiceVendorStation {
  surface: Object3D;
  table: Object3D;
  handoff: Object3D;
  plate: Object3D;
  side: number;
  portions: ReadonlyMap<string,Object3D>;
  dish: RiceDish;
}
export type RiceVendorStage = 'waiting'|'serving'|'served';
type Lang = 'vi'|'en';

function speaker(line?: string, time?: number, lang: Lang = 'vi') {
  const track = line && riceVendorTracks[lang+':'+line];
  const heard = !!track && time!==undefined && Number.isFinite(time) && time>=0 && time*1000<track.durationMs;
  const concerned = heard && line?.startsWith('m03.s08.');
  return {
    face: sampleSpeechPose(track || undefined, time, createSpeechPose()),
    acting: !heard ? 'listening' : concerned ? 'concerned' : 'welcoming',
    line: heard ? line : undefined, time: heard ? time : undefined,
  } as const;
}

/** One binding per live, approved character, never a random pedestrian.
 * Joints are in cart blocking space (ground at y=0); face samples use the
 * original take's playback time, not the elapsed time since the order. */
export interface RiceMerchant {
  act(pose: RiceServicePose, clearing?:'walk'|'grip', returningGlass?:Vector3, glassGripWeight?:number): void;
  say(cue: ReturnType<typeof speaker>): void;
  configure?(table:Object3D,dish:RiceDish):void;
  ambient?(worldGrip:Vector3|undefined, focus:Vector3|undefined, seconds:number, dt:number, hands?:'right'|'left'|'push'|'tarp', atGrill?:boolean, closing?:RiceClosingCue): Vector3|undefined;
}
const staff = new WeakMap<Object3D,RiceMerchant>();
export function prepareRiceMerchant(station:Pick<RiceVendorStation,'surface'|'table'|'dish'>){
  const merchant=staff.get(station.surface);
  if(!merchant)return false;
  merchant.configure?.(station.table,station.dish);
  return true;
}
export function bindRiceMerchant(surface:Object3D, merchant:RiceMerchant) {
  const kitchen = kitchenAt(surface);
  if (!kitchen || staff.has(surface)) throw Error('Rice kitchen missing or already staffed');
  staff.set(surface,merchant);
  kitchen.speech = (line,time,lang) => merchant.say(speaker(line,time,lang));
  kitchen.ambient = (grip,focus,seconds,dt,hands,atGrill,closing) => merchant.ambient?.(grip,focus,seconds,dt,hands,atGrill,closing);
  return () => {
    if (staff.get(surface)!==merchant) return;
    staff.delete(surface);
    kitchen.speech = undefined;
    kitchen.ambient = undefined;
  };
}

function toolPose(grip: Object3D, sample: RiceServicePose['work']['paddle']) {
  const {x,y,z} = sample.grip;
  grip.position.set(kitchenOffset.z-z, y, x-kitchenOffset.x);
  grip.rotation.set(sample.pitch,sample.yaw,sample.roll);
}

/** The serving order owns exactly one plate. Neither a transfer nor a render
 * frame commits state; the restaurant verifies the socket and commits once.
 * Until the established character is available, report false rather than
 * shipping a surrogate or a pair of hands floating in the street. */
export function createRiceVendor(station: RiceVendorStation) {
  const {surface,table,plate,handoff,portions,dish} = station;
  const merchant = staff.get(surface);
  const rig = kitchenAt(surface)?.rig;
  const configured = !!merchant && !!rig;
  const origins = new Map<Object3D,Vector3>();
  let porcelain: Object3D | undefined;
  let clearing = 0;
  let glassOrigin:Vector3|undefined;
  let elapsed = 0, pauseForReply = 0, started = false, released = false, disposed = false;
  const location = {
    x:table.position.x, z:table.position.z,
    height:surface.position.y-(rig?.root.position.y ?? 0),
    yaw:table.rotation.y, dish,
  };
  function arrange(pose:RiceServicePose) {
    handoff.position.copy(pose.tray.position);
    handoff.position.y -= location.height;
    handoff.quaternion.copy(pose.tray.quaternion);
    plate.visible = true;
    const plateSpace = handoff.quaternion.clone().invert();
    porcelain ??= plate.getObjectByName('porcelain');
    if (porcelain) {
      if (!origins.has(porcelain)) origins.set(porcelain,porcelain.position.clone());
      porcelain.position.copy(pose.work.plateOffset).applyQuaternion(plateSpace).add(origins.get(porcelain)!);
    }
    for (const cue of pose.work.portions) for (const name of cue.parts) {
      const item = portions.get(name);
      if (!item) continue;
      // Food may finish decoding after the controller was created. Capture
      // each authoring pivot on the first *loaded* frame, not at construction.
      if (!origins.has(item)) origins.set(item,item.position.clone());
      item.visible = cue.visible;
      item.position.copy(cue.delta).applyQuaternion(plateSpace)
        .add(origins.get(item)!);
    }
  }
  return {
    ready: Promise.resolve(configured),
    returned: () => !started || elapsed>=backAtCart,
    clear(dt:number, glass?:Object3D) {
      if(!merchant||!rig||disposed||!Number.isFinite(dt)||dt<=0) return false;
      const pickup=3.96, lift=5.06,total=9.52;
      clearing=Math.min(total,clearing+dt);
      const smooth=(t:number,a:number,b:number)=>MathUtils.smoothstep(t,a,b);
      let pose:RiceServicePose;
      let use:'walk'|'grip'='walk';
      let glassGrip:Vector3|undefined;
      let gripWeight=0;
      if(clearing<pickup){
        pose=sampleRiceService(MathUtils.lerp(5.84,putDown,Math.min(1,clearing/3.06)),location);
        if(glass&&clearing>=2.9&&glass.parent===table){
          glassOrigin ??= glass.position.clone();
          const f=smooth(clearing,3.10,3.58);
          const to=table.worldToLocal(plate.localToWorld(teaTrayDock.clone()));
          glass.position.lerpVectors(glassOrigin,to,f);
          glass.position.y+=.052*Math.sin(Math.PI*f);
          if(clearing>=3.58){
            // Put the actual base on the recessed steel, inside the lip.
            // From here the tray, not the vendor's wrist, supports the cup.
            plate.add(glass);
            glass.position.copy(teaTrayDock);
          }
        }
        if(glass&&clearing>=2.9&&clearing<3.84){
          glassGrip=glass.localToWorld(new Vector3());
          const reach=smooth(clearing,2.9,3.10)-smooth(clearing,3.58,3.84);
          const offset=new Vector3(-.047,-.009,0).applyQuaternion(surface.getWorldQuaternion(new Quaternion()));
          glassGrip.add(offset);
          gripWeight=reach;
        }
        if(clearing>3.63){
          pose.carrying=smooth(clearing,3.63,pickup);
          use='grip';
        }
      }else if(clearing<lift){
        pose=sampleRiceService(MathUtils.lerp(putDown,8.22,(clearing-pickup)/(lift-pickup)),location);
        pose.carrying=1;use='grip';
      }else{
        const t=clearing-lift;
        pose=sampleRiceService(returnAt+Math.min(3.25,t*.86),location);
        const first=sampleRiceService(8.22,location);
        const turn=smooth(t,0,1.07);
        const forward=new Vector3(Math.sin(pose.heading),0,Math.cos(pose.heading));
        const follow=pose.root.clone().addScaledVector(forward,.338);
        follow.y+=.216;
        const drop=new Vector3(kitchenOffset.x+dirtyTrayDock.z,dirtyTrayDock.y,kitchenOffset.z-dirtyTrayDock.x);
        const settle=smooth(t,3.34,4.46);
        const tilt=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),pose.heading-Math.PI/2+location.yaw);
        const dockAngle=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2);
        pose.tray.position.copy(first.tray.position).lerp(follow,turn).lerp(drop,settle);
        pose.tray.quaternion.copy(first.tray.quaternion).slerp(tilt,turn).slerp(dockAngle,settle);
        pose.carrying=1;use='grip';
      }
      if(clearing>=pickup){
        handoff.position.copy(pose.tray.position);
        handoff.position.y-=location.height;
        handoff.quaternion.copy(pose.tray.quaternion);
        // At first lift the tray transform exactly matches the tabletop.
        // Move the same plate with consumed portions still hidden.
        if(plate.parent!==handoff)handoff.add(plate);
        plate.position.set(0,0,0);plate.quaternion.identity();
      }
      merchant.act(pose,use,glassGrip,gripWeight);
      merchant.say(speaker(undefined));
      return clearing>=total;
    },
    update(dt:number,phase:RiceVendorStage,line?:string,lineTime?:number,lang?:Lang): boolean {
      if (!merchant || !rig || disposed || !Number.isFinite(dt) || dt<0) return false;
      if (released && elapsed===backAtCart) return false;
      if (phase==='serving' && !released) {
        started = true;
        elapsed = Math.min(putDown,elapsed+dt);
      } else if (phase==='served') {
        // Continue mid-meal: consumed portions belong to the meal reducer,
        // never replay the delivery, never unhide a swallowed portion.
        released = true;
        if (!started) elapsed = backAtCart;
        const invite = line==='m03.s06.rice_vendor.06' || line==='m03.s06.rice_vendor.07';
        // Stay for the full two-part invitation, including the dialogue
        // controller's one-second silence. Don't turn away between takes.
        pauseForReply = invite ? 1.22 : Math.max(0,pauseForReply-dt);
        if (pauseForReply>0 && elapsed<returnAt) elapsed = Math.max(elapsed,Math.min(returnAt-.4,elapsed+dt));
        else elapsed = Math.min(backAtCart,elapsed+dt);
      }
      const pose = sampleRiceService(elapsed,location);
      if (phase==='serving' && !released) {
        arrange(pose);
        toolPose(rig.paddle,pose.work.paddle);
        toolPose(rig.tongs,pose.work.tongs);
      }
      if (phase==='waiting') plate.visible=false;
      merchant.act(pose);
      merchant.say(speaker(line,lineTime,lang));
      return phase==='serving' && !released && elapsed>=putDown;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (!configured) return;
      if (started && !released) {
        for (const [item,origin] of origins) {
          item.position.copy(origin);
          item.visible = true;
        }
      }
      rig.park();
    },
  };
}
