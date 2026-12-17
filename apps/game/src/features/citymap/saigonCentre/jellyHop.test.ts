import { expect,it,vi } from 'vitest';
import { Atelier } from './atelier';
import { cashDesk,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { galleryDisplay } from './galleryDisplay';
import { jellyHopUnit } from './jellyHop';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck=LEVELS.find(d=>d.label==='B1')!;
const room=floorPlan(deck).rooms.find(r=>r.s.id===jellyHopUnit)!;
it('retains the existing fitted shoe shop and records its own naming',()=>{
  expect(room.s).toMatchObject({id:'B1-34',name:'DẤU',displayName:'JELLY HOP',use:'shoes',form:'shop'});
  expect(room.items).toEqual(furnish({...room.s,displayName:room.s.name}).items);
  expect(room.items.map(i=>i.kind)).toEqual(expect.arrayContaining(['wall','plinth','cash']));
});
it('uses the production opt-in shoe path and marks the existing counter and wall',()=>{
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn()};
  const c:Joinery={a:new Atelier(),s:room.s,y:deck.y,soffit:deck.soffit,
    st:interiorScheme(room.s),put:vi.fn(),mill:{print} as unknown as Mill};
  for(const i of room.items){
    if(i.kind==='cash')cashDesk(c,i);
    else if(i.kind==='wall'||i.kind==='plinth')expect(galleryDisplay(c,i)).toBe(true);
  }
  expect(vi.mocked(c.put).mock.calls.length).toBeGreaterThan(0);
  expect(vi.mocked(c.put).mock.calls.every(([n])=>n.startsWith('JELLY HOP molded shoe '))).toBe(true);
  expect(print.suppliedSign.mock.calls.length).toBeGreaterThan(1);
  expect(print.suppliedSign.mock.calls.every(([id])=>id===jellyHopUnit)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});
