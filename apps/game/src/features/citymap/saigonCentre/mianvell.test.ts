import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { mianvellGarment, mianvellItem, mianvellUnit } from './mianvell';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d = LEVELS.find(level => level.label === 'L3')!;
const rooms = floorPlan(d).rooms;
const shop = rooms.find(room => room.s.id === mianvellUnit)!;
function mockPrint() {
  return {
    suppliedSign: vi.fn((..._args: unknown[]) => true),
    sign: vi.fn(),
    poster: vi.fn(),
    hasSuppliedSign: (id: string) => id === mianvellUnit,
  };
}

it('keeps the original LAN location, front, entry, seed, and nine approved fixtures', () => {
  const {s,items,walls}=shop;
  expect(s).toMatchObject({name:'LAN',displayName:'MIANVELL',use:'fashion',form:'shop',variant:756});
  expect(s.width).toBeCloseTo(6.95,6);
  expect(s.depth).toBeCloseTo(8.67,6);
  expect(s.entry).toBeCloseTo(2.53675,6);
  expect(s.front).toMatchObject({x:12.32, dx:0,dz:-1});
  const old=furnish({...s,displayName:s.name});
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  expect(items.map(i=>i.kind)).toEqual([
    'wall','wall','wall','wall','wall','wall','mannequin','mannequin','cash',
  ]);
});

it('routes the original fascia, wall campaign, both actual window podiums and till to the MIANVELL mark', () => {
  const print=mockPrint(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const s=shop.s,c={a,s,st:interiorScheme(s),put,mill,y:d.y,soffit:d.soffit};
  storeFront(a,d,shop,mill,false);
  expect(print.suppliedSign.mock.calls.some(x=>x[0]===s.id&&x[6]===.72)).toBe(true);
  print.suppliedSign.mockClear();
  const signed=[];
  for(const i of shop.items){
    print.suppliedSign.mockClear();
    familyCase(c,shop,i);
    if(print.suppliedSign.mock.calls.length) signed.push(i.kind);
    expect(print.suppliedSign.mock.calls.every(x=>x[0]===s.id)).toBe(true);
  }
  expect(signed).toEqual(['wall','wall','mannequin','mannequin','cash']);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.map(x=>x[7])).not.toContain(s.name);
  const names=put.mock.calls.map(x=>x[0]);
  expect(names.filter(x=>x.startsWith('MIANVELL midi window'))).toHaveLength(2);
  for (const look of [0,1,2]) expect(names.some(x=>x.startsWith('MIANVELL tailored '+look+' '))).toBe(true);
});

it('does not dispatch MIANVELL fixtures for HOKAVEN, BURKENSTEPS, the public WC, or other fashion leases', () => {
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-32','L3-33','L3-35','L3-36']){
    const r=rooms.find(x=>x.s.id===id)!;
    const c={a,s:r.s,st:interiorScheme(r.s),put,mill,y:d.y,soffit:d.soffit};
    expect(r.s.displayName).not.toBe('MIANVELL');
    for(const i of r.items) expect(mianvellItem(c,i)).toBe(false);
  }
  expect(print.suppliedSign).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
});

it('keeps the sculpted wool stock inside the fitted shelves and the show-window glass', () => {
  const material=new T.ShaderMaterial(),mats={solid:material,shadow:material,clear:material};
  try{
    for(const i of shop.items.filter(x=>x.kind!=='cash')){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill;
      const batch=sampleLibrary().batch(mats),s=shop.s;
      const c={a,s,st:interiorScheme(s),put:batch.put,mill,y:0,soffit:4};
      const item={...i,b:axis(0,0,0,i.b.width)};
      expect(mianvellItem(c,item)).toBe(true);
      const group=a.emit(new T.Group(),mats,'MIANVELL verified shelf');
      batch.emit(group);
      try{
        const box=new T.Box3().setFromObject(group);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.001);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='wall'?2.71:2.32);
      } finally { discardBatch(group); }
    }
    const heights=[];
    for(const look of [0,1,2]){
      const a=new Atelier();
      mianvellGarment(a,look,look);
      const g=a.emit(new T.Group(),mats,'MIANVELL garment');
      try{
        const box=new T.Box3().setFromObject(g);
        expect(box.max.y).toBeCloseTo(1.044,2);
        heights.push(box.min.y);
      }finally{discardBatch(g);}
    }
    expect(heights[0]).toBeLessThan(.02);
    expect(heights[2]).toBeGreaterThan(.25);
  }finally{material.dispose();}
});
