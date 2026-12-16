import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, Finish, discardBatch } from './atelier';
import { b2Dining, b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { pearlSteepBrewer, pearlSteepTray } from './pearlSteep';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck = LEVELS.find((d)=>d.label==='B2')!;
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({s})=>s.id==='B2-39')!;
function setup(available=true) {
  const a=new Atelier();
  const sign=vi.fn<Mill['print']['sign']>();
  const suppliedSign=vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(available);
  const poster=vi.fn<Mill['print']['poster']>();
  const put=vi.fn<Joinery['put']>();
  const mill={print:{sign,suppliedSign,poster,hasSuppliedSign:()=>available}} as unknown as Mill;
  const context={a,s:room.s,y:deck.y,soffit:deck.soffit,st:interiorScheme(room.s),put,mill};
  return {a,sign,suppliedSign,put,poster,mill,context};
}

it('keeps the same tea lease, orientation, prep and counter footprint',()=>{
  expect(room.s).toMatchObject({name:'THẠCH',displayName:'PEARL STEEP',use:'tea',form:'food'});
  const legacy=furnish({...room.s,displayName:room.s.name});
  expect(room.items).toEqual(legacy.items);
  expect(room.walls).toEqual(legacy.walls);
  expect(room.items.filter(i=>b2FoodItem(deck,i)).map(i=>i.kind)).toEqual(['kitchen','counter']);
  expect(rooms.find(({s})=>s.id==='B2-37')?.s.displayName).toBe('SKIFF SIAM');
  expect(rooms.find(({s})=>s.id==='B2-43')?.s.displayName).toBe('IRVISH');
});

it.each([false,true])('uses the existing fascia, both LODs supported (fine=%s)',fine=>{
  const {a,mill,suppliedSign,sign}=setup();
  storeFront(a,deck,room,mill,fine);
  expect(suppliedSign.mock.calls.some(([id,,bay])=>id==='B2-39'&&bay===room.s.front)).toBe(true);
  expect(sign.mock.calls.map(x=>x[7])).not.toContain('THẠCH');
  const missing=setup(false);
  storeFront(missing.a,deck,room,missing.mill,fine);
  expect(missing.sign.mock.calls.map(x=>x[7])).toContain('PEARL STEEP');
});

it('prints the three milk/fruit-tea menu families and renders tea service in the existing glass case',()=>{
  const {a,sign,suppliedSign,put,poster,context}=setup();
  const glass=vi.spyOn(a,'face');
  for(const i of room.items) b2Dining(context,i);
  const labels=sign.mock.calls.map(x=>x[7]);
  expect(labels).toEqual(['TRÀ SỮA OOLONG','Ủ TRÀ THEO MẺ','TRÂN CHÂU ĐEN','TRÀ ĐEN SỮA','TRÀ VẢI','TRÀ XANH LẠNH']);
  expect(poster).not.toHaveBeenCalled();
  const keys=put.mock.calls.map(([key])=>key);
  expect(keys).toContain('PEARL STEEP twin tea brewer');
  expect(keys).toContain('PEARL STEEP pickup samples');
  for(const i of [0,1,2])expect(keys).toContain('PEARL STEEP tea sample '+i);
  expect(keys.some(key=>key.startsWith('B2 coffee')||key.startsWith('B2 service tray'))).toBe(false);
  expect(suppliedSign.mock.calls.map(([id])=>id)).toEqual(['B2-39']);
  const refrigerated=glass.mock.calls.filter(args=>typeof args[6]!=='number'&&args[6].finish===Finish.glass);
  expect(refrigerated.map(args=>args.slice(4,6))).toEqual([[6.4,.52]]);
  const alt=setup(false);
  b2Dining(alt.context,room.items.find(i=>i.kind==='counter')!);
  expect(alt.sign.mock.calls.map(args=>args[7])).toEqual(['PEARL STEEP']);
});

it('bounds each tea tray and urn within their original case and prep areas',()=>{
  const material=new T.ShaderMaterial();
  const studio={solid:material,clear:material,shadow:material};
  try{
    for(const make of [(a:Atelier)=>pearlSteepTray(a,0),(a:Atelier)=>pearlSteepTray(a,1),(a:Atelier)=>pearlSteepTray(a,2),pearlSteepBrewer]){
      const a=new Atelier();
      make(a);
      const g=a.emit(new T.Group(),studio,'tea stock/urns');
      const box=new T.Box3().setFromObject(g);
      expect(box.min.x).toBeGreaterThanOrEqual(-.324);
      expect(box.max.x).toBeLessThanOrEqual(.324);
      expect(box.min.z).toBeGreaterThanOrEqual(-.19);
      expect(box.max.z).toBeLessThanOrEqual(.19);
      expect(box.min.y).toBeGreaterThanOrEqual(-.002);
      expect(box.max.y).toBeLessThan(.38);
      discardBatch(g);
    }
  }finally{material.dispose();}
});
