import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { nacreLucentUnit, nacrePearlTray } from './nacreLucent';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!, rooms=floorPlan(deck).rooms;
const island=rooms.find(r=>r.s.id===nacreLucentUnit)!;
const mockPrint=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
  hasSuppliedSign:(id:string)=>id===nacreLucentUnit,
});

it('keeps the original LỤC four fitted jewelry cases and independent open paths',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'LỤC',displayName:'NACRE LUCENT',form:'island',use:'jewels',variant:967});
  expect(s.width).toBeCloseTo(8.81,6);
  expect(s.depth).toBeCloseTo(6.72,6);
  expect(s.entry).toBeCloseTo(8.81,6);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales','sales','screen']);
  for(const i of items) {
    expect(i.b.width).toBeCloseTo(i.kind==='sales'?4.185:3.6121,6);
    expect(i.depth).toBeCloseTo(i.kind==='sales'?1.06:.18,6);
  }
});
it('dispatches exact owned identities across both fascia faces, the existing cases and divider with no other posters',()=>{
  const print=mockPrint(),mill={print} as unknown as Mill,s=island.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={s,a,mill,put,y:deck.y,soffit:deck.soffit,st:interiorScheme(s)};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(12);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===nacreLucentUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  expect(print.sign).not.toHaveBeenCalled();
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys).toHaveLength(20);
  for(const n of [0,1,2,3])expect(keys).toContain('NACRE LUCENT pearl tray '+n);
});
it('never emits NACRE LUCENT marks or pearls in Style by CNJ, EVORIAN or CÔ SÀI THÀNH',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['B1-11','B1-13','B1-14']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('NACRE LUCENT');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===nacreLucentUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('NACRE LUCENT '))).toBe(false);
});
it('fits every real-scale pearl tray and keeps the illuminated cases and divider inside their old footprints',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    for(let variant=0;variant<4;variant++){
      const a=new Atelier();nacrePearlTray(a,variant);
      const g=a.emit(new T.Group(),mats,'individual pearl tray');
      try{
        const b=new T.Box3().setFromObject(g);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeLessThan(.374);
        expect(b.max.x-b.min.x).toBeLessThan(.604);
        expect(b.max.z-b.min.z).toBeLessThan(.409);
      }finally{discardBatch(g);}
    }
    for(const i of island.items){
      const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const g=a.emit(new T.Group(),mats,'NACRE LUCENT existing counter');
      batch.emit(g);
      try{
        const b=new T.Box3().setFromObject(g);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+(i.kind==='screen'?.020:.002));
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeCloseTo(i.kind==='screen'?2.14:1.2735,4); // Original divider and upper glass-support rails.
      }finally{discardBatch(g);}
    }
  } finally{material.dispose();}
});
