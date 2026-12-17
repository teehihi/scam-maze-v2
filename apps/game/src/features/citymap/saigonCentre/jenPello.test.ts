import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase, recliner } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { jenPelloUnit } from './jenPello';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(level=>level.label==='L3')!;
const rooms=floorPlan(d).rooms;
const island=rooms.find(room=>room.s.id===jenPelloUnit)!;
function mockPrint() {
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===jenPelloUnit,
  };
}

it('retains the approved GỐI island, 176 seed and all three originally fitted lounge platforms',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'GỐI',displayName:'JEN PELLO',form:'island',use:'home',variant:176});
  expect(s.width).toBeCloseTo(13.47,6);
  expect(s.depth).toBeCloseTo(2.56,6);
  expect(s.entry).toBeCloseTo(13.47,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet']);
  for(const i of items) {
    expect(i.b.width).toBeCloseTo(4.27,6);
    expect(i.depth).toBeCloseTo(1.54,6);
  }
});

it('sets the mark on the pre-existing beam and standing placards, with paired upholstered demonstrations',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
  storeFront(a,d,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)familyCase(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.map(x=>x[7])).not.toContain(s.name);
  expect(put).toHaveBeenCalledTimes(6);
  expect(put.mock.calls.every(x=>x[0].startsWith('JEN PELLO lounge with cushion pair '))).toBe(true);
});

it('does not use the new bedding set in the adjacent family and home retailers or AKEMORI',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-09','L3-19','L3-20','L3-21','L3-23']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
    for(const i of r.items)familyCase(c,r,i);
    expect(s.displayName).not.toBe('JEN PELLO');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===jenPelloUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('JEN PELLO '))).toBe(false);
});

it('contains the added pillow and linen kit within the existing chair and lounge footprint',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  const bounds=(a:Atelier)=>{
    const group=a.emit(new T.Group(),mats,'JEN PELLO stock bounds');
    try{return new T.Box3().setFromObject(group);}
    finally{discardBatch(group);}
  };
  try{
    for(let tone=0;tone<3;tone++){
      const old=new Atelier(),stocked=new Atelier();
      recliner(old,tone);
      recliner(stocked,tone,true);
      const p=bounds(old),q=bounds(stocked);
      expect(q.min.toArray()).toEqual(p.min.toArray());
      expect(q.max.toArray()).toEqual(p.max.toArray());
    }
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      familyCase(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'JEN PELLO dressed fixture');
      batch.emit(group);
      try {
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.025);
        expect(box.max.y).toBeLessThan(1.433);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
      } finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
