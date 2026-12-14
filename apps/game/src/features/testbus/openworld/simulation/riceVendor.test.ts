import { describe, expect, it, vi } from 'vitest';
import { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { mouthfuls, riceMenu, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { kitchenAt, mountRiceKitchen } from '../world/riceKitchen';
import type { OpenWorldEngine } from '../world/OpenWorldEngine';
import { createRiceVendor, bindRiceMerchant } from './riceVendor';
import { backAtCart, putDown, sampleRiceService, type ServingLocation } from './riceVendorMotion';
import { pinHanhPelvis } from './hanhVendor';

const locations:ServingLocation[] = [1,-1].flatMap(side=>
  (Object.keys(riceMenu) as RiceDish[]).map(dish=>({
    x:side===1?.110:-.176, height:.737, z:0, yaw:side*Math.PI/2, dish,
  })));

it('turns Hạnh in place when the walk take hands back to the grill idle',()=>{
  const location=locations[0];
  const target=new Vector3(-.012,0,3.09);
  for(const yaw of [0,.43,Math.PI,Math.PI*1.5,-.13]){
    for(const seconds of [0,6.77,7.24,7.78]){
      const torso=sampleRiceService(seconds,location).root;
      const position=pinHanhPelvis(torso,yaw,target.x,target.z);
      const world=torso.clone().applyAxisAngle(new Vector3(0,1,0),yaw).add(position);
      expect(world.x).toBeCloseTo(target.x,6);
      expect(world.z).toBeCloseTo(target.z,6);
      expect(world.y).toBeCloseTo(torso.y,6);
    }
  }
});

async function stage(loc: ServingLocation, staff = true) {
  const surface = new Group(), table = new Group(), handoff = new Group(), plate = new Group();
  surface.position.set(-18.61,loc.height+.182,-132.5);
  table.position.set(loc.x,0,loc.z);
  table.rotation.y = loc.yaw;
  surface.add(table,handoff);
  handoff.add(plate);
  const portions = new Map(mouthfuls.flat().map(name=>[name,new Group()]));
  plate.add(...portions.values());
  const world = { street: {solids:[]}, outdoorRoot:new Group(), feet:new Vector3(-17,0,-133),
    addStreetFixtureCollider:()=>()=>{} } as unknown as OpenWorldEngine;
  world.outdoorRoot.add(surface);
  const receiver = mountRiceKitchen(world,surface,.182,async ()=>{
    const source=new Group();
    for (const name of ['RiceKitchen','RicePaddle','RiceTongsL','RiceTongsR']) {
      const mesh=new Mesh(new BoxGeometry(.3,.4,.1),new MeshStandardMaterial());
      mesh.name=name; mesh.position.y=.2; source.add(mesh);
    }
    return source;
  });
  await Promise.resolve();
  const act=vi.fn(), say=vi.fn();
  const detach=staff ? bindRiceMerchant(surface,{act,say}) : ()=>{};
  const service=createRiceVendor({surface,table,handoff,plate,side:Math.sign(loc.x),portions,dish:loc.dish});
  const rig=kitchenAt(surface)!.rig!;
  return {receiver,surface,plate,portions,table,handoff,rig,service,act,say,
    dispose() { service.dispose();detach();receiver.dispose(); }};
}

describe('V6 Scene 06 vendor acceptance rig (no replacement actor)',()=>{
  it('leaves the service unclaimed and still if no approved actor is bound',async()=>{
    const ctx=await stage(locations[0],false);
    expect(await ctx.service.ready).toBe(false);
    expect(ctx.service.update(15,'serving')).toBe(false);
    expect(ctx.handoff.position.length()).toBe(0);
    ctx.dispose();
  });
  it('drives both original languages, resets on an interrupted line and does not speak Alex',async()=>{
    const ctx=await stage(locations[0]);
    ctx.receiver.setSpeech('m03.s08.rice_vendor.03',.37,'vi');
    expect(ctx.say.mock.calls.at(-1)![0].acting).toBe('concerned');
    ctx.receiver.setSpeech('m03.s06.rice_vendor.01',.52,'en');
    expect(ctx.say.mock.calls.at(-1)![0].acting).toBe('welcoming');
    for (const line of ['m03.s06.alex.03',undefined]) {
      ctx.receiver.setSpeech(line,.37,'vi');
      expect(ctx.say.mock.calls.at(-1)![0].acting).toBe('listening');
      expect(ctx.say.mock.calls.at(-1)![0].face.jawOpen).toBe(0);
    }
    ctx.dispose();
  });
  it('does not deliver twice or restore a swallowed portion on Continue',async()=>{
    const ctx=await stage(locations[1]);
    const rice=ctx.portions.get('rice1')!;
    rice.visible=false;
    ctx.table.add(ctx.plate);
    expect(ctx.service.update(1,'served')).toBe(false);
    expect(rice.visible).toBe(false);
    expect(ctx.plate.parent).toBe(ctx.table);
    ctx.dispose();
  });
  it('picks up the usable porcelain and moves the garnish with it before scooping',async()=>{
    const ctx=await stage(locations[0]);
    const porcelain = new Group();
    porcelain.name='porcelain';
    porcelain.position.set(.007,.012,.011);
    ctx.plate.add(porcelain);
    const before=porcelain.position.clone();
    expect(ctx.service.update(.66,'serving')).toBe(false);
    const shift=porcelain.position.clone().sub(before);
    expect(shift.y).toBeGreaterThan(.13);
    expect(shift.distanceTo(ctx.portions.get('greens1')!.position)).toBeLessThan(1e-6);
    expect(ctx.portions.get('rice1')!.visible).toBe(false);
    expect(ctx.service.update(.35,'serving')).toBe(false);
    expect(porcelain.position.distanceTo(before)).toBeLessThan(1e-6);
    ctx.dispose();
  });
  it('waits through the natural gap between V6 invitations before walking back',async()=>{
    const ctx=await stage(locations[0]);
    expect(ctx.service.update(putDown,'serving')).toBe(true);
    ctx.table.add(ctx.plate);
    ctx.service.update(2.85,'served','m03.s06.rice_vendor.06',2.85,'vi');
    ctx.service.update(1,'served');
    ctx.service.update(1.7,'served','m03.s06.rice_vendor.07',1.7,'vi');
    expect(ctx.act.mock.calls.at(-1)![0].root.z).toBeLessThan(.8);
    ctx.service.update(5,'served');
    expect(ctx.act.mock.calls.at(-1)![0].root.z).toBeCloseTo(2.05);
    ctx.dispose();
  });
  it('restores the grip and portion coordinates on a cancelled delivery',async()=>{
    const ctx=await stage(locations[0]);
    const origin=ctx.rig.paddle.position.clone();
    const rice=ctx.portions.get('rice1')!;
    rice.position.set(-.05,.008,.019);
    expect(ctx.service.update(1.33,'serving')).toBe(false);
    expect(ctx.rig.paddle.position.distanceTo(origin)).toBeGreaterThan(.05);
    expect(rice.position.y).toBeGreaterThan(.2);
    ctx.service.dispose();
    expect(ctx.rig.paddle.position.distanceTo(origin)).toBeLessThan(1e-8);
    expect(rice.position.toArray()).toEqual([-.05,.008,.019]);
    ctx.dispose();
  });
  it.each(locations)('plates the selected $dish once and registers the exact table socket x=$x',async loc=>{
    const ctx=await stage(loc);
    expect(await ctx.service.ready).toBe(true);
    expect(ctx.service.update(0,'waiting')).toBe(false);
    expect(ctx.plate.visible).toBe(false);
    let placed=false;
    for(let n=1;n<=Math.ceil(putDown*30);n++){
      placed=ctx.service.update(1/30,'serving');
      if (n===38) {
        expect(ctx.portions.get('rice1')!.visible).toBe(true);
        expect(ctx.portions.get('rice4')!.visible).toBe(false);
      }
      if (n===142) expect(ctx.portions.get('main1')!.visible).toBe(true);
      if (n<putDown*30 && placed) throw Error('early release');
    }
    expect(placed).toBe(true);
    ctx.handoff.updateWorldMatrix(true,false);
    ctx.table.updateWorldMatrix(true,false);
    const delta=ctx.handoff.matrixWorld.elements.map((v,i)=>Math.abs(v-ctx.table.matrixWorld.elements[i]));
    expect(Math.max(...delta)).toBeLessThan(1e-8);
    for (const item of ctx.portions.values()) {
      expect(item.position.length()).toBeLessThan(1e-8);
      expect(item.visible).toBe(true);
    }
    expect(ctx.service.update(.03,'served')).toBe(false);
    ctx.dispose();
  });
  it.each(locations)('keeps both feet on or above grade, wrists within reach and shins clear for $dish x=$x',loc=>{
    let miss=0, penetration=0, under=0, wristSpeed=0;
    let last = sampleRiceService(0,loc);
    for (let f=1;f<=backAtCart*60;f++) {
      const pose=sampleRiceService(f/60,loc);
      for (const side of ['left','right'] as const) {
        const {arm,leg}=pose[side];
        miss=Math.max(miss,arm.miss,leg.miss);
        under=Math.max(under,.073-leg.end.y);
        penetration=Math.max(penetration,.498-leg.hinge.z);
        wristSpeed=Math.max(wristSpeed,last[side].arm.end.distanceTo(arm.end)*60);
      }
      last=pose;
    }
    expect(miss).toBeLessThan(1e-6);
    expect(under).toBeLessThan(1e-6);
    expect(penetration).toBe(0);
    expect(wristSpeed).toBeLessThan(2.3);
  });
});

it('picks up the existing tray at its tabletop socket, preserving eaten portions',async()=>{
  const location=locations[0];
  const ctx=await stage(location);
  try{
    ctx.table.add(ctx.plate);
    ctx.portions.get('rice1')!.visible=false;
    ctx.portions.get('main1')!.visible=false;
    const take=createRiceVendor({...ctx,side:1,dish:location.dish});
    const glass=new Group();ctx.table.add(glass);glass.position.set(.107,.049025,-.211);
    const tabletop=ctx.table.getWorldPosition(new Vector3());
    const prior=tabletop.clone();
    let moving=false,maxTravel=0,finished=false;
    for(let i=0;i<574;i++){
      finished=take.clear(1/60,glass);
      if(ctx.plate.parent===ctx.handoff){
        const point=ctx.plate.getWorldPosition(new Vector3());
        const distance=point.distanceTo(prior);
        expect(distance,'tray displacement at frame '+i).toBeLessThan(.043);
        moving ||= point.distanceTo(tabletop)>.01;
        maxTravel=Math.max(maxTravel,point.distanceTo(tabletop));
        prior.copy(point);
      }
      expect(ctx.portions.get('rice1')?.visible).toBe(false);
      expect(ctx.portions.get('main1')?.visible).toBe(false);
    }
    expect(moving&&finished).toBe(true);
    expect(maxTravel).toBeGreaterThan(1.35);
    expect(ctx.plate.parent).toBe(ctx.handoff);
    expect(glass.parent).toBe(ctx.plate);
    take.dispose();
  }finally{ctx.dispose();}
});
