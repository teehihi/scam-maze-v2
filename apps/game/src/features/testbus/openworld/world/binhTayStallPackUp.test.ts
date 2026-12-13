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
