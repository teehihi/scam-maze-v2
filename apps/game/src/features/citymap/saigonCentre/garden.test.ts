import { Group, InstancedMesh, Mesh, ShaderMaterial, Vector3 } from 'three';
import { sampleLibrary } from './assemblies';
import { discardBatch, GALLERY_LAYER } from './atelier';
import { roots, terraceGarden } from './terraceGarden';
import { difference, intersection } from 'polygon-clipping';
import { describe, expect, it } from 'vitest';
import { floorPlan, furnishingAt } from './fit';
import { bed, gardenGate, gardenFixed, GARDEN_LEVEL as d, outdoorSeats, teaFloor } from './gardenPlan';
import { area, includes, point, type Point, type Ring } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS, ORIGIN_X, ORIGIN_Z, TERRACE, TOWERS } from './plan';

const feet = (x: number, z: number) => new Vector3(x + ORIGIN_X, d.y, z + ORIGIN_Z);
const plan = floorPlan(d);
describe('L4 planted terrace and weather line', () => {
  it('fits the open court outside the office, with every seat inside the floor plate', () => {
    expect(intersection([TERRACE], [TOWERS[0].base])).toEqual([]);
    expect(difference([bed], [TERRACE])).toEqual([]);
    expect(area(bed)).toBeCloseTo(197.95, 1);
    for (const { b, depth } of outdoorSeats) {
      const footprint: Ring = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, k]) => point(b, b.width * 0.5 * s, depth * 0.5 * k));
      expect(difference([footprint], [TERRACE])).toEqual([]);
      expect(intersection([footprint], [bed])).toEqual([]);
      expect(plan.blocked(b.x, b.z, 0.26)).toBe(true);
    }
    const p = feet(-67, 24);
    expect(includes(TERRACE, -67, 24)).toBe(true);
    expect(includes(TOWERS[0].base, -67, 24)).toBe(false);
    const m = createCentreMotion(furnishingAt);
    expect(m.hooks.checkpoint(p.x, p.y, p.z)).toBe(true);
    m.dispose();
  });
  it('retains the 6 cafe fixtures while opening the corner between TRÀ MỘC and the clothing hall', () => {
    const room = plan.rooms.find(({ s }) => s.id === 'L4-16')!;
    expect(room.items).toHaveLength(6);
    expect(room.walls.filter((w) => w.kind === 'window')).toHaveLength(3);
    for (const { b, depth } of room.items) {
      const f: Ring = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([s, k]) => point(b, b.width * 0.5 * s, depth * 0.5 * k));
      expect(difference([f], [teaFloor])).toEqual([]);
    }
    const m = createCentreMotion(furnishingAt);
    for (let z = 1.08; z <= 6.65; z += 0.05) {
      const x = -34.16 + 0.355 * (z - 5.21);
      expect(m.canStand(d, x, z, d.y, 0.554), 'z=' + z).toBe(true);
    }
    m.dispose();
  });
  it('keeps the bar, communal table and bookshop centre aisle traversable', () => {
    const communal = plan.rooms.find(({ s }) => s.id === 'L4-15')!;
    const tables = communal.items.filter((i) => i.kind === 'table');
    expect(tables).toHaveLength(1);
    expect(communal.items.filter((i) => i.kind === 'booth')).toHaveLength(2);
    expect(communal.items.some((i) => i.kind === 'kitchen' || i.kind === 'counter')).toBe(false);
    expect(tables[0].b.width).toBeCloseTo(6.84, 2);
    const m = createCentreMotion(furnishingAt);
    expect(m.canStand(d, tables[0].b.x, tables[0].b.z, d.y)).toBe(false);
    for (let z = -9.66; z <= -0.96; z += 0.1) expect(m.canStand(d, -41.22, z, d.y, 0.42)).toBe(true);
    for (let z = 0.49; z <= 5.43; z += 0.1) expect(m.canStand(d, -39.44, z, d.y, 0.44)).toBe(true);
    for (let x = -47.82; x >= -68.1; x -= 0.1) expect(m.canStand(d, x, 3.41, d.y, 0.51)).toBe(true);
    m.dispose();
  });
  it('blocks both fixed sidelights and the actual slider when closed, including across a long frame', () => {
    const m = createCentreMotion(furnishingAt);
    const { x, z } = gardenGate;
    const start = feet(x, z - 1.5);
    const end = feet(x, z + 1.65);
    expect(m.garden.amount).toBe(0);
    const stopped = m.hooks.resolve(end.x, end.z, start);
    expect(stopped!.z).toBeLessThan(ORIGIN_Z + z - 0.32);
    for (let j = 0; j < 9; j++) m.hooks.step(0.1, start);
    expect(m.garden.amount).toBe(1);
    const step = m.hooks.resolve(end.x, end.z, start);
    expect(step!.z).toBeCloseTo(end.z, 4);
    expect(m.hooks.checkpoint(start.x, d.y, start.z)).toBe(true);
    expect(m.hooks.checkpoint(end.x, d.y, end.z)).toBe(true);
    expect(m.hooks.checkpoint(start.x, d.y, ORIGIN_Z + z)).toBe(false);
    for (const k of [-1, 1]) expect(m.canStand(d, x + k * 1.54, z, d.y)).toBe(false);
    for (const b of gardenFixed) expect(m.canStand(d, b.x, b.z, d.y)).toBe(false);
    for (let j = 0; j < 12; j++) m.hooks.step(0.1, feet(-58, 14.52));
    expect(m.garden.amount).toBe(0);
    for (let j = 0; j < 12; j++) m.hooks.step(0.1, end);
    expect(m.garden.amount).toBe(1);
    expect(m.hooks.resolve(start.x, start.z, end)!.z).toBeCloseTo(start.z, 4);
    const adjacent = feet(x, z);
    adjacent.y = LEVELS[4].y;
    for (let j = 0; j < 12; j++) m.hooks.step(0.1, adjacent);
    expect(m.garden.amount).toBe(0);
    m.dispose();
  });
  it('keeps all planting in the bed, releases the kits and bounds the leaf cost', () => {
    const library = sampleLibrary();
    const solid = new ShaderMaterial(),
      clear = new ShaderMaterial(),
      shadow = new ShaderMaterial();
    const root = new Group(),
      place = new Vector3();
    try {
      terraceGarden(root, { solid, clear, shadow }, library);
      const misses: Point[] = [];
      let clusters = 0,
        triangles = 0,
        draws = 0,
        stored = 0;
      root.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        expect(obj.layers.isEnabled(GALLERY_LAYER) && obj.layers.isEnabled(0)).toBe(true);
        const g = obj.geometry,
          n = g.index.count / 3;
        expect(Number.isFinite(g.boundingSphere.radius)).toBe(true);
        expect(Object.keys(g.attributes).every((k) => g.attributes[k].count === g.attributes.position.count)).toBe(
          true,
        );
        stored += n;
        draws++;
        triangles += n * (obj instanceof InstancedMesh ? obj.count : 1);
        if (!(obj instanceof InstancedMesh)) return;
        for (let i = 0; i < obj.count; i++) {
          place.fromArray(obj.instanceMatrix.array, 16 * i + 12);
          if (!includes(bed, place.x, place.z)) misses.push([place.x, place.z]);
          clusters++;
        }
      });
      console.info('L4 garden detail', { draws, stored, triangles, clusters });
      expect(misses).toEqual([]);
      expect(roots.every(([x, z]) => includes(bed, x, z))).toBe(true);
      expect(library.size).toBe(5);
      expect(draws).toBeLessThanOrEqual(7);
      expect(stored).toBeLessThan(18000);
      expect(clusters).toBeGreaterThan(560);
      expect(triangles).toBeLessThan(96000);
    } finally {
      discardBatch(root);
      solid.dispose();
      clear.dispose();
      shadow.dispose();
    }
    expect(library.size).toBe(0);
  });
  it('connects the lift, west gallery, open doorway, bookshop and court at capsule scale', () => {
    const m = createCentreMotion(furnishingAt);
    const visits: Point[] = [
      [-26.65, 11.85],
      [-26.65, 7.25],
      [-33.36, 7.34],
      [-35.82, 0.55],
      [-47.82, 0.51],
      [-47.82, 3.41],
      [-52.84, 3.41],
      [-47.82, 3.41],
      [-47.82, 14.54],
      [-53.22, 14.41],
      [-57.63, 14.63],
      [-64.1, 14.49],
      [-72.61, 16.2],
      [-73.27, 23.17],
      [-77.1, 27.14],
    ];
    const path = [...visits, ...visits.slice(0, -1).reverse()];
    const errors: string[] = [];
    for (let j = 1; j < path.length; j++) {
      const [x0, z0] = path[j - 1],
        [x1, z1] = path[j];
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.082);
      for (let k = 0; k <= n; k++) {
        const x = x0 + ((x1 - x0) * k) / n,
          z = z0 + ((z1 - z0) * k) / n,
          p = feet(x, z);
        m.hooks.step(0.019, p);
        if (!m.canStand(d, x, z, d.y, 0.28)) {
          errors.push('blocked near ' + x.toFixed(3) + ',' + z.toFixed(3));
          break;
        }
      }
    }
    expect(errors).toEqual([]);
    m.dispose();
  });
});
