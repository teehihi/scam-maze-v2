import { CHAPTER1_REAL_MS_PER_GAME_MINUTE } from "../../../../game/narrative/world";
import * as T from "three";
import { describe, expect, it } from "vitest";
import { makeIndoorStall, indoorStallAt } from "./binhTayIndoorStalls";
import { MARKET_CART, stallPackUp } from "./binhTayStallPackUp";
import { mountStallCart } from "./binhTayStallCarts";
import type { Solid } from "../simulation/boarding";

describe("Bình Tây cart and merchant close together", () => {
  for (const facing of [-1,1]) it("rolls loaded carts inside before the curtain moves (facing "+facing+")", () => {
    const stall = makeIndoorStall("E03","housewares",2,facing,-63,-56,4);
    const hour = (q:number)=> stall.closes-.18+.18*q;
    const start=stallPackUp(stall,hour(.1)), pulling=stallPackUp(stall,hour(.60));
    expect(start.cart).toBe(MARKET_CART.open);
    expect(pulling.cart).toBeLessThan(start.cart);
    expect(pulling.pose?.grip).toBe(1);
    expect(pulling.pose!.u).toBeCloseTo(pulling.cart - .518,3);
    const inside=stallPackUp(stall,hour(.70));
    expect(inside.cart + MARKET_CART.depth/2).toBeLessThan(-.06);
    const clear=stallPackUp(stall,hour(.96));
    expect(clear.pose!.u).toBeGreaterThan(.5);
    expect(indoorStallAt(stall,hour(.96)).shutter).toBe(0);
    expect(indoorStallAt(stall,stall.closes+.023).shutter).toBeGreaterThan(0);
    expect(stallPackUp(stall,stall.closes+.023).cart).toBe(inside.cart);
    expect(stallPackUp(stall,23)).toEqual({phase:"closed",cart:MARKET_CART.parked,pose:null});
    expect(stallPackUp(stall,47)).toEqual(stallPackUp(stall,23));
    const root=new T.Group(), solids:Solid[]=[];
    const surface=new T.MeshBasicMaterial();
    const loaded=new T.Mesh(new T.BoxGeometry(.4,.2,.6),surface);
    loaded.position.y=.92;
    const update=mountStallCart(root,solids,stall,.17,{wheel:surface,wood:surface,frame:surface,trim:surface},
      cart=>cart.add(loaded));
    const [collider]=solids;
    const cart=root.children[0];
    update(hour(.6));
    expect(loaded.getWorldPosition(new T.Vector3()).x).toBeCloseTo(stall.x+facing*pulling.cart);
    update(23);
    const bounds=new T.Box3().setFromObject(cart,true);
    expect(facing>0? bounds.max.x-stall.x:stall.x-bounds.min.x).toBeLessThan(-.05);
    expect(solids[0]).toBe(collider); // engine holds the same collision object
    expect(facing>0?collider.x1-stall.x:stall.x-collider.x0).toBeLessThan(-.06);
    update(10);
    expect(cart.position.x).toBeCloseTo(stall.x+facing*MARKET_CART.open);
  });
});


describe("Bình Tây merchant playable pace", () => {
  const chapter = CHAPTER1_REAL_MS_PER_GAME_MINUTE * 60 / 1000;
  const stall = makeIndoorStall("E09", "dry-goods", 3, -1, 0, 0, 3.8);
  it("does not interpolate a two-metre E09 exit over 120 real seconds", () => {
    const departure=stall.closes+3/60;
    expect(departure).toBeCloseTo(17+31/60);
    for (const rate of [chapter, 60/1.6]) {
      const sample=(s:number)=>stallPackUp(stall,departure+s/rate,rate).pose;
      expect(sample(.2)?.walking).toBe(false);
      const a=sample(.5)!, b=sample(2.349)!;
      expect(Math.hypot(a.u-b.u,a.v-b.v)/1.849).toBeCloseTo(1.09,2);
      expect(b.gait).toBeCloseTo(2,2);
      expect(sample(2.36)).toBeNull();
      expect(sample(1)).toMatchObject({walking:true});
    }
    expect(stallPackUp(stall,17+36/60,chapter).pose).toBeNull();
  });
  it("keeps the cart and actor together at the chapter clock rate on reload", () => {
    const sample=(remaining:number)=>stallPackUp(stall,stall.closes-remaining/chapter,chapter);
    expect(sample(60).cart).toBe(MARKET_CART.open);
    const pull=sample(3.4);
    expect(pull.pose?.grip).toBe(1);
    expect(pull.pose!.u).toBeCloseTo(pull.cart-.518,4);
    expect(sample(.45).pose!.u).toBeGreaterThan(.5);
    expect(sample(3.4)).toEqual(pull);
    expect(sample(.2).cart).toBe(MARKET_CART.parked);
  });
});
