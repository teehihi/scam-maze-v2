import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { esselyraUnit } from './esselyra';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(level=>level.label==='L1')!;
const rooms=floorPlan(deck).rooms;
const island=rooms.find(room=>room.s.id===esselyraUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    hasSuppliedSign:(id:string)=>id===esselyraUnit,
  };
}

it('retains LUMIÈRE original seed, four counters and center screen within the existing aisle',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'LUMIÈRE',displayName:'ESSELYRA',use:'cosmetics',form:'island',variant:509});
  expect(s.width).toBeCloseTo(9.17,6);
  expect(s.depth).toBeCloseTo(4.38,6);
  expect(s.entry).toBeCloseTo(9.17,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
  for(const i of items) {
    expect(i.b.width).toBeCloseTo(i.kind==='screen'?3.7597:4.365,6);
    expect(i.depth).toBeCloseTo(i.kind==='screen'?.18:1.06,6);
  }
});

it('uses the approved art over the island, on all four existing tester counters and the existing double-sided screen',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(20);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.portrait).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
  const names=print.sign.mock.calls.map(x=>x[7]);
  expect(names).toEqual(['ESSENCE DE CRISTAL','ESSENCE DE CRISTAL']);
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.every(k=>k.startsWith('ESSELYRA '))).toBe(true);
  for(const kind of ['0','1','2','hero']) expect(keys.some(k=>k.endsWith(' '+kind))).toBe(true);
});

it('does not dispatch ESSELYRA on ÉTÉ, ARMANNO PARFUM or any nearby cosmetics or jewelry',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-38','L1-39','L1-41','L1-43']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    expect(s.displayName).not.toBe('ESSELYRA');
    for(const i of r.items)casework(c,r,i);
  }
  expect(put.mock.calls.some(x=>x[0].startsWith('ESSELYRA '))).toBe(false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===esselyraUnit)).toBe(false);
});

it('fits frosted products and relief inside their original counter and screen footprints',()=>{
  const shader=new T.ShaderMaterial(),mats={solid:shader,shadow:shader,clear:shader};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'ESSELYRA finished fixture');
      batch.emit(group);
      try{
        const b=new T.Box3().setFromObject(group);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+.001);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeLessThan(i.kind==='screen'?2.225:1.48);
      }finally{discardBatch(group);}
    }
  }finally{shader.dispose();}
});
