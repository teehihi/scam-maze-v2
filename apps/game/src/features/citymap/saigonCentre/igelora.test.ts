import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { marketFront, marketItem } from './diningMarket';
import { floorPlan, furnish } from './fit';
import { project } from './geometry';
import { geloraPanRack, geloraServewares } from './igelora';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const d = LEVELS.find(level => level.label === 'L5')!;
const rooms = floorPlan(d).rooms;
const island = rooms.find(room => room.s.id === 'L5-18')!;

function mockPrint() {
  return { suppliedSign: vi.fn((..._args: unknown[]) => true), sign: vi.fn() };
}

it('retains the approved two-counter dessert island, its position and both crossings', () => {
  const { s, items } = island;
  expect(s).toMatchObject({ name: 'MÁT LẠNH', displayName: 'iGELORA', form: 'island', use: 'dessert', variant: 669 });
  expect(s.width).toBeCloseTo(4.65, 6);
  expect(s.depth).toBeCloseTo(4, 6);
  expect(s.entry).toBe(s.width);
  const original = furnish({ ...s, displayName: s.name });
  expect(island.walls).toEqual(original.walls);
  expect(items).toEqual(original.items);
  expect(items.map(item => item.kind)).toEqual(['counter', 'counter']);
  expect(items.map(item => project(s.front, item.b.x, item.b.z)[1])).toEqual([
    expect.closeTo(.71, 5), expect.closeTo(3.29, 5),
  ]);
});

it('uses the original iGELORA mark on the four canopy faces, both menus and both sides of each counter', () => {
  const a = new Atelier(), print = mockPrint(), mill = { print } as unknown as Mill;
  const put = vi.fn<Joinery['put']>();
  const s = island.s, c = { a, s, st: interiorScheme(s), y: d.y, soffit: d.soffit, put, mill };
  marketFront(a, d, s, mill, true);
  expect(print.suppliedSign).toHaveBeenCalledTimes(8);
  const productLabels = print.sign.mock.calls.map(args => args[7]);
  expect(productLabels).toEqual(['GELATO', 'SỮA • HẠT', 'GELATO', 'SỮA • HẠT',
    'SORBET', 'TRÁI CÂY', 'SORBET', 'TRÁI CÂY']);
  for (const i of island.items) marketItem(c, i);
  expect(print.suppliedSign).toHaveBeenCalledTimes(12);
  expect(print.suppliedSign.mock.calls.every(args => args[0] === s.id)).toBe(true);
  expect(put).not.toHaveBeenCalled(); // no shared pastry trays/cake stock
  expect(print.sign.mock.calls.map(args => args[7])).not.toContain(s.name);
});

it('does not rebrand the adjacent bakery, tea island or other service surfaces', () => {
  const print = mockPrint(), mill = { print } as unknown as Mill, a = new Atelier();
  for (const id of ['L5-16', 'L5-17', 'L5-19']) {
    const { s, items } = rooms.find(r => r.s.id === id)!;
    expect(s.displayName).not.toBe('iGELORA');
    marketFront(a, d, s, mill, false);
    const c = { a, s, st: interiorScheme(s), y: d.y, soffit: d.soffit, put: vi.fn<Joinery['put']>(), mill };
    for (const i of items) marketItem(c, i);
  }
  expect(print.suppliedSign.mock.calls.some(args => args[0] === 'L5-18')).toBe(false);
});

it('bounds finished pan racks and tasting accessories within the original tops and glass', () => {
  const material = new T.ShaderMaterial();
  const mats = { solid: material, shadow: material, clear: material };
  try {
    for (const i of island.items) {
      const a = new Atelier(), b = axis(0, 0, 0, i.b.width), pickup = !!i.number;
      const boxMinMax = (preview: Atelier) => {
        const model = preview.emit(new T.Group(), mats, 'iGELORA bounded display');
        try { return new T.Box3().setFromObject(model); }
        finally { discardBatch(model); }
      };
      const x = (pickup ? -1 : 1) * b.width * .167;
      geloraPanRack(a, b, x, 0, pickup);
      const pan = boxMinMax(a);
      expect(pan.min.x).toBeGreaterThan(x - 2.184 / 2);
      expect(pan.max.x).toBeLessThan(x + 2.184 / 2);
      expect(Math.max(-pan.min.z, pan.max.z)).toBeLessThan(.726 / 2);
      expect(pan.max.y).toBeLessThan(.457);
      geloraServewares(a, b, b.width * (pickup ? .281 : -.361), 0, pickup);
      const accessory = boxMinMax(a);
      expect(Math.max(-accessory.min.x, accessory.max.x)).toBeLessThan(b.width / 2);
      expect(Math.max(-accessory.min.z, accessory.max.z)).toBeLessThan(i.depth / 2);
    }
  } finally { material.dispose(); }
});
