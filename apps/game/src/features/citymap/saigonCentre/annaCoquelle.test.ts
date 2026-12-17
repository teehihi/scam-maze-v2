import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch,locate,yawOf } from './atelier';
import type { Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { galleryDisplay } from './galleryDisplay';
import { leather } from './leather';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(({s})=>s.id==='B1-28')!;

it('keeps ANN geometry/seed, window plinths, four other fixtures and the same neighbours',()=>{
  const {s,items,walls}=room, old=furnish({...s,displayName:'ANN'});
  expect(s).toMatchObject({name:'ANN',displayName:'ANNA COQUELLE',variant:915,use:'bags',form:'shop'});
  expect(items.map(({kind})=>kind)).toEqual(['wall','wall','wall','wall','wall','wall','plinth','plinth','plinth','cash','plinth','plinth']);
  expect(items).toEqual(old.items);
  expect(walls).toEqual(old.walls);
  const ids=floorPlan(deck).rooms.map(({s})=>s.id);
  const n=ids.indexOf(s.id);
  expect(ids.slice(n-1,n+2)).toEqual(['B1-27','B1-28','B1-29']);
});

it('renders approved fascia, blade, alcoves, window arches and table/POS branding without legacy text',()=>{
  const {s,items}=room,a=new Atelier();
  const suppliedSign=vi.fn((..._args:unknown[])=>true), sign=vi.fn((..._args:unknown[])=>{});
  const mill={print:{suppliedSign,sign,hasSuppliedSign:vi.fn(()=>true)}} as unknown as Mill;
  const put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:deck.y,soffit:deck.soffit,put,mill};
  storeFront(a,deck,room,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(3);
  const capsule:number[]=[];
  for(const i of items) {
    const prev=put.mock.calls.length;
    expect(galleryDisplay(c,i)).toBe(false);
    leather(c,i);
    if(put.mock.calls.slice(prev).some(([tag])=>tag.startsWith('ANNA COQUELLE tailored look '))) capsule.push(i.number);
  }
  expect(capsule).toEqual([1,2,4]);
  expect(put.mock.calls.some(([tag])=>tag.startsWith('ANN • cut '))).toBe(true);
  expect(suppliedSign).toHaveBeenCalledTimes(18);
  expect(suppliedSign.mock.calls.every(([id])=>id===s.id)).toBe(true);
  expect(sign.mock.calls.some(([, , , , , , , text])=>text==='ANN'||text==='A N N')).toBe(false);
});

it('keeps the actual new suspended outfits inside their existing wall fixture envelope',()=>{
  const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material};
  const print={suppliedSign:vi.fn(),sign:vi.fn()};
  const models=new Map<string,T.Box3>();
  let checked=0;
  try {
    for(const i of room.items.filter(({number})=>[1,2,4].includes(number))){
      const c={a:new Atelier(),s:room.s,st:interiorScheme(room.s),y:0,soffit:4.0,mill:{print} as unknown as Mill,
        put(tag,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0) {
          if(!tag.startsWith('ANNA COQUELLE tailored look ')) return;
          let shell=models.get(tag);
          if(!shell){
            const a=new Atelier();make(a);
            const model=a.emit(new T.Group(),fake,'test outfit');
            try{shell=(model.children[0] as T.Mesh).geometry.boundingBox!.clone();models.set(tag,shell);}
            finally{discardBatch(model);}
          }
          const transform=new T.Matrix4().makeRotationY(yawOf(b)+angle)
            .scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const box=shell.clone().applyMatrix4(transform);
          expect(Math.max(-box.min.x,box.max.x),tag).toBeLessThan(i.b.width/2);
          expect(Math.max(-box.min.z,box.max.z),tag).toBeLessThan(i.depth/2);
          expect(box.min.y,tag).toBeGreaterThan(.64);
          checked++;
        },
      } satisfies Joinery;
      leather(c,{...i,b:axis(0,0,0,i.b.width)});
    }
    expect(checked).toBe(12);
  }finally { material.dispose(); }
});
