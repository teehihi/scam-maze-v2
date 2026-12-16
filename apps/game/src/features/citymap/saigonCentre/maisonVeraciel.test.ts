import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { veracielUnit } from './maisonVeraciel';
import { GROUND as deck } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const rooms=floorPlan(deck).rooms;
const island=rooms.find(r=>r.s.id===veracielUnit)!;
const mockPrint=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
  hasSuppliedSign:(id:string)=>id===veracielUnit,
});

it('preserves the 12.73m open MUSE island and three original sales fixtures',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'MUSE',displayName:'MAISON VERACIEL',form:'island',use:'perfume',variant:289});
  expect(s.width).toBeCloseTo(12.73,6);
  expect(s.depth).toBeCloseTo(3.10,6);
  expect(s.entry).toBeCloseTo(12.73,6);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual(['sales','sales','sales']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(12.73/3-.22,6);
    expect(i.depth).toBeCloseTo(1.54,6);
  }
});
it('reuses the exact custom mark on all eight owned faces and unique display stock',()=>{
  const print=mockPrint(),mill={print} as unknown as Mill,s=island.s,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={s,a,mill,put,y:deck.y,soffit:deck.soffit,st:interiorScheme(s)};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===veracielUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  expect(print.sign).not.toHaveBeenCalled();
  const keys=put.mock.calls.map(x=>x[0]);
  for(const kind of ['decanter','cut-glass sample','discovery sleeve','unlit votive'])
    expect(keys.some(key=>key.startsWith('MAISON VERACIEL '+kind+' '))).toBe(true);
});
it('does not insert the new label or gift product into neighboring beauty and jewelry tenants',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-39','L1-40','L1-42','L1-45']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('MAISON VERACIEL');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===veracielUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('MAISON VERACIEL '))).toBe(false);
});
it('keeps critical physical contents inside the original low showroom footprint',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const s=island.s,c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'MAISON VERACIEL cabinet');
      batch.emit(group);
      try{
        const b=new T.Box3().setFromObject(group);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeLessThan(1.46);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
