import { describe, expect, it, vi } from 'vitest';
import { Box3, Group, ShaderMaterial } from 'three';
import { Atelier, discardBatch } from './atelier';
import type { Joinery } from './casework';
import { marketFront, marketItem } from './diningMarket';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { rootseonStock, rootseonUnit } from './rootseon';
import type { Mill } from './studio';

const deck = LEVELS[6];
const room = floorPlan(deck).rooms.find(({ s }) => s.id === rootseonUnit)!;
const expectedBounds = (display: number) => display === 0 ? [.386, 1.79] : [.377, 1.61];

describe('ROOTSEON gift retail within the existing L5 tea island', () => {
  it('keeps both existing counters, its public approach and its stable tea programme', () => {
    const { s, items } = room;
    expect(s).toMatchObject({ id: 'L5-16', name: 'NHÂN SÂM', displayName: 'ROOTSEON', use: 'tea', form: 'island' });
    expect(s.front.x).toBeCloseTo(-46.87);
    expect(s.front.z).toBeCloseTo(-23.145);
    expect(s.depth).toBeCloseTo(2.36);
    expect(s.width).toBeCloseTo(7.97);
    expect(s.entry).toBe(s.width);
    expect(items.map((i) => [i.kind, i.number])).toEqual([['counter', 0], ['counter', 1]]);
    items.forEach((i, n) => {
      expect(i.b.x).toBeCloseTo(-46.258);
      expect(i.b.z).toBeCloseTo(n ? -25.1375 : -21.1525);
      expect(i.b.width).toBeCloseTo(3.865);
      expect(i.depth).toBeCloseTo(1.014);
    });
    expect(floorPlan(deck).rooms.find(({ s }) => s.id === 'L5-17')?.s.displayName).toBe('the 351F');
  });

  it('uses original artwork on both sides and ends, all hanging panels and both order desks', () => {
    const { s, items } = room;
    const a = new Atelier();
    const print = { suppliedSign: vi.fn<Mill['print']['suppliedSign']>(() => true), sign: vi.fn<Mill['print']['sign']>() };
    const mill = { print } as unknown as Mill;
    marketFront(a, deck, s, mill, false);
    expect(print.suppliedSign).toHaveBeenCalledTimes(6);
    const innerEdge = (s.width - .19) * (.332 - .174 / 2);
    for (const [, , , u, , , artH] of print.suppliedSign.mock.calls) {
      if (Math.abs(u) > .01) expect(Math.abs(u) + artH * 1.5).toBeLessThan(innerEdge);
    }
    expect(print.sign).not.toHaveBeenCalled();
    marketFront(a, deck, s, mill, true);
    // (6 fascia + 4 portrait sides + 1 end artwork) after far render.
    expect(print.suppliedSign).toHaveBeenCalledTimes(17);
    const put = vi.fn();
    const c = { a, y: deck.y, s, mill, put } as unknown as Joinery;
    items.forEach((i) => marketItem(c, i));
    expect(print.suppliedSign).toHaveBeenCalledTimes(22);
    expect(print.suppliedSign.mock.calls.every(([id]) => id === rootseonUnit)).toBe(true);
    expect(put.mock.calls.map((v) => v[0])).toEqual(['Rootseon stock 0', 'Rootseon stock 1']);
    const called = print.sign.mock.calls.map((v) => v[7]);
    expect(called).not.toContain('GỌI MÓN');
    expect(called).not.toContain('NHẬN NƯỚC');
    expect(called).not.toContain('NHÂN SÂM');
    expect(new Set(called)).toEqual(new Set(['TRÀ SÂM HÀN QUỐC', 'TRÀ GÓI  ·  HỘP QUÀ']));
  });

  it('fits both merchandise groupings above their original 1.014m-deep counters', () => {
    const dummy = new ShaderMaterial(), surfaces = { solid: dummy, clear: dummy, shadow: dummy };
    try {
      for (const i of room.items) {
        const a = new Atelier();
        rootseonStock(a, i.number);
        const batch = a.emit(new Group(), surfaces, 'rootseon-stock');
        try {
          const bounds = new Box3().setFromObject(batch, true);
          const [side, length] = expectedBounds(i.number);
          expect(bounds.min.y).toBeCloseTo(0, 3);
          expect(bounds.max.y).toBeGreaterThan(.30);
          expect(bounds.max.y).toBeLessThan(.39);
          expect(Math.max(Math.abs(bounds.min.z), bounds.max.z)).toBeLessThan(side);
          expect(Math.max(Math.abs(bounds.min.x), bounds.max.x)).toBeLessThan(length);
          expect(length).toBeLessThan(i.b.width / 2);
          expect(side).toBeLessThan(i.depth / 2);
        } finally {
          discardBatch(batch);
        }
      }
    } finally { dummy.dispose(); }
  });
});
