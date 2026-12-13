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
