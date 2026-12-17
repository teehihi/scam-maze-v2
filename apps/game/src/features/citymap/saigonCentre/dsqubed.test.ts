import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework } from './casework';
import { dsqubedUnit } from './dsqubed';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it('keeps the denim layout and uses only DSQUBED2 art in its display and checkout bays', () => {
  const deck = LEVELS[3];
  const room = floorPlan(deck).rooms.find(({ s }) => s.id === dsqubedUnit)!;
  const { s, items } = room;
  expect(s).toMatchObject({ name: 'XANH', displayName: 'DSQUBED2', use: 'denim', variant: 844 });
  expect(items.map(({ kind }) => kind)).toEqual([
    'wall','wall','wall','wall','wall','wall','mannequin','mannequin','cash','plinth',
  ]);
  const suppliedSign = vi.fn(), poster = vi.fn(), sign = vi.fn();
  const a = new Atelier();
  const put = vi.fn();
  const c = {
    a, st: interiorScheme(s), y: deck.y, soffit: deck.soffit, s, put,
    mill: { print: { suppliedSign, poster, sign } } as unknown as Mill,
  };
  for (const item of items) casework(c, room, item);
  expect(poster).not.toHaveBeenCalled();
  expect(suppliedSign).toHaveBeenCalledTimes(3);
  expect(suppliedSign.mock.calls.every(([id]) => id === dsqubedUnit)).toBe(true);
  const looks = put.mock.calls.map(([key]) => key);
  expect(new Set(looks.filter(key => key.startsWith('DSQUBED2 showroom'))).size).toBe(3);
  expect(new Set(looks.filter(key => key.startsWith('DSQUBED2 jeans'))).size).toBeGreaterThan(6);
});
