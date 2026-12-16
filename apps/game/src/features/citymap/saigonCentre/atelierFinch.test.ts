import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, Finish } from './atelier';
import { finchUnit } from './atelierFinch';
import { casework, proxyCase, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='L2')!;
const rooms=floorPlan(deck).rooms;
const room=rooms.find(r=>r.s.id===finchUnit)!;

it('keeps the signed unit an actual salon with the prior MINA seed, door, lanes and all old fixture bounds',()=>{
  const old=furnish({...room.s,displayName:room.s.name});
  expect(room.s).toMatchObject({name:'MINA',displayName:'ATELIER FINCH',use:'salon',form:'shop',variant:861});
  expect(room.s.entry).toBeCloseTo(5.0443);
  expect(room.walls).toEqual(old.walls);
  expect(room.items).toEqual(old.items);
  expect(room.items.filter(i=>i.kind==='wall')).toHaveLength(7);
  expect(room.items.filter(i=>i.kind==='sales')).toHaveLength(7);
  expect(room.items.filter(i=>i.kind==='plinth')).toHaveLength(2);
  expect(room.items.filter(i=>i.kind==='cash')).toHaveLength(1);
  expect(rooms.find(r=>r.s.id==='L2-34')?.s.displayName).toBe('CNJ');
});

it('uses original raster fascia/window marks, matching identity wall and till, not generic cosmetics campaigns',()=>{
  const a=new Atelier(), suppliedSign=vi.fn((..._args:unknown[])=>true),sign=vi.fn(),poster=vi.fn();
  const mill={print:{suppliedSign,sign,poster,hasSuppliedSign:()=>true}} as unknown as Mill;
  const s=room.s,put=vi.fn<Joinery['put']>();
  storeFront(a,deck,room,mill,true);
  // One fascia and two native blade faces from the existing architecture.
  expect(suppliedSign).toHaveBeenCalledTimes(3);
  const c={a,s,mill,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put};
  for(const i of room.items) casework(c,room,i);
  expect(suppliedSign).toHaveBeenCalledTimes(8);
  expect(suppliedSign.mock.calls.every(([id])=>id===finchUnit)).toBe(true);
  expect(sign.mock.calls.every(args=>args[7]!=='MINA')).toBe(true);
  expect(poster).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
  const print=makePrintRoom(),draw=vi.spyOn(a,'face');
  try{
    expect(print.suppliedSign(finchUnit,a,axis(0,0),0,0,0,.42)).toBe(true);
    expect(draw.mock.calls.at(-1)?.[7]).toEqual([385/2048,1-3991/4096,515/2048,1-3949/4096]);
  }finally{print.dispose()}
});

it('builds five black styling chairs with lit standing mirrors and two ceramic wash stations; all solids stay inside prior blockers',()=>{
  const material=new T.ShaderMaterial(), studio={solid:material,clear:material,shadow:material};
  const mill={print:{suppliedSign:vi.fn(),sign:vi.fn(),poster:vi.fn()}} as unknown as Mill;
  let equipped=0, washed=0;
  try{
    const s=room.s;
    for(const i of room.items){
      const b=axis(0,0,0,i.b.width),fixture={...i,b};
      for(const fine of i.kind==='sales'?[true,false]:[true]){
        const a=new Atelier(),st=interiorScheme(s);
        if(fine)casework({a,s,y:0,soffit:4.26,st,mill,put:vi.fn()},room,fixture);
        else proxyCase(a,fixture,0,st,room);
        const g=a.emit(new T.Group(),studio,'salon fixture bounds');
        try{
          const geom=(g.children[0] as T.Mesh).geometry, box=geom.boundingBox!;
          const key=`${i.kind} ${i.number} ${fine?'near':'proxy'}`;
          expect(Math.max(-box.min.x,box.max.x),key+' width').toBeLessThanOrEqual(b.width/2+.002);
          let allowedDepth=i.depth/2;
          if(i.kind==='cash'){
            // The retained generic desk has a small existing apron lip. Its
            // bounds, not an artificially tightened case outline, are the baseline.
            const old=new Atelier(), previous={...s,id:'retained-host'};
            casework({a:old,s:previous,y:0,soffit:4.26,st,mill,put:vi.fn()},{...room,s:previous},fixture);
            const before=old.emit(new T.Group(),studio,'retained host');
            try{
              const prior=(before.children[0] as T.Mesh).geometry.boundingBox!;
              allowedDepth=Math.max(allowedDepth,-prior.min.z,prior.max.z);
            }finally{discardBatch(before)}
          }
          expect(Math.max(-box.min.z,box.max.z),key+' depth').toBeLessThanOrEqual(allowedDepth+.002);
          expect(box.min.y,key+' base').toBeGreaterThanOrEqual(-.002);
          expect(box.max.y,key+' below shop soffit').toBeLessThan(2.90);
          if(i.kind==='sales'){
            const {traits,position}=geom.attributes;
            const has=[...Array(traits.count).keys()];
            const mirror=has.some(j=>traits.getX(j)===Finish.mirror&&position.getY(j)>2.10);
            const seat=has.some(j=>traits.getX(j)===Finish.fabric&&position.getY(j)>.42&&position.getY(j)<.86);
            expect(seat,key).toBe(true);
            if(i.number===12||i.number===16){
              expect(mirror,key).toBe(false);
              expect(has.some(j=>traits.getX(j)===Finish.ceramic&&position.getY(j)>.79),key+' washbowl').toBe(true);
              if(fine)washed++;
            }else {
              expect(mirror,key).toBe(true);
              if(fine)equipped++;
            }
          }
        } finally {discardBatch(g)}
      }
    }
    expect(equipped).toBe(5);
    expect(washed).toBe(2);
  }finally{material.dispose()}
});
