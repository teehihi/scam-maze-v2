import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { coSaiThanhUnit } from './coSaiThanh';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===coSaiThanhUnit)!;
const old={...room.s,displayName:'ÉAU'};

it('retains the ÉAU seed, dimensions and four sales footprints with one double-sided screen',()=>{
  expect(room.s).toMatchObject({name:'ÉAU',displayName:'CÔ SÀI THÀNH',variant:608,use:'perfume',form:'island'});
  expect(room.items.map(({kind})=>kind)).toEqual(['sales','sales','sales','sales','screen']);
  expect(room.items).toEqual(furnish(old).items);
  expect(room.walls).toEqual(furnish(old).walls);
});

it('mounts approved B1-13 art on both fascia sides, both screen sides and all four sales fixtures',()=>{
  const a=new Atelier();
  const print={
    suppliedSign:vi.fn((..._args:unknown[])=>true),hasSuppliedSign:vi.fn(()=>true), sign:vi.fn(),poster:vi.fn(),
  };
  const mill={print} as unknown as Mill;
  const put=vi.fn<Joinery['put']>();
  const c={a,s:room.s,st:interiorScheme(room.s),y:deck.y,soffit:deck.soffit,put,mill};
  storeFront(a,deck,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  for (const i of room.items) casework(c,room,i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(20);
  expect(print.suppliedSign.mock.calls.every(([id])=>id===coSaiThanhUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.some(([, , , , , , , name])=>name==='ÉAU'||name==='HÀ')).toBe(false);
  const tags=put.mock.calls.map(([tag])=>tag);
  expect(tags).toHaveLength(28);
  expect(tags.every(tag=>tag.startsWith('CÔ SÀI THÀNH '))).toBe(true);
  expect(tags.filter(tag=>tag.includes('hero'))).toHaveLength(4);
  const neighbor=floorPlan(deck).rooms.find(r=>r.s.id==='B1-12')!;
  const originalFallback={suppliedSign:vi.fn((..._args:unknown[])=>true),hasSuppliedSign:vi.fn(()=>true),sign:vi.fn(),poster:vi.fn()};
  storeFront(a,deck,neighbor,{print:originalFallback} as unknown as Mill,true);
  expect(originalFallback.suppliedSign.mock.calls.every(([id])=>id==='B1-12')).toBe(true);
});

it('keeps all curated stock and tester models inside the existing display footprint',()=>{
  const print={suppliedSign:vi.fn(),sign:vi.fn()};
  const material=new T.ShaderMaterial(), stub={solid:material,clear:material,shadow:material};
  const boxes=new Map<string,T.Box3>();
  try {
    const items=room.items.filter(i=>i.kind==='sales');
    for(const item of items) {
      const c={
        a:new Atelier(),s:room.s,st:interiorScheme(room.s),y:0,soffit:4.0,mill:{print} as unknown as Mill,
        put(name, make, b, u, y, v, sx=1,sy=1,sz=1,ang=0) {
          let box=boxes.get(name);
          if(!box) {
            const a=new Atelier(); make(a);
            const group=a.emit(new T.Group(),stub,'test');
            try { box=(group.children[0] as T.Mesh).geometry.boundingBox!.clone(); boxes.set(name,box); }
            finally { discardBatch(group); }
          }
          const m=new T.Matrix4().makeRotationY(yawOf(b)+ang).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const positioned=box.clone().applyMatrix4(m);
          expect(Math.max(-positioned.min.x,positioned.max.x),name).toBeLessThan(item.b.width/2);
          expect(Math.max(-positioned.min.z,positioned.max.z),name).toBeLessThan(item.depth/2);
          expect(positioned.min.y,name).toBeGreaterThan(.95);
        },
      } satisfies Joinery;
      casework(c,room,{...item,b:axis(0,0,0,item.b.width)});
    }
  } finally { material.dispose(); }
});
