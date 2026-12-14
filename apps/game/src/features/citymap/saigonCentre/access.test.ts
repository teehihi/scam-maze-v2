import { it, expect } from 'vitest';
import { floorPlan, furnishingAt, type Room } from './fit';
import { includes, point, project, type Point } from './geometry';
import { createCentreMotion } from './motion';
import { BANKS, ENTRANCES, GROUND, LANE, LEVELS, LIFTS, type Deck } from './plan';

// Probe the actual capsule resolver's static constraints at 400 mm spacing.
// A connected path cannot pass through a shop window, a shaft or a stairwell.
function fromLift(d: Deck) {
  const motion = createCentreMotion(furnishingAt);
  const nx = 340,
    nz = 245,
    step = 0.4;
  const code = (x: number, z: number) => Math.round((z + 46) / step) * nx + Math.round((x + 94) / step);
  const position = (i: number): Point => [(i % nx) * step - 94, Math.floor(i / nx) * step - 46];
  const cells = new Uint8Array(nx * nz),
    queue = new Int32Array(nx * nz);
  let head = 0,
    end = 0;
  function tryAt(i: number) {
    if (cells[i]) return;
    const [x, z] = position(i);
    if (!includes(d.outline, x, z) || !motion.canStand(d, x, z, d.y, 0.28, true)) {
      cells[i] = 1;
      return;
    }
    queue[end++] = i;
    cells[i] = 2;
  }
  tryAt(code(-25.85, 11.85));
  while (head < end) {
    const i = queue[head++];
    tryAt(i - 1);
    tryAt(i + 1);
    tryAt(i - nx);
    tryAt(i + nx);
  }
  motion.dispose();
  function near([x, z]: Point, tolerance = 0.61) {
    const r = Math.ceil(tolerance / step),
      base = code(x, z);
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const i = base + dx + dz * nx;
        if (cells[i] !== 2) continue;
        const p = position(i);
        if (Math.hypot(p[0] - x, p[1] - z) <= tolerance) return true;
      }
    return false;
  }
  function accessible(room: Room) {
    const { s } = room;
    if (s.use === 'core') return true;
    if (s.form === 'island') {
      return s.plan.some((p, i) => {
        const q = s.plan[(i + 1) % 4];
        return near([(q[0] + p[0]) / 2, (q[1] + p[1]) / 2], 1.41);
      });
    }
    if (!near(point(s.front, 0, 0.54))) return false;
    if (s.form === 'food') return true;
    for (let j = 0; j < end; j++) {
      const [x, z] = position(queue[j]);
      if (Math.abs(x - s.centre[0]) + Math.abs(z - s.centre[1]) > s.width + s.depth) continue;
      const [u, v] = project(s.front, x, z);
      if (Math.abs(u) < s.width * 0.5 - 0.4 && v >= s.depth * 0.48 && v <= s.depth - 0.29) return true;
    }
    return false;
  }
  return { near, accessible, count: end };
}

it.each(LEVELS)(
  'connects all $label shop doors, lift lobbies, stairs and public entrances',
  (d) => {
    const { near, accessible, count } = fromLift(d);
    const errors: string[] = [];
    for (const { name, ...b } of BANKS) {
      if (b.links.includes(d.index))
        for (const k of [-1, 1]) if (!near(point(b, -b.width * 0.5 - 1, k * LANE))) errors.push(name + ' low ' + k);
      if (b.links.includes(d.index - 1))
        for (const k of [-1, 1]) if (!near(point(b, b.width * 0.5 + 1, k * LANE))) errors.push(name + ' high ' + k);
    }
    for (const b of LIFTS) if (!near(point(b, 0, -1.35))) errors.push('lift ' + b.x);
    if (d === GROUND) for (const e of ENTRANCES) if (!near(point(e.line, 0, 1.48))) errors.push(e.id);
    for (const o of floorPlan(d).rooms) if (!accessible(o)) errors.push(o.s.id + ' ' + o.s.name);
    expect(count).toBeGreaterThan(7000);
    expect(errors).toEqual([]);
  },
  30000,
);

it.each(LEVELS)('confines all $label fixtures to their leased area', (d) => {
  const errors: string[] = [];
  for (const { s, items } of floorPlan(d).rooms)
    for (const f of items) {
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          const [x, z] = point(f.b, i * f.b.width * 0.5, j * f.depth * 0.5);
          const [u, v] = project(s.front, x, z);
          if (Math.abs(u) > s.width / 2 + 0.002 || v < -0.002 || v > s.depth + 0.002)
            errors.push(s.id + ' ' + s.name + ' ' + f.kind + ' ' + f.number);
        }
    }
  expect([...new Set(errors)]).toEqual([]);
});
