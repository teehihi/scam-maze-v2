import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { clefUnit } from './clefDeSoie';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='L1')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===clefUnit)!;

it('retains existing TÚ L1 cosmetics route, floor footprint, base case positions and neighbors',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'TÚ',displayName:'CLEF DE SOIE',use:'cosmetics',form:'island',variant:720});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['sales','sales']);
  expect(room.items.map(i=>i.depth)).toEqual([1.54,1.54]);
  expect(room.items[0].b.width).toBeCloseTo(3.765);
  expect(rooms.find(r=>r.s.id==='L1-38')?.s.displayName).toBe('LA PRÉLUNE');
  expect(rooms.find(r=>r.s.id==='L1-39')?.s.displayName).not.toBe('CLEF DE SOIE');
});

it('applies both suspended faces, both ends of the existing cases and all applicable riser labels without inherited names',()=>{
  const a=new Atelier(), suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(2);
  expect(suppliedSign.mock.calls.map(args=>args[7])).toEqual([false,true]);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items)casework(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(9);
  expect(suppliedSign.mock.calls.every(([id])=>id===clefUnit)).toBe(true);
  expect(sign.mock.calls.every(args=>args[7]!=='TÚ')).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('CLEF tray'))).toHaveLength(6);
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('CLEF mirror miniature'))).toHaveLength(4);
  expect(put).toHaveBeenCalledTimes(22);
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(clefUnit,a,axis(0,0),0,0,0,.42)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([423/2048,1-2719/4096,541/2048,1-2681/4096]);
  }finally{print.dispose()}
});

it('keeps every stock tray, raised jar and mirror inside both original curving display envelopes',()=>{
  const material=new T.ShaderMaterial(), studio={solid:material,clear:material,shadow:material};
  const mill={print:{suppliedSign:vi.fn(),sign:vi.fn()}} as unknown as Mill;
  const cache=new Map<string,T.Box3>();
  let n=0;
  try{
    for(const fixture of room.items){
      const s=room.s,a=new Atelier();
      casework({a,s,y:0,soffit:4.26,st:interiorScheme(s),mill,
        put(tag,make,at,u,h,v,sx=1,sy=1,sz=1,turn=0){
          let box=cache.get(tag);
          if(!box){
            const kit=new Atelier(); make(kit);
            const g=kit.emit(new T.Group(),studio,'faceted skincare');
            try {box=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,box);}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(at)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(at,u,h,v));
          const world=box.clone().applyMatrix4(tr);
          expect(Math.max(-world.min.x,world.max.x),tag).toBeLessThan(fixture.b.width/2);
          expect(Math.max(-world.min.z,world.max.z),tag).toBeLessThan(fixture.depth/2);
          expect(world.max.y,tag).toBeLessThan(1.52);
          expect(world.min.y,tag).toBeGreaterThanOrEqual(h-.001);
          n++;
        }},room,{...fixture,b:axis(0,0,0,fixture.b.width)});
      const g=a.emit(new T.Group(),studio,'retained fixture and vanity');
      try{
        const box=(g.children[0] as T.Mesh).geometry.boundingBox!;
        expect(box.min.y).toBeGreaterThanOrEqual(-.001);
        expect(box.max.y).toBeLessThan(1.66);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThanOrEqual(fixture.b.width/2+.001);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThanOrEqual(fixture.depth/2+.001);
      }finally{discardBatch(g)}
    }
    expect(n).toBe(22);
  }finally{material.dispose()}
});
