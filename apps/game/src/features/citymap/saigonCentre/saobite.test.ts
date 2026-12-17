import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier, Finish, discardBatch } from './atelier';
import { b2Dining, b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { saobiteTray } from './saobite';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck = LEVELS.find((d) => d.label==='B2')!;
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({s})=>s.id==='B2-25')!;
const fixture = (hasArt=true) => {
  const a = new Atelier(), s = room.s;
  const suppliedSign = vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(hasArt);
  const sign = vi.fn<Mill['print']['sign']>();
  const mill = { print: { suppliedSign, sign, hasSuppliedSign:()=>hasArt } } as unknown as Mill;
  const put = vi.fn<Joinery['put']>();
  const ctx: Joinery = {a,s,y:deck.y,soffit:deck.soffit,st:interiorScheme(s),put,mill};
  return {a,ctx,mill,sign,suppliedSign,put};
};

it('retains the original B2-25 island and its two dessert display/collision fixtures',()=>{
  expect(room.s).toMatchObject({name:'KẸO',displayName:'SAOBITE',form:'island',use:'dessert',variant:767});
  const original = furnish({...room.s, displayName:room.s.name});
  expect(room.items).toEqual(original.items);
  expect(room.walls).toEqual(original.walls);
  expect(room.items.map(i=>[i.kind,b2FoodItem(deck,i)])).toEqual([['counter',true],['counter',true]]);
  expect(rooms.find(({s})=>s.id==='B2-26')?.s.displayName).toBe('ROYAL CRUMB');
  expect(rooms.find(({s})=>s.id==='B2-27')?.s.displayName).toBe('MAROO STATION');
});

it.each([false,true])('mounts the two approved faces on the same existing overhead fascia at fine=%s', fine=>{
  const {a,mill,sign,suppliedSign}=fixture();
  const block=vi.spyOn(a,'block');
  storeFront(a,deck,room,mill,fine);
  expect(suppliedSign.mock.calls.map(([id,,,,,,,inside])=>[id,inside])).toEqual([['B2-25',false],['B2-25',true]]);
  expect(sign).not.toHaveBeenCalled();
  const fascia=block.mock.calls.filter(([, ,y])=>y===deck.y+2.75);
  expect(fascia).toHaveLength(1);
  expect(fascia[0].slice(3,7)).toEqual([0,5.3,.428,.26]);
});

it('renders only three-column cakes, cookies and gift cartons within each existing glass case',()=>{
  const {a,ctx,suppliedSign,sign,put}=fixture();
  const faces=vi.spyOn(a,'face');
  for(const item of room.items){
    const before=put.mock.calls.length;
    b2Dining(ctx,item);
    expect(put.mock.calls.slice(before).map(([key])=>Number(key.split(' ').at(-1))).map(i=>Math.floor(i/4)))
      .toEqual([0,0,0,1,1,1,2,2,2]);
  }
  expect(put.mock.calls.every(([key])=>key.startsWith('SAOBITE gift shelf '))).toBe(true);
  expect(suppliedSign.mock.calls.map(([id])=>id)).toEqual(['B2-25','B2-25']);
  expect(sign).not.toHaveBeenCalled();
  const glassPanels=faces.mock.calls.filter((args)=>typeof args[6] !== 'number' && args[6].finish===Finish.glass);
  expect(glassPanels.map((args)=>args.slice(4,6))).toEqual(room.items.map(i=>[i.b.width-1.35,.839]));

  const material=new T.ShaderMaterial();
  try {
    for(let v=0;v<12;v++){
      const a=new Atelier();
      saobiteTray(a,v);
      const mesh=a.emit(new T.Group(),{solid:material,clear:material,shadow:material},'SAOBITE tray');
      const box=new T.Box3().setFromObject(mesh);
      expect(box.min.x).toBeGreaterThanOrEqual(-.341);
      expect(box.max.x).toBeLessThanOrEqual(.341);
      expect(box.min.z).toBeGreaterThanOrEqual(-.190);
      expect(box.max.z).toBeLessThanOrEqual(.190);
      expect(box.min.y).toBeGreaterThanOrEqual(-.001);
      expect(box.max.y).toBeLessThan(.19);
      discardBatch(mesh);
    }
  } finally { material.dispose(); }
});

it('uses SAOBITE rather than the internal KẸO seed if raster artwork is unavailable',()=>{
  const {a,mill,ctx,sign}=fixture(false);
  storeFront(a,deck,room,mill,true);
  for(const i of room.items)b2Dining(ctx,i);
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['SAOBITE','SAOBITE','SAOBITE','SAOBITE']);
});
