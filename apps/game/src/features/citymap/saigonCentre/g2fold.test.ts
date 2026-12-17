import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { g2foldUnit } from './g2fold';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===g2foldUnit)!;

it('preserves the original NẾP lease, north-facing entry, seed, 28 fixtures and existing aisle',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'NẾP',displayName:'G2FOLD',use:'fashion',form:'shop',variant:727,entry:5.2});
  expect(room.walls).toEqual(old.walls);
  expect(room.items).toEqual(old.items);
  for (const [kind,n] of [['wall',8],['rail',9],['plinth',8],['mannequin',2],['cash',1]] as const)
    expect(room.items.filter(i=>i.kind===kind)).toHaveLength(n);
});

it('uses original collar artwork in the actual fascia and surrounding native shop, including the original checkout',()=>{
  const a=new Atelier(),suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(1);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items)casework(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(9);
  expect(suppliedSign.mock.calls.every(([id])=>id===g2foldUnit)).toBe(true);
  expect(sign.mock.calls.some(args=>args[7]==='CÔNG SỞ NAM')).toBe(true);
  expect(sign.mock.calls.some(args=>args[7]==='CÔNG SỞ NỮ')).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('G2FOLD window office '))).toHaveLength(6);
  for(const branch of [0,1])
    expect(put.mock.calls.some(([tag])=>tag.startsWith('G2FOLD centre workwear '+branch+'/'))).toBe(true);
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(g2foldUnit,a,axis(0,0),0,0,0,.46)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([277/2048,1-2719/4096,371/2048,1-2689/4096]);
  }finally{print.dispose()}
});

it('keeps fully pressed shirts, jackets, fashion figures and folded stock inside the original fixtures',()=>{
  const material=new T.ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
  const mill={print:{suppliedSign:vi.fn(),sign:vi.fn()}} as unknown as Mill;
  const cache=new Map<string,T.Box3>();
  let n=0;
  try{
    for(const fixture of room.items){
      const s=room.s,a=new Atelier();
      casework({a,s,y:0,soffit:3.88,st:interiorScheme(s),mill,
        put(tag,make,at,u,h,v,sx=1,sy=1,sz=1,turn=0){
          let box=cache.get(tag);
          if(!box){
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'office stock');
            try{box=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,box);}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(at)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(at,u,h,v));
          const world=box.clone().applyMatrix4(tr),key=fixture.number+' '+tag;
          expect(Math.max(-world.min.x,world.max.x),key+' width').toBeLessThan(fixture.b.width/2);
          expect(Math.max(-world.min.z,world.max.z),key+' depth').toBeLessThan(fixture.depth/2);
          expect(world.max.y,key).toBeLessThan(2.65);
          expect(world.min.y,key).toBeGreaterThanOrEqual(h-.004);
          n++;
        }},room,{...fixture,b:axis(0,0,0,fixture.b.width)});
    }
    expect(n).toBeGreaterThan(120);
  }finally{material.dispose()}
});
