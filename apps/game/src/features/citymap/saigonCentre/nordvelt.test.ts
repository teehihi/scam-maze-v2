import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { cashDesk, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { galleryDisplay } from './galleryDisplay';
import { nordveltShoe } from './nordvelt';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck = LEVELS.find(d=>d.label==='L2')!;
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({s})=>s.id==='L2-20')!;
function scene(art=true) {
  const a=new Atelier();
  const sign=vi.fn<Mill['print']['sign']>();
  const suppliedSign=vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(art);
  const poster=vi.fn<Mill['print']['poster']>();
  const put=vi.fn<Joinery['put']>();
  const mill={print:{sign,suppliedSign,poster,hasSuppliedSign:()=>art}} as unknown as Mill;
  const context:Joinery={a,s:room.s,y:deck.y,soffit:deck.soffit,st:interiorScheme(room.s),put,mill};
  return {a,sign,suppliedSign,put,poster,mill,context};
}

it('preserves LES PAS geometry and stock footprint on the shoe return without moving GEOZ or SOLE HAAN',()=>{
  expect(room.s).toMatchObject({name:'LES PAS',displayName:'NORDVELT',use:'shoes',form:'shop'});
  const legacy=furnish({...room.s,displayName:room.s.name});
  expect(room.items).toEqual(legacy.items);
  expect(room.walls).toEqual(legacy.walls);
  for(const [kind,count] of [['wall',6],['plinth',2],['cash',1]] as const)
    expect(room.items.filter(i=>i.kind===kind)).toHaveLength(count);
  expect(rooms.find(({s})=>s.id==='L2-22')?.s.displayName).toBe('GEOZ');
  expect(rooms.find(({s})=>s.id==='L2-26')?.s.displayName).toBe('SOLE HAAN');
});

it('marks the existing fascia, one arch, two signed shelf bays and the existing checkout plate',()=>{
  const {a,mill,sign,suppliedSign,poster,put,context}=scene();
  for(const fine of [false,true]){
    suppliedSign.mockClear();
    storeFront(a,deck,room,mill,fine);
    expect(suppliedSign.mock.calls.some(([id,,bay])=>id==='L2-20'&&bay===room.s.front)).toBe(true);
  }
  const labels=()=>suppliedSign.mock.calls.map(([id])=>id);
  suppliedSign.mockClear();
  for(const item of room.items.filter(i=>i.kind==='plinth')) expect(galleryDisplay(context,item)).toBe(true);
  expect(labels()).toEqual(['L2-20']);
  suppliedSign.mockClear();
  for(const item of room.items.filter(i=>i.kind==='wall')) expect(galleryDisplay(context,item)).toBe(true);
  expect(labels()).toEqual(['L2-20','L2-20']);
  suppliedSign.mockClear();
  cashDesk(context,room.items.find(i=>i.kind==='cash')!);
  expect(labels()).toEqual(['L2-20']);
  expect(sign.mock.calls.map(args=>args[7])).not.toContain('LES PAS');
  expect(poster).not.toHaveBeenCalled();
  const models=put.mock.calls.map(([tag])=>tag);
  expect([...new Set(models)].sort()).toEqual(Array.from({length:6},(_,i)=>'NORDVELT comfort shoe '+i));
});

it('keeps the accurate name when the art is absent and leaves the other shoe display on its own stock',()=>{
  const {a,mill,sign,suppliedSign,context,put}=scene(false);
  storeFront(a,deck,room,mill,false);
  cashDesk(context,room.items.find(i=>i.kind==='cash')!);
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['NORDVELT','NORDVELT']);
  const b1=LEVELS.find(d=>d.label==='B1')!;
  const other=floorPlan(b1).rooms.find(({s})=>s.id==='B1-34')!;
  put.mockClear(); suppliedSign.mockClear();
  const alternate={...context,s:other.s,y:b1.y,soffit:b1.soffit,st:interiorScheme(other.s)};
  for(const item of other.items.filter(i=>i.kind==='wall'||i.kind==='plinth')) galleryDisplay(alternate,item);
  expect(suppliedSign).not.toHaveBeenCalled();
  expect(put.mock.calls.every(([tag])=>tag.startsWith('Last '))).toBe(true);
});

it('bounds all six comfort models to the original shelf and plinth envelopes',()=>{
  const mat = new T.ShaderMaterial();
  const studio={solid:mat,clear:mat,shadow:mat};
  try{
    for(let i=0;i<6;i++){
      const a=new Atelier(); nordveltShoe(a,i);
      const group=a.emit(new T.Group(),studio,'NORDVELT shoe');
      const box=new T.Box3().setFromObject(group);
      expect(box.min.x).toBeGreaterThanOrEqual(-.157);
      expect(box.max.x).toBeLessThanOrEqual(.148);
      expect(box.min.z).toBeGreaterThanOrEqual(-.057);
      expect(box.max.z).toBeLessThanOrEqual(.057);
      expect(box.min.y).toBeGreaterThanOrEqual(-.002);
      expect(box.max.y).toBeLessThan(.175);
      discardBatch(group);
    }
  }finally{mat.dispose();}
});
