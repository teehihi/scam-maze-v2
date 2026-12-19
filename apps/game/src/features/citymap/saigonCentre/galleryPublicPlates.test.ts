import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const plates = [
  ['L1-03', 'MAISON LÉ', 'LOUIS VUITUOI', 1],
  ['L1-04', 'MÉRIDIEN', 'THE HOUR GLANCE', 1],
  ['L1-08', 'COLETTE', 'COUCH', 1],
  ['L1-09', 'MÂY', 'RIMORA', 1],
  ['L3-36', 'MỊN', 'GIORDANOVA LADIES', 2],
  ['L3-37', 'SỌC', 'FIVA', 1],
  ['L5-23', 'MÂM', 'GENKYO SUSHI', 3],
] as const;

function render(id: string, fine: boolean) {
  const deck = LEVELS.find((d) => d.label === id.slice(0, 2))!;
  const room = floorPlan(deck).rooms.find(({ s }) => s.id === id)!;
  const previous = {
    ...room,
    s: { ...room.s, displayName: room.s.name },
  };
  const sign = vi.fn<Mill['print']['sign']>();
  const suppliedSign = vi.fn<Mill['print']['suppliedSign']>().mockReturnValue(true);
  const noop = vi.fn();
  const print = new Proxy({ sign, suppliedSign, hasSuppliedSign: () => true }, {
    get(target, key) { return Reflect.get(target, key) ?? noop; },
  });
  const mill = { print } as unknown as Mill;
  const perspective = (r: typeof room) => {
    sign.mockClear();
    suppliedSign.mockClear();
    storeFront(new Atelier(), deck, r, mill, fine);
    return { captions: sign.mock.calls.slice(), art: suppliedSign.mock.calls.slice() };
  };
  return { room, before: perspective(previous), after: perspective(room) };
}

it.each(plates)('keeps %s side/rear plates in place and prints the approved public tenant at both detail levels', (id, old, display, count) => {
  for (const fine of [false, true]) {
    const { room, before, after } = render(id, fine);
    expect(room.s.name).toBe(old);
    expect(room.s.displayName).toBe(display);
    const focus = (args: Parameters<Mill['print']['sign']>) => args[4] === -.116;
    const affectedBefore = before.captions.filter(focus);
    const affectedAfter = after.captions.filter(focus);
    expect(affectedBefore.map((a) => a[7])).toEqual(Array(count).fill(display));
    expect(affectedAfter.map((a) => a[7])).toEqual(Array(count).fill(display));
    const treatment = (a: Parameters<Mill['print']['sign']>) => [a[1], a[2], a[3], a[4], a[5], a[6], ...a.slice(8)];
    expect(affectedAfter.map(treatment)).toEqual(affectedBefore.map(treatment));
    const effects = (list: typeof after.art) => list.map(([id, , ...args]) => [id, ...args]);
    expect(effects(after.art)).toEqual(effects(before.art));
    if (id === 'L5-23') expect(after.captions.some((a) => !focus(a) && a[7] === 'SUSHI')).toBe(true);
  }
});

it('leaves ONI STRIPE’s supplied gallery mark intact', () => {
  const { before, after } = render('L2-25', true);
  expect(after.art.some(([id, , , , , v]) => id === 'L2-25' && v === -.116)).toBe(true);
  expect(after.captions.filter((a) => a[4] === -.116)).toHaveLength(0);
  expect(before.captions.filter((a) => a[4] === -.116)).toHaveLength(0);
});
