import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { cashDesk, type Joinery } from './casework';
import { sportsTable, trainingWall } from './familySport';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const floor = LEVELS.find(d => d.label === 'L4')!;
const room = floorPlan(floor).rooms.find(r => r.s.id === 'L4-23')!;
function fixture() {
  const print = {hasSuppliedSign: vi.fn(() => true),suppliedSign: vi.fn((..._args: unknown[]) => true),sign:vi.fn((..._args: unknown[]) => undefined),poster:vi.fn()};
  const c: Joinery = {s: room.s,y:floor.y,soffit:floor.soffit,a:new Atelier(),put:vi.fn(),mill:{print} as unknown as Mill,st:interiorScheme(room.s)};
  return {c,print,put:vi.mocked(c.put)};
}

it('changes the district edition without replacing the original room or the lower-floor brand', () => {
  expect(room.s).toMatchObject({id:'L4-23',name:'SỌC',displayName:'ADISTRIDE PERFORMANCE',use:'sport',form:'shop'});
  const runs = LEVELS.find(d => d.label === 'L3')!;
  expect(floorPlan(runs).rooms.find(r=>r.s.id==='L3-39')?.s.displayName).toBe('ADISTRIDE');
  expect(room.items.map(i=>i.kind)).toEqual(expect.arrayContaining(['wall','plinth','cash']));
});
it('only replaces the existing table plates and introduces the running range on its shelf',()=>{
  const {c,print,put}=fixture(), i=room.items.find(i=>i.kind==='plinth')!;
  sportsTable(c,i);
  expect(put.mock.calls.every(([name])=>name.startsWith('ADISTRIDE PERFORMANCE runner '))).toBe(true);
  expect(put.mock.calls.length).toBeGreaterThan(0);
  expect(print.suppliedSign.mock.calls).toHaveLength(2);
  expect(print.suppliedSign.mock.calls.map(([id])=>id)).toEqual(['L4-23','L4-23']);
  expect(print.poster).not.toHaveBeenCalled();
});
it('uses department labels on the existing shoe wall and the correct art on the current cash desk',()=>{
  const {c,print}=fixture();
  trainingWall(c,room.items.find(i=>i.kind==='wall')!);
  const labels=print.sign.mock.calls.flat();
  expect(labels.some(x=>['GIÀY CHẠY','TẬP LUYỆN','BÓNG RỔ'].includes(String(x)))).toBe(true);
  expect(labels).not.toContain('SỌC');
  cashDesk(c,room.items.find(i=>i.kind==='cash')!);
  expect(print.suppliedSign.mock.calls.map(([id])=>id)).toEqual(['L4-23']);
  expect(print.poster).not.toHaveBeenCalled();
});
