import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { cashDesk, type Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const rows = [
  ['L3-38', 'BASICS', 'basics', 192 / 47],
  ['L3-39', 'ADISTRIDE', 'adistride', 480 / 68],
  ['L3-40', 'NYKE', 'nyke', 438 / 85],
] as const;

it.each(rows)('routes the existing %s checkout to its own mark, not the shared campaign', (id, name, mark, aspect) => {
  const deck = LEVELS.find(d => d.label === 'L3')!;
  const room = floorPlan(deck).rooms.find(r => r.s.id === id)!;
  const { items, s } = room;
  const cash = items.filter(item => item.kind === 'cash');
  expect(s.displayName).toBe(name);
  expect(cash).toHaveLength(1);
  const item = cash[0];
  expect(item.b.width).toBe(2.27);
  expect(item.depth).toBe(0.81);

  const a = new Atelier();
  const block = vi.spyOn(a, 'block');
  const print = { poster: vi.fn(), basics: vi.fn(), adistride: vi.fn(), nyke: vi.fn() };
  const context: Joinery = {
    a, s, y: deck.y, soffit: deck.soffit, st: interiorScheme(s),
    put: vi.fn(), mill: { print } as unknown as Mill,
  };
  familyCase(context, room, item);

  expect(print.poster).not.toHaveBeenCalled();
  expect(print[mark]).toHaveBeenCalledTimes(1);
  const width = 0.52;
  const u = -item.b.width * 0.37;
  const y = deck.y + 1.094;
  expect(print[mark]).toHaveBeenCalledWith(a, item.b, u, y, -0.178, (width - 0.032) / aspect);
  for (const other of rows) {
    if (mark !== other[2]) expect(print[other[2]]).not.toHaveBeenCalled();
  }
  const brandedBoard = block.mock.calls.find(call => call[1] === u && call[2] === y)!;
  expect(brandedBoard.slice(0, 7)).toEqual([item.b, u, y, -0.16, width, 0.17, 0.025]);
  expect(Math.abs(u) + width / 2).toBeLessThan(item.b.width / 2);
  expect(0.178).toBeLessThan(item.depth / 2);
  expect(1.094 - 0.17 / 2).toBeCloseTo(1.009, 6);

  // An unrelated cash desk still has its existing fallback; a floor-wide art
  // override would erase legitimate campaign prints in other stores.
  const legacy = { ...context, s: { ...s, id: 'L3-42' } };
  cashDesk(legacy, item);
  expect(print.poster).toHaveBeenCalledTimes(1);
  expect(print[mark]).toHaveBeenCalledTimes(1);
});
