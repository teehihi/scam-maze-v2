import { expect, it, vi } from 'vitest';
import { apparel, apparelFront } from './apparel';
import { Atelier } from './atelier';
import type { Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import type { PrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS.find((d) => d.label === 'L2')!;
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({ s }) => s.id === 'L2-51')!;

function studio(hasArt: boolean) {
  const a = new Atelier();
  const print = {
    sign: vi.fn<PrintRoom['sign']>(),
    suppliedSign: vi.fn<PrintRoom['suppliedSign']>().mockReturnValue(hasArt),
  };
  const mill = { print } as unknown as Mill;
  return { a, ...print, mill };
}

it('uses the same L2-51 public store, fixture and clearance plan, without reusing SEN or neighboring names', () => {
  expect(room.s).toMatchObject({ name: 'DÁNG', displayName: 'MARIVEKKA', use: 'fashion', form: 'island' });
  const legacy = furnish({ ...room.s, displayName: room.s.name });
  expect(room.items).toEqual(legacy.items);
  expect(room.walls).toEqual(legacy.walls);
  expect(rooms.find(({ s }) => s.id === 'L2-49')!.s.displayName).toBe('SEN');
  expect(rooms.find(({ s }) => s.id === 'L2-50')!.s.displayName).not.toBe('MARIVEKKA');
  expect(rooms.filter(({ s }) => s.displayName === 'MARIVEKKA').map(({ s }) => s.id)).toEqual(['L2-51']);
});

it('brands both sides of the original frontage, both side signs and every existing branded fixture', () => {
  const { a, mill, suppliedSign, sign } = studio(true);
  apparelFront(a, deck, room.s, mill.print, false);
  expect(suppliedSign.mock.calls.map((args) => args[7])).toEqual([false, true]);
  suppliedSign.mockClear();
  apparelFront(a, deck, room.s, mill.print, true);
  expect(suppliedSign.mock.calls).toHaveLength(4);
  suppliedSign.mockClear();
  const put = vi.fn<Joinery['put']>();
  const ctx = { a, s: room.s, y: deck.y, soffit: deck.soffit, st: interiorScheme(room.s), put, mill };
  const byFixture = room.items.map((item) => {
    const before = suppliedSign.mock.calls.length;
    apparel(ctx, item);
    return [item.kind, item.number, suppliedSign.mock.calls.length - before];
  });
  expect(byFixture.find(([,n]) => n === 6)).toEqual(['plinth', 6, 4]);
  expect(byFixture.find(([kind]) => kind === 'screen')?.[2]).toBe(2);
  expect(byFixture.filter(([kind]) => kind === 'rail').every(([, , n]) => n === 1)).toBe(true);
  expect(suppliedSign.mock.calls.every(([id]) => id === 'L2-51')).toBe(true);
  expect(sign).not.toHaveBeenCalled();
  expect(put.mock.calls.filter(([name]) => name.startsWith('Window look ')).map(([name]) => name)).toEqual(['Window look 1','Window look 3']);
  expect(put.mock.calls.filter(([name]) => name.startsWith('MARIVEKKA sample '))).toHaveLength(2);
});

it('falls back to only MARIVEKKA text if art is unavailable, leaving SEN fixtures on their original presentation', () => {
  const { a,mill,sign,suppliedSign } = studio(false);
  const run = (r: typeof room) => {
    apparelFront(a, deck, r.s, mill.print, true);
    const ctx = { a, s: r.s, y: deck.y, soffit: deck.soffit, st: interiorScheme(r.s), put: vi.fn<Joinery['put']>(), mill };
    for (const item of r.items) apparel(ctx, item);
  };
  run(room);
  expect(sign.mock.calls.length).toBeGreaterThan(10);
  expect([...new Set(sign.mock.calls.map((args) => args[7]))]).toEqual(['MARIVEKKA']);
  sign.mockClear(); suppliedSign.mockClear();
  run(rooms.find(({ s }) => s.id === 'L2-49')!);
  expect(suppliedSign).not.toHaveBeenCalled();
  expect(sign.mock.calls.map((args) => args[7])).toContain('S E N');
});
