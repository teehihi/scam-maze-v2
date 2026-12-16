import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { alluverraUnit } from './alluverraCacao';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B2')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===alluverraUnit)!;

it('retains the four cabinets, original divider, pantry lane, seed, and category',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'GẤC',displayName:'ALLUVERRA CACAO',variant:279,use:'pantry',form:'island'});
  expect(room.walls).toEqual(old.walls);
  expect(room.items).toEqual(old.items);
  expect(room.items.map(i=>i.kind)).toEqual(['cabinet','cabinet','cabinet','cabinet','screen']);
  expect(room.items.at(-1)?.depth).toBe(.18);
  expect(rooms.find(r=>r.s.id==='B2-23')?.s.displayName).toBe('CATINAT');
  expect(rooms.find(r=>r.s.id==='B2-26')?.s.displayName).toBe('ROYAL CRUMB');
});

it('uses the 3:1 original artwork tile, without moving a neighboring brand mark',()=>{
  const print=makePrintRoom(),a=new Atelier(),face=vi.spyOn(a,'face');
  try{
    expect(print.hasSuppliedSign(alluverraUnit)).toBe(true);
    expect(print.suppliedSign(alluverraUnit,a,axis(0,0),0,0,0,.389)).toBe(true);
    const args=face.mock.calls[0];
    expect(args[4]).toBeCloseTo(.389*3);
    expect(args[7]).toEqual([565/2048,1-2719/4096,695/2048,1-2677/4096]);
  }finally{print.dispose()}
});

it('uses both native suspended faces, updates both in-aisle campaigns and keeps ordinary retail dispatch',()=>{
  const a=new Atelier(),suppliedSign=vi.fn((..._args:unknown[])=>true),poster=vi.fn(),sign=vi.fn();
  const mill={print:{suppliedSign,poster,sign,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(2);
  expect(suppliedSign.mock.calls.map(args=>args[7])).toEqual([false,true]);
  const c={a,s,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,mill,put};
  for(const i of room.items)casework(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(4);
  expect(suppliedSign.mock.calls.map(args=>args[7])).toEqual([false,true,false,true]);
  expect(suppliedSign.mock.calls.every(([id])=>id===alluverraUnit)).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['CACAO VIỆT NAM  ·  THANH & HỘP QUÀ','CACAO VIỆT NAM  ·  THANH & HỘP QUÀ']);
  expect(put).toHaveBeenCalledTimes(128);
  expect(new Set(put.mock.calls.map(([key])=>key.split(' ')[1]))).toEqual(new Set(['0','1','2','3']));
});

it('keeps bars, gift packs, tasting trays and the open gift inside every existing case and shelf clearance',()=>{
  const mat=new T.ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
  const cache=new Map<string,T.Box3>();
  let models=0;
  try{
    for(const i of room.items.filter(i=>i.kind==='cabinet')){
      const s=room.s,a=new Atelier(),mill={} as Mill;
      casework({a,s,st:interiorScheme(s),y:0,soffit:3.86,mill,
        put(key,make,b,u,y,v,sx=1,sy=1,sz=1,turn=0){
          let bounds=cache.get(key);
          if(!bounds){
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'chocolate stock');
            try{bounds=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(key,bounds)}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(b)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const box=bounds.clone().applyMatrix4(tr);
          expect(key.startsWith('ALLUVERRA ')).toBe(true);
          expect(Math.max(-box.min.x,box.max.x),key).toBeLessThan(i.b.width/2);
          expect(Math.max(-box.min.z,box.max.z),key).toBeLessThan(i.depth/2);
          expect(box.min.y,key).toBeGreaterThanOrEqual(y-.001);
          expect(box.max.y,key).toBeLessThanOrEqual(y+.324);
          models++;
        }},room,{...i,b:axis(0,0,0,i.b.width)});
    }
    expect(models).toBe(128);
  }finally{mat.dispose()}
});
