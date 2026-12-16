import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework, type Joinery } from './casework';
import { floorPlan } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it.each([
  [2, 'L1-09', 'MÂY', 'RIMORA', 'luggage', 980, [0,1,5], 1, 0],
  [3, 'L2-38', 'LỤC BẢO', 'LUSSH', 'cosmetics', 259, [1,2,5,6,7], 1, 2],
] as const)('uses only tenant-owned art and floor-specific products in %s', (level, id, name, displayName, use, variant, wallIds, cashCount, windows) => {
  const deck = LEVELS[level];
  const room = floorPlan(deck).rooms.find(({ s }) => s.id === id)!;
  const { s, items } = room;
  expect(s).toMatchObject({ name, displayName, use, variant });
  const print = { suppliedSign: vi.fn(), poster: vi.fn(), sign: vi.fn() };
  const a = new Atelier(), put = vi.fn<Joinery['put']>();
  const c = {
    a, y: deck.y, soffit: deck.soffit, s, st: interiorScheme(s), put, mill: { print } as unknown as Mill,
  };
  const changedWalls: number[] = [];
  let cashSigns = 0, windowSigns = 0;
  for (const item of items) {
    const before = print.suppliedSign.mock.calls.length;
    casework(c, room, item);
    const signs = print.suppliedSign.mock.calls.length - before;
    if (signs && item.kind === 'wall') changedWalls.push(item.number);
    if (item.kind === 'cash') cashSigns += signs;
    if (item.kind === 'plinth') windowSigns += signs;
  }
  expect(changedWalls).toEqual(wallIds);
  expect(cashSigns).toBe(cashCount);
  expect(windowSigns).toBe(windows);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.suppliedSign.mock.calls.every(([unit]) => unit === id)).toBe(true);
  const stockPrefix = id === 'L1-09' ? 'RIMORA alloy' : 'LUSSH bath goods';
  expect(put.mock.calls.length).toBeGreaterThan(12);
  expect(put.mock.calls.every(([tag]) => tag.startsWith(stockPrefix))).toBe(true);
  if (id === 'L2-38') {
    expect(new Set(put.mock.calls.map(([tag]) => tag.split('/')[1]))).toEqual(new Set(['0','1','2']));
  }
});

it.each([[2, 'L1-09'], [3, 'L2-38']] as const)('keeps newly stocked merchandise inside its existing fixture envelope at %s', (level, id) => {
  const deck = LEVELS[level], room = floorPlan(deck).rooms.find(({ s }) => s.id === id)!;
  const { s, items } = room;
  const material = new T.ShaderMaterial();
  const studio = { solid: material, clear: material, shadow: material };
  const boxes = new Map<string,T.Box3>();
  let stock = 0;
  try {
    for (const item of items) {
      // Move each fixture to a fresh local axis to measure a rotated side-wall
      // product against the same width/depth envelope as the rear wall.
      const b = axis(0, 0, 0, item.b.width);
      const c = {
        a: new Atelier(), y: 0, soffit: deck.soffit - deck.y, s, st: interiorScheme(s),
        mill: { print: { suppliedSign: vi.fn(), poster: vi.fn(), sign: vi.fn() } } as unknown as Mill,
        put(key, make, bay, u, y, v, sx = 1, sy = 1, sz = 1, angle = 0) {
          expect(key).toMatch(/^(RIMORA alloy|LUSSH bath goods)/);
          let box = boxes.get(key);
          if (!box) {
            const a = new Atelier(); make(a);
            const group = a.emit(new T.Group(), studio, 'sample');
            try {
              box = (group.children[0] as T.Mesh).geometry.boundingBox!.clone();
              boxes.set(key, box);
            } finally { discardBatch(group); }
          }
          expect(box.min.y, key).toBeCloseTo(0, 6);
          const matrix = new T.Matrix4().makeRotationY(yawOf(bay) + angle)
            .scale(new T.Vector3(sx, sy, sz)).setPosition(...locate(bay, u, y, v));
          const posed = box.clone().applyMatrix4(matrix);
          expect(Math.max(-posed.min.x, posed.max.x), key).toBeLessThan(item.b.width / 2);
          expect(Math.max(-posed.min.z, posed.max.z), key).toBeLessThan(item.depth / 2);
          if (item.kind === 'cabinet') expect(posed.max.y, key).toBeLessThan(y + .49);
          stock++;
        },
      } satisfies Joinery;
      casework(c, room, { ...item, b });
    }
    expect(stock).toBeGreaterThan(12);
  } finally { material.dispose(); }
});
