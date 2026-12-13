import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { difference } from 'polygon-clipping';
import { area, includes, point, project, type Bay } from './geometry';
import { addStructure, createCentreMotion, movingLane, type CentreMotion } from './motion';
import {
  approachY, ATRIUM, cuts, ENTRANCES, FLIGHTS, GROUND, LANE, LEVELS, LIFTS, LINE_SPEED,
  localLot, nearestDeck, ORIGIN_X, ORIGIN_Z, PAVING_Y, STREET, toWorld,
} from './plan';
import { insideCentreLot } from './site';

function pose(line:Bay,u:number,v:number,y:number) {
  const [x,z]=toWorld(point(line,u,v));
  return new Vector3(x,y,z);
}
function walk(m:CentreMotion,feet:Vector3,to:Vector3) {
  const {x,z} = m.hooks.resolve(to.x,to.z,feet) ?? to;
  feet.set(x,m.hooks.floorAt(x,z,feet.y) ?? feet.y,z);
}
function advance(m:CentreMotion,feet:Vector3,n=100) {
  for(let i=0;i<n;i++) m.hooks.step(.02,feet);
}

describe('Saigon Centre sections and arrivals',()=>{
  it('keeps all portals, slabs and non-intersecting shaft cuts in the site',()=>{
    expect(LEVELS.map(d=>d.label)).toEqual(['B2','B1','L1','L2','L3','L4','L5']);
    const gross:number[]=[], publicSlab:number[]=[];
    for (const deck of LEVELS) {
      const holes=cuts(deck);
      expect(difference([deck.outline],[localLot])).toEqual([]);
      const net=difference([deck.outline],...holes.map(h=>[h]));
      expect(net).toHaveLength(1);
      expect(net[0]).toHaveLength(holes.length+1);
      gross.push(area(deck.outline));
      publicSlab.push(net[0].reduce((s,r)=>s+area(r),0));
      expect(holes.includes(ATRIUM)).toBe(deck.index>STREET);
      for (const car of LIFTS) for (const v of [-2,.5,2]) {
        expect(includes(deck.outline,...point(car,0,v))).toBe(true);
      }
    }
    console.info('Survey fit in square metres', {gross,publicSlab});
  });
  it.each(ENTRANCES)('opens $id from street level and seals against a sprint when shut',e=>{
    const m=createCentreMotion();
    for (const u of [-.49,0,.49]) {
      expect(insideCentreLot(...toWorld(point(e.line,e.line.width*u,-e.apron)))).toBe(true);
    }
    const feet=pose(e.line,0,-e.apron,PAVING_Y);
    expect(approachY(...point(e.line,0,-e.apron+.01))).toBeCloseTo(PAVING_Y,1);
    const inside=pose(e.line,0,1,GROUND.y);
    walk(m,feet,inside);
    expect(project(e.line,feet.x-ORIGIN_X,feet.z-ORIGIN_Z)[1]).toBeLessThan(-.3);
    advance(m,feet);
    walk(m,feet,inside);
    expect(feet.distanceTo(inside)).toBeLessThan(.01);
    expect(m.hooks.checkpoint(feet.x,feet.y,feet.z)).toBe(true);
    const centre=pose(e.line,0,0,GROUND.y);
    expect(m.hooks.checkpoint(centre.x,centre.y,centre.z)).toBe(false);
  });
  it('keeps the atrium edge solid at sprint speed on upper floors',()=>{
    const m=createCentreMotion();
    for (const deck of LEVELS.slice(STREET+1)) {
      const feet=new Vector3(ORIGIN_X+9.5,deck.y,ORIGIN_Z+20);
      walk(m,feet,new Vector3(ORIGIN_X+6,deck.y,feet.z));
      expect(feet.x).toBeGreaterThan(ORIGIN_X+8.4);
      expect(m.hooks.checkpoint(ORIGIN_X,deck.y,feet.z)).toBe(false);
    }
    expect(m.hooks.checkpoint(ORIGIN_X,GROUND.y,ORIGIN_Z+20)).toBe(true);
  });
  it('supports delayed composition with the residential complex in either order',()=>{
    const m=createCentreMotion(), other={...m.hooks,floorAt:()=>73.34,checkpoint:()=>true};
    const combined=addStructure(m.hooks,other);
    expect(combined.floorAt(140,52,73.34)).toBe(73.34);
    expect(combined.checkpoint(140,73.34,52)).toBe(true);
    expect(combined.checkpoint(ORIGIN_X,11.72,ORIGIN_Z+20)).toBe(false);
  });
});

describe('powered stairs and cars',()=>{
  for (const f of FLIGHTS) for (const sign of [-1,1]) {
    const [start,end]=sign>0?[f.deck.y,f.deck.nextY]:[f.deck.nextY,f.deck.y];
    it(f.bank.name+' '+start+' → '+end+' carries a stationary player at belt speed',()=>{
      const m=createCentreMotion(), p=(u:number,y:number)=>pose(f.bank,u,-sign*LANE,y);
      const feet=p(-sign*(f.half+.8),start);
      walk(m,feet,p(-sign*(f.half-.02),start));
      expect(movingLane(feet.x-ORIGIN_X,feet.z-ORIGIN_Z,feet.y)?.f).toBe(f);
      expect(m.hooks.checkpoint(feet.x,feet.y,feet.z)).toBe(false);
      // Integrate path length across the comb. A single chord is shorter.
      const before=feet.clone();
      let travelled=0;
      for (let i=0;i<180;i++) {
        before.copy(feet);
        m.hooks.step(.02,feet);
        travelled+=feet.distanceTo(before);
      }
      expect(travelled).toBeCloseTo(3.6*LINE_SPEED,3);
      for(let i=0;i<1400;i++) {
        m.hooks.step(.02,feet);
        const [u]=project(f.bank,feet.x-ORIGIN_X,feet.z-ORIGIN_Z);
        expect(Math.abs(f.at(f.distance(u))[1]-feet.y)).toBeLessThan(1e-6);
      }
      expect(feet.y).toBeCloseTo(end);
      const landing=p(sign*(f.half+.8),end);
      walk(m,feet,landing);
      expect(feet.distanceTo(landing)).toBeLessThan(.01);
      expect(nearestDeck(feet.y).y).toBe(end);
    });
  }
  it.each([0,1])('calls car %i, rides to every actual stop and waits behind closed doors for the landing',i=>{
    let ready=true;
    const m=createCentreMotion(undefined,()=>ready);
    const {bay,lift}=m.cars[i];
    for(const deck of [LEVELS[0],LEVELS[6],LEVELS[1],LEVELS[3],LEVELS[4],LEVELS[5],GROUND]) {
      const feet=pose(bay,0,-1,lift.floor.y);
      expect(m.hooks.interact(feet,0,0)).toBe(true);
      advance(m,feet);
      expect(lift.mode).toBe('open');
      walk(m,feet,pose(bay,0,1.1,feet.y));
      expect(m.hooks.checkpoint(feet.x,feet.y,feet.z)).toBe(false);
      expect(m.hooks.interact(feet,0,0)).toBe(true);
      const buttons=document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button');
      expect(buttons).toHaveLength(7);
      ready=false;
      buttons[6-deck.index].click();
      advance(m,feet,450);
      expect(lift.waitingForDestination).toBe(true);
      expect(lift.door).toBe(0);
      expect(feet.y).toBeCloseTo(deck.y);
      ready=true;
      advance(m,feet);
      expect(lift.door).toBe(1);
      const out=pose(bay,0,-1,deck.y);
      walk(m,feet,out);
      expect(feet.distanceTo(out)).toBeLessThan(.01);
      expect(m.hooks.checkpoint(feet.x,feet.y,feet.z)).toBe(true);
    }
    m.dispose();
  });
});
