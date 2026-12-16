import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { norikasaUnit } from './norikasa';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(level=>level.label==='L3')!;
const rooms=floorPlan(deck).rooms;
const island=rooms.find(room=>room.s.id===norikasaUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===norikasaUnit,
  };
}

it('keeps the shallow original SỨ island, seed, circulation and three fixtures',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'SỨ',displayName:'NORIKASA',use:'home',form:'island',variant:335});
  expect(s.width).toBeCloseTo(12.71,6);
  expect(s.depth).toBeCloseTo(2.56,6);
  expect(s.entry).toBeCloseTo(12.71,6);
  expect(items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(4.0166667,6);
    expect(i.depth).toBeCloseTo(1.54,6);
  }
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
});

it('uses the same original NORIKASA art on both overhead faces and the local cabinet plaques only',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)familyCase(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.sign.mock.calls.some(x=>x[7]===s.name)).toBe(false);
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.every(k=>k.startsWith('NORIKASA '))).toBe(true);
  for(const range of ['0','1','2'])expect(keys.some(k=>k.startsWith('NORIKASA tabletop '+range+' '))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});

it('leaves CHÉN and nearby home or toy tenants outside the new dispatch',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-18','L3-20','L3-22']){
    const room=rooms.find(r=>r.s.id===id)!;
    const s=room.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    expect(s.displayName).not.toBe('NORIKASA');
    for(const i of room.items)familyCase(c,room,i);
  }
  expect(put.mock.calls.some(x=>x[0].startsWith('NORIKASA '))).toBe(false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===norikasaUnit)).toBe(false);
});

it('fits stocked porcelain displays and gift boxes on both faces within each original cabinet',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      familyCase(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'NORIKASA stocked fixture');
      batch.emit(group);
      try{
        const b=new T.Box3().setFromObject(group);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+.002);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeLessThan(1.57);
      }finally{discardBatch(group);}
    }
  }finally{material.dispose();}
});
