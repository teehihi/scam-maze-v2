// @vitest-environment node
import * as T from "three";
import { expect, it } from "vitest";
import { createLandlordCoffee,LANDLORD_COFFEE } from "./landlordCoffee";
import { disposeScene } from "./scene-kit";

const desk=new T.Vector3(-.22,0,.52),deskTop=.777;
const lips=new T.Vector3(.004,1.179,.247);
const TEND=LANDLORD_COFFEE.duration;

it("fits the desktop beside the ledger and has a single right hand binding",()=>{
  const {cup}=createLandlordCoffee(desk,deskTop);
  expect(cup.userData.binding.socket).toBe("hand_r");
  const b=new T.Box3().setFromObject(cup,true), size=b.getSize(new T.Vector3());
  expect(size.x).toBeCloseTo(.078,3);
  expect(size.y).toBeCloseTo(.189,2);
  expect(b.min.y).toBeCloseTo(deskTop,5);
  expect(b.max.z).toBeLessThan(desk.z+.076-.119);
  expect(b.min.x).toBeGreaterThan(desk.x-.37+.060);
  expect(b.max.x).toBeLessThan(desk.x+.22-.11);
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
        expect(tip.clone().add(coffee.cup.position).distanceTo(lips)).toBeLessThan(1e-6);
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
