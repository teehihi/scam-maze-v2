import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Atelier, discardBatch } from './atelier';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { point, project } from './geometry';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { waveUnit, windowDepth, windowPath, barCurve, podRadius, sideCurve } from './sushiPlan';
import { alcove, archChair } from './sushiSeats';
import { sashimi } from './sushiService';

const d = LEVELS[6];
const room = floorPlan(d).rooms.find((r) => r.s.id === waveUnit)!;
const b = room.s.front;

function measure(build: (a: Atelier) => void) {
  const a = new Atelier(),
    m = new T.ShaderMaterial();
  build(a);
  const tris = a.triangles;
  const g = a.emit(new T.Group(), { solid: m, clear: m, shadow: m }, 'L5 check');
  const box = new T.Box3().setFromObject(g, true);
  discardBatch(g);
  m.dispose();
  return { box, tris };
}

describe('L5 wave restaurant', () => {
  it('uses the same curve for the ribbed panels and the doorway before streaming', () => {
    expect(room.s.name).toBe('TSUKI');
    expect(room.s.entry).toBe(2.52);
    const windows = room.walls.filter((w) => w.kind === 'window');
    expect(windows).toHaveLength((windowPath(room.s, 1).length - 1) * 2);
    for (const w of windows) {
      const [u, v] = project(b, w.b.x, w.b.z);
      expect(Math.abs(v - windowDepth(u))).toBeLessThan(0.006);
      expect(furnishingAt(d, w.b.x, w.b.z, 0.05)).toBe(true);
    }
    for (const i of room.items.filter((i) => i.kind === 'cabinet' || i.kind === 'seat')) {
      for (let n = 0; n <= 25; n++) {
        const [x, z] = point(i.b, i.b.width * (n / 25 - 0.5), i.depth / 2);
        const [u, v] = project(b, x, z);
        expect(v + 0.037).toBeLessThan(windowDepth(u));
      }
    }
  });
  it('preserves central, cross and banquette aisles from the atrium landing to the service bar', () => {
    const motion = createCentreMotion(furnishingAt);
    const segment = (x: number, z: number, u: number, v: number) => {
      const n = Math.ceil(Math.hypot(u - x, v - z) / 0.055);
      for (let j = 0; j <= n; j++) {
        const [px, pz] = point(b, x + ((u - x) * j) / n, z + ((v - z) * j) / n);
        if (!motion.canStand(d, px, pz, d.y, 0.38, true)) throw Error('L5 obstruction ' + [px, pz]);
      }
    };
    try {
      segment(0, -1.298, 0, 9.042);
      for (const k of [-1, 1]) {
        segment(0, 9.042, k * 8.16, 9.042);
        segment(k * 8.16, 9.042, k * 8.16, 1.673);
      }
      expect(room.items.filter((i) => i.round)).toHaveLength(8);
      for (const i of room.items) {
        expect(motion.canStand(d, i.b.x, i.b.z, d.y), i.kind).toBe(false);
        if (!i.round) continue;
        expect(insideBlock(i, ...point(i.b, 1.4, 1.4))).toBe(false);
        for (let j = 0; j < 64; j++) {
          const t = (j * Math.PI) / 32;
          expect(insideBlock(i, ...point(i.b, podRadius * Math.cos(t), podRadius * Math.sin(t)))).toBe(true);
        }
      }
    } finally {
      motion.dispose();
    }
  });
  it('bounds the upholstery, tasting display and curved fittings inside their mapped groups', () => {
    const chair = measure((a) => archChair(a, 1)).box;
    expect(chair.max.y).toBeGreaterThan(0.814);
    expect(Math.abs(chair.min.y)).toBeLessThan(0.0015);
    expect(Math.max(-chair.min.z, chair.max.z)).toBeLessThan(0.283);
    for (let j = 0; j < 3; j++) {
      const { box } = measure((a) => sashimi(a, j));
      expect(box.min.y).toBeCloseTo(0, 4);
      expect(box.getSize(new T.Vector3()).x).toBeLessThan(0.433);
      expect(box.getSize(new T.Vector3()).z).toBeLessThan(0.327);
    }
    for (let n = 0; n < 2; n++) {
      const { box, tris } = measure((a) => alcove(a, n));
      expect(box.max.y).toBeGreaterThan(2.5);
      expect(Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z)).toBeLessThan(1.511);
      expect(tris).toBeLessThan(17000);
    }
    for (const i of room.items) {
      for (let j = 0; j <= 130; j++) {
        const x = i.b.width * (j / 130 - 0.5);
        if (i.kind === 'counter') {
          expect(barCurve(x) - 0.521 - chair.max.z).toBeGreaterThan(-i.depth / 2);
          expect(barCurve(x) + 0.714).toBeLessThan(i.depth / 2);
        } else if (i.kind === 'banquette') {
          expect(1.378 - sideCurve(x)).toBeLessThan(i.depth / 2);
        }
      }
    }
  });
});
