import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { mirrorCrateUnit } from './mirrorCrate';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===mirrorCrateUnit)!;
const prior={...room.s,displayName:'GƯƠNG'};

it('preserves GƯƠNG geometry, furnishing seed, cosmetics function and circulation',()=>{
  expect(room.s).toMatchObject({name:'GƯƠNG',displayName:'MIRROR CRATE',use:'cosmetics',form:'department',variant:916});
  expect(room.items.map(({kind})=>kind)).toEqual(['wall','wall','wall','wall','wall','wall','cash','sales']);
  expect(room.items).toEqual(furnish(prior).items);
  expect(room.walls).toEqual(furnish(prior).walls);
});

it('uses no legacy poster or inferred real mark across the existing MIRROR CRATE fascia, fixtures and checkout',()=>{
  const suppliedSign=vi.fn((..._args:unknown[])=>true);
  const print={suppliedSign,hasSuppliedSign:vi.fn(()=>true),sign:vi.fn(),poster:vi.fn()};
  const mill={print} as unknown as Mill, a=new Atelier();
  const puts=vi.fn<Joinery['put']>();
  const c={a,s:room.s,st:interiorScheme(room.s),y:deck.y,soffit:deck.soffit,put:puts,mill};
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(1);
  const wallSlots: number[]=[];
  for(const i of room.items) {
    const before=suppliedSign.mock.calls.length;
    casework(c,room,i);
    const count=suppliedSign.mock.calls.length-before;
    if(i.kind==='wall'&&count) wallSlots.push(i.number);
    if(i.kind==='cash'||i.kind==='sales') expect(count).toBe(2);
  }
  expect(wallSlots).toEqual([0,4,5]);
  expect(suppliedSign).toHaveBeenCalledTimes(8);
  expect(suppliedSign.mock.calls.every(([id])=>id===mirrorCrateUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  const ids=puts.mock.calls.map(([id])=>id);
  for(const label of ['TRANG ĐIỂM','PHẤN NƯỚC','CHĂM SÓC DA','MẶT NẠ'])
    expect(ids.some(id=>id.startsWith(`MIRROR CRATE ${label} `))).toBe(true);
  expect(ids.every(id=>id.startsWith('MIRROR CRATE '))).toBe(true);
  const neighbor={...room.s,id:'B1-31'};
  casework({...c,s:neighbor},{...room,s:neighbor},room.items[6]);
  expect(print.poster).toHaveBeenCalledTimes(1);
});

it('keeps display products at their original wall and sales fixture envelopes',()=>{
  const print={suppliedSign:vi.fn(),sign:vi.fn()};
  const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material};
  const models=new Map<string,T.Box3>();
  try{
    for (const i of room.items.filter(i=>i.kind!=='cash')){
      const c={a:new Atelier(),s:room.s,st:interiorScheme(room.s),y:0,soffit:4.0,mill:{print} as unknown as Mill,
        put(key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
          let shell=models.get(key);
          if(!shell){
            const basis=new Atelier();make(basis);
            const product=basis.emit(new T.Group(),fake,'sample');
            try{shell=(product.children[0] as T.Mesh).geometry.boundingBox!.clone();models.set(key,shell);}
            finally{discardBatch(product);}
          }
          const transform=new T.Matrix4().makeRotationY(yawOf(b)+angle)
            .scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const box=shell.clone().applyMatrix4(transform);
          expect(Math.max(-box.min.x,box.max.x),key).toBeLessThan(i.b.width/2);
          expect(Math.max(-box.min.z,box.max.z),key).toBeLessThan(i.depth/2);
          expect(box.min.y,key).toBeGreaterThan(.58);
        },
      } satisfies Joinery;
      casework(c,room,{...i,b:axis(0,0,0,i.b.width)});
    }
  }finally{material.dispose();}
});
