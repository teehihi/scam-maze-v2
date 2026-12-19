import { expect,it,vi } from 'vitest';
import { Atelier } from './atelier';
import { b2Dining } from './b2Dining';
import type { Joinery } from './casework';
import { marketFront } from './diningMarket';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it('uses the 351F artwork on both ends and both sides without widening any face',()=>{
  const deck=LEVELS.find(d=>d.label==='L5')!;
  const {s}=floorPlan(deck).rooms.find(r=>r.s.id==='L5-17')!;
  const suppliedSign=vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(true), sign=vi.fn();
  const print={suppliedSign,sign} as unknown as Mill['print'];
  marketFront(new Atelier(),deck,s,{print} as unknown as Mill,false);
  expect(suppliedSign.mock.calls.map(([id])=>id)).toEqual(Array(4).fill('L5-17'));
  expect(suppliedSign.mock.calls.map(call=>call[6])).toEqual([.305,.25,.305,.25]);
  expect(sign).not.toHaveBeenCalled();
});
it('distinguishes the Beard Mama’s kitchen menu flavors from its old internal name',()=>{
  const d=LEVELS[0], room=floorPlan(d).rooms.find(r=>r.s.id==='B2-06')!;
  const sign=vi.fn<Mill['print']['sign']>();
  const mill={print:{sign,poster:vi.fn(),suppliedSign:vi.fn()}} as unknown as Mill;
  const c:Joinery={a:new Atelier(),s:room.s,y:d.y,soffit:d.soffit,st:interiorScheme(room.s),put:vi.fn(),mill};
  for (const i of room.items.filter(x=>x.kind==='kitchen')) b2Dining(c,i);
  const labels=sign.mock.calls.map(call=>call[7]);
  expect(labels).toContain('BEARD MAMA’S');
  expect(labels).toContain('SU CACAO');
  expect(labels).not.toContain('BƠ');
  expect(labels).not.toContain('CACAO');
});
