import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { hurovaUnit } from './hurova';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(level=>level.label==='L3')!;
const rooms=floorPlan(d).rooms;
const shop=rooms.find(room=>room.s.id===hurovaUnit)!;
function mockPrint() {
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===hurovaUnit,
  };
}

it('preserves the approved BÌNH home department, wraparound shelves, counters and existing checkout',()=>{
  const {s,items,walls}=shop;
  expect(s).toMatchObject({name:'BÌNH',displayName:'HUROVA PRESS',use:'home',form:'department',variant:751});
  expect(s.width).toBeCloseTo(12.32,6);
  expect(s.depth).toBeCloseTo(9.88,6);
  expect(s.entry).toBeCloseTo(7.7,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.filter(i=>i.kind==='wall')).toHaveLength(7);
  expect(items.filter(i=>i.kind==='cabinet')).toHaveLength(3);
  expect(items.filter(i=>i.kind==='cash')).toHaveLength(1);
});

it('labels owned main fascia, double-facing demo cabinets, editorial signs, and both checkout surfaces',()=>{
  const {s,items}=shop,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
  storeFront(a,d,shop,mill,false);
  expect(print.suppliedSign).toHaveBeenCalledTimes(1);
  for(const i of items)familyCase(c,shop,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(11);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['MÁY ÉP CHẬM','LỌC · TÁCH BÃ']);
  const stock=put.mock.calls.map(x=>x[0]);
  expect(stock.every(k=>k.startsWith('HUROVA '))).toBe(true);
  for(const family of [0,1,2]) expect(stock.some(k=>k.startsWith('HUROVA press table '+family+' '))).toBe(true);
});

it('does not leak press stock or artwork into KOOK KRONIK, AKEMORI, or other L3 household fixtures',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-07','L3-09','L3-19','L3-20']){
    const room=rooms.find(r=>r.s.id===id)!;
    const s=room.s,c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
    for(const i of room.items)familyCase(c,room,i);
    expect(s.displayName).not.toBe('HUROVA PRESS');
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===hurovaUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('HUROVA '))).toBe(false);
});

it('bounds complete demo sets, tinted juice and separate pulp cups within the proposed shelf and display edges',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=shop.s;
    for(const i of shop.items) {
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      familyCase(c,shop,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'HUROVA stocked fixture');
      batch.emit(group);
      try {
        const box=new T.Box3().setFromObject(group);
        const margin=i.kind==='cash'?.029:.002;
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+margin);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+margin);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='wall'?2.71:i.kind==='cash'?1.43:1.65);
      }finally{discardBatch(group);}
    }
  }finally{material.dispose();}
});
