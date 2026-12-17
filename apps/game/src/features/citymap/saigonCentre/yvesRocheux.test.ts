import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS.find(level => level.label === 'B1')!;
const room = floorPlan(deck).rooms.find(({s}) => s.id === 'B1-12')!;

it('uses the approved YVES ROCHEUX art for exactly the legacy tester and divider prints', () => {
  const suppliedSign = vi.fn((..._args: unknown[]) => true);
  const print = {suppliedSign, poster: vi.fn(), sign: vi.fn()};
  const c = {a: new Atelier(), s: room.s, st: interiorScheme(room.s), y: deck.y, soffit: deck.soffit,
    put: vi.fn(), mill: {print} as unknown as Mill};
  expect(room.s).toMatchObject({name: 'LAVANDE', displayName: 'YVES ROCHEUX', variant: 665});
  expect(room.items.map(({kind, number}) => [kind, number])).toEqual(
    [['sales', 0], ['sales', 1], ['sales', 2], ['sales', 3], ['screen', 4]],
  );
  for (const item of room.items) {
    suppliedSign.mockClear();
    casework(c, room, item);
    const campaigns = suppliedSign.mock.calls.filter(args => {
      expect(args[0]).toBe(room.s.id);
      const w = Number(args[6]) * 3;
      expect(w).toBeLessThanOrEqual(item.b.width);
      const y = Number(args[4]);
      return item.kind === 'screen' || y > deck.y + 1.388;
    });
    // The ordinary counter fascia and any previously branded header still use
    // the same lower coordinates. Only the two high legacy tester cards change.
    expect(campaigns).toHaveLength(item.kind === 'screen' ? 2 : Number(item.number === 0 || item.number === 3));
    if (item.kind === 'screen') expect(campaigns.map(args => [Math.sign(Number(args[5])), args[7]])).toEqual([[-1, false], [1, true]]);
  }
  expect(print.poster).not.toHaveBeenCalled();

  const control = {...room.s, id: 'B1-30'};
  suppliedSign.mockClear();
  for (const item of room.items) casework({...c, s: control}, {...room, s: control}, item);
  expect(suppliedSign).not.toHaveBeenCalled();
  expect(print.poster).toHaveBeenCalledTimes(4);
});
