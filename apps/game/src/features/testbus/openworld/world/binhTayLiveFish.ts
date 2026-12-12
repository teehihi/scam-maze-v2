// Small live-fish holding tub, not the ice display tray. Keep all movement
// inside the water and away from the public cross-through.
import * as T from "three";
import { fishShiftOpen } from "./binhTayVendorLayout";
import { BINH_TAY_ANNEX_DATUM } from "./binhTayExpansionPlan";
import { material,batch } from "../simulation/scene-kit";

export const LIVE_FISH_TUB = { x:-33.14,z:-78.24,w:.78,d:.69, water:.218 } as const;
const CYCLE=10.6, WATER=LIVE_FISH_TUB.water;
const phase=(t:number,offset:number,period:number)=>((t+offset)%period+period)%period/period;

export function binhTayFishBeat(t:number,i:number){
  const p=phase(t,2.4+i*5.2,CYCLE);
  const a=t*(.82+.19*i)+i*Math.PI+.1*Math.sin(t*1.21+i);
  const lift=i===0&&p>.83&&p<.884 ? Math.sin(Math.PI*(p-.83)/.054) : 0;
  const ripple=i===0&&p>=.884&&p<.954 ? (p-.884)/.070 : -1;
  const x=.177*Math.cos(a)+.014*Math.sin(t*5.1+i), z=.142*Math.sin(a);
  return {x,z,y:WATER-.034+lift*.123,yaw:-Math.atan2(.142*Math.cos(a),-.177*Math.sin(a)),
    pitch:lift*.40*Math.cos((p-.83)*32),tail:.38*Math.sin(t*(6.7+i*1.1))+lift*.19,
    ripple,a};
}

export function binhTayLiveTankActive(hour:number,x:number,z:number){
  return fishShiftOpen(hour) && Math.hypot(x-LIVE_FISH_TUB.x,z-LIVE_FISH_TUB.z)<18;
}

export function buildBinhTayLiveFishTank(){
  const root=new T.Group();
  root.name="BinhTay-live-fish-tub";
  root.position.set(LIVE_FISH_TUB.x,BINH_TAY_ANNEX_DATUM,LIVE_FISH_TUB.z);
  const rim=material(0x31544d,.81);
  const tub=material(0x314944,.92);
  const bottom=material(0x39473e,.96), skin=material(0x53625a,.70);
  const fins=material(0x616554,.82);
  fins.side=T.DoubleSide;
  const oval=(r:number,h:number)=>new T.Vector2(r,h);
  const profile=new T.LatheGeometry([
    oval(0,.015),oval(.25,.015),oval(.29,.030),oval(.365,.250),
    oval(.39,.255),oval(.387,.282),oval(.355,.283),oval(.333,.245),
    oval(.26,.050),oval(0,.050),
  ],32);
  const model=new T.Mesh(profile,tub); model.scale.z=.89; root.add(model);
  const ring=new T.Mesh(new T.TorusGeometry(.37,.013,6,32),rim);
  ring.rotation.x=-Math.PI/2; ring.scale.y=.89; ring.position.y=.273; root.add(ring);
  const base=new T.Mesh(new T.CylinderGeometry(.26,.28,.041,22),bottom);
  base.scale.z=.89; base.position.y=.04; root.add(base);
  batch(root);
  const surface=new T.Mesh(new T.CircleGeometry(.324,32),new T.MeshStandardMaterial({
    color:0x6a8379,roughness:.34,metalness:.10,depthWrite:false,transparent:true,opacity:.38,side:T.DoubleSide,
  }));
  surface.name="BinhTay-live-tub-water";
  surface.position.y=WATER;
  surface.rotation.x=-Math.PI/2;surface.scale.y=.89;surface.renderOrder=4;
  root.add(surface);
  const fish=new T.Group();fish.name="BinhTay-live-tub-fish";
  const body=new T.SphereGeometry(1,14,7);
  const finsGeo=new T.BufferGeometry();
  finsGeo.setAttribute("position",new T.Float32BufferAttribute([0,0,0,-.061,.032,0,-.049,0,0,0,0,0,-.049,0,0,-.061,-.036,0],3));
  finsGeo.computeVertexNormals();
  const actors=[0,1,2].map(i=>{
    const holder=new T.Group();
    const bodyMesh=new T.Mesh(body,skin), tail=new T.Mesh(finsGeo,fins);
    bodyMesh.scale.set(.080,.032,.019);tail.position.x=-.061;
    const stripe=new T.Mesh(body,rim);
    stripe.scale.set(.071,.012,.020);stripe.position.y=.012;
    holder.add(bodyMesh,tail,stripe);
    holder.scale.setScalar(i===1?.73:i===2?.84:1);
    fish.add(holder);return {holder,tail};
  });
  root.add(fish);
  const ripples=[0,1].map(()=>{
    const m=new T.MeshBasicMaterial({color:0xabb9af,transparent:true,opacity:.01,depthWrite:false,side:T.DoubleSide});
    const effect=new T.Mesh(new T.RingGeometry(.9,1,25),m);
    effect.rotation.x=-Math.PI/2;effect.renderOrder=5;effect.visible=false;root.add(effect);return effect;
  });
  const update=(hour:number,t:number,x:number,z:number)=>{
    const enabled=binhTayLiveTankActive(hour,x,z);
    surface.visible=fishShiftOpen(hour);
    fish.visible=enabled;
    if(!enabled){for(const r of ripples)r.visible=false;return;}
    for(const [i,{holder,tail}] of actors.entries()){
      const a=binhTayFishBeat(t,i);
      holder.position.set(a.x,a.y,a.z);holder.rotation.set(0,a.yaw,a.pitch);
      tail.rotation.y=a.tail;
    }
    const main=binhTayFishBeat(t,0);
    const hitTime=t-(main.ripple<0?0:main.ripple*.070*CYCLE);
    const landed=binhTayFishBeat(hitTime,0);
    for(const [i,r] of ripples.entries()){
      const v=main.ripple-i*.17;
      r.visible=main.ripple>=0&&v>=0&&v<=.92;
      if(!r.visible)continue;
      r.position.set(landed.x,WATER+.002+i*.001,landed.z);
      r.scale.setScalar(.015+v*.11);
      r.material.opacity=.44*(1-v/.94);
    }
  };
  update(10,0,LIVE_FISH_TUB.x,LIVE_FISH_TUB.z);
  return {root,update};
}
