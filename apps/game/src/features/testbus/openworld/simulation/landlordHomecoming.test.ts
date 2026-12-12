// @vitest-environment node
import * as T from "three";
import { describe, expect, it } from "vitest";
import { STORY_NPC_MAP } from "../../../../game/narrative/chapter1/storyCast";
import { parseLandlordCheckpoint } from "../../../../game/saves/landlordCheckpoint";
import { mountLandlordStoreroom } from "../world/landlordStoreroom";
import { createLandlordLivingDriver, type LandlordLivingInput } from "./landlordLivingDriver";
import { createLandlordNavigation } from "./landlordNavigation";
import { LANDLORD_KEY_FACING } from "./landlordKeys";
import { rect } from "./boarding";

function setup(blocked = false) {
  const root = new T.Group();
  const desk = STORY_NPC_MAP.landlord_q10.worldAnchor!;
  root.position.set(desk.x, desk.y, desk.z);
  root.rotation.y = desk.yaw;
  const storage = mountLandlordStoreroom(new T.Scene());
  const nav = createLandlordNavigation({ blockers: blocked ? [rect(19.53,-13.06,.2,.2)] : [] });
  // Exercise the real route, door, reservation and hand clocks without loading WebGL.
  const body = { canWalk:true, captureSeated(){}, apply(){}, seatLead:()=>.20, dispose(){} };
  const actor = createLandlordLivingDriver(root, nav, body, undefined, storage);
  const away = new T.Vector3(-13,desk.y,-112);
  const here = new T.Vector3(20.8,desk.y,-11.7);
  const step:LandlordLivingInput = {
    dt:1/30, time:0, hour:19.4, player:away, returnVisit:"stage",
    rain:0, engaged:false, narrative:false, playerNearby:false,
  };
  const run = (frames:number, opts:Partial<LandlordLivingInput>={})=>{
    const output = [];
    for(let i=0;i<frames;i++){
      Object.assign(step,opts);
      step.time+=step.dt;
      storage.step(step.dt,step.player);
      const result=actor.tick(step);
      output.push({where:root.position.clone(), mode:result.mode, keys:{...result.keys}, locked:storage.state().locked});
    }
    return output;
  };
  return { actor, nav, root, run, storage, here, away };
}

describe("V6 • return to the under-stair store",()=>{
  it.each([1/30,.18])("collects the keys and walks to the real door even before the 18:00 patrol (dt=%s)",dt=>{
    const {actor,nav,root,run,here}=setup();
    const route=run(Math.ceil(48/dt),{dt,hour:16.75,animate:dt<.1});
    expect(route.some(frame=>frame.keys.seatBeat>.15 && frame.mode==="seat")).toBe(true);
    expect(route.some(frame=>frame.mode==="rise")).toBe(true);
    expect(route.some(frame=>frame.mode==="walk" && frame.keys.carrying)).toBe(true);
    expect(route.every((f,i)=>i===0||f.where.distanceTo(route[i-1].where)<.32)).toBe(true);
    expect(root.position).toMatchObject(nav.points.storage);
    expect(root.rotation.y).toBeCloseTo(LANDLORD_KEY_FACING);
    expect(actor.snapshot().life.claims).toEqual([{id:"storage",state:"using"},{id:"keys",state:"using"}]);
    expect(route.every(frame=>frame.keys.lockBeat<0)).toBe(true);
    // Alex above the door on the next floor cannot start the performance.
    expect(run(24,{player:here.clone().setY(3.2),returnVisit:"meet"}).every(f=>f.keys.lockBeat<0)).toBe(true);
    expect(actor.readyForReturn).toBe(false);
    const performance=run(Math.ceil(4/dt),{player:here,animate:true});
    expect(performance.some(f=>f.keys.lockBeat>=5.32 && f.keys.lockBeat<5.7 && f.keys.keyhole)).toBe(true);
    expect(performance.every(f=>f.keys.lockBeat<0 || f.keys.lockBeat>=3.54)).toBe(true);
    const firstLock=performance.find(f=>f.locked)!;
    expect(firstLock.keys.lockBeat).toBeGreaterThanOrEqual(5.52);
    expect(performance.at(-1)?.locked).toBe(true);
    expect(actor.readyForReturn).toBe(true);
    expect(run(55,{engaged:true}).every(f=>f.keys.carrying && f.keys.lockBeat<0)).toBe(true);
    expect(root.rotation.y).toBeCloseTo(Math.atan2(here.x-root.position.x,here.z-root.position.z));
    expect(run(90,{engaged:false}).every(f=>f.keys.lockBeat<0)).toBe(true);
  });

  it("resumes the key turn after Continue, then yields to the next task rather than reopening",()=>{
    const before=setup();
    before.run(235,{dt:.18});
    before.run(45,{dt:1/30,player:before.here,returnVisit:"meet"});
    const saved=parseLandlordCheckpoint(JSON.parse(JSON.stringify(before.actor.snapshot())))!;
    expect(saved.returnBeat).toBeCloseTo(5.04);
    const after=setup();
    expect(after.actor.restore(saved)).toBe(true);
    const finish=after.run(80,{returnVisit:"meet",player:after.here});
    expect(finish[0].keys.lockBeat).toBeGreaterThan(saved.returnBeat!);
    expect(after.actor.readyForReturn).toBe(true);
    const complete=setup();
    expect(complete.actor.restore(parseLandlordCheckpoint(after.actor.snapshot()))).toBe(true);
    expect(complete.storage.state().locked).toBe(true);
    expect(complete.run(30,{returnVisit:"meet",player:complete.here}).every(f=>f.keys.lockBeat<0)).toBe(true);
    expect(after.run(320,{returnVisit:undefined,player:after.away}).every(f=>f.locked && f.keys.lockBeat<0)).toBe(true);
    expect(after.actor.snapshot().returnBeat).toBeUndefined();
    expect(after.root.position.distanceTo(finish.at(-1)!.where)).toBeGreaterThan(1);
  });

  it("calls a mid-patrol landlord back to collect the keys before crossing the yard",()=>{
    const {actor,nav,run,root}=setup();
    const point=nav.points.room;
    expect(actor.restore({...actor.snapshot(),mode:"idle",arrived:"room",pose:[point.x,point.y,point.z,0]})).toBe(true);
    const route=run(680,{dt:.18,animate:false});
    const pickup=route.findIndex(f=>f.keys.carrying);
    expect(pickup).toBeGreaterThan(0);
    expect(route[pickup].mode).toBe("seat");
    expect(route[pickup].where).toMatchObject(nav.points.desk);
    expect(root.position).toMatchObject(nav.points.storage);
  });

  it("keeps the first conversation seated and ignores spoofed completion on a desk save",()=>{
    const {actor,nav,run,root}=setup();
    expect(actor.restore({...actor.snapshot(),returnBeat:6.1})).toBe(true);
    expect(actor.readyForReturn).toBe(false);
    expect(run(120,{narrative:true,returnVisit:undefined}).every(f=>f.mode==="seat" && !f.keys.carrying)).toBe(true);
    expect(root.position).toMatchObject(nav.points.desk);
  });

  it("does not drive the key through a moving or obstructed leaf",()=>{
    const {run,storage,actor,here}=setup();
    run(250,{dt:.18});
    storage.setLocked(false);
    storage.requestOpen(true);
    for(let i=0;i<20;i++)storage.step(.10);
    expect(storage.state().open).toBe(true);
    const blocked=run(75,{dt:1/30,player:new T.Vector3(18.74,.16,-13.42),returnVisit:"meet"});
    expect(blocked.every(f=>!f.locked && f.keys.lockBeat<=4.30)).toBe(true);
    expect(actor.readyForReturn).toBe(false);
    run(125,{player:here});
    expect(actor.readyForReturn).toBe(true);
    expect(storage.state().locked).toBe(true);
  });

  it("does not teleport to a blocked landmark, and does not leave the player stuck",()=>{
    const {actor,run,nav,root}=setup(true);
    expect(run(500).every(f=>f.keys.lockBeat<0)).toBe(true);
    expect(root.position.distanceTo(new T.Vector3().copy(nav.points.storage))).toBeGreaterThan(2);
    expect(actor.readyForReturn).toBe(true);
  });
});
