import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, discardBatch, Finish } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { galleryDisplay } from './galleryDisplay';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';
import { sunwinkTray, sunwinkUnit } from './sunwinkStudio';

const deck = LEVELS.find(d => d.label === 'L3')!;
const rooms = floorPlan(deck).rooms;
const bay = rooms.find(r => r.s.id === sunwinkUnit)!;
const fakePrint = (loaded = true) => ({
  hasSuppliedSign: (id: string) => loaded && id === sunwinkUnit,
  suppliedSign: vi.fn((...p: unknown[]) => loaded && p[0] === sunwinkUnit),
  sign: vi.fn((..._p: unknown[]) => {}),
  poster: vi.fn(),
});

it('keeps the exact TRÒN bounds, walls, case furniture and stable seed', () => {
  expect(bay.s).toMatchObject({ name: 'TRÒN', displayName: 'SUNWINK STUDIO', form: 'shop', use: 'optics', variant: 120 });
  expect(bay.s.width).toBeCloseTo(11.43, 6);
  expect(bay.s.depth).toBeCloseTo(9.59, 6);
  expect(bay.items).toEqual(furnish({ ...bay.s, displayName: bay.s.name }).items);
  expect(bay.walls).toEqual(furnish({ ...bay.s, displayName: bay.s.name }).walls);
  expect(bay.items.some(i => i.kind === 'plinth')).toBe(true);
  expect(bay.items.some(i => i.kind === 'sales')).toBe(true);
  expect(bay.items.some(i => i.kind === 'cash')).toBe(true);
});

it('renders its exact approved image on both concourse detail states and modeled sunglasses and signs in existing stock slots', () => {
  const s = bay.s, a = new Atelier(), print = fakePrint(), mill = { print } as unknown as Mill;
  for (const close of [false, true]) {
    print.suppliedSign.mockClear();
    storeFront(a, deck, bay, mill, close);
    expect(print.suppliedSign.mock.calls.some(x => x[0] === s.id && Number(x[6]) > 0.55)).toBe(true);
  }
  print.suppliedSign.mockClear();
  const put = vi.fn<Joinery['put']>();
  const context = { a, s, st: interiorScheme(s), mill, put, y: deck.y, soffit: deck.soffit };
  for (const i of bay.items) {
    const count = print.suppliedSign.mock.calls.length;
    if (!galleryDisplay(context, i)) familyCase(context, bay, i);
    if (i.kind === 'plinth') expect(print.suppliedSign.mock.calls.length - count).toBe(1);
  }
  expect(print.suppliedSign.mock.calls.length).toBeGreaterThan(0);
  expect(print.suppliedSign.mock.calls.every(x => x[0] === s.id)).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign.mock.calls.some(x => x.includes('TRÒN'))).toBe(false);
  expect(put.mock.calls.some(x => x[0].startsWith('goods optics') || x[0].startsWith('MẮT'))).toBe(false);
  const trays = put.mock.calls.filter(x => x[0].startsWith('L3 SUNWINK tinted frame tray '));
  expect(trays.length).toBeGreaterThan(40);
  expect(new Set(trays.map(x => x[0])).size).toBe(4);
});

it('uses correct fallback public identity and never repaints the existing J!NX, MUJOLT or adjacent toys', () => {
  const print = fakePrint(false), mill = { print } as unknown as Mill, a = new Atelier(), put = vi.fn<Joinery['put']>();
  const ctx = (s: typeof bay.s) => ({ a, s, st: interiorScheme(s), mill, put, y: deck.y, soffit: deck.soffit });
  storeFront(a, deck, bay, mill, false);
  for (const i of bay.items) if (!galleryDisplay(ctx(bay.s), i)) familyCase(ctx(bay.s), bay, i);
  expect(print.sign.mock.calls.some(x => x.includes('SUNWINK STUDIO'))).toBe(true);
  expect(print.sign.mock.calls.some(x => x.includes('TRÒN'))).toBe(false);
  print.suppliedSign.mockClear();
  put.mockClear();
  for (const id of ['L3-02', 'L3-11', 'L3-12', 'L3-31']) {
    const peer = rooms.find(r => r.s.id === id)!;
    for (const item of peer.items) if (!galleryDisplay(ctx(peer.s), item)) familyCase(ctx(peer.s), peer, item);
    expect(peer.s.displayName).not.toBe('SUNWINK STUDIO');
  }
  expect(print.suppliedSign.mock.calls.some(x => x[0] === sunwinkUnit)).toBe(false);
  expect(put.mock.calls.some(x => x[0].includes('SUNWINK'))).toBe(false);
});

it('all four frame mixes stay within a 0.96 × 0.22 m stock tray without taking display-glass material', () => {
  for (let j = 0; j < 4; j++) {
    const a = new Atelier();
    sunwinkTray(a, j);
    const mat = new T.ShaderMaterial();
    const g = a.emit(new T.Group(), { solid: mat, clear: mat, shadow: mat }, 'SUNWINK case fit');
    try {
      const bounds = new T.Box3().setFromObject(g);
      const size = bounds.getSize(new T.Vector3());
      expect(size.x).toBeLessThan(.96);
      expect(size.y).toBeGreaterThan(.075);
      expect(size.y).toBeLessThan(.112);
      expect(size.z).toBeLessThan(.22);
      expect(bounds.min.y).toBeCloseTo(0, 5);
      expect(interiorScheme(bay.s).glazing).toMatchObject({ finish: Finish.glass });
    } finally {
      discardBatch(g);
      mat.dispose();
    }
  }
});
