import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { kivaferUnit } from './kivafer';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(level=>level.label==='L3')!;
const rooms=floorPlan(d).rooms;
const island=rooms.find(room=>room.s.id===kivaferUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===kivaferUnit,
  };
}

it('keeps the approved CHÉN seed, short island footprint and three original cabinets',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'CHÉN',displayName:'KIVAFER',use:'home',form:'island',variant:230});
  expect(s.width).toBeCloseTo(13.63,6);
  expect(s.depth).toBeCloseTo(2.56,6);
  expect(s.entry).toBeCloseTo(13.63,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet']);
  for(const i of items) {
    expect(i.b.width).toBeCloseTo(4.3233333,6);
    expect(i.depth).toBeCloseTo(1.54,6);
  }
});

it('draws only the KIVAFER face and cabinet plaques and stocks it with the three cookware ranges',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
  storeFront(a,d,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)familyCase(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.sign.mock.calls.some(x=>x[7]===s.name)).toBe(false);
  expect(print.poster).not.toHaveBeenCalled();
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.every(k=>k.startsWith('KIVAFER '))).toBe(true);
  for(const range of [0,1,2]) expect(keys.some(x=>x.startsWith('KIVAFER top cookware '+range+' '))).toBe(true);
});

it('leaves the neighboring NORIKASA porcelain and the other home/kids displays outside the KIVAFER dispatch',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-19','L3-21','L3-22']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
    expect(s.displayName).not.toBe('KIVAFER');
    for(const i of r.items)familyCase(c,r,i);
  }
  expect(put.mock.calls.some(x=>x[0].startsWith('KIVAFER '))).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('NORIKASA '))).toBe(true);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===kivaferUnit)).toBe(false);
});

it('fits the stocked graphite cook sets, baskets and accessories within all three cabinet footprints',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      familyCase(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'KIVAFER stocked shelf');
      batch.emit(group);
      try{
        const bounds=new T.Box3().setFromObject(group);
        expect(Math.max(-bounds.min.x,bounds.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-bounds.min.z,bounds.max.z)).toBeLessThan(i.depth*.5+.001);
        expect(bounds.min.y).toBeGreaterThanOrEqual(0);
        expect(bounds.max.y).toBeLessThan(1.52);
      } finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
