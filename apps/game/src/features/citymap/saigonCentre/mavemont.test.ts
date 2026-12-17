import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { mavemontUnit } from './mavemont';
import { GROUND as deck } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const rooms=floorPlan(deck).rooms;
const shop=rooms.find(room=>room.s.id===mavemontUnit)!;
function mockPrint(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),
    chanelleMark:vi.fn(),chanelleWord:vi.fn(),
    hasSuppliedSign:(id:string)=>id===mavemontUnit
  };
}

it('keeps the LỤA door, 6 wall cases, 5 floor showcases and checkout intact',()=>{
  const {s,items,walls}=shop;
  expect(s).toMatchObject({name:'LỤA',displayName:'MAVEMONT',use:'bags',form:'shop'});
  expect(s.width).toBeCloseTo(9.51,6);
  expect(s.depth).toBeCloseTo(9.87,6);
  expect(s.entry).toBeCloseTo(3.47,2);
  const original=furnish({...s,displayName:s.name});
  expect(items).toEqual(original.items);
  expect(walls).toEqual(original.walls);
  expect(items.map(i=>i.kind)).toEqual([
    'wall','wall','wall','wall','wall','wall','plinth','plinth','plinth','cash','plinth','plinth'
  ]);
});

it('renders original mark at the entry, contained rear campaign, showcases and till with no generic imagery',()=>{
  const s=shop.s,a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
  storeFront(a,deck,shop,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(4);
  for(const i of shop.items)casework(c,shop,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(16);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===mavemontUnit)).toBe(true);
  expect(print.sign.mock.calls.some(args=>args.includes('LỤA'))).toBe(false);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
  const stock=put.mock.calls.map(args=>args[0]);
  expect(stock.length).toBeGreaterThan(32);
  for(const cut of ['commuter backpack','weekender duffel','zip organiser'])
    expect(stock.some(k=>k.startsWith('MAVEMONT '+cut))).toBe(true);
  expect(stock.every(k=>k.startsWith('MAVEMONT '))).toBe(true);
});

it('does not replace RIVAGE luggage or CHANELLÉ cosmetics',()=>{
  const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L1-18','L1-20']){
    const r=rooms.find(x=>x.s.id===id)!;
    const s=r.s,c={a,s,st:interiorScheme(s),mill,put,y:deck.y,soffit:deck.soffit};
    for(const i of r.items)casework(c,r,i);
    expect(s.displayName).not.toBe('MAVEMONT');
  }
  expect(print.suppliedSign.mock.calls.some(args=>args[0]===mavemontUnit)).toBe(false);
  expect(put.mock.calls.some(args=>args[0].startsWith('MAVEMONT '))).toBe(false);
});

it('keeps modeled leather, displays and trim within the existing fitted footprints',()=>{
  const material=new T.ShaderMaterial(),mats={solid:material,clear:material,shadow:material};
  try{
    const s=shop.s;
    for(const i of shop.items){
      const a=new Atelier(),print=mockPrint(),mill={print} as unknown as Mill,batch=sampleLibrary().batch(mats);
      const c={a,s,st:interiorScheme(s),mill,put:batch.put,y:0,soffit:4};
      casework(c,shop,{...i,b:axis(0,0,0,i.b.width)});
      const group=a.emit(new T.Group(),mats,'MAVEMONT fitted leather');
      batch.emit(group);
      try{
        const bounds=new T.Box3().setFromObject(group);
        expect(Math.max(-bounds.min.x,bounds.max.x)).toBeLessThanOrEqual(i.b.width*.5+.001);
        expect(Math.max(-bounds.min.z,bounds.max.z)).toBeLessThanOrEqual(i.depth*.5+(i.kind==='cash'?.02:.002));
        expect(bounds.min.y).toBeGreaterThan(-.001);
        // The reused payment terminal reaches 1.4025 m before the adaptation.
        expect(bounds.max.y).toBeLessThan(i.kind==='wall'?2.882:i.kind==='cash'?1.405:1.38);
      }finally{discardBatch(group);}
    }
  } finally{material.dispose();}
});
