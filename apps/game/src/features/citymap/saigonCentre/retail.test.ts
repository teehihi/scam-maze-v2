import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { browserFrameWork } from '../../../game/world/streaming/frameWorkQueue';
import { sampleLibrary } from './assemblies';
import { discardBatch, GALLERY_LAYER } from './atelier';
import { LEVELS } from './plan';
import { createRetail, sectors } from './retail';
import { makeStudio } from './studio';

function validate(g: T.BufferGeometry, name: string) {
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal');
  const bounds = g.boundingBox;
  if (!p.count || n.count !== p.count || !bounds || bounds.isEmpty() || !Number.isFinite(g.boundingSphere?.radius))
    throw Error('Invalid geometry in ' + name);
  for (let i = 0; i < n.count; i++) {
    if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.94)
      throw Error('Missing surface normal in ' + name + ' at ' + i);
  }
  const ix = g.getIndex()!;
  for (let i = 0; i < ix.count; i++) if (ix.getX(i) >= p.count) throw Error('Out of range face in ' + name);
}

/** Keep one live material library and label atlas throughout the tour.
 * Only take the next near-field job on demand, just as the RAF queue does. */
it('opens and retires every retail sector, shares models, and fits all signs in one sheet', () => {
  const ctx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      measureText: (s: string) => ({ width: s.length * 14 }),
    },
    { get: (t, key) => Reflect.get(t, key) ?? (() => {}) },
  );
  const canvas = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation((() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext);
  const callbacks = new Set<() => void>();
  const queue = vi.spyOn(browserFrameWork, 'enqueue').mockImplementation((_, run) => {
    callbacks.add(run);
    return () => {
      callbacks.delete(run);
    };
  });
  const library = sampleLibrary(),
    mill = makeStudio();
  const stats = { buildMs: 0, peakJobMs: 0, built: 0, dropped: 0 };
  const seen = new WeakSet<T.BufferGeometry>();
  const templates = new Set<string>();
  let count = 0;
  try {
    for (const d of LEVELS) {
      const g = new T.Group(),
        retail = createRetail(g, d, mill, library, stats);
      expect(retail.count).toBe(0);
      const todo = new Set(sectors(d).map((s) => s.id));
      count += todo.size;
      // Visit a fitting (or the threshold in an empty sector) rather than
      // assuming the centre of a rectangular grid cell is traversable.
      for (const t of sectors(d)) {
        const { x, z } = t.cases[0]?.item.b ?? t.fronts[0].s.front;
        retail.update(0.13, x, z, true, false, 0, 1, true);
        let n = 0;
        while (callbacks.size) {
          if (++n > 25) throw Error('Starvation at ' + d.label + ' ' + t.id);
          const task = callbacks.values().next().value!;
          callbacks.delete(task);
          task();
        }
        expect(retail.waiting).toBe(0);
        for (const group of g.children) {
          if (group.visible && group.name.startsWith(d.label + ' fit-out '))
            todo.delete(Number(group.name.split(' ').at(-1)));
        }
        g.traverseVisible((obj) => {
          if (!(obj instanceof T.Mesh)) return;
          if (!obj.layers.isEnabled(GALLERY_LAYER)) throw Error('Culled ' + obj.name);
          if (obj instanceof T.InstancedMesh) {
            templates.add(obj.name);
            if (!obj.count || !Number.isFinite(obj.boundingSphere?.radius)) throw Error('Bad instance ' + obj.name);
          }
          if (seen.has(obj.geometry)) return;
          seen.add(obj.geometry);
          validate(obj.geometry, obj.name);
        });
      }
      expect([...todo], d.label).toEqual([]);
      retail.update(0.1, -190, 125, true, false, 0, -1, true);
      expect(retail.count).toBe(0);
      retail.dispose();
      discardBatch(g);
      expect(library.size).toBe(0);
      expect(callbacks.size).toBe(0);
    }
    expect(templates.size).toBeGreaterThan(40);
    expect(stats.built).toBeGreaterThanOrEqual(count);
    expect(stats.dropped).toBe(stats.built);
    expect(mill.print.used).toBeGreaterThan(150);
    expect(mill.print.used).toBeLessThanOrEqual(432);
    if (process.env.SC_CENSUS)
      console.log(JSON.stringify({ sectors: count, templates: templates.size, labels: mill.print.used, ...stats }));
  } finally {
    queue.mockRestore();
    canvas.mockRestore();
    mill.dispose();
  }
}, 90000);
