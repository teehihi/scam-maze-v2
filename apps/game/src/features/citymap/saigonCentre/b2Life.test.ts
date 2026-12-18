import { expect, it } from 'vitest';
import * as T from 'three';
import { diningPlaces, galleryLife, diningWalls, screened } from './b2Life';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { LEVELS } from './plan';
import { createCentreMotion } from './motion';

const d = LEVELS[0],
  places = diningPlaces(d);
it('fits the waiting line, server and both directions of the lift aisle walk', () => {
  const motion = createCentreMotion(furnishingAt);
  try {
    expect(LEVELS.slice(1).flatMap(diningPlaces)).toEqual([]);
    expect(new Set(places.map((p) => p.asset)).size).toBe(11);
    for (const p of places) {
      if (p.role === 'seat') continue;
      const end = p.role === 'walk' ? -4.5 : p.z;
      for (let z = p.z; z >= end - 0.00001; z -= 0.05)
        expect(motion.canStand(d, p.x, z, d.y, 0.255, true), p.asset + ' ' + z).toBe(true);
    }
  } finally {
    motion.dispose();
  }
});
it('uses existing seats within the LA MIE and LOWLANDS solids with patrons facing the table', () => {
  const tables = floorPlan(d)
    .rooms.filter((r) => ['B2-29', 'B2-30'].includes(r.s.id))
    .flatMap((r) => r.items)
    .filter((i) => i.kind === 'table');
  const seated = places.filter((p) => p.role === 'seat');
  expect(seated).toHaveLength(5);
  for (const p of seated) {
    const t = tables.find((t) => insideBlock(t, p.x, p.z))!;
    const dx = t.b.x - p.x,
      dz = t.b.z - p.z;
    expect(Math.abs(dx * t.b.dx + dz * t.b.dz)).toBeCloseTo(t.b.dx === 0 ? 0 : 0.3495);
    expect(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)).toBeCloseTo(0.765);
  }
});
it('reserves live personal space without invalidating a saved arrival or leaving ghosts', () => {
  const q = places.find((p) => p.role === 'queue')!;
  let active = true;
  const m = createCentreMotion(
    furnishingAt,
    () => true,
    (_, x, z, r) => active && Math.hypot(x - q.x, z - q.z) < r + 0.235,
  );
  try {
    expect(m.canStand(d, q.x, q.z, d.y)).toBe(false);
    expect(m.canStand(d, q.x, q.z, d.y, 0.26, true)).toBe(true);
    active = false;
    expect(m.canStand(d, q.x, q.z, d.y)).toBe(true);
  } finally {
    m.dispose();
  }
  const parent = new T.Group(),
    life = galleryLife(parent, d);
  life.update(0.05, q.x, q.z, false, true);
  expect(life.blocked(q.x, q.z, 0.26)).toBe(false);
  life.dispose();
  expect(parent.children).toHaveLength(0);
});

it('screens diners behind solid returns while preserving the shop window and edge views', () => {
  const walls = diningWalls(d);
  const guest = places.find((p) => p.asset === 'npc-alice')!;
  expect(screened(walls, -26.85, 11.85, guest.x, guest.z)).toBe(true);
  expect(screened(walls, -13.338, 4.727, guest.x, guest.z)).toBe(false);
  expect(screened(walls, -11, -0.52, guest.x, guest.z)).toBe(false);
  const vendor = places.find((p) => p.role === 'service')!;
  expect(screened(walls, -16.9, -0.58, vendor.x, vendor.z)).toBe(false);
  const wall = [{ x: 0, z: 0, width: 2, dx: 1, dz: 0 }];
  expect(screened(wall, 0, -1, 1.85, 1)).toBe(false);
  expect(screened(wall, 0, 1, 0, -1)).toBe(true);
});
