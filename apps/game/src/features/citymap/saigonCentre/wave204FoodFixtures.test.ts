import { Box3,Group,ShaderMaterial } from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier,discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { hokkaiTray } from './hokkaiSwirl';
import { legumiPack } from './legumiPantry';
import { pepperBoxServe,pepperBoxTable } from './pepperBox';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { vicayaTray } from './vicayaCafe';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B2')!;
const rows=[
  ['B2-08','MÈ','LEGUMI PANTRY'],
  ['B2-20','ĐỒNG','VICAYA CAFÉ'],
  ['B2-33','KEM','HOKKAI SWIRL'],
  ['B2-40','THƠM','PEPPER BOX'],
] as const;
it.each(rows)('retains original bay and mounts correct products and mark at %s', (id,oldName,newName)=>{
  const room=floorPlan(deck).rooms.find(r=>r.s.id===id)!;
  expect(room.s).toMatchObject({name:oldName,displayName:newName});
  expect(room.items).toEqual(furnish({...room.s,displayName:oldName}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=> true), sign:vi.fn(),poster:vi.fn()};
  const c:Joinery={a:new Atelier(),y:deck.y,soffit:deck.soffit,s:room.s,st:interiorScheme(room.s),
    mill:{print} as unknown as Mill,put:vi.fn()};
  for(const i of room.items)if(b2FoodItem(deck,i))b2Dining(c,i);else casework(c,room,i);
  expect(print.suppliedSign.mock.calls.some(([own])=>own===id)).toBe(true);
  expect(vi.mocked(c.put).mock.calls.some(([kind])=>kind.startsWith(newName))).toBe(true);
});

it('keeps original food and pantry samples within physical display envelopes',()=>{
  const mat=new ShaderMaterial(),studio={solid:mat,clear:mat,shadow:mat};
  const samples=[
    [hokkaiTray,3,.30,.19,.275],
    [legumiPack,5,.09,.09,.252],
    [pepperBoxServe,3,.30,.13,.105],
    [pepperBoxTable,3,.50,.23,.215],
    [vicayaTray,2,.28,.18,.15],
  ] as const;
  try{
    for(const [draw,variants,rx,rz,ry] of samples)for(let kind=0;kind<variants;kind++){
      const a=new Atelier();draw(a,kind);
      const group=a.emit(new Group(),studio,'sample bounds');
      try{
        const bounds=new Box3().setFromObject(group,true);
        expect(bounds.min.y).toBeGreaterThanOrEqual(-.001);
        expect(Math.max(bounds.max.x,-bounds.min.x)).toBeLessThan(rx);
        expect(Math.max(bounds.max.z,-bounds.min.z)).toBeLessThan(rz);
        expect(bounds.max.y).toBeLessThan(ry);
      }finally{discardBatch(group);}
    }
  }finally{mat.dispose();}
});

it('replaces both tenant-owned LEGUMI portraits, not the shared GẠO art',()=>{
  const room=floorPlan(deck).rooms.find(r=>r.s.id==='B2-08')!;
  const print={suppliedSign:vi.fn((..._args:unknown[])=> true), sign:vi.fn(),poster:vi.fn()};
  const c:Joinery={a:new Atelier(),y:deck.y,soffit:deck.soffit,s:room.s,st:interiorScheme(room.s),
    mill:{print} as unknown as Mill,put:vi.fn()};
  const screens=room.items.filter(i=>i.kind==='screen');
  expect(screens.length).toBeGreaterThan(0);
  for(const i of screens)casework(c,room,i);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.suppliedSign.mock.calls.filter(([id])=>id==='B2-08')).toHaveLength(2*screens.length);
  expect(print.suppliedSign.mock.calls.map(x=>x.at(-1))).toEqual([false,true]);
});
