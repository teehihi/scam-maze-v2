import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { penwickRoweUnit } from './penwickRowe';
import { GROUND as deck } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const rooms=floorPlan(deck).rooms;
const island=rooms.find(room=>room.s.id===penwickRoweUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    hasSuppliedSign:(id:string)=>id===penwickRoweUnit
  };
}
it('preserves the LYS perfume island, its four testers, divider, seed and clearance',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'LYS',displayName:'PENWICK & ROWE',use:'perfume',form:'island',variant:746});
  expect(s.width).toBeCloseTo(6.85,6);
  expect(s.depth).toBeCloseTo(3.96,6);
  expect(s.entry).toBeCloseTo(6.85,6);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(i.kind==='sales'?3.205:2.8085,6);
    expect(i.depth).toBeCloseTo(i.kind==='sales'?1.06:.18,6);
  }
});
it('uses original PENWICK & ROWE mark at all tiers and unique scent presentation, no generic campaign',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(12);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===penwickRoweUnit)).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7]).sort()).toEqual(['CÈDRE DOUX','CÈDRE DOUX','ROSE & LIN','ROSE & LIN','THÉ NOIR','THÉ NOIR']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  for(const tone of [0,1,2,3])expect(put.mock.calls.map(x=>x[0])).toContain('PENWICK & ROWE tester '+tone);
  expect(put.mock.calls.filter(x=>x[0].startsWith('PENWICK & ROWE edition')).length).toBe(8);
});
it('does not add PENWICK & ROWE stock to TOREN, ÉTÉ, N° 8 or MUSE',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-33','L1-36','L1-39','L1-41','L1-42','L1-44']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('PENWICK & ROWE');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===penwickRoweUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('PENWICK & ROWE'))).toBe(false);
});
it('keeps all bulbous flacons, risers and light panels in their existing footprint',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'PENWICK & ROWE fixture');
      batch.emit(group);
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='screen'?2.226:1.48);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
