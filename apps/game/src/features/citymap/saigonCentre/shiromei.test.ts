import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { GROUND as deck } from './plan';
import { interiorScheme } from './shopStyles';
import { shiromeiUnit } from './shiromei';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const rooms=floorPlan(deck).rooms;
const island=rooms.find(r=>r.s.id===shiromeiUnit)!;
const mockPrint=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
  hasSuppliedSign:(id:string)=>id===shiromeiUnit,
});

it('keeps the open JADE footprint and single approved cosmetics fixture',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'JADE',displayName:'SHIROMEI',form:'island',use:'cosmetics',variant:901});
  expect(s.width).toBeCloseTo(4.96,6);
  expect(s.depth).toBeCloseTo(3.10,6);
  expect(s.entry).toBeCloseTo(4.96,6);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales']);
  expect(items[0]!.b.width).toBeCloseTo(4.74,6);
  expect(items[0]!.depth).toBeCloseTo(1.54,6);
});
it('exposes four approved mark faces and curated colour, compact and foundation testers',()=>{
  const print=mockPrint(),mill={print} as unknown as Mill,s=island.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={s,a,mill,put,y:deck.y,soffit:deck.soffit,st:interiorScheme(s)};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(4);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===shiromeiUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  expect(print.sign).not.toHaveBeenCalled();
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.filter(k=>k.startsWith('SHIROMEI lipstick '))).toHaveLength(10);
  expect(keys.filter(k=>k.startsWith('SHIROMEI compact '))).toHaveLength(10);
  expect(keys.filter(k=>k.startsWith('SHIROMEI foundation '))).toHaveLength(4);
});
it('does not inject SHIROMEI into ÉTÉ, ESSELYRA or adjacent perfume island',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-41','L1-42','L1-44']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('SHIROMEI');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===shiromeiUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('SHIROMEI '))).toBe(false);
});
it('keeps the demonstration mirror and products in the old fitted envelope',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    for(const i of island.items){
      const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'SHIROMEI fitted try-on mirror and testers');
      batch.emit(group);
      try{
        const b=new T.Box3().setFromObject(group);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeCloseTo(1.6325,3); // Below old original round mirror top of 1.719 m.
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
