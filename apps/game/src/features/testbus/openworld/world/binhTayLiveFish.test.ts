import {describe,it,expect} from "vitest";
import {binhTayFishBeat,binhTayLiveTankActive,buildBinhTayLiveFishTank,LIVE_FISH_TUB} from "./binhTayLiveFish";

describe("Bình Tây live-fish holding tub",()=>{
  it("keeps the animating fish inside the tub and lets one breach only briefly",()=>{
    const states=Array.from({length:1061},(_,n)=>binhTayFishBeat(n*.010,0));
    expect(states.every(q=>Math.hypot(q.x,q.z)<.207)).toBe(true);
    expect(states.filter(q=>q.y>LIVE_FISH_TUB.water).length).toBeLessThan(60);
    expect(Math.max(...states.map(q=>q.y))).toBeGreaterThan(LIVE_FISH_TUB.water+.07);
    expect(states.some(q=>q.ripple>=0)).toBe(true);
  });
  it("only moves fish near a visitor while the market is trading",()=>{
    const {x,z}=LIVE_FISH_TUB;
    expect(binhTayLiveTankActive(10,x,z)).toBe(true);
    expect(binhTayLiveTankActive(17,x,z)).toBe(false);
    expect(binhTayLiveTankActive(10,x-19,z)).toBe(false);
    const tank=buildBinhTayLiveFishTank();
    tank.update(12,5,x,z);
    const fish=tank.root.getObjectByName("BinhTay-live-tub-fish")!;
    expect(fish.visible).toBe(true);expect(fish.children).toHaveLength(3);
    tank.update(20,5,x,z);expect(fish.visible).toBe(false);
  });
});
