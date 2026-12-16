import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { wilvexBall, wilvexItem, wilvexRacket, wilvexUnit } from './wilvexTennis';

const floor=LEVELS.find(d=>d.label==='L3')!;
const rooms=floorPlan(floor).rooms,room=rooms.find(r=>r.s.id===wilvexUnit)!;
describe('WILVEX TENNIS',()=>{
  it('retains the VỢT island and all seven equipment-fixture footprints',()=>{
    expect(room.s).toMatchObject({name:'VỢT',displayName:'WILVEX TENNIS',use:'sport',form:'island',variant:205});
    expect(room.s.front.x).toBeCloseTo(-50.17,4);
    expect(room.s.front.z).toBeCloseTo(-24.715,4);
    expect(room.s.entry).toBeCloseTo(9.97,4);
    expect(room.items.map(i=>i.kind)).toEqual(['rail','rail','plinth','plinth','rail','rail','screen']);
    expect(room.items[0].b.width).toBeCloseTo(3.103333,5);
    expect(room.items[2].depth).toBeCloseTo(1.06,5);
    expect(room.items[6].depth).toBeCloseTo(.18,5);
    expect(room.items[6].b.x).toBeCloseTo(-48,5);
  });
  it('overrides the old campaign only for its existing branded divider, rails and plinths',()=>{
    const a=new Atelier(),put=vi.fn<Joinery['put']>(),s=room.s;
    const print={suppliedSign:vi.fn<Mill['print']['suppliedSign']>(()=>true),
      hasSuppliedSign:vi.fn<Mill['print']['hasSuppliedSign']>((key)=>key===wilvexUnit),
      sign:vi.fn<Mill['print']['sign']>(),poster:vi.fn<Mill['print']['poster']>()};
    const mill={print} as unknown as Mill;
    const c={a,s,y:floor.y,soffit:floor.soffit,mill,put,st:interiorScheme(s)};
    expect(wilvexItem({...c,s:rooms.find(r=>r.s.id==='L3-17')!.s},room.items[0])).toBe(false);
    storeFront(a,floor,room,mill,true);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for(const i of room.items) familyCase(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    expect(print.suppliedSign.mock.calls.every(([id])=>id===wilvexUnit)).toBe(true);
    expect(print.poster).not.toHaveBeenCalled();
    expect(put.mock.calls.filter(([key])=>key.startsWith('WILVEX racket '))).toHaveLength(23);
    expect(put.mock.calls.filter(([key])=>key.startsWith('WILVEX ball '))).toHaveLength(60);
  });
  it('keeps racket grips, frames and balls at physical product scale and inside their displays',()=>{
    const material=new ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
    try{
      for(const [asset,max] of [
        [(a:Atelier)=>wilvexRacket(a,2),[.285,.73,.039]],
        [(a:Atelier)=>wilvexRacket(a,1,1.279),[.28,.26,.67]],
        [(a:Atelier)=>wilvexBall(a),[.072,.072,.072]],
      ] as const){
        const a=new Atelier(); asset(a);
        const group=a.emit(new Group(),studio,'tennis stock');
        try{
          const b=new Box3().setFromObject(group,true),size=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
          expect(b.min.y).toBeGreaterThan(-.002);
          expect(b.min.y).toBeLessThan(.025);
          size.forEach((axis,index)=>expect(axis).toBeLessThan(max[index]));
          expect(Math.max(...size)).toBeGreaterThan(max[1]*.88);
        }finally{discardBatch(group);}
      }
    }finally{material.dispose();}
  });
});
