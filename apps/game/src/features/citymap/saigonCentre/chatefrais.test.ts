import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { b2Dining, b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { chatefraisTray, chatefraisUnit } from './chatefrais';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(level=>level.label==='B2')!;
const rooms=floorPlan(d).rooms;
const bakery=rooms.find(room=>room.s.id===chatefraisUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),azukiSoraMenu:vi.fn(),
    hasSuppliedSign:(id:string)=>id===chatefraisUnit,
  };
}

it('keeps the original BÁNH bakery, 948 seed, five finished fixtures and original seating and plant',()=>{
  const {s,items,walls}=bakery;
  expect(s).toMatchObject({name:'BÁNH',displayName:'CHÂTEFRAIS',use:'bakery',form:'shop',variant:948});
  expect(s.width).toBeCloseTo(9.44,6);
  expect(s.depth).toBeCloseTo(7.05,6);
  expect(s.entry).toBeCloseTo(3.4456,6);
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual(['kitchen','kitchen','counter','table','table','plant']);
  expect(items.filter(i=>b2FoodItem(d,i))).toHaveLength(5);
  expect(items.find(i=>i.kind==='counter')?.b.width).toBeCloseTo(7.48,6);
});

it('renders the approved art above the entrance, on the existing refrigerated counter and on both backbar menus',()=>{
  const s=bakery.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
  storeFront(a,d,bakery,mill,false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===s.id&&Number(x[6])>.5)).toBe(true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(1);
  for(const i of bakery.items.filter(i=>b2FoodItem(d,i)))b2Dining(c,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(4);
  const counter=bakery.items.find(i=>i.kind==='counter')!;
  const counterLogo=print.suppliedSign.mock.calls.find(call=>call[2]===counter.b);
  expect(counterLogo).toBeDefined();
  const frontSlatEdge=-counter.depth*.5-.011-.037*.5;
  expect(Number(counterLogo?.[5])).toBeLessThan(frontSlatEdge-.002);
  expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7])).toEqual(['BÁNH KEM TƯƠI','HỘP QUÀ']);
  const keys=put.mock.calls.map(x=>x[0]);
  expect(keys.some(x=>x.startsWith('B2 service tray'))).toBe(false);
  expect(keys.filter(x=>x.startsWith('CHÂTEFRAIS plated shortcake'))).toHaveLength(2);
  expect(keys.filter(x=>x.startsWith('CHÂTEFRAIS chilled rack'))).toHaveLength(21);
  expect(keys).toContain('CHÂTEFRAIS gift sleeve prep');
});

it('does not place CHÂTEFRAIS or affect AZUKI SORA on the same or neighboring food routes',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['B2-19','B2-29','B2-31','B2-33']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:d.y,soffit:d.soffit};
    expect(s.displayName).not.toBe('CHÂTEFRAIS');
    for(const i of r.items.filter(i=>b2FoodItem(d,i)))b2Dining(c,i);
  }
  expect(put.mock.calls.some(x=>x[0].startsWith('CHÂTEFRAIS '))).toBe(false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===chatefraisUnit)).toBe(false);
});

it('fits each sponge, icing and gift tier and both matching backbars within their retained cabinetry',()=>{
  const shader=new T.ShaderMaterial(),mats={solid:shader,clear:shader,shadow:shader};
  const bounds=(a:Atelier, name:string)=>{
    const group=a.emit(new T.Group(),mats,name);
    try {return new T.Box3().setFromObject(group);}
    finally{discardBatch(group);}
  };
  try {
    for(let n=0;n<6;n++){
      const a=new Atelier();
      chatefraisTray(a,n);
      const box=bounds(a,'CHÂTEFRAIS chilled tray');
      expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(.341);
      expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(.211);
      expect(box.max.y*.91).toBeLessThan(.221);
      expect(box.min.y).toBeGreaterThanOrEqual(0);
    }
    for(const i of bakery.items.filter(i=>i.kind==='kitchen')){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,s=bakery.s;
      const batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      b2Dining(c,{...i,b:axis(0,0,0,i.b.width)});
      const g=a.emit(new T.Group(),mats,'CHÂTEFRAIS furnished backbar');
      batch.emit(g);
      try{
        const b=new T.Box3().setFromObject(g);
        expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(i.depth*.5+.001);
        expect(b.max.y).toBeLessThan(2.95);
      }finally{discardBatch(g);}
    }
  }finally{shader.dispose();}
});
