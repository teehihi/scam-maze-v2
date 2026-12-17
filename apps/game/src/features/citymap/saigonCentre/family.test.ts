import * as T from 'three';
import { describe, expect, it } from 'vitest';
import { Atelier, discardBatch } from './atelier';
import { familySet, type FamilySet } from './familyGoods';
import { recliner } from './familyFloor';
import { trackLook } from './familySport';
import { racingShoe, warmUp } from './trackStore';
import { floorPlan, furnishingAt } from './fit';
import { usesHallLightField, hallLightField } from './hallLighting';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';

const d = LEVELS[4];
const sets: FamilySet[] = ['cookware', 'stoneware', 'towels', 'train', 'plush', 'cartons'];

function geometry(build: (a: Atelier) => void) {
  const a = new Atelier();
  build(a);
  const m = new T.ShaderMaterial();
  const triangles = a.triangles;
  const group = a.emit(new T.Group(), { solid: m, clear: m, shadow: m }, 'L3 sample');
  const box = new T.Box3().setFromObject(group, true);
  discardBatch(group);
  m.dispose();
  return { box, triangles };
}

describe('L3 sport and family shop fittings', () => {
  it('seats low and high collars on a blade and separates the two training drops', () => {
    const heights = new Set<number>();
    for (let id = 0; id < 8; id++) {
      const { box, triangles } = geometry((a) => racingShoe(a, id));
      expect(box.min.y).toBeCloseTo(0, 4);
      const q = box.applyMatrix4(new T.Matrix4().makeRotationY(0.206));
      expect(q.min.x).toBeGreaterThan(-0.162);
      expect(q.max.x).toBeLessThan(0.162);
      expect(q.max.y).toBeLessThan(0.24);
      expect(triangles).toBeLessThan(460);
      heights.add(q.max.y);
    }
    expect(heights.size).toBeGreaterThanOrEqual(3);
    for (let n = 0; n < 6; n++) {
      const { box } = geometry((a) => warmUp(a, n));
      expect(box.min.y + 1.262).toBeGreaterThan(0.28);
      expect(box.max.y).toBeGreaterThan(0.015);
      expect(box.max.z - box.min.z).toBeLessThan(0.106);
      expect(box.max.x - box.min.x).toBeLessThan(0.692);
    }
  });
  it('keeps stock on the shelf, clear of the next shelf and the rear divider', () => {
    for (const key of sets)
      for (const n of [0, 1]) {
        const { box, triangles } = geometry((a) => familySet(a, key, n));
        const size = box.getSize(new T.Vector3());
        expect(box.min.y, key).toBeCloseTo(0, 4);
        expect(Math.max(Math.abs(box.min.x), Math.abs(box.max.x)), key).toBeLessThan(0.478);
        expect(size.z * 1.04, key).toBeLessThan(0.376);
        expect(size.y * 1.04, key).toBeLessThan(0.402);
        expect(triangles, key).toBeGreaterThan(100);
        expect(triangles, key).toBeLessThan(1800);
      }
  });

  it('fits the dressed dummies and recliners on the existing bases after turning', () => {
    const placed = (build: (a: Atelier) => void, yaw: number) => {
      const { box } = geometry(build);
      expect(box.min.y).toBeCloseTo(0, 4);
      for (const k of [-1, 1]) {
        const q = box.clone().applyMatrix4(new T.Matrix4().makeRotationY(yaw * k));
        expect(q.min.z).toBeGreaterThan(-0.366);
        expect(q.max.z).toBeLessThan(0.366);
        expect(q.min.x).toBeGreaterThan(-0.434);
        expect(q.max.x).toBeLessThan(0.434);
      }
      return box;
    };
    for (let n = 0; n < 4; n++) {
      const box = placed((a) => trackLook(a, n), 0.139);
      expect(box.max.y).toBeGreaterThan(1.7);
      expect(box.max.y).toBeLessThan(1.82);
    }
    const room = floorPlan(d).rooms.find((r) => r.s.id === 'L3-22')!;
    for (const i of room.items) {
      const { box } = geometry((a) => recliner(a, i.number));
      expect(box.min.y).toBeCloseTo(0, 4);
      const q = box.applyMatrix4(new T.Matrix4().makeRotationY(0.113));
      expect(Math.max(Math.abs(q.min.z), Math.abs(q.max.z))).toBeLessThan(i.depth * 0.5);
      expect(Math.max(Math.abs(q.min.x), Math.abs(q.max.x))).toBeLessThan(i.b.width * 0.25 - 0.25);
      expect(furnishingAt(d, i.b.x, i.b.z, 0.26)).toBe(true);
    }
  });

  it('supports the three headless looks without crossing the podium or overlapping the wall', () => {
    const room = floorPlan(d).rooms.find((r) => r.s.id === 'L3-28')!;
    const i = room.items.find((i) => i.number === 13)!;
    expect(i.kind).toBe('rail');
    const counts = new Set<number>();
    for (let j = 0; j < 3; ++j) {
      const { box, triangles } = geometry((a) => trackLook(a, j, true));
      expect(box.min.y).toBeCloseTo(0, 5);
      expect(box.max.y).toBeCloseTo(1.572, 3);
      const size = [1.04, 1.046, 1.021][j];
      const q = box.applyMatrix4(
        new T.Matrix4().makeRotationY((j - 1) * 0.24).scale(new T.Vector3().setScalar(size)),
      );
      q.translate(new T.Vector3(0.812 * (j - 1), 0, j === 1 ? 0.133 : -0.122));
      expect(Math.max(Math.abs(q.min.z), Math.abs(q.max.z))).toBeLessThan(i.depth * 0.5);
      expect(Math.max(Math.abs(q.min.x), Math.abs(q.max.x))).toBeLessThan(i.b.width * 0.5);
      counts.add(triangles);
    }
    expect(counts.size).toBe(3);
  });

  it('leaves a continuous walking lane past the glass and through the four entries', () => {
    const m = createCentreMotion(furnishingAt);
    const walk = [
      [-40.35, 5.73],
      [-44.28, 5.73],
      [-44.29, 0.34],
      [-44.3, -3.44],
      [-44.32, 5.7],
      [-32.37, 5.71],
      [-32.37, -8.46],
      [-32.23, -26.92],
      [-31.67, -32.9],
      [-30.28, -32.9],
      [-30.3, -36.66],
      [-30.28, -32.9],
      [-23.31, -32.91],
      [-18.49, -32.91],
      [-5.17, -32.96],
      [-5.17, -36.18],
      [-5.17, -33],
      [5.28, -33],
      [4.96, -31.06],
      [10.85, -31.03],
    ];
    try {
      for (let i = 1; i < walk.length; i++) {
        const [x, z] = walk[i - 1],
          [u, v] = walk[i];
        const n = Math.ceil(Math.hypot(u - x, v - z) / 0.085);
        for (let j = 0; j <= n; j++) {
          const px = x + ((u - x) * j) / n,
            pz = z + ((v - z) * j) / n;
          if (!m.canStand(d, px, pz, d.y, 0.45, true)) throw Error('L3 obstruction at ' + [px, pz]);
        }
      }
      for (const id of ['L3-28', 'L3-07', 'L3-09', 'L3-11']) {
        const { s, items } = floorPlan(d).rooms.find((r) => r.s.id === id)!;
        expect(m.canStand(d, s.front.x, s.front.z, d.y)).toBe(true);
        for (const { b } of items) expect(m.canStand(d, b.x, b.z, d.y), id).toBe(false);
      }
    } finally {
      m.dispose();
    }
  });

  it('keeps separate shelf contact and open aisle lighting on the family floor', () => {
    expect(usesHallLightField(d)).toBe(true);
    const map = hallLightField(d);
    const pixels = map.image.data;
    if (!(pixels instanceof Uint8Array)) throw Error('Expected an RGBA8 light field');
    const contact = (x: number, z: number) =>
      pixels[(Math.floor((z + 48) * 4) * map.image.width + Math.floor((x + 96) * 4)) * 4];
    expect(contact(-33.095, -37.612)).toBeGreaterThan(contact(-30.3, -37.612));
    expect(contact(-4.725, -9.95)).toBeGreaterThan(contact(-4.725, -7.41));
    map.dispose();
  });
});
