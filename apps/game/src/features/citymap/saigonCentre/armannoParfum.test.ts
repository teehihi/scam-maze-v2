import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch,locate,yawOf } from './atelier';
import { armannoParfumUnit } from './armannoParfum';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(x=>x.label==='L1')!, rooms=floorPlan(d).rooms;
const room=rooms.find(r=>r.s.id===armannoParfumUnit)!;
function printMock(){return {
  suppliedSign:vi.fn((..._args:unknown[])=>true),
  sign:vi.fn(),poster:vi.fn(),portrait:vi.fn(),hasSuppliedSign:(id:string)=>id===armannoParfumUnit,
};}

it('preserves the real AMBRE authored footprint, seed and paired beauty cases',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'AMBRE',displayName:'ARMANNO PARFUM',use:'perfume',form:'island',variant:428});
  expect(s.width).toBeCloseTo(7.97,6);
  expect(s.depth).toBeCloseTo(3.03,6);
  expect(s.entry).toBeCloseTo(7.97,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(x=>x.kind)).toEqual(['sales','sales']);
  expect(room.items.map(x=>x.b.x)).toEqual([expect.closeTo(-3.6425,6),expect.closeTo(-7.6275,6)]);
  expect(room.items.map(x=>x.b.z)).toEqual([expect.closeTo(-10.765,6),expect.closeTo(-10.765,6)]);
  expect(room.walls).toHaveLength(0);
});

it('binds only the new approved mark to the overhead, actual cabinet and display-riser faces',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  expect(print.suppliedSign.mock.calls.map(args=>args[7])).toEqual([false,true]);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===armannoParfumUnit)).toBe(true);
  for(const i of room.items){
    put.mockClear();print.suppliedSign.mockClear();
    casework(c,room,i);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===armannoParfumUnit)).toBe(true);
    expect(put.mock.calls.length).toBeGreaterThan(12);
    expect(put.mock.calls.every(([name])=>name.startsWith('ARMANNO PARFUM'))).toBe(true);
  }
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.portrait).not.toHaveBeenCalled();
});

it('does not inject the perfume identity into neighbor stock or ARMANNO EXCHANGE',()=>{
  const print=printMock(),mill={print} as unknown as Mill,a=new Atelier(),put=vi.fn<Joinery['put']>();
  for(const r of rooms.filter(x=>['L1-37','L1-38','L1-40','L1-41'].includes(x.s.id))){
    expect(r.s.displayName).not.toBe('ARMANNO PARFUM');
    const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
    for(const i of r.items)if(i.kind==='sales')casework(c,r,i);
  }
  expect(print.suppliedSign.mock.calls.every(args=>args[0]!==armannoParfumUnit)).toBe(true);
  expect(put.mock.calls.every(([name])=>!name.startsWith('ARMANNO PARFUM'))).toBe(true);
  const l2=LEVELS.find(x=>x.label==='L2')!;
  expect(floorPlan(l2).rooms.find(x=>x.s.id==='L2-30')!.s.displayName).toBe('ARMANNO EXCHANGE');
});

it('keeps the retained shell and all assembled fragrance models within the sales boxes',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const measure=(kit:Atelier,m?:T.Matrix4)=>{
        const model=kit.emit(new T.Group(),fake,'Armanno fixture');
        try{
          const box=new T.Box3().setFromObject(model);
          if(m)box.applyMatrix4(m);
          expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.014);
          expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.014);
          expect(box.min.y).toBeGreaterThanOrEqual(0);
          expect(box.max.y).toBeLessThan(1.51);
        }finally{discardBatch(model);}
      };
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,mill,put(_key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
        const kit=new Atelier();make(kit);
        const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
        measure(kit,m);
      }} satisfies Joinery;
      casework(c,room,{...i,b:axis(0,0,0,i.b.width)});
      measure(a);
    }
  }finally{material.dispose();}
});
