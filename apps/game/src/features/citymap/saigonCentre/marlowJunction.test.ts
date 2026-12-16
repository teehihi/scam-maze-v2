import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { casework, proxyCase, type Joinery } from './casework';
import { floorPlan, furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { marlowBag, marlowScreenMarks, marlowUnit } from './marlowJunction';

const d = LEVELS.find(level => level.label === 'L2')!;
const rooms = floorPlan(d).rooms;
const r = rooms.find(x => x.s.id === marlowUnit)!;
const screen = r.items.find(x => x.kind === 'screen')!;
const mockPrint = (available = true) => ({
  hasSuppliedSign: (id: string) => available && id === marlowUnit,
  suppliedSign: vi.fn((...p: unknown[]) => p[0] === marlowUnit && available),
  sign: vi.fn((..._p: unknown[]) => {}),
  poster: vi.fn(),
  portrait: vi.fn(),
});

it('preserves original GÓC layout, eight cabinets, one existing divider, no suspended fascia', () => {
  expect(r.s).toMatchObject({ name: 'GÓC', displayName: 'MARLOW JUNCTION', use: 'bags', form: 'island', variant: 585 });
  expect(r.s.width).toBeCloseTo(14.12, 6);
  expect(r.s.depth).toBeCloseTo(4.13, 6);
  expect(r.s.entry).toBeCloseTo(14.12, 6);
  expect(r.walls).toEqual(furnish({ ...r.s, displayName: r.s.name }).walls);
  expect(r.items).toEqual(furnish({ ...r.s, displayName: r.s.name }).items);
  expect(r.items.filter(x => x.kind === 'cabinet')).toHaveLength(8);
  expect(screen.b.width).toEqual(3.8);
  expect(screen.depth).toEqual(.18);
  const print = mockPrint(), mill = { print } as unknown as Mill;
  for (const close of [false, true]) storeFront(new Atelier(), d, r, mill, close);
  expect(print.suppliedSign).not.toHaveBeenCalled();
});

it('places only the own physical mark on both divider faces, and makes a consistent printable fallback', () => {
  for (const available of [true, false]) {
    const print = mockPrint(available), mill = { print } as unknown as Mill, a = new Atelier();
    const ctx = { a, y: d.y, soffit: d.soffit, s: r.s, st: interiorScheme(r.s), mill, put: vi.fn<Joinery['put']>() };
    casework(ctx, r, screen);
    proxyCase(a, screen, d.y, ctx.st, r);
    marlowScreenMarks(a, screen, d.y, mill.print);
    expect(print.suppliedSign).toHaveBeenCalledTimes(4);
    for (const [, , face, , y, v, h, inside] of print.suppliedSign.mock.calls) {
      expect(face).toBe(screen.b);
      expect(y).toEqual(d.y + 1.57);
      expect(Math.abs(Number(v))).toBeCloseTo(.097, 6);
      expect(h).toEqual(.59);
      expect(inside).toEqual(Number(v) > 0);
    }
    expect(print.poster).not.toHaveBeenCalled();
    expect(print.portrait).not.toHaveBeenCalled();
    expect(print.sign.mock.calls.filter(p => p[7] === 'MARLOW JUNCTION')).toHaveLength(available ? 0 : 4);
  }
});

it('fills only the tenant’s existing bag shelves with eight distinct selectable meshes', () => {
  const print = mockPrint(), mill = { print } as unknown as Mill, a = new Atelier(), put = vi.fn<Joinery['put']>();
  const ctx = (room: typeof r) => ({ a, s: room.s, st: interiorScheme(room.s), mill, put, y: d.y, soffit: d.soffit });
  for (const item of r.items) casework(ctx(r), r, item);
  expect(put).toHaveBeenCalledTimes(240);
  expect(put.mock.calls.every(p => p[0].startsWith('L2 MARLOW fitted handbag '))).toBe(true);
  expect(new Set(put.mock.calls.map(p => p[0])).size).toBe(8);
  put.mockClear();
  const peer = rooms.find(x => x.s.id === 'L2-47')!;
  const stock = peer.items.find(x => x.kind === 'cabinet')!;
  casework(ctx(peer), peer, stock);
  expect(put.mock.calls.some(x => x[0].includes('MARLOW'))).toBe(false);
});

it('standing bags fit the original cabinet shelf height and depth', () => {
  const mat = new T.ShaderMaterial(), studio = { solid: mat, clear: mat, shadow: mat };
  try {
    for (let j = 0; j < 8; j++) {
      const a = new Atelier();
      marlowBag(a, j);
      const g = a.emit(new T.Group(), studio, 'MARLOW isolated bag bounds');
      try {
        const box = new T.Box3().setFromObject(g), size = box.getSize(new T.Vector3());
        expect(box.min.y).toBeCloseTo(0, 6);
        expect(size.x * 1.24).toBeLessThan(.47);
        expect(size.y * 1.04).toBeLessThan(.302);
        expect(size.z).toBeLessThan(.183);
      } finally { discardBatch(g); }
    }
  } finally { mat.dispose(); }
});
