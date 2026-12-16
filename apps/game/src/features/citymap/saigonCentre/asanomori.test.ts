import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { asanomoriUnit } from './asanomori';
import type { Joinery } from './casework';
import { diningCeiling } from './diningFront';
import { diningRoom } from './diningRoom';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='L5')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===asanomoriUnit)!;

it('preserves the original LỒNG ĐÈN room, service, aisle, seats and divided-broth identity',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'LỒNG ĐÈN',displayName:'ASANOMORI',use:'dining',variant:37,form:'shop',entry:4.8326});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.filter(i=>i.kind==='table')).toHaveLength(6);
  expect(room.items.filter(i=>i.kind==='booth')).toHaveLength(6);
  expect(room.items.filter(i=>i.kind==='host')).toHaveLength(1);
  expect(room.items.filter(i=>i.kind==='kitchen')).toHaveLength(2);
  expect(rooms.find(r=>r.s.id==='L5-08')?.s.displayName).not.toBe('ASANOMORI');
});

it('delivers a 3:1 raster alias from the original asset, not a text-only panel',()=>{
  const print=makePrintRoom(),a=new Atelier(),face=vi.spyOn(a,'face');
  try{
    expect(print.hasSuppliedSign(asanomoriUnit)).toBe(true);
    expect(print.suppliedSign(asanomoriUnit,a,axis(0,0),0,0,0,.42)).toBe(true);
    const args=face.mock.calls[0];
    expect(args[4]).toBeCloseTo(1.26);
    expect(args[7]).toEqual([277/2048,1-2679/4096,413/2048,1-2635/4096]);
  }finally{print.dispose()}
});

it('places the ASANOMORI mark on the fascia, glazed portrait and both original podium menu formats',()=>{
  const a=new Atelier(), suppliedSign=vi.fn((..._args:unknown[])=>true), sign=vi.fn();
  const mill={print:{suppliedSign,sign,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s;
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(2);
  const put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,mill,put};
  for(const i of room.items)diningRoom(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(4);
  expect(suppliedSign.mock.calls.every(([id])=>id===asanomoriUnit)).toBe(true);
  expect(sign.mock.calls.every(args=>args[7]!==s.name)).toBe(true);
  expect(sign.mock.calls.filter(args=>args[7]==='LẨU HAI VỊ').length).toBe(2);
  expect(put.mock.calls.filter(([key])=>key.startsWith('ASANOMORI personal pot '))).toHaveLength(48);
  expect(put.mock.calls.filter(([key])=>key==='ASANOMORI divided two broths')).toHaveLength(4);
  expect(put.mock.calls.filter(([key])=>key==='L5 chair 0')).toHaveLength(36);
  expect(put.mock.calls.filter(([key])=>key==='L5 booth 0')).toHaveLength(6);
});

it('keeps the near table settings within the measured tabletop and high opal lights above circulation',()=>{
  const material=new T.ShaderMaterial(), studio={solid:material,clear:material,shadow:material};
  const cache=new Map<string,T.Box3>();
  try{
    const s=room.s;
    for(const fixture of room.items.filter(i=>i.kind==='table'||i.kind==='booth')){
      const a=new Atelier();
      const c:Joinery={a,s,st:interiorScheme(s),y:0,soffit:diningCeiling,
        mill:{} as Mill,put(key,make,b,u,y,v,sx=1,sy=1,sz=1,turn=0){
          if(!key.startsWith('ASANOMORI'))return;
          let bounds=cache.get(key);
          if(!bounds){
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'table stock bounds');
            try{bounds=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(key,bounds)}
            finally{discardBatch(g);}
          }
          const matrix=new T.Matrix4().makeRotationY(yawOf(b)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const box=bounds.clone().applyMatrix4(matrix);
          expect(Math.max(-box.min.x,box.max.x),key).toBeLessThan(.69);
          expect(Math.max(-box.min.z,box.max.z),key).toBeLessThan(.408);
          expect(box.min.y,key).toBeGreaterThanOrEqual(y-.001);
        }};
      diningRoom(c,room,{...fixture,b:axis(0,0,0,fixture.b.width)});
      const model=a.emit(new T.Group(),studio,'table and unit lighting');
      try {
        const pos=(model.children[0] as T.Mesh).geometry.attributes.position;
        let high=0;
        for(let j=0;j<pos.count;j++){const y=pos.getY(j); if(y>1.1){
          expect(y).toBeGreaterThan(2.22);
          expect(y).toBeLessThanOrEqual(diningCeiling+.001);
          high++;
        }}
        expect(high).toBeGreaterThan(70);
      } finally {discardBatch(model)}
    }
  }finally{material.dispose()}
});
