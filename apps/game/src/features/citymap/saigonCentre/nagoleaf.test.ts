import { expect,it,vi } from 'vitest';
import { Box3, Group, ShaderMaterial } from 'three';
import { Atelier, discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import { casework, type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { nagoleafTray, nagoleafUnit } from './nagoleaf';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B2')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===nagoleafUnit)!;
function context(){
  const print={
    suppliedSign:vi.fn((..._args:unknown[])=> true),
    sign:vi.fn((..._args:unknown[])=> undefined),
    poster:vi.fn(),
  };
  const c:Joinery={a:new Atelier(),s:room.s,y:deck.y,soffit:deck.soffit,
    st:interiorScheme(room.s),put:vi.fn(),mill:{print} as unknown as Mill};
  return {c,print,put:vi.mocked(c.put)};
}
it('retains the tea island fixture plan and distinguishes the adjacent bakery',()=>{
  expect(room.s).toMatchObject({id:'B2-09',name:'NGỌT',displayName:'NAGOLEAF MATCHA BAR',use:'tea',form:'island'});
  expect(room.walls).toHaveLength(0);
  expect(room.items.map(i=>i.kind)).toEqual(['counter','counter','counter','counter','screen']);
  expect(room.items).toEqual(furnish({...room.s,displayName:room.s.name}).items);
  expect(floorPlan(deck).rooms.find(r=>r.s.id==='B2-06')?.s.displayName).toBe('BEARD MAMA’S');
});
it('renders the own mark and its matcha stock through production B2 case dispatch',()=>{
  const {c,print,put}=context();
  for(const i of room.items){
    if(b2FoodItem(deck,i))b2Dining(c,i);
    else casework(c,room,i);
  }
  expect(print.suppliedSign.mock.calls.map(([id])=>id)).toEqual(Array(6).fill(nagoleafUnit));
  expect(put.mock.calls.length).toBeGreaterThanOrEqual(8);
  expect(put.mock.calls.every(([name])=>name.startsWith('NAGOLEAF matcha bar '))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});

it('keeps every original food sample physically inside its tray',()=>{
  const mat=new ShaderMaterial();
  const studio={solid:mat,clear:mat,shadow:mat};
  try{
    for(let n=0;n<3;n++){
      const a=new Atelier();
      nagoleafTray(a,n);
      const group=a.emit(new Group(),studio,'portion envelope');
      try{
        const box=new Box3().setFromObject(group,true);
        expect(Math.max(box.max.x,-box.min.x)).toBeLessThan(0.285);
        expect(Math.max(box.max.z,-box.min.z)).toBeLessThan(0.194);
        expect(box.min.y).toBeGreaterThanOrEqual(-.001);
        expect(box.max.y).toBeLessThan(.32);
      }finally{discardBatch(group);}
    }
  }finally{mat.dispose();}
});
