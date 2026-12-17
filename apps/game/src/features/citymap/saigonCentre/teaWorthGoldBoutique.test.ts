import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,axis,discardBatch } from './atelier';
import type { Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { teaBoutiqueItem,teaBoutiqueUnit } from './teaWorthGoldBoutique';

const d=LEVELS.find(x=>x.label==='B2')!, rooms=floorPlan(d).rooms;
const room=rooms.find(r=>r.s.id===teaBoutiqueUnit)!;
const printMock=()=>({
  suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),hasSuppliedSign:(id:string)=>id===teaBoutiqueUnit,
});

it('preserves both actual TRÀ NON kiosk counters, serving lanes and original open footprint',()=>{
  const {s}=room;
  expect(s).toMatchObject({name:'TRÀ NON',displayName:'TEA WORTH GOLD BOUTIQUE',use:'tea',form:'island',variant:983});
  expect(s.width).toBeCloseTo(5.8,6);
  expect(s.depth).toBeCloseTo(4.52,6);
  expect(s.entry).toBeCloseTo(5.8,6);
  const old=furnish({...s,displayName:s.name});
  expect(room.items).toEqual(old.items);
  expect(room.walls).toEqual(old.walls);
  expect(room.items.map(i=>i.kind)).toEqual(['counter','counter','screen']);
  expect(room.items.map(i=>i.b.x)).toEqual([expect.closeTo(-34.71,6),expect.closeTo(-37.81,6),expect.closeTo(-36.26,6)]);
  expect(room.items[0].b.dx).toBeCloseTo(0,6);
  expect(room.items[0].b.dz).toBeCloseTo(1,6);
  expect(room.items[1].b.dz).toBeCloseTo(-1,6);
  expect(room.walls).toHaveLength(0);
});

it('routes only the boutique image to the paired fascia faces, both checkout inserts and both existing divider faces',()=>{
  const s=room.s,print=printMock(),mill={print} as unknown as Mill, a=new Atelier(),put=vi.fn<Joinery['put']>();
  const c={a,s,st:interiorScheme(s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,room,mill,true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(2);
  expect(print.suppliedSign.mock.calls.map(args=>args[7])).toEqual([false,true]);
  expect(print.suppliedSign.mock.calls.every(args=>args[0]===teaBoutiqueUnit)).toBe(true);
  for(const i of room.items){
    print.suppliedSign.mockClear();
    expect(teaBoutiqueItem(c,i)).toBe(true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(i.kind==='screen'?2:1);
    expect(print.suppliedSign.mock.calls[0][0]).toBe(teaBoutiqueUnit);
  }
  expect(print.sign).not.toHaveBeenCalled();
  expect(print.poster).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
});

it('keeps the L2 salon and adjacent B2 identities/fixture dispatch distinct',()=>{
  const level=LEVELS.find(x=>x.label==='L2')!, salon=floorPlan(level).rooms.find(x=>x.s.id==='L2-08')!;
  expect(salon.s.displayName).toBe('TEA WORTH GOLD');
  expect(salon.items.some(i=>i.kind==='table')).toBe(true);
  const print=printMock(), mill={print} as unknown as Mill, a=new Atelier();
  const bounds=rooms.filter(x=>['B2-20','B2-22','B2-23','B2-26','B2-27'].includes(x.s.id));
  for(const bound of [salon,...bounds]){
    expect(bound.s.displayName).not.toBe('TEA WORTH GOLD BOUTIQUE');
    const c={a,s:bound.s,st:interiorScheme(bound.s),y:d.y,soffit:d.soffit,put:vi.fn<Joinery['put']>(),mill};
    for(const i of bound.items)expect(teaBoutiqueItem(c,i)).toBe(false);
  }
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('keeps visible tin wall, display glazing, china and boxes within each fixture envelope',()=>{
  const material=new T.ShaderMaterial(),fake={solid:material,clear:material,shadow:material};
  try{
    for(const i of room.items){
      const a=new Atelier(),s=room.s,print=printMock(),mill={print} as unknown as Mill;
      const c={a,s,st:interiorScheme(s),y:0,soffit:4,put:vi.fn<Joinery['put']>(),mill};
      expect(teaBoutiqueItem(c,{...i,b:axis(0,0,0,i.b.width)})).toBe(true);
      const model=a.emit(new T.Group(),fake,'B2 boutique display');
      try{
        const box=new T.Box3().setFromObject(model);
        expect(Math.max(-box.min.x,box.max.x)).toBeLessThan(i.b.width*.5+.015);
        expect(Math.max(-box.min.z,box.max.z)).toBeLessThan(i.depth*.5+.015);
        expect(box.min.y).toBeGreaterThanOrEqual(0);
        expect(box.max.y).toBeLessThan(i.kind==='screen'?2.141:i.number===0?1.49:1.39);
      }finally{discardBatch(model);}
    }
  }finally{material.dispose();}
});
