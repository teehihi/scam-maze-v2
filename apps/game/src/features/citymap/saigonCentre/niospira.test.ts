import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {Atelier,axis,discardBatch,locate,yawOf} from './atelier';
import type {Joinery} from './casework';
import {floorPlan,furnish} from './fit';
import {LEVELS} from './plan';
import {niospiraItem,niospiraUnit} from './niospira';
import {interiorScheme} from './shopStyles';
import {storeFront} from './storeFront';
import type {Mill} from './studio';

const d=LEVELS.find(x=>x.label==='B1')!, rooms=floorPlan(d).rooms;
const room=rooms.find(x=>x.s.id===niospiraUnit)!;
function printMock(){return {
  suppliedSign:vi.fn((..._args:unknown[])=>true),
  sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===niospiraUnit,
};}

it('retains the approved NÂU bay, wide doorway, tasting seats and existing backbar and counter positions',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'NÂU',displayName:'NIOSPIRA',use:'cafe',form:'shop',variant:62});
  expect(s.width).toBeCloseTo(16.87,6);
  expect(s.depth).toBeCloseTo(11.87,6);
  expect(s.entry).toBeCloseTo(5.2,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['kitchen','kitchen','kitchen','counter',...Array(8).fill('table'),'plant']);
});

it('scopes the approved capsule boutique art and machine routing to the existing owned counter and backbar',()=>{
  const s=room.s, print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(1); // no blade on this seed
  expect(print.suppliedSign.mock.calls[0][0]).toBe(niospiraUnit);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(niospiraItem(c,i)).toBe(i.kind!=='plant');
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===niospiraUnit)).toBe(true);
  }
  expect(branded).toEqual(['kitchen:1','counter:3']);
  expect(put.mock.calls).toHaveLength(7);
  expect(put.mock.calls.every(([name])=>name.startsWith('NIOSPIRA'))).toBe(true);
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
});

it('does not apply capsule shop graphics or furniture to the adjacent fashion, core and separate cafes',()=>{
  const print=printMock(),a=new Atelier(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  const b2=LEVELS.find(x=>x.label==='B2')!;
  const near=rooms.filter(x=>['B1-35','B1-36','B1-38','B1-39'].includes(x.s.id));
  const cafes=floorPlan(b2).rooms.filter(x=>['B2-23','B2-30'].includes(x.s.id));
  for(const r of [...near,...cafes]){
    expect(r.s.displayName).not.toBe('NIOSPIRA');
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)expect(niospiraItem(c,i)).toBe(false);
  }
  expect(put).not.toHaveBeenCalled();
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('keeps demo machines, capsules, station and all tasting chairs within their old fixture footprints',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const measure=(kit:Atelier,m?:T.Matrix4)=>{
        const group=kit.emit(new T.Group(),fake,'Niospira exact fixture');
        try{
          const box=new T.Box3().setFromObject(group);
          if(m)box.applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.018);
          expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.018);
          expect(box.min.y).toBeGreaterThanOrEqual(0);
          expect(box.max.y).toBeLessThan(i.kind==='kitchen'?2.92:i.kind==='table'?(i.number%3===0?4.001:1.0):1.53);
        }finally{discardBatch(group);}
      };
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill,put(_key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const stage=new Atelier();make(stage);
        const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
        measure(stage,m);
      }} satisfies Joinery;
      if(niospiraItem(c,{...i,b:axis(0,0,0,i.b.width)}))measure(a);
    }
  }finally{material.dispose();}
});
