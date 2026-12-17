import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework } from './casework';
import { floorPlan, type Room } from './fit';
import type { Bay } from './geometry';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

const deck = LEVELS.find(x => x.label === 'L2')!;
const floor = floorPlan(deck);
const tenant = floor.rooms.find(x => x.s.id === 'L2-39')!;
const expected = [
  [1, -44.61483333333333, 19.424],
  [2, -35.953, 31.12166666666667],
  [3, -35.953, 28.11122222222222],
  [6, -45.17699999999999, 28.11122222222222],
  [7, -45.17699999999999, 22.128333333333334],
  [13, -38.0275, 22.60125],
] as const;

function trace(room: Room, artReady = true) {
  return room.items.map(item => {
    const a = new Atelier(), face = vi.spyOn(a, 'face');
    const print = {
      suppliedSign: vi.fn((..._args: unknown[]) => artReady),
      poster: vi.fn((..._args: unknown[]) => {}),
      sign: vi.fn((..._args: unknown[]) => {}),
    };
    casework({ a, y: deck.y, soffit: deck.soffit, s: room.s, st: interiorScheme(room.s),
      mill: { print } as unknown as Mill, put: vi.fn() }, room, item);
    return { item: item.number, face, print };
  });
}

it('changes just the six observed CHARLES & NEAT campaigns with the same plate coordinates and dimensions', () => {
  expect(tenant.s).toMatchObject({ name: 'MÙA', displayName: 'CHARLES & NEAT', use: 'shoes' });
  const rows = trace(tenant);
  expect(rows.flatMap(x => x.print.suppliedSign.mock.calls.map(() => x.item))).toEqual(expected.map(x => x[0]));
  expect(rows.flatMap(x => x.print.poster.mock.calls)).toEqual([]);
  for (const [item, x, z] of expected) {
    const row = rows.find(r => r.item === item)!;
    const [id, , b, u, y, v, logoH] = row.print.suppliedSign.mock.calls[0];
    const box = b as Bay;
    expect(id).toBe(tenant.s.id);
    expect(box.x).toBeCloseTo(x, 8);
    expect(box.z).toBeCloseTo(z, 8);
    const pos = item === 13
      ? { u: -.8399, y: 7.685, v: -.175, w: .215, h: .312 }
      : { u: 0, y: 8.1777, v: .109, w: 1.218, h: 2.249 };
    expect(Number(u)).toBeCloseTo(pos.u, 8);
    expect(Number(y)).toBeCloseTo(pos.y, 8);
    expect(Number(v)).toBeCloseTo(pos.v - .002, 8);
    expect(Number(logoH) * 3).toBeCloseTo(pos.w * .88, 8);
    expect(row.face.mock.calls.some(([f, off, Y, V, w, h]) =>
      f === box && Math.abs(off - pos.u) < 1e-8 && Math.abs(Y - pos.y) < 1e-8 &&
      V === pos.v && Math.abs(w - pos.w) < 1e-8 && Math.abs(h - pos.h) < 1e-8)).toBe(true);
  }
});

it('keeps the same public name when supplied artwork is unavailable', () => {
  const rows = trace(tenant, false);
  expect(rows.flatMap(x => x.print.sign.mock.calls.filter(p => p[7] === 'CHARLES & NEAT').map(() => x.item)))
    .toEqual(expected.map(x => x[0]));
});

it('does not intercept the adjacent WEEKEND MAX MIRA campaign', () => {
  const rows = trace(floor.rooms.find(x => x.s.id === 'L2-40')!);
  expect(rows.flatMap(x => x.print.suppliedSign.mock.calls).some(x => x[0] === 'L2-39')).toBe(false);
  expect(rows.flatMap(x => x.print.poster.mock.calls).length).toBeGreaterThan(0);
});
