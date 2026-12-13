import * as T from "three";
import { expect, it, vi } from "vitest";
import { createMarketScene } from "./marketScene";
import type { MainStory } from "../../../../game/narrative/chapter1/mission03";

const { update } = vi.hoisted(() => ({update:vi.fn()}));
vi.mock("./fishDelivery", () => ({createFishDelivery:()=>({update,dispose:vi.fn()})}));


it("restores the crate after delivery even before the saved dialogue has reopened", () => {
  const scene = createMarketScene(new T.Group());
  const coba = new T.Group(), alex=new T.Vector3(-46,.16,-144.42);
  const state:MainStory={phase:"fish",line:"m02.s02.fish_vendor.06",asked:[],metres:38};
  scene.sync(state);
  update.mockImplementationOnce((...args) => {
    expect(args[6].x).toBeCloseTo(-46);
    expect(args[6].z).toBeCloseTo(-144.42);
  });
  scene.move(coba,.016,20,alex,null,true);
  expect(update).toHaveBeenLastCalledWith(.016,null,false,state.line,null,alex,coba.position);
  scene.sync({...state,line:"m02.s02.alex.03"});
  scene.move(coba,.016,20,alex,null,true);
  expect(update).toHaveBeenLastCalledWith(.016,null,false,"m02.s02.alex.03",null,alex,coba.position);
  scene.dispose();
});

it("introduces Alex with a glance, keeping Ba's stance through a voice gap", () => {
  const scene = createMarketScene(new T.Group());
  const ba = new T.Group(), alex = new T.Vector3(-45.5,1.75,-145.66);
  const line = "m02.s02.coba.02";
  scene.sync({phase:"fish",line,asked:[],metres:38});
  const first = scene.move(ba,1/30,0,alex,line,true);
  expect(first.look?.x).toBeCloseTo(-47.52);
  for (let frame=0; frame<30; frame++) scene.pose(1/30,line,frame/30,alex);
  const gesture = scene.move(ba,1/30,1,alex,line,true);
  expect(gesture.look?.distanceTo(alex)).toBeLessThan(.001);
  expect(gesture.yaw).toBeCloseTo(first.yaw!);
  expect(scene.move(ba,1/30,1.1,alex,null,true).yaw).toBeCloseTo(first.yaw!);
  for (let frame=0; frame<60; frame++) scene.pose(1/30,line,1+frame/30,alex);
  expect(scene.move(ba,1/30,3,alex,line,true).look?.x).toBeCloseTo(-47.52);
  scene.dispose();
});
