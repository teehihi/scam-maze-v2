import { describe, expect, it, vi } from 'vitest';
import * as T from 'three';
import { sampleLibrary } from './assemblies';
import { Atelier, axis, discardBatch } from './atelier';
import { meal } from './diningKitchen';
import { cardId } from './diningPrint';
import { slingSeat } from './diningRoom';
import { floorPlan, furnishingAt } from './fit';
import { point, type Bay } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { makeStudio } from './studio';
import { waveUnit } from './sushiPlan';

const d = LEVELS[6],
  rooms = floorPlan(d).rooms;

describe('L5 restaurants and open counters', () => {
  it('preserves customer and staff paths independently of which room is visible', () => {
    const m = createCentreMotion(furnishingAt);
    function walk(b: Bay, u: number, v: number, p: number, q: number, r = 0.405) {
      const n = Math.ceil(Math.hypot(p - u, q - v) / 0.05);
      for (let i = 0; i <= n; i++) {
        const [x, z] = point(b, u + ((p - u) * i) / n, v + ((q - v) * i) / n);
        if (!m.canStand(d, x, z, d.y, r, true)) throw Error('Blocked L5 aisle at ' + [x, z]);
      }
    }
    try {
      const passes = new Set<string>(),
        stands = [] as string[];
      for (const { s, items } of rooms) {
        const bar = items.find((i) => i.kind === 'counter');
        if (!bar) continue;
        const b = s.front;
        for (const i of items) {
          if (['counter', 'kitchen', 'table', 'booth', 'host'].includes(i.kind))
            expect(m.canStand(d, i.b.x, i.b.z, d.y), s.name + ' ' + i.kind).toBe(false);
        }
        if (s.form === 'island') {
          stands.push(s.name);
          const z = s.id === 'L5-19' ? 1.807 : s.id === 'L5-16' ? 1.729 : s.id === 'L5-18' ? 2 : 1.941;
          walk(b, -s.width / 2 + 0.144, z, s.width / 2 - 0.144, z, 0.369);
          walk(b, -s.width / 2 + 0.362, -0.571, s.width / 2 - 0.362, -0.571, 0.37);
        } else if (s.id === waveUnit) {
          walk(b, -7.967, 12.767, 7.967, 12.767, 0.369);
          walk(b, 0, -1.22, 0, 9.13);
        } else if (s.form === 'food') {
          walk(b, -5.9, 2.112, 5.9, 2.112);
        } else {
          passes.add(s.use);
          const staff = s.depth - 1.72,
            guest = s.depth - 3.89,
            end = bar.b.width / 2 + 0.799;
          walk(b, 0, -1.178, 0, guest);
          walk(b, -end, staff, end, staff);
          walk(b, -end, guest, end, guest);
          for (const k of [-1, 1]) walk(b, k * end, staff, k * end, guest);
        }
      }
      expect(stands).toEqual(['NHÂN SÂM', 'MÂY HỒNG', 'MÁT LẠNH', 'MỘT']);
      expect(passes).toEqual(new Set(['sushi', 'cafe', 'grill', 'dining', 'noodles']));
    } finally {
      m.dispose();
    }
  });
  it('fits the order trays under the glass and seats the chair feet on the floor', () => {
    const lib = sampleLibrary(),
      mat = new T.ShaderMaterial(),
      studio = { solid: mat, clear: mat, shadow: mat };
    try {
      const chair = new Atelier();
      slingSeat(chair, 1);
      const model = chair.emit(new T.Group(), studio, 'chair');
      const box = new T.Box3().setFromObject(model, true);
      expect(box.min.y).toBeCloseTo(0, 3);
      expect(box.max.z + 0.708).toBeLessThan(1.01);
      discardBatch(model);
      for (const use of ['noodles', 'dining', 'grill', 'sushi']) {
        const s = rooms.find((r) => r.s.use === use)!.s;
        for (let order = 0; order < 3; order++) {
          const batch = lib.batch(studio),
            g = new T.Group();
          meal({ s, put: batch.put }, axis(0, 0), 0, 0, 0, 0.079, order);
          batch.emit(g);
          g.updateMatrixWorld(true);
          const bounds = new T.Box3().setFromObject(g);
          expect(bounds.min.y, use).toBeCloseTo(0, 3);
          expect(bounds.max.y).toBeLessThan(0.566);
          expect(Math.max(-bounds.min.x, bounds.max.x)).toBeLessThan(0.244);
          expect(Math.max(-bounds.min.z, bounds.max.z)).toBeLessThan(0.252);
          discardBatch(g);
        }
      }
      expect(lib.size).toBe(0);
    } finally {
      mat.dispose();
    }
  });
  it('uses eight original menus on a floor-local sheet that retires separately from L4', () => {
    const cards = rooms.filter(({ s }) => s.form !== 'service').map(({ s }) => cardId(s.use));
    expect(new Set(cards).size).toBe(8);
    const ctx = new Proxy(
      {
        createLinearGradient: () => ({ addColorStop: () => {} }),
        measureText: (s: string) => ({ width: s.length * 14 }),
      },
      { get: (t, key) => Reflect.get(t, key) ?? (() => {}) },
    );
    const stub = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation((() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext);
    const mill = makeStudio();
    try {
      const books = mill.floor(LEVELS[5]).solid.uniforms.uInsert;
      const menus = mill.floor(d).solid.uniforms.uInsert;
      expect(menus.value).toBeNull();
      const release = mill.dining.acquire();
      expect(menus.value.image.width).toBe(1024);
      expect(books.value).toBeNull();
      const leave = mill.folio.acquire();
      release();
      expect(menus.value).toBeNull();
      expect(books.value).not.toBeNull();
      leave();
    } finally {
      mill.dispose();
      stub.mockRestore();
    }
  });
});
