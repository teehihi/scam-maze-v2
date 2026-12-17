import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { crestvaneUnit } from './crestvane';
import { floorPlan, furnish } from './fit';
import { GROUND as deck } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const rooms=floorPlan(deck).rooms;
const island=rooms.find(room=>room.s.id===crestvaneUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    hermoose:vi.fn(),bearberryWord:vi.fn(),bearberryMark:vi.fn(),
    hasSuppliedSign:(id:string)=>id===crestvaneUnit,
  };
}
it('keeps the original N° 8 use, lease, fixture records and clear public approaches',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'N° 8',displayName:'CRESTVANE',use:'perfume',form:'island',variant:285});
  expect(s.width).toBeCloseTo(8.10,6);
  expect(s.depth).toBeCloseTo(3.14,6);
  expect(s.entry).toBeCloseTo(8.10,6);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(3.83,6);
    expect(i.depth).toBeCloseTo(1.54,6);
  }
});
it('uses exact art on the suspended fascia and existing counters, and unique testers and promotional stock',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(6);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===crestvaneUnit)).toBe(true);
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  for(const tone of [0,1,2,3])expect(put.mock.calls.map(x=>x[0])).toContain('CRESTVANE trial '+tone);
  expect(put.mock.calls.filter(x=>x[0].startsWith('CRESTVANE reserve ')).length).toBe(8);
});
it('never projects CRESTVANE onto nearby HERMOOSE, QUACKOVSKI, BEARBERRY or TOREN NOIR',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-32','L1-34','L1-35','L1-36']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('CRESTVANE');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===crestvaneUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('CRESTVANE '))).toBe(false);
});
it('keeps cabinets, test blotters and glass stock inside their existing footprint',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'CRESTVANE fitted display');
      batch.emit(group);
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(1.58);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
