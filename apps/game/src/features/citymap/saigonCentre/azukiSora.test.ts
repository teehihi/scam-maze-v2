import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { azukiSoraUnit } from './azukiSora';
import { b2Dining, b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import { b2FixtureBrand } from './tenantIdentity';
import type { Mill } from './studio';

it('keeps the B2-19 dessert footprint and variant while giving façade, counter and menu a distinct public identity', () => {
  const deck = LEVELS[0];
  const rooms = floorPlan(deck).rooms;
  const room = rooms.find(({ s }) => s.id === azukiSoraUnit)!;
  const { s } = room;
  expect(s).toMatchObject({ name: 'ĐẬU', displayName: 'AZUKI SORA', use: 'dessert', form: 'food' });
  const variant = Array.from('ĐẬU').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, deck.index + 1) % 997;
  expect(s.variant).toBe(variant);
  expect(rooms.find(({ s }) => s.id === 'B2-18')!.s.displayName).toBe('YUMAZAKI');
  for (const fixture of ['counter', 'menu', 'backbar'] as const)
    expect(b2FixtureBrand(s.id, s.name, fixture)).toBe('AZUKI SORA');

  const counter = room.items.find(i => i.kind === 'counter')!;
  const kitchen = room.items.find(i => i.kind === 'kitchen')!;
  expect(counter.b.width).toBeGreaterThan(4);
  expect(kitchen.b.width).toBeGreaterThan(4);
  const motion = createCentreMotion(furnishingAt);
  try {
    for (const u of [-2.4, 0, 2.4]) {
      const [x, z] = point(s.front, u, -1.55);
      expect(motion.canStand(deck, x, z, deck.y, .30, true)).toBe(true);
    }
    expect(insideBlock(counter, counter.b.x, counter.b.z)).toBe(true);
    expect(motion.canStand(deck, counter.b.x, counter.b.z, deck.y)).toBe(false);
  } finally {
    motion.dispose();
  }

  const suppliedSign = vi.fn(() => true), azukiSoraMenu = vi.fn(), sign = vi.fn(), put = vi.fn();
  const a = new Atelier();
  const mill = { print: { hasSuppliedSign: (id: string) => id === s.id, suppliedSign, azukiSoraMenu, sign } } as unknown as Mill;
  const c: Joinery = { a, mill, st: interiorScheme(s), s, y: deck.y, soffit: deck.soffit, put };
  storeFront(a, deck, room, mill, false);
  for (const item of room.items.filter(i => b2FoodItem(deck, i))) b2Dining(c, item);
  expect(suppliedSign.mock.calls.length).toBeGreaterThanOrEqual(2);
  expect(suppliedSign).toHaveBeenCalledWith(s.id, a, s.front, 0, expect.any(Number), expect.any(Number), expect.any(Number));
  expect(suppliedSign).toHaveBeenCalledWith(s.id, a, counter.b, 0, expect.any(Number), expect.any(Number), expect.any(Number));
  expect(azukiSoraMenu).toHaveBeenCalledWith(a, kitchen.b, 0, expect.any(Number), expect.any(Number), expect.any(Number));
  expect(sign.mock.calls.flat()).not.toContain('ĐẬU');
  expect(sign.mock.calls.flat()).not.toContain('BRIOCHE');
  expect(put.mock.calls.some(([key]) => String(key).includes('service tray'))).toBe(false);
});
