import * as T from 'three';
import {expect,it,vi} from 'vitest';
import {Atelier,axis,discardBatch,locate,yawOf} from './atelier';
import type {Joinery} from './casework';
import {floorPlan,furnish} from './fit';
import {hokavenItem,hokavenUnit} from './hokaven';
import {LEVELS} from './plan';
import {interiorScheme} from './shopStyles';
import {storeFront} from './storeFront';
import type {Mill} from './studio';

const d=LEVELS.find(x=>x.label==='L3')!, rooms=floorPlan(d).rooms;
const room=rooms.find(x=>x.s.id===hokavenUnit)!;
function printMock(){return {
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),
  hasSuppliedSign:(id:string)=>id===hokavenUnit,
};}

it('preserves the BAY sport shop shell, storefront opening and every original fixture',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'BAY',displayName:'HOKAVEN',use:'sport',form:'shop',variant:130});
  expect(s.width).toBeCloseTo(6.62,6);
  expect(s.depth).toBeCloseTo(8.67,6);
  expect(s.entry).toBeCloseTo(2.4163,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['wall','wall','wall','wall','wall','wall','mannequin','mannequin','cash']);
});

it('renders only tenant-specific runner stock and the approved artwork in the original owned sign spots',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(1);
  expect(print.suppliedSign.mock.calls[0][0]).toBe(hokavenUnit);
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(hokavenItem(c,i)).toBe(true);
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===hokavenUnit)).toBe(true);
  }
  expect(branded).toEqual(['wall:0','wall:1','mannequin:6','mannequin:7','cash:8']);
  for(const category of ['TRAIL GRIP','ROAD CUSHION','DAILY TRAINER'])
    expect(put.mock.calls.some(([label])=>label.includes(category))).toBe(true);
  expect(put.mock.calls.every(([label])=>label.startsWith('HOKAVEN'))).toBe(true);
  expect(print.sign.mock.calls.map(x=>x[7]).every(text=>['ROAD CUSHION','DAILY TRAINER','TRAIL GRIP','FIT CHECK'].includes(text))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});

it('does not dispatch any HOKAVEN fixtures for the surrounding optics and sports shops',()=>{
  const print=printMock(),a=new Atelier(),mill={print} as unknown as Mill,put=vi.fn<Joinery['put']>();
  for(const id of ['L3-06','L3-31','L3-32','L3-34','L3-35','L3-39','L3-40']){
    const r=rooms.find(x=>x.s.id===id)!;
    expect(r.s.displayName).not.toBe('HOKAVEN');
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)expect(hokavenItem(c,i)).toBe(false);
  }
  expect(put).not.toHaveBeenCalled();
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('bounds every built runner, peg wall, window and fitting object to its original footprint',()=>{
  const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),print=printMock(),mill={print} as unknown as Mill,s=room.s;
      const measure=(kit:Atelier,m?:T.Matrix4)=>{
        const group=kit.emit(new T.Group(),fake,'Hokaven fixture');
        try{
          const box=new T.Box3().setFromObject(group);
          if(m)box.applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.019);
          expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.019);
          expect(box.min.y).toBeGreaterThanOrEqual(0);
          expect(box.max.y).toBeLessThan(i.kind==='wall'?2.88:i.kind==='cash'?1.51:1.44);
        }finally{discardBatch(group);}
      };
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill,put(_key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const stage=new Atelier();make(stage);
        const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
        measure(stage,m);
      }} satisfies Joinery;
      expect(hokavenItem(c,{...i,b:axis(0,0,0,i.b.width)})).toBe(true);
      measure(a);
    }
  }finally{material.dispose();}
});
