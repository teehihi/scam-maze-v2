import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { denyrkUnit } from './denyrk';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='L2')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===denyrkUnit)!;

it('keeps the original TÁM lease, seed, all dedicated fixtures and preserved public opening',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'TÁM',displayName:'DENYRK',use:'fashion',form:'shop',variant:566});
  expect(room.s.entry).toBeCloseTo(3.5259);
  expect(room.walls).toEqual(old.walls);
  expect(room.items).toEqual(old.items);
  expect(room.items.map(i=>i.kind)).toEqual(['wall','wall','wall','wall','wall','wall','mannequin','mannequin','plinth','cash','plinth','rail']);
});

it('uses the exact raster on the native fascia and branded display, editing only same-tenant campaign surfaces',()=>{
  const a=new Atelier(), suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(1);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items)casework(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(9);
  expect(suppliedSign.mock.calls.every(([id])=>id===denyrkUnit)).toBe(true);
  expect(sign.mock.calls.map(args=>args[7])).toEqual(['CITY EDIT','CITY EDIT']);
  expect(poster).not.toHaveBeenCalled();
  expect(put.mock.calls.filter(([tag])=>tag.startsWith('DENYRK city window'))).toHaveLength(4);
  for(const design of ['hanging coat','hanging skirt','city bag','rail pleat'])
    expect(put.mock.calls.some(([tag])=>tag.startsWith('DENYRK '+design)),design).toBe(true);
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(denyrkUnit,a,axis(0,0),0,0,0,.46)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([949/2048,1-2841/4096,1055/2048,1-2807/4096]);
  }finally{print.dispose()}
});

it('keeps the garments and accessorized displays within every pre-existing equipment envelope',()=>{
  const material=new T.ShaderMaterial(),studio={solid:material,clear:material,shadow:material};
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
            const kit=new Atelier();make(kit);
            const g=kit.emit(new T.Group(),studio,'urban pieces');
            try{box=(g.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,box);}
            finally{discardBatch(g)}
          }
          const tr=new T.Matrix4().makeRotationY(yawOf(at)+turn).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(at,u,h,v));
          const world=box.clone().applyMatrix4(tr),key=fixture.number+' '+tag;
          expect(Math.max(-world.min.x,world.max.x),key+' width').toBeLessThan(fixture.b.width/2);
          expect(Math.max(-world.min.z,world.max.z),key+' depth').toBeLessThan(fixture.depth/2);
          expect(world.max.y,key).toBeLessThan(2.64);
          expect(world.min.y,key).toBeGreaterThanOrEqual(h-.003);
          n++;
        }},room,{...fixture,b:axis(0,0,0,fixture.b.width)});
    }
    expect(n).toBeGreaterThan(45);
  }finally{material.dispose()}
});
