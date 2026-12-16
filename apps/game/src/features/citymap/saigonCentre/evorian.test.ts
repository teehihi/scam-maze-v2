import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { evorianUnit } from './evorian';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(level=>level.label==='B1')!;
const rooms=floorPlan(d).rooms;
const island=rooms.find(room=>room.s.id===evorianUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    hasSuppliedSign:(id:string)=>id===evorianUnit,
  };
}

it('preserves the original NEIGE bag island, unobstructed access and two-cabinet/spine fixtures',()=>{
  const {s,items,walls}=island;
  expect(s).toMatchObject({name:'NEIGE',displayName:'EVORIAN LEATHER',use:'bags',form:'island',variant:390});
  expect(s.width).toBeCloseTo(5.67,6);
  expect(s.depth).toBeCloseTo(4.28,6);
  expect(s.entry).toBeCloseTo(5.67,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['cabinet','cabinet','screen']);
  for(const i of items){
    expect(i.b.width).toBeCloseTo(i.kind==='cabinet'?5.45:2.3247,6);
    expect(i.depth).toBeCloseTo(i.kind==='cabinet'?1.06:.18,6);
  }
});

it('uses the original mark on the existing canopy, cabinet faces and leather-study spine only',()=>{
  const s=island.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
  storeFront(a,d,island,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for(const i of island.items)casework(c,island,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['TÚI DA · PHỤ KIỆN','TÚI DA · PHỤ KIỆN']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  const products=put.mock.calls.map(x=>x[0]);
  expect(products.every(k=>k.startsWith('EVORIAN LEATHER '))).toBe(true);
  for(const kind of [0,1,2])expect(products.some(k=>k.startsWith('EVORIAN LEATHER sewn bag '+kind+' '))).toBe(true);
  expect(products.some(k=>k.startsWith('EVORIAN LEATHER wallet '))).toBe(true);
});

it('leaves CÔ SÀI THÀNH, YVES ROCHEUX, nearby bag island and KITTY outside the EVORIAN dispatch',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['B1-05','B1-12','B1-13','B1-15','B1-20']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
    expect(s.displayName).not.toBe('EVORIAN LEATHER');
    for(const i of r.items)casework(c,r,i);
  }
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===evorianUnit)).toBe(false);
  expect(put.mock.calls.some(x=>x[0].startsWith('EVORIAN LEATHER '))).toBe(false);
});

it('bounds the original bag and wallet stock below the cabinet crown and keeps the spine within its original screen',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=island.s;
    for(const i of island.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,island,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'EVORIAN fitted fixture');
      batch.emit(group);
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.003);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='cabinet'?1.284:2.142);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
