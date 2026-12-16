import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch } from './atelier';
import type { Joinery } from './casework';
import { meal } from './diningKitchen';
import { diningRoom } from './diningRoom';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { sorinBackplate,sorinPlate,sorinUnit } from './sushiSorin';

const d=LEVELS.find(x=>x.label==='L5')!, rooms=floorPlan(d).rooms;
const room=rooms.find(r=>r.s.id===sorinUnit)!;
const printMock=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===sorinUnit,
});

it('preserves KIKU’s deterministic sushi bay, aisle and existing seat/door plan',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'KIKU',displayName:'SUSHI SORIN',use:'sushi',form:'shop',variant:926});
  expect(s.width).toBeCloseTo(11.85,6);
  expect(s.depth).toBeCloseTo(12.23,6);
  expect(s.entry).toBeCloseTo(4.32525,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['kitchen','kitchen','counter','table','table','table','table','plant']);
});

it('puts the exact supplied mark on this fascia, original left window, backbar and existing order plaque only',()=>{
  const s=room.s, print=printMock(), mill={print} as unknown as Mill, a=new Atelier(), put=vi.fn<Joinery['put']>();
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===sorinUnit)).toBe(true);
  expect(print.sign.mock.calls.map(args=>args[7])).toEqual(['NIGIRI','MAKI','SASHIMI']);
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  const branded:string[]=[];
  for(const i of room.items){
    print.suppliedSign.mockClear();
    diningRoom(c,room,i);
    if(print.suppliedSign.mock.calls.length)branded.push(`${i.kind}:${i.number}`);
    expect(print.suppliedSign.mock.calls.every(args=>args[0]===sorinUnit)).toBe(true);
  }
  expect(branded).toEqual(['kitchen:1','counter:2']);
  expect(put.mock.calls.some(([key])=>key==='SUSHI SORIN coral chair')).toBe(true);
  for(const serving of ['salmon nigiri','nori maki','sashimi'])
    expect(put.mock.calls.some(([key])=>key===`SUSHI SORIN plated ${serving}`)).toBe(true);
  expect(put.mock.calls.some(([key])=>key.startsWith('L5 tasting'))).toBe(false);
  expect(print.poster).not.toHaveBeenCalled();
});

it('does not alter either neighboring restaurant or other sushi-service stock',()=>{
  for(const id of ['L5-05','L5-07','L5-14','L5-23']){
    const {s}=rooms.find(r=>r.s.id===id)!;
    expect(s.displayName).not.toBe('SUSHI SORIN');
    const put=vi.fn<Joinery['put']>();
    meal({s,put},axis(0,0),0,1,0);
    expect(put.mock.calls.every(([key])=>!key.startsWith('SUSHI SORIN'))).toBe(true);
  }
});

it('keeps new fixed dishes within the existing plate clearance and the backplate inside prep',()=>{
  const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material}, print=printMock();
  try{
    const calc=(a:Atelier)=>{
      const group=a.emit(new T.Group(),fake,'Sorin fixture');
      try{return new T.Box3().setFromObject(group);}finally{discardBatch(group);}
    };
    for(let n=0;n<3;n++){
      const a=new Atelier(); sorinPlate(a,n); const box=calc(a);
      expect(Math.max(-box.min.x,box.max.x,-box.min.z,box.max.z)).toBeLessThan(.176);
      expect(box.min.y).toBeGreaterThanOrEqual(0);
      expect(box.max.y).toBeLessThan(.10);
    }
    const run=room.items[1], a=new Atelier();
    sorinBackplate(a,axis(0,0),run.b.width,0,run.depth,{print} as unknown as Mill);
    const box=calc(a);
    expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(run.b.width*.5);
    expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(run.depth*.5);
    expect(box.max.y).toBeLessThan(2.68);
  }finally{material.dispose();}
});
