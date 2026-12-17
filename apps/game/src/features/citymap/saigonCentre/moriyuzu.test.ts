import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch,locate,yawOf } from './atelier';
import type { Joinery } from './casework';
import { moriyuzuItem,moriyuzuUnit } from './moriyuzu';
import { floorPlan,furnish } from './fit';
import { point } from './geometry';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(x=>x.label==='L3')!, rooms=floorPlan(d).rooms;
const room=rooms.find(r=>r.s.id===moriyuzuUnit)!;
function printMock(){
  return {
    suppliedSign:vi.fn((..._args:unknown[])=>true),
    sign:vi.fn(),
    poster:vi.fn(),
    hasSuppliedSign:(id:string)=>id===moriyuzuUnit,
  };
}

it('preserves the BÙI café’s seed, opening, seats, lease and fixtures',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'BÙI',displayName:'MORIYUZU CAFÉ',use:'cafe',form:'shop',depth:8.03,variant:838});
  expect(s.width).toBeCloseTo(9.96,5);
  expect(s.entry).toBeCloseTo(3.6354,5);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['kitchen','kitchen','counter','table','table','plant']);
  const [x,z]=point(s.front,0,0);
  expect(x).toBeCloseTo(-80.7565707684,7);
  expect(z).toBeCloseTo(30.4596264659,7);
});

it('uses only the café mark at the fascia, actual counter and one backbar',()=>{
  const print=printMock(), a=new Atelier(), mill={print} as unknown as Mill;
  const put=vi.fn<Joinery['put']>(), s=room.s, c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(1);
  expect(print.suppliedSign.mock.calls[0][0]).toBe(moriyuzuUnit);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(moriyuzuItem(c,i)).toBe(i.kind!=='plant');
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===moriyuzuUnit)).toBe(true);
  }
  expect(branded).toEqual(['kitchen:1','counter:2']);
  expect(put.mock.calls.map(x=>x[0])).toEqual(['Moriyuzu espresso station','Moriyuzu rinse sink']);
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
  for(const id of ['L3-02','L3-07','L3-09','L3-44']){
    const other=rooms.find(x=>x.s.id===id)!;
    expect(other.s.displayName).not.toBe('MORIYUZU CAFÉ');
    for(const i of other.items)expect(moriyuzuItem({...c,s:other.s},i)).toBe(false);
  }
});

it('keeps all rendered café furnishings within the original fixture boxes',()=>{
  const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material};
  const fingerprint:string[]=[];
  try{
    for(const i of room.items){
      const a=new Atelier(), print=printMock(), s=room.s;
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill:{print} as unknown as Mill,put(key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const stage=new Atelier();make(stage);
        const model=stage.emit(new T.Group(),fake,key);
        try{
          const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
          const box=new T.Box3().setFromObject(model).applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.02);
          expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.02);
          expect(box.min.y).toBeGreaterThan(0);
        }finally{discardBatch(model);}
      }} satisfies Joinery;
      if(!moriyuzuItem(c,{...i,b:axis(0,0,0,i.b.width)}))continue;
      const model=a.emit(new T.Group(),fake,`${i.kind}:${i.number}`);
      try{
        const bound=new T.Box3().setFromObject(model);
        expect(Math.max(-bound.min.x,bound.max.x)).toBeLessThan(i.b.width*.5+.02);
        expect(Math.max(-bound.min.z,bound.max.z)).toBeLessThan(i.depth*.5+.02);
        expect(bound.min.y).toBeGreaterThanOrEqual(0);
        expect(bound.max.y).toBeLessThan(3.03);
        fingerprint.push(i.kind);
      }finally{discardBatch(model);}
    }
    expect(fingerprint).toEqual(['kitchen','kitchen','counter','table','table']);
  }finally{material.dispose();}
});
