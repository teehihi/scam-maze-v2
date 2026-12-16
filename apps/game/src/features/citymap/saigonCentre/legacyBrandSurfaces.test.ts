import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { b2Dining, b2FoodItem } from './b2Dining';
import type { Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { optics } from './optics';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

function surface(id: string, hasArt = true) {
  const deck = LEVELS.find((d) => d.label === id.slice(0, 2))!;
  const room = floorPlan(deck).rooms.find(({ s }) => s.id === id)!;
  const a = new Atelier(), s = room.s;
  const sign = vi.fn<Mill['print']['sign']>(), suppliedSign = vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(hasArt);
  const mill = { print: { sign, suppliedSign, hasSuppliedSign: () => hasArt, poster: vi.fn() } } as unknown as Mill;
  const ctx: Joinery = { a, s, y: deck.y, soffit: deck.soffit, st: interiorScheme(s), put: vi.fn(), mill };
  return { deck, room, a, sign, suppliedSign, ctx, mill, text: () => sign.mock.calls.map((args) => args[7]) };
}

it('reuses OWNDAZE art on the actual wall #1 and the old window headline, without rebadging the other wall or window', () => {
  const { room, a, sign, suppliedSign, ctx, deck, text } = surface('B1-27');
  const [wall, otherWall, window, otherWindow] = [1, 3, 7, 8].map((n) => room.items.find((i) => i.number === n)!);
  expect([wall.kind, otherWall.kind, window.kind, otherWindow.kind]).toEqual(['wall', 'wall', 'plinth', 'plinth']);
  const face = vi.spyOn(a, 'face');
  optics(ctx, wall);
  expect(suppliedSign).toHaveBeenLastCalledWith('B1-27', a, wall.b, 0, deck.y + 2.853, expect.any(Number), 0.235);
  expect(sign).not.toHaveBeenCalled();
  optics(ctx, otherWall);
  expect(text()).toEqual(['S O L A R']);
  const prior = suppliedSign.mock.calls.length;
  face.mockClear();
  optics(ctx, window);
  expect(suppliedSign.mock.calls).toHaveLength(prior + 3); // headline and two existing stock-display plates
  const headline = suppliedSign.mock.calls[prior];
  expect(headline.slice(0, 4)).toEqual(['B1-27', a, window.b, -0.794]);
  expect(headline[4]).toBeCloseTo(deck.y + 1.106, 2);
  expect(face.mock.calls.some(([b, u, y, v, w, h]) =>
    b === window.b && u === headline[3] && y === headline[4] && v > headline[5] &&
    Math.abs(w - 1.319) < 0.001 && Math.abs(h - 0.271) < 0.001,
  )).toBe(true);
  const after = suppliedSign.mock.calls.length;
  optics(ctx, otherWindow);
  expect(suppliedSign.mock.calls).toHaveLength(after + 2); // stock-display plates only
  expect(text()).toEqual(['S O L A R']);

  const missing = surface('B1-27', false);
  for (const n of [1, 7]) optics(missing.ctx, missing.room.items[n]);
  expect(missing.text()).toContain('OWNDAZE');
  expect(missing.text().filter((name) => name === 'OWNDAZE')).toHaveLength(2);
});

it('uses the public BreadBark name on both reachable B2-29 backbars', () => {
  const { deck, room, ctx, text } = surface('B2-29');
  const backbars = room.items.filter((i) => i.kind === 'kitchen' && b2FoodItem(deck, i));
  expect(backbars.map((i) => i.number)).toEqual([0, 1]);
  for (const item of backbars) b2Dining(ctx, item);
  expect(text()).toEqual(['BreadBark', 'BreadBark']);
  expect(room.s.name).toBe('LA MIE');
});

it('labels only the existing near-detail B2-36 curtain, preserving the approved main fascia', () => {
  const { deck, room, a, mill, sign, suppliedSign, text } = surface('B2-36');
  expect(room.s.name).toBe('BÒ ĐỎ');
  storeFront(a, deck, room, mill, false);
  expect(text()).not.toContain('MEAT & MATE');
  expect(suppliedSign.mock.calls.some(([id]) => id === 'B2-36')).toBe(true);
  sign.mockClear();
  suppliedSign.mockClear();
  storeFront(a, deck, room, mill, true);
  expect(suppliedSign.mock.calls.some(([id]) => id === 'B2-36')).toBe(true);
  const curtain = sign.mock.calls.filter((args) => args[7] === 'MEAT & MATE');
  expect(curtain).toHaveLength(1);
  expect(curtain[0][1]).toBe(room.s.front);
  expect(curtain[0][4]).toBeCloseTo(0.29);
  expect(text()).not.toContain('BÒ ĐỎ');
});

it.each(['B1-27', 'B2-29', 'B2-36'])('preserves %s fixture and wall layout when its display name changes', (id) => {
  const { room } = surface(id);
  const legacy = furnish({ ...room.s, displayName: room.s.name });
  expect(room.items).toEqual(legacy.items);
  expect(room.walls).toEqual(legacy.walls);
});
