import { Box3, Group, ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { floorPlan } from './fit';
import { havaterraItem, havaterraSandal, havaterraUnit } from './havaterra';
import { LEVELS } from './plan';
import type { Mill } from './studio';

const deck = LEVELS[4];
const rooms = floorPlan(deck).rooms;
const room = rooms.find(({s}) => s.id === havaterraUnit)!;

describe('HAVATERRA L3-29 sandal shop', () => {
  it('retains the shoe shop and all ten footprints', () => {
    const { s, items } = room;
    expect(s).toMatchObject({ id: 'L3-29', name: 'CÁT', displayName: 'HAVATERRA', use: 'shoes', form: 'shop' });
    expect(s.depth).toBeCloseTo(8.67, 4);
    expect(s.width).toBeCloseTo(7.75, 4);
    expect(s.entry).toBeCloseTo(2.82875, 4);
    expect(items.map(i => i.kind)).toEqual([...Array(6).fill('wall'), 'plinth', 'plinth', 'cash', 'seat']);
    expect(items[0].b.width).toBeCloseTo(3.597, 4);
    expect(items[7].b.width).toBeCloseTo(1.750625, 5);
    expect(items[8].b.x).toBeCloseTo(16.50, 4);
    expect(items[8].b.z).toBeCloseTo(6.7925, 4);
    expect(items[9].b.width).toBeCloseTo(1.54, 4);
  });

  it('replaces the two plinth cards and the old checkout print only for this shop, and stocks footwear', () => {
    const { s, items } = room, a = new Atelier();
    const print = { suppliedSign: vi.fn<Mill['print']['suppliedSign']>(() => true), sign: vi.fn<Mill['print']['sign']>() };
    const put = vi.fn<Joinery['put']>();
    const c = { a, y: deck.y, s, mill: { print }, put } as unknown as Joinery;
    const neighbor = rooms.find(({ s }) => s.id === 'L3-30')!.s;
    expect(havaterraItem({ ...c, s: neighbor }, items[0])).toBe(false);
    expect(print.suppliedSign).not.toHaveBeenCalled();
    for (const item of items) expect(havaterraItem(c, item)).toBe(true);
    expect(print.suppliedSign).toHaveBeenCalledTimes(7); // two back headers, two two-sided plinths, till
    expect(print.suppliedSign.mock.calls.every(([id]) => id === havaterraUnit)).toBe(true);
    expect(put).toHaveBeenCalledTimes(216);
    expect(put.mock.calls.some(([key]) => key.endsWith('upright -1'))).toBe(true);
    expect(put.mock.calls.some(([key]) => key.endsWith('flat 1'))).toBe(true);
  });

  it('bounds the full tapered outsole and raised toe straps on hanging or flat placements', () => {
    const mat = new ShaderMaterial(), studio = { solid: mat, clear: mat, shadow: mat };
    try {
      for (const upright of [false, true]) for (const hand of [-1, 1]) {
        const a = new Atelier();
        havaterraSandal(a, 2, upright, hand);
        const g = a.emit(new Group(), studio, 'havaterra sandal');
        try {
          const r = new Box3().setFromObject(g, true);
          expect(r.min.y).toBeCloseTo(0);
          expect(r.min.x).toBeGreaterThan(-.069);
          expect(r.max.x).toBeLessThan(.069);
          expect(r.max.y).toBeLessThan(upright ? .30 : .084);
          expect(r.max.y).toBeGreaterThan(upright ? .288 : .069);
          expect(r.min.z).toBeGreaterThan(upright ? -.084 : -.15);
          expect(r.max.z).toBeLessThan(upright ? .001 : .15);
        } finally { discardBatch(g); }
      }
    } finally { mat.dispose(); }
  });
});
