import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { kittyUnit } from './kittyKensington';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===kittyUnit)!;

it('retains the VIỄN seed, bags use, openings and measured positions',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'VIỄN',displayName:'KITTY KENSINGTON',use:'bags',variant:666,form:'shop'});
  expect(room.items.map(i=>i.kind)).toEqual(['wall','wall','wall','wall','wall','wall','plinth','plinth','cash']);
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
});

it('routes the original approved fascia, blade, three old poster sites, two windows and checkout',()=>{
  const a=new Atelier(), suppliedSign=vi.fn((..._args:unknown[])=>true), poster=vi.fn();
  const mill={print:{suppliedSign,poster,hasSuppliedSign:vi.fn(()=>true),sign:vi.fn()}} as unknown as Mill;
  const put=vi.fn<Joinery['put']>(), s=room.s;
  const c:Joinery={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(3);
  const brandedWalls:number[]=[];
  for(const i of room.items){
    const prev=suppliedSign.mock.calls.length;
    casework(c,room,i);
    const newMarks=suppliedSign.mock.calls.length-prev;
    if(i.kind==='wall'&&newMarks) brandedWalls.push(i.number);
    if(i.kind==='plinth') expect(newMarks).toBe(1);
    if(i.kind==='cash') expect(newMarks).toBe(2);
  }
  expect(brandedWalls).toEqual([0,4,5]);
  expect(suppliedSign).toHaveBeenCalledTimes(10);
  expect(suppliedSign.mock.calls.every(([id])=>id===kittyUnit)).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(put.mock.calls.every(([tag])=>tag.startsWith('KITTY KENSINGTON '))).toBe(true);
  expect(put.mock.calls.filter(([tag])=>tag.includes('floral hero'))).toHaveLength(3);
  expect(put.mock.calls.filter(([tag])=>tag.includes('window'))).toHaveLength(4);
  const neighbor={...s,id:'B1-04'};
  casework({...c,s:neighbor},{...room,s:neighbor},room.items.at(-1)!);
  expect(poster).toHaveBeenCalledTimes(1);
});

it('holds authored floral bags inside all original plinth and wall envelopes',()=>{
  const print={suppliedSign:vi.fn(),sign:vi.fn()}, stock=new Map<string,T.Box3>();
  const material=new T.ShaderMaterial(), studio={solid:material,clear:material,shadow:material};
  let total=0;
  try{
    for(const i of room.items.filter(i=>i.kind!=='cash')){
      const c:Joinery={a:new Atelier(),s:room.s,st:interiorScheme(room.s),y:0,soffit:4,mill:{print} as unknown as Mill,
        put(key,make,b,u,y,v,sx=1,sy=1,sz=1,a=0){
          let bounds=stock.get(key);
          if(!bounds){
            const temp=new Atelier(); make(temp);
            const model=temp.emit(new T.Group(),studio,'test bag');
            try { bounds=(model.children[0] as T.Mesh).geometry.boundingBox!.clone();stock.set(key,bounds); }
            finally { discardBatch(model); }
          }
          const m=new T.Matrix4().makeRotationY(yawOf(b)+a).scale(new T.Vector3(sx,sy,sz))
            .setPosition(...locate(b,u,y,v));
          const box=bounds.clone().applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x),key).toBeLessThan(i.b.width/2);
          expect(Math.max(-box.min.z,box.max.z),key).toBeLessThan(i.depth/2);
          expect(box.min.y,key).toBeGreaterThan(.4);
          total++;
        }};
      casework(c,room,{...i,b:axis(0,0,0,i.b.width)});
    }
    expect(total).toBeGreaterThan(30);
  }finally{material.dispose();}
});
