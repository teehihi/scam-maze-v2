import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { b2Dining, b2FoodItem } from './b2Dining';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { skiffUnit } from './skiffSiam';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B2')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===skiffUnit)!;
const actualCase = (c:Joinery,r:typeof room,i:typeof room.items[number]) =>
  b2FoodItem(deck,i)? b2Dining(c,i) : casework(c,r,i);

it('retains original THUYỀN footprint, host, tables, booths, and the CAY neighbor',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'THUYỀN',displayName:'SKIFF SIAM',use:'noodles',form:'shop',variant:220,entry:5.2});
  expect(room.walls).toEqual(old.walls);
  expect(room.items).toEqual(old.items);
  for(const [kind,count] of [['kitchen',3],['host',1],['booth',4],['table',8]] as const)
    expect(room.items.filter(i=>i.kind===kind)).toHaveLength(count);
  expect(rooms.find(r=>r.s.id==='B2-38')?.s.displayName).toBe('CAY');
});

it('uses the original raster at the fascia, three backbars and host, with dedicated Thai service on every table',()=>{
  const a=new Atelier(),suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(1);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items)actualCase(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(6);
  expect(suppliedSign.mock.calls.every(([id])=>id===skiffUnit)).toBe(true);
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['SKIFF SIAM','MÌ THUYỀN','TOM YUM','XIÊN NƯỚNG']);
  expect(poster).not.toHaveBeenCalled();
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('SKIFF SIAM boat-noodle service '))).toHaveLength(12);
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('SKIFF SIAM timber booth '))).toHaveLength(4);
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('SKIFF SIAM timber chair '))).toHaveLength(40);
  expect(put.mock.calls.some(([tag])=>tag.startsWith('B2 serving '))).toBe(false);
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(skiffUnit,a,axis(0,0),0,0,0,.46)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([701/2048,1-2481/4096,795/2048,1-2451/4096]);
  }finally{print.dispose()}
});

it('keeps food, chopsticks, and skewers within both rotated bench tables and the loose-seat table footprint',()=>{
  const material=new T.ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
  const mill={print:{suppliedSign:vi.fn(),sign:vi.fn()}} as unknown as Mill;
  const cache=new Map<string,T.Box3>();
  let n=0;
  try{
    for(const fixture of room.items.filter(i=>i.kind==='table'||i.kind==='booth')){
      const s=room.s,a=new Atelier(), b=axis(0,0,0,fixture.b.width);
      actualCase({a,s,y:0,soffit:3.86,st:interiorScheme(s),mill,
        put(tag,make,at,u,h,v,sx=1,sy=1,sz=1,turn=0){
          if(!tag.startsWith('SKIFF SIAM boat-noodle service '))return;
          let box=cache.get(tag);
          if(!box){
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'Thai table detail');
            try{box=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,box);}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(at)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(at,u,h,v));
          const world=box.clone().applyMatrix4(tr),key=fixture.number+' '+tag;
          expect(Math.max(-world.min.x,world.max.x),key+' width').toBeLessThan(.698);
          expect(Math.max(-world.min.z,world.max.z),key+' depth').toBeLessThan(.418);
          expect(world.max.y,key).toBeLessThan(.938);
          expect(world.min.y,key).toBeGreaterThanOrEqual(h-.001);
          n++;
        }},room,{...fixture,b});
    }
    expect(n).toBe(12);
  }finally{material.dispose()}
});
