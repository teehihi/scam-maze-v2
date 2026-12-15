import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { catering, bodyCare, floorPlan, garments, rotated, valuables, type Placement } from './fit';
import { area, point, rect, type Point, type Ring } from './geometry';
import { bed, gardenFixed, gardenGate, gardenOpening, outdoorSeats, teaFloor } from './gardenPlan';
import { waveUnit } from './sushiPlan';
import { roots } from './terraceGarden';
import {
  ATRIUM,
  BANKS,
  ENTRANCES,
  GROUND,
  LEVELS,
  LIFTS,
  STREET,
  TERRACE,
  cuts,
  flightCut,
  localLot,
  shafts,
  type Deck,
} from './plan';
import { programme, type Space } from './programme';

const destination = resolve('../../docs/saigon-centre/plans');
const colour = ['#236458', '#ba7646', '#c08997', '#586fb1', '#637e8a', '#afa69a', '#906f44', '#324255'];
const key = [
  'Dining & food',
  'Fashion & sports',
  'Beauty & fine goods',
  'Home & technology',
  'Accessories',
  'Service cores',
  'Public facilities',
  'Lifts & moving stairs',
];
function category(s: Space) {
  if (catering(s.use) || s.use === 'market' || s.use === 'pantry') return 0;
  if (garments(s.use) || s.use === 'shoes') return 1;
  if (valuables(s.use) || bodyCare(s.use)) return 2;
  if (s.use === 'core') return 5;
  if (s.use === 'wc' || s.use === 'reception') return 6;
  if (s.use === 'bags' || s.use === 'luggage') return 4;
  return 3;
}
const ink = '#153540';
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function label(x: number, y: number, t: string, size = 14, anchor = 'start', fill = ink, weight = 500, angle = 0) {
  return (
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    fill +
    '" font-size="' +
    size +
    '" font-weight="' +
    weight +
    '" text-anchor="' +
    anchor +
    '"' +
    (angle ? ' transform="rotate(' + angle + ' ' + x + ' ' + y + ')"' : '') +
    '>' +
    escape(t) +
    '</text>'
  );
}
const at = ([x, z]: Point) => [Math.round((x + 104) * 100) / 10, Math.round((z + 62) * 100) / 10];
function ring(p: Ring, fill: string, line = 'none', width = 1, opacity = 1) {
  return (
    '<polygon points="' +
    p.map((q) => at(q).join(',')).join(' ') +
    '" fill="' +
    fill +
    '" fill-opacity="' +
    opacity +
    '" stroke="' +
    line +
    '" stroke-width="' +
    width +
    '"/>'
  );
}
function path(b: Placement) {
  const w = b.b.width * 0.5,
    d = b.depth * 0.5;
  if (b.round) return Array.from({length:24},(_,j)=>point(b.b,w*Math.cos(j*Math.PI/12),d*Math.sin(j*Math.PI/12)));
  return rect(-w, -d, w, d).map(([u, v]) => point(b.b, u, v));
}
function plan(d: Deck) {
  const { rooms, columns } = floorPlan(d),
    count = rooms.filter((r) => r.s.use !== 'core').length;
  const a = area(d.outline) - cuts(d).reduce((sum, r) => sum + area(r), 0);
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1240" width="1800" height="1240">',
    '<rect width="1800" height="1240" fill="#f5f3ec"/>',
    '<g font-family="Arial, DejaVu Sans, sans-serif">',
    label(
      55,
      46,
      'SCAMMAZE   /   SAIGON CENTRE                                    PUBLIC FLOOR PLAN',
      14,
      'start',
      '#2a685f',
      700,
    ),
    label(55, 103, d.label, 53, 'start', ink, 700),
    label(177, 97, d.en, 31, 'start', ink, 500),
    label(
      1402,
      66,
      (d.y >= 0 ? '+' : '') +
        d.y.toFixed(2) +
        ' m    /    ' +
        Math.round(a).toLocaleString('en-US') +
        ' m² of deck',
      20,
      'end',
      ink,
      600,
    ),
    label(1402, 97, count + ' public zones    /    ' + columns.length + ' exposed columns', 14, 'end'),
    ring(localLot, '#e6e2d8', '#c1b9ad', 1.5),
    ring(d.outline, '#fffefa', ink, 2.1),
  ];
  if (d.index === 5) {
    out.push(
      ring(TERRACE, '#f1e3cb', '#8c745a'),
      ring(bed, '#b9d5b6', '#508364'),
      label(284, 843, 'GARDEN', 15, 'middle', '#2c6c4e', 700),
      label(284, 859, 'L4   /   OUTDOOR', 9, 'middle', '#2c6c4e', 600),
    );
    for (const [x, z, h] of roots) {
      const [u, v] = at([x, z]);
      out.push('<circle cx="' + u + '" cy="' + v + '" r="' + (h > 2.7 ? 6 : 3) + '" fill="#457957"/>');
    }
    for (const seat of outdoorSeats) out.push(ring(path(seat), '#9c612e', '#754c31', 0.65));
    for (const b of gardenFixed) out.push(ring(path({ b, depth: 0.18 }), '#588084'));
    out.push(
      ring(path({ b: rotated(gardenGate, 0, 0, gardenOpening), depth: 0.42 }), '#e8a632'),
      label(561, 731, 'IN', 9, 'middle', ink, 700),
    );
  }
  if (d.index >= STREET)
    out.push(
      ring(ATRIUM, d === GROUND ? '#faf0d3' : '#e0eeee', '#779399', 1.5),
      label(973, 830, d === GROUND ? 'GALLERY' : 'ATRIUM', 16, 'middle', ink, 700),
    );
  for (const [x, z] of columns) out.push(ring(rect(x - 0.395, z - 0.395, x + 0.395, z + 0.395), '#596061'));
  for (const { s, items, walls } of rooms) {
    const h = colour[category(s)];
    out.push(
      '<g><title>' + escape(s.id + '  ' + (s.displayName ?? s.name) + '  ·  ' + s.use) + '</title>',
      ring(s.id === 'L4-16' ? teaFloor : s.plan, h, h, 1.6, 0.21),
    );
    if (s.use !== 'core') {
      if(s.id===waveUnit)for(const part of walls)if(part.kind==='window') out.push(ring(path(part),'#094e71'));
      for (const i of items) out.push(ring(path(i), h, 'none', 0, 0.45));
      const face = rotated(s.front, 0, 0, Math.min(s.entry, 4.6));
      if (s.form !== 'open' && s.form !== 'island') out.push(ring(path({ b: face, depth: 0.23 }), '#fffefa'));
      const [x, z] = at(s.centre);
      out.push(
        '<circle cx="' + x + '" cy="' + z + '" r="11.2" fill="' + h + '"/>',
        label(x, z + 4.1, s.id.slice(3), 11.7, 'middle', '#fff', 700),
      );
    }
    out.push('</g>');
  }
  for (const b of BANKS) {
    if (!b.links.includes(d.index) && !b.links.includes(d.index - 1)) continue;
    out.push(ring(flightCut(b), colour[7]));
    const [x, z] = at([b.x, b.z]);
    out.push(label(x, z + 4, '←       →', 16, 'middle', '#fff', 700, b.dx === 0 ? 90 : 0));
  }
  for (const [i, r] of shafts.entries()) {
    const [x, z] = at(point(LIFTS[i], 0, 1.75));
    out.push(ring(r, colour[7]), label(x, z + 6, i === 0 ? 'A' : 'B', 16, 'middle', '#fff', 700));
  }
  if (d === GROUND)
    for (const e of ENTRANCES) {
      const [x, z] = at(point(e.line, 0, -1.48));
      out.push(
        ring(path({ b: rotated(e.line, 0, 0, e.opening), depth: 0.89 }), '#e8a632'),
        label(x, z + 3, 'IN', 11, 'middle', ink, 700),
      );
    }
  out.push(
    label(49, 649, 'LÊ LỢI', 14, 'middle', ink, 700, -90),
    label(716, 130, 'NAM KỲ KHỞI NGHĨA', 14, 'middle', ink, 700),
    label(1446, 649, 'HUỲNH THÚC KHÁNG', 14, 'middle', ink, 700, 90),
    label(716, 1155, 'PASTEUR', 14, 'middle', ink, 700),
  );
  for (const [i, term] of key.entries()) {
    const x = 1482,
      y = 94 + i * 30;
    out.push(
      '<rect x="' + x + '" y="' + (y - 13) + '" width="14" height="14" fill="' + colour[i] + '"/>',
      label(x + 27, y, term, 15),
    );
  }
  out.push(label(1482, 49, 'USE', 14, 'start', ink, 700), label(1482, 366, 'UNIT INDEX', 14, 'start', ink, 700));
  const publicRooms = rooms.filter(({ s }) => s.use !== 'core');
  publicRooms.forEach(({ s }, i) => {
    const x = 1482 + (i >= 30 ? 147 : 0),
      y = 401 + (i % 30) * 25;
    out.push(label(x, y, s.id.slice(3), 11, 'start', colour[category(s)], 700), label(x + 22, y, s.displayName ?? s.name, 11.7));
  });
  out.push(
    '<path d="M79 1177v7h100v-7m-50 0v7" fill="none" stroke="' + ink + '" stroke-width="2"/>',
    label(79, 1206, '0', 12),
    label(129, 1206, '5', 12, 'middle'),
    label(179, 1206, '10 m', 12, 'middle'),
    label(
      252,
      1206,
      'Game coordinates   ·   +X to the right, +Z down   ·   Includes service cores and terraces, excludes the shaft and slab openings.',
      15,
    ),
    label(1741, 1206, 'Interpretive plan   /   ' + d.label, 15, 'end', ink, 700),
    '</g></svg>',
  );
  return out.join('\n') + '\n';
}

it.each(LEVELS)('keeps the published $label drawing aligned with its actual fitted floor', (d) => {
  const svg = plan(d);
  expect(programme(d).length).toBeGreaterThan(10);
  expect(svg).not.toMatch(/undefined|NaN/);
  const file = resolve(destination, d.label + '.svg');
  if (process.env.SCAMMAZE_CENTRE_WRITE === '1') {
    mkdirSync(destination, { recursive: true });
    writeFileSync(file, svg);
  }
  expect(readFileSync(file, 'utf8')).toBe(svg);
});
