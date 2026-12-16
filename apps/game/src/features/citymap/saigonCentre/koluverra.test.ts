import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { koluverraUnit } from './koluverra';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='L3')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===koluverraUnit)!;

it('retains the five old walls, one non-POS display, frontage and exact ĐỈNH seed',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'ĐỈNH',displayName:'KOLUVERRA',use:'sport',form:'department',variant:995,entry:7.7});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['wall','wall','wall','wall','wall','sales']);
  expect(rooms.find(r=>r.s.id==='L3-05')?.s.displayName).toBe('A.CARRY');
  expect(rooms.find(r=>r.s.id==='L3-07')?.s.displayName).toBe('KOOK KRONIK');
});

it('delivers original fascia, signature rear rack and both sales faces without any legacy text or product family',()=>{
  const a=new Atelier(),suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(1);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items)familyCase(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(4);
  expect(suppliedSign.mock.calls.every(([id])=>id===koluverraUnit)).toBe(true);
  expect(sign.mock.calls.length).toBe(4);
  expect(sign.mock.calls.every(args=>args[7]!=='ĐỈNH')).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(put).toHaveBeenCalledTimes(90);
  for(const tag of ['technical shell','boot','backpack','folded'])
    expect(put.mock.calls.some(([key])=>key.startsWith('KOLUVERRA '+tag))).toBe(true);
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(koluverraUnit,a,axis(0,0),0,0,0,.4)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([711/2048,1-2843/4096,823/2048,1-2807/4096]);
  }finally{print.dispose()}
});

it('fits six jacket/boot/backpack colorways, fixtures and rigid mesh clearances inside the original blockers',()=>{
  const material=new T.ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
  const mill={print:{suppliedSign:vi.fn(),sign:vi.fn()}} as unknown as Mill;
  const cache=new Map<string,T.Box3>();
  let n=0;
  try{
    for(const fixture of room.items){
      const s=room.s,a=new Atelier();
      familyCase({a,s,y:0,soffit:4.26,st:interiorScheme(s),mill,
        put(tag,make,at,u,h,v,sx=1,sy=1,sz=1,turn=0){
          let box=cache.get(tag);
          if(!box){
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'outdoor stock');
            try{box=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,box);}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(at)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(at,u,h,v));
          const world=box.clone().applyMatrix4(tr),key=fixture.number+' '+tag;
          expect(Math.max(-world.min.x,world.max.x),key+' width').toBeLessThan(fixture.b.width/2);
          expect(Math.max(-world.min.z,world.max.z),key+' depth').toBeLessThan(fixture.depth/2);
          expect(world.max.y,key).toBeLessThan(2.47);
          expect(world.min.y,key).toBeGreaterThanOrEqual(h-.004);
          n++;
        }},room,{...fixture,b:axis(0,0,0,fixture.b.width)});
      const g=a.emit(new T.Group(),studio,'frame');
      try{
        const box=(g.children[0] as T.Mesh).geometry.boundingBox!;
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThanOrEqual(fixture.b.width/2+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThanOrEqual(fixture.depth/2+.001);
        expect(box.max.y).toBeLessThan(2.812);
      }finally{discardBatch(g)}
    }
    expect(n).toBe(90);
  }finally{material.dispose()}
});
