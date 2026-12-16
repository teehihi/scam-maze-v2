import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { torenNoirUnit } from './torenNoir';

const deck=LEVELS.find(level=>level.label==='L1')!;
const rooms=floorPlan(deck).rooms;
const island=rooms.find(room=>room.s.id===torenNoirUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    hermoose:vi.fn(),bearberryWord:vi.fn(),bearberryMark:vi.fn(),
    hasSuppliedSign:(id:string)=>id===torenNoirUnit,
  };
}

it('preserves the open NOIR island, original seed, four testing counters and one double-sided spine',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'NOIR',displayName:'TOREN NOIR',use:'perfume',form:'island',variant:89});
  expect(s.width).toBeCloseTo(8.55,6);
  expect(s.depth).toBeCloseTo(4.63,6);
  expect(s.entry).toBeCloseTo(8.55,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(i.kind==='sales'?4.055:3.5055,6);
    expect(i.depth).toBeCloseTo(i.kind==='sales'?1.06:.18,6);
  }
});

it('routes all existing owned fascia/center/testers to original artwork and unique sculpted scent bottles',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(20);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['PARFUMS DE NUIT','PARFUMS DE NUIT']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  const stock=put.mock.calls.map(x=>x[0]);
  expect(stock.every(k=>k.startsWith('TOREN NOIR '))).toBe(true);
  for(const tone of [0,1,2])expect(stock).toContain('TOREN NOIR flacon '+tone);
  expect(stock.some(k=>k.startsWith('TOREN NOIR large '))).toBe(true);
});

it('does not insert the fragrance collection into HERMOOSE, BEARBERRY, ARMANNO or ÉTÉ',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-32','L1-35','L1-39','L1-41','L1-42']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('TOREN NOIR');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===torenNoirUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('TOREN NOIR '))).toBe(false);
});

it('contains every flacon, tray, and relief face within each fitted counter/screen envelope',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'TOREN NOIR fitted cabinet');
      batch.emit(group);
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='screen'?2.226:1.498);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
