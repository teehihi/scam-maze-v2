import { expect,it,vi } from 'vitest';
import { Box3, Group, ShaderMaterial } from 'three';
import { Atelier, discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { tabbyRollsTray, tabbyRollsUnit } from './tabbyRolls';
import type { Mill } from './studio';
import { b2FixtureBrand } from './tenantIdentity';

const deck=LEVELS.find(d=>d.label==='B2')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===tabbyRollsUnit)!;
it('preserves Nori service circulation and labels the fixture consistently',()=>{
  expect(room.s).toMatchObject({id:'B2-13',name:'NORI',displayName:'TABBY ROLLS',use:'noodles',form:'food'});
  expect(room.items).toEqual(furnish({...room.s,displayName:room.s.name}).items);
  expect(room.items.map(i=>i.kind)).toEqual(expect.arrayContaining(['counter','kitchen']));
  for(const a of ['counter','menu','backbar','curtain'] as const)expect(b2FixtureBrand(tabbyRollsUnit,'NORI',a)).toBe('TABBY ROLLS');
});
it('routes the stock and signage to the existing food renderer',()=>{
  const print={
    suppliedSign:vi.fn((..._args:unknown[])=> true),
    sign:vi.fn((..._args:unknown[])=> undefined),poster:vi.fn(),
  };
  const c:Joinery={a:new Atelier(),s:room.s,y:deck.y,soffit:deck.soffit,
    st:interiorScheme(room.s),put:vi.fn(),mill:{print} as unknown as Mill};
  for(const i of room.items)if(b2FoodItem(deck,i))b2Dining(c,i);
  expect(print.suppliedSign.mock.calls.filter(([id])=>id===tabbyRollsUnit).length).toBeGreaterThanOrEqual(2);
  expect(print.sign.mock.calls.flat()).toEqual(expect.arrayContaining(['KIMBAP','RAMYEON','TOKBOKKI']));
  expect(vi.mocked(c.put).mock.calls.some(([n])=>n.startsWith('TABBY ROLLS shelf sample '))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});

it('keeps every original food sample physically inside its tray',()=>{
  const mat=new ShaderMaterial();
  const studio={solid:mat,clear:mat,shadow:mat};
  try{
    for(let n=0;n<3;n++){
      const a=new Atelier();
      tabbyRollsTray(a,n);
      const group=a.emit(new Group(),studio,'portion envelope');
      try{
        const box=new Box3().setFromObject(group,true);
        expect(Math.max(box.max.x,-box.min.x)).toBeLessThan(0.305);
        expect(Math.max(box.max.z,-box.min.z)).toBeLessThan(0.202);
        expect(box.min.y).toBeGreaterThanOrEqual(-.001);
        expect(box.max.y).toBeLessThan(.32);
      }finally{discardBatch(group);}
    }
  }finally{mat.dispose();}
});
