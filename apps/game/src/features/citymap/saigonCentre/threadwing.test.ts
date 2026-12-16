import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { threadwingTote } from './threadwing';

const deck = LEVELS.find(d=>d.label==='L2')!;
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({s})=>s.id==='L2-47')!;
function shop(available=true) {
  const a=new Atelier(),s=room.s;
  const suppliedSign=vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(available);
  const sign=vi.fn<Mill['print']['sign']>(),poster=vi.fn<Mill['print']['poster']>();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>available}} as unknown as Mill;
  const put=vi.fn<Joinery['put']>();
  const ctx:Joinery={a,s,y:deck.y,soffit:deck.soffit,st:interiorScheme(s),put,mill};
  return {a,sign,suppliedSign,poster,put,ctx,mill};
}

it('keeps the same MƯỜI program identity, cabinet rows, screen and room boundaries',()=>{
  expect(room.s).toMatchObject({name:'MƯỜI',displayName:'THREADWING',form:'island',use:'bags',variant:156});
  const legacy=furnish({...room.s,displayName:room.s.name});
  expect(room.items).toEqual(legacy.items);
  expect(room.walls).toEqual(legacy.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet','cabinet','screen']);
  expect(rooms.find(({s})=>s.id==='L2-49')?.s.displayName).toBe('SEN');
});

it.each([false,true])('keeps a single original suspended fascia with correct art (fine=%s)',fine=>{
  const {a,mill,sign,suppliedSign}=shop();
  const blocks=vi.spyOn(a,'block');
  storeFront(a,deck,room,mill,fine);
  expect(suppliedSign.mock.calls.map(([id,,,,,,,inside])=>[id,inside])).toEqual([['L2-47',false],['L2-47',true]]);
  expect(sign).not.toHaveBeenCalled();
  const header=blocks.mock.calls.filter(([, ,y])=>y===deck.y+2.75);
  expect(header).toHaveLength(1);
  expect(header[0].slice(3,7)).toEqual([0,5.3,.428,.26]);
});

it('shows only original textile totes and its own backboard art in the existing fixture bank',()=>{
  const {ctx,put,sign,suppliedSign,poster}=shop();
  for(const i of room.items) casework(ctx,room,i);
  const stock=put.mock.calls;
  expect(stock).toHaveLength(4*3*2*4);
  expect([...new Set(stock.map(([name])=>name))].sort()).toEqual(Array.from({length:6},(_,i)=>'THREADWING stitched tote '+i));
  expect(suppliedSign.mock.calls.map(([id,,,,,,,inside])=>[id,inside])).toEqual([['L2-47',false],['L2-47',true]]);
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['TÚI THÊU','TÚI THÊU']);
  expect(poster).not.toHaveBeenCalled();

  const fallback=shop(false);
  storeFront(fallback.a,deck,room,fallback.mill,false);
  for(const i of room.items) casework(fallback.ctx,room,i);
  expect(fallback.sign.mock.calls.map(args=>args[7])).toEqual(['THREADWING','THREADWING','THREADWING','TÚI THÊU','THREADWING','TÚI THÊU']);
});

it('bounds all six soft textile bags inside their current shelf envelopes',()=>{
  const mat=new T.ShaderMaterial(), studio={solid:mat,clear:mat,shadow:mat};
  try {
    for(let i=0;i<6;i++){
      const a=new Atelier(); threadwingTote(a,i);
      const g=a.emit(new T.Group(),studio,'stitched tote');
      const box=new T.Box3().setFromObject(g);
      expect(box.min.x).toBeGreaterThanOrEqual(-.153);
      expect(box.max.x).toBeLessThanOrEqual(.153);
      expect(box.min.z).toBeGreaterThanOrEqual(-.070);
      expect(box.max.z).toBeLessThanOrEqual(.070);
      expect(box.min.y).toBeGreaterThanOrEqual(-.001);
      expect(box.max.y).toBeLessThan(.28);
      discardBatch(g);
    }
  }finally{mat.dispose();}
});
