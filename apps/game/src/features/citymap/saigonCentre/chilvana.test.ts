import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { chilvanaItem, chilvanaUnit } from './chilvana';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(level=>level.label==='B1')!;
const rooms=floorPlan(deck).rooms;
const tenancy=rooms.find(room=>room.s.id===chilvanaUnit)!;
function mockPrint() {
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===chilvanaUnit,
  };
}

it('retains the approved GẤP department entrance, glazed wings and fitted circulation',()=>{
  const {s,items,walls}=tenancy;
  expect(s).toMatchObject({name:'GẤP',displayName:'CHILVANA',use:'fashion',form:'department',variant:173});
  expect(s.width).toBeCloseTo(14,6);
  expect(s.depth).toBeCloseTo(7.32,6);
  expect(s.entry).toBeCloseTo(7.7,6);
  const original=furnish({...s,displayName:s.name});
  expect(original.walls).toEqual(walls);
  expect(original.items).toEqual(items);
  expect(walls.filter(w=>w.kind==='window')).toHaveLength(2);
  expect(items.map(i=>i.kind)).toEqual([
    'wall','wall','wall','wall','wall','wall','wall','cash','plinth','rail','plinth',
  ]);
});

it('uses the original art on fascia, only the in-bay display backdrops, each podium and the checkout',()=>{
  const print=mockPrint(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const s=tenancy.s,c={a,s,st:interiorScheme(s),put,mill,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,tenancy,mill,false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===s.id&&Number(x[6])>.6)).toBe(true);
  const signed=[];
  for(const i of tenancy.items){
    print.suppliedSign.mockClear();
    casework(c,tenancy,i);
    if(print.suppliedSign.mock.calls.length)signed.push(i.kind);
    expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  }
  expect(signed).toEqual(['wall','wall','cash','plinth','plinth']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.some(x=>x[7]===s.name)).toBe(false);
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.filter(x=>x.startsWith('CHILVANA dress form '))).toHaveLength(2);
  for(const look of [0,1,2]) expect(keys.some(x=>x.startsWith('CHILVANA silk '+look+' '))).toBe(true);
});

it('does not dispatch the collection on the adjacent public WC, the bag shop, Modernista or beauty islands',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['B1-03','B1-05','B1-06','B1-12']){
    const r=rooms.find(x=>x.s.id===id)!;
    const c={a,s:r.s,st:interiorScheme(r.s),put,mill,y:deck.y,soffit:deck.soffit};
    expect(r.s.displayName).not.toBe('CHILVANA');
    for(const i of r.items)expect(chilvanaItem(c,i)).toBe(false);
  }
  expect(put).not.toHaveBeenCalled();
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('fits garments, plinths, glazing-side props and checkout within the original fixture extents',()=>{
  const material=new T.ShaderMaterial(), mats={solid:material,shadow:material,clear:material};
  try{
    for(const i of tenancy.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill;
      const batch=sampleLibrary().batch(mats),s=tenancy.s;
      const c={a,s,st:interiorScheme(s),put:batch.put,mill,y:0,soffit:4};
      casework(c,tenancy,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'CHILVANA bounded fixture');
      batch.emit(group);
      try{
        const b=new T.Box3().setFromObject(group);
        const extra=i.kind==='cash'?.033:.002; // inherited terminal/counter reveal
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+extra);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+extra);
        expect(b.min.y).toBeGreaterThanOrEqual(0);
        expect(b.max.y).toBeLessThan(i.kind==='wall'?2.77:i.kind==='cash'?1.42:1.84);
      } finally {discardBatch(group);}
    }
  }finally{material.dispose();}
});
