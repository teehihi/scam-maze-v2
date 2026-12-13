// @vitest-environment node
import * as T from "three";
import { expect, it } from "vitest";
import { createLandlordCoffee, LANDLORD_COFFEE } from "./landlordCoffee";
import { disposeScene } from "./scene-kit";

import { readDrink } from "../../../../test/landlordDrink";

const desk=new T.Vector3(-.22,0,.52),deskTop=.777;
const lips=new T.Vector3(.004,1.179,.247);
const TEND=LANDLORD_COFFEE.duration;

it("fits the desktop beside the ledger and has a single right hand binding",async()=>{
  const {cup}=createLandlordCoffee(desk,deskTop);
  cup.add(await readDrink());
  expect(cup.userData.binding.socket).toBe("hand_r");
  const b=new T.Box3().setFromObject(cup,true), size=b.getSize(new T.Vector3());
  expect(size.x).toBeCloseTo(.078,3);
  expect(size.y).toBeCloseTo(.189,2);
  expect(b.min.y).toBeCloseTo(deskTop,5);
  // Park alongside the ledger, beyond the rotated cover, not in the hand path.
  const ledgerRight=desk.x-.12+.153*Math.cos(.12)+.104*Math.sin(.12);
  expect(b.min.x).toBeGreaterThan(ledgerRight+.005);
  expect(b.max.z).toBeLessThan(desk.z+.30);
  expect(b.min.z).toBeGreaterThan(desk.z-.30);
  expect(b.min.x).toBeGreaterThan(desk.x-.37+.060);
  expect(b.max.x).toBeLessThan(desk.x+.15);
  expect(cup.children.length).toBeLessThanOrEqual(7);
  expect(cup.children.every(x=>!x.castShadow)).toBe(true);
  disposeScene(cup);
});

it("contacts the lips on a deterministic lift, grips before rising and releases only on return",()=>{
  const coffee=createLandlordCoffee(desk,deskTop);
  const start=coffee.cup.position.clone(), tip=new T.Vector3(...LANDLORD_COFFEE.straw);
  for(const fps of [24,60,120]) {
    coffee.reset();
    const prev=start.clone();
    for(let frame=0;frame<=Math.ceil(fps*TEND);frame++){
      const t=frame/fps;
      const pose=coffee.update(1/fps,"coffee",t,false,lips);
      if(pose.lift>0){
        expect(pose.grip).toBe(1);
        expect(pose.reach).toBe(1);
        expect(coffee.cup.position.y).toBeGreaterThanOrEqual(deskTop);
      }
      if(t>2.34&&t<3.46){
        expect(tip.clone().applyQuaternion(coffee.cup.quaternion).add(coffee.cup.position).distanceTo(lips)).toBeLessThan(1e-6);
      }
      expect(coffee.cup.position.distanceTo(prev)*fps).toBeLessThan(.66);
      expect(pose.direction.length()).toBeCloseTo(1);
      expect(pose.palm.length()).toBeCloseTo(1);
      prev.copy(coffee.cup.position);
    }
    expect(coffee.cup.position.equals(start)).toBe(true);
  }
  disposeScene(coffee.cup);
});

it("sets down before releasing if Alex interrupts, without dropping the cup",()=>{
  const coffee=createLandlordCoffee(desk,deskTop);
  const start=coffee.cup.position.clone();
  coffee.update(.01,"coffee",2.93,false,lips);
  const prev=coffee.cup.position.clone();
  for(let i=0;i<80;i++) {
    const p=coffee.update(1/60,undefined,0,true,lips);
    expect(coffee.cup.position.distanceTo(prev)).toBeLessThan(.031);
    if(p.lift>0)expect(p.grip).toBe(1);
    prev.copy(coffee.cup.position);
  }
  expect(coffee.cup.position.equals(start)).toBe(true);
  expect(coffee.update(1/60,undefined,0,false,lips).reach).toBe(0);
  disposeScene(coffee.cup);
});

it("starts the lunch coffee on arrival and yields immediately to narrative",async()=>{
  const {createTuanLife}=await import("./npcLife");
  const life=createTuanLife(8,{calls:true,coffee:true});
  const state=life.update({dt:2.5,hour:12.1,at:"desk"});
  expect(state.action).toBe("coffee");
  expect(state.elapsed).toBeGreaterThan(0);
  expect(life.update({dt:.1,hour:12.1,at:"desk",narrative:true}).action).toBe("browse");
  expect(life.snapshot().cooldowns.coffee).toBeGreaterThan(150);
  life.dispose();
});

it("seeks directly to a mid-sip on restore and keeps the wrist socket continuous on both passes",()=>{
  const coffee=createLandlordCoffee(desk,deskTop);
  const home=coffee.cup.position.clone();
  const cold=coffee.update(1/60,"coffee",2.91,false,lips).wrist.clone();
  const raised=coffee.cup.position.clone();
  coffee.reset();
  expect(coffee.cup.position).toEqual(home);
  const previous=coffee.update(0,"coffee",0,false,lips).wrist.clone();
  let fastest=0;
  for(let frame=1;frame<=580;frame++){
    const {wrist}=coffee.update(.01,"coffee",frame/100,false,lips);
    fastest=Math.max(fastest,wrist.distanceTo(previous)*100);
    if(frame===291){
      expect(coffee.cup.position).toEqual(raised);
      expect(wrist).toEqual(cold);
    }
    previous.copy(wrist);
  }
  expect(fastest).toBeLessThan(.95);
  expect(coffee.cup.position).toEqual(home);
  disposeScene(coffee.cup);
});
