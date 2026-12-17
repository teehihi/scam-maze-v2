import { intersection, difference } from 'polygon-clipping';
import { it, expect } from 'vitest';
import { area, bounds, point, rect, type Ring } from './geometry';
import { ATRIUM, BANKS, ENTRANCES, GROUND, LEVELS, LIFTS, STREET, TERRACE, flightCut, shafts } from './plan';
import { programme } from './programme';

it.each(LEVELS)('draws $label premises on the available floor without touching circulation', (d) => {
  const spaces = programme(d);
  const failed: string[] = [];
  const exclusions: [string, Ring][] = [];
  if (d.index >= STREET) exclusions.push(['void or event space', ATRIUM]);
  if (d.index === 5) exclusions.push(['garden', TERRACE]);
  for (const [i, b] of LIFTS.entries()) {
    exclusions.push(['lift ' + i, shafts[i]]);
    exclusions.push(['lift approach ' + i, rect(-1.38, -2.98, 1.38, 0).map(([u, v]) => point(b, u, v))]);
  }
  for (const b of BANKS) {
    if (!b.links.includes(d.index) && !b.links.includes(d.index - 1)) continue;
    exclusions.push([b.name, flightCut(b)]);
    for (const s of [-1, 1])
      exclusions.push([
        b.name + ' landing',
        rect(0, -1.47, 1.95, 1.47).map(([u, v]) => point(b, s * (u + b.width / 2), v)),
      ]);
  }
  if (d === GROUND)
    for (const e of ENTRANCES)
      exclusions.push([e.id, rect(-e.opening / 2, 0, e.opening / 2, 2.6).map(([u, v]) => point(e.line, u, v))]);
  let fitted = 0;
  for (const s of spaces) {
    const a = bounds(s.plan),
      name = s.id + ' ' + s.name;
    const extra = difference([s.plan], [d.outline])
      .flat()
      .reduce((sum, r) => sum + area(r), 0);
    if (extra > 1e-4) failed.push(name + ' outside ' + extra.toFixed(2));
    for (const [id, other] of exclusions) {
      const b = bounds(other);
      if (a.x0 >= b.x1 || a.x1 <= b.x0 || a.z0 >= b.z1 || a.z1 <= b.z0) continue;
      const overlap = intersection([s.plan], [other])
        .flat()
        .reduce((sum, r) => sum + area(r), 0);
      if (overlap > 1e-4) failed.push(name + ' × ' + id + ' ' + overlap.toFixed(2));
    }
    expect(area(s.plan)).toBeCloseTo(s.width * s.depth, 5);
    exclusions.push([name, s.plan]);
    fitted += area(s.plan);
  }
  expect(fitted).toBeGreaterThan(2600);
  expect(failed).toEqual([]);
});
