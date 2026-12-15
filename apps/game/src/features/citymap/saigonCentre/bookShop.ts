import { axis, Atelier, brass, Finish, light, locate, paint, steel, veneer } from './atelier';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import { bindings, folio, jacket, volumes } from './folio';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';

const b0 = axis(0, 0);
const ash = paint(0xddba8b, Finish.wood, 0.59);
const core = veneer(0x79492e),
  oak = veneer(0xbf9667),
  black = paint(0x322c29, Finish.enamel, 0.52);
const track = steel(0x252226, 0.43);
const jacketPaper = paint(0xfff9ec, Finish.insert, 0.57, 0.0, 0.047);
const page = paint(0xf1e3ca, Finish.fabric, 0.81);
const recess = paint(0x49352b, Finish.wood, 0.69);
const shelfLight = light(0xffe3bc, 0.67);
const daylight = light(0xe9f9ff, 2.01),
  gold = light(0xffefca, 1.32);
const inks = [0x194357, 0x9f3731, 0xdec276, 0x2f684f, 0xdd807a, 0xa4612d, 0x302744, 0x72232e];
const sections = ['VĂN HỌC', 'THIẾU NHI', 'ĐỜI SỐNG', 'NGHỆ THUẬT', 'SÀI GÒN', 'NGOẠI VĂN'];

/** Hardback standing on the shelf with the top leaning into the fixture.
 * Positive v goes into the book. A bevel leaves the page block visible
 * along the top edge and the free side opposite the binding. */
function upright(
  a: Atelier,
  b: Bay,
  u: number,
  y: number,
  v: number,
  w: number,
  h: number,
  j: number,
  lean = 0.031,
) {
  const left = u - w * 0.5,
    right = u + w * 0.5;
  const p = (U: number, t: number, d: number) => locate(b, U, y + h * t, v + lean * t + d);
  const ink = inks[j % inks.length],
    d = 0.025 + w * 0.077;
  a.quad(p(right, 0, 0), p(left, 0, 0), p(left, 1, 0), p(right, 1, 0), jacketPaper, jacket(j % 24));
  a.quad(p(left, 0, 0), p(left, 0, d), p(left, 1, d), p(left, 1, 0), ink);
  a.quad(p(right, 0, d - 0.002), p(right, 0, 0.002), p(right, 1, 0.002), p(right, 1, d - 0.002), page);
  a.quad(p(right, 1, 0), p(left, 1, 0), p(left, 1, d), p(right, 1, d), page);
  a.quad(p(left, 0, d), p(right, 0, d), p(right, 1, d), p(left, 1, d), ink);
}

function stack(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, id: number, n: number) {
  const d = w * 1.43,
    ink = inks[id % 8];
  for (let j = 0; j < n; j++) {
    const dy = y + 0.036 * j;
    a.block(b, u, dy + 0.018, v, w - 0.006, 0.03, d - 0.007, page);
    a.block(b, u, dy + 0.034, v, w, 0.004, d, ink);
    a.block(b, u - w * 0.5 + 0.003, dy + 0.018, v, 0.007, 0.036, d, ink);
  }
  a.rug(b, u, y + n * 0.036 + 0.001, v, w, d, jacketPaper, jacket(id % 24));
}
function books(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, j: number, maxH = 0.28) {
  const l = u - w * 0.5,
    r = u + w * 0.5;
  const hero = 0.154 + 0.011 * (j % 4);
  const cut = l + w * (0.26 + (j % 5) * 0.12);
  const pieces = [
    [l, cut - hero * 0.5],
    [cut + hero * 0.5, r],
  ];
  for (const [k, [start, end]] of pieces.entries()) {
    const span = end - start - 0.007;
    if (span < 0.038) continue;
    // Recess each small run independently. Only the exposed top, sides
    // and printed front are needed against the dark shelf back.
    const count = Math.max(1, Math.round(span / 0.167));
    const size = span / count;
    for (let t = 0; t < count; t++) {
      const seed = j * 13 + k * 27 + t * 19;
      const { crop, height } = bindings(seed % 64);
      const h = Math.min(height, maxH);
      const x = start + 0.0035 + (t + 0.5) * size;
      const left = x - size / 2 + 0.001,
        right = x + size / 2 - 0.001;
      const front = v + Math.sin(seed * 1.232) * 0.022;
      const back = v + 0.174 + 0.011 * Math.cos(seed * 1.255);
      const ink = inks[seed % inks.length];
      folio(a, b, x, y + h / 2, front, size - 0.002, h, crop);
      a.rug(b, x, y + h, (front + back) / 2, size - 0.002, back - front, page);
      for (const [side, z0, z1] of [[left, front, back], [right, back, front]]) {
        a.quad(locate(b, side, y, z0), locate(b, side, y, z1),
          locate(b, side, y + h, z1), locate(b, side, y + h, z0), ink);
      }
    }
  }
  const height = Math.min(0.246 + (j % 3) * 0.014, maxH);
  upright(a, b, cut, y, v - 0.023, hero, height, j);
  a.block(b, cut, y + 0.086, v + 0.13, hero, 0.171, 0.147, inks[(j + 1) % 8]);
}
function globe(a: Atelier) {
  const radius = 0.142;
  form(
    a,
    b0,
    0,
    0,
    0,
    [
      [0, 0.121, 0.121],
      [0.013, 0.124, 0.124],
      [0.026, 0.098, 0.098],
      [0.062, 0.019, 0.019],
    ],
    black,
    15,
  );
  a.tube([0, 0.052, 0], [0, 0.119, 0], 0.018, brass, 8);
  arc(a, b0, 0, 0.227, 0, 0.166, 0.166, 0.006, brass, 18, -1.88, Math.PI + 0.45);
  const blue = paint(0x5592b5, Finish.enamel, 0.34);
  const land = paint(0xb7be88, Finish.enamel, 0.46);
  const p = (u: number, v: number) =>
    [Math.cos(u) * Math.cos(v) * radius, 0.227 + Math.sin(v) * radius, Math.sin(u) * Math.cos(v) * radius] as [
      number,
      number,
      number,
    ];
  for (let j = 0; j < 18; j++)
    for (let k = 0; k < 10; k++) {
      const u = (2 * j * Math.PI) / 18,
        v = (k * Math.PI) / 10 - Math.PI * 0.5;
      const earth = Math.cos(2 * u - v) + Math.sin(3 * u + 4 * v) + Math.sin(u - v) * Math.cos(u * 4 + v * 7);
      a.quad(
        p(u, v),
        p(u, v + Math.PI / 10),
        p(u + Math.PI / 9, v + Math.PI / 10),
        p(u + Math.PI / 9, v),
        earth > 0.67 ? land : blue,
      );
    }
}

function bookWall(c: Joinery, i: Item) {
  const { a, y, mill, put } = c,
    { b, depth: d, number: id } = i;
  const w = b.width,
    n = Math.max(2, Math.round(w / 1.24)),
    bay = w / n;
  a.block(b, 0, y + 1.186, d * 0.5 - 0.038, w, 2.356, 0.056, recess);
  a.block(b, 0, y + 0.19, 0, w, 0.34, d - 0.04, oak);
  for (let j = 0; j <= n; j++) a.block(b, -w * 0.5 + j * bay, y + 1.254, 0.04, 0.031, 2.18, d - 0.102, ash);
  for (let j = 0; j < n; j++) {
    const u = w * ((j + 0.5) / n - 0.5);
    for (let row = 0; row < 6; row++) {
      const z = -d * 0.5 + 0.066 + row * 0.014,
        h = y + 0.343 + row * 0.318;
      a.block(b, u, h, 0.026 + row * 0.007, bay - 0.018, 0.028, d - 0.065 - 0.014 * row, ash);
      // Brass lip with a recessed diffuser, clear of the spines below.
      a.block(b, u, h - 0.003, z - 0.012, bay - 0.033, 0.026, 0.015, brass);
      a.block(b, u, h - 0.017, z + 0.006, bay - 0.041, 0.006, 0.017, shelfLight);
      if (row === 4) {
        const count = Math.floor((bay - 0.04) / 0.214);
        for (let k = 0; k < count; k++)
          upright(
            a,
            b,
            u + ((k + 0.5) / count - 0.5) * (bay - 0.048),
            h + 0.015,
            z + 0.027,
            0.187,
            0.267,
            id * 7 + j * 4 + k,
          );
      } else {
        // Top row terminates under the section rail instead of a shelf.
        books(a, b, u, h + 0.015, z + 0.046, bay - 0.052, 7 * id + 3 * j + row, row === 5 ? 0.26 : 0.28);
      }
    }
    a.block(b, u, y + 2.321, 0.042, bay - 0.014, 0.204, d - 0.12, black);
    const title = sections[(j + id) % sections.length];
    mill.print.sign(
      a,
      b,
      u,
      y + 2.324,
      0.042 - (d - 0.12) * 0.5 - 0.003,
      bay * 0.82,
      0.082,
      title,
      0xffedcd,
      3,
      0.81,
    );
    a.block(b, u, y + 2.44, 0, bay, 0.037, d, ash);
    if ((j + id) % 4 === 0) {
      const set = (j + id) % 8 === 0;
      if (set) {
        for (const k of [-1, 0, 1]) {
          const zoom = 1 - 0.28 * Math.abs(k);
          put('TRANG globes', globe, b, u + k * 0.343, y + 2.46, -0.019, zoom, zoom, zoom, k * 1.37);
        }
      } else {
        put('TRANG globes', globe, b, u - 0.241, y + 2.46, -0.019, 1.29, 1.29, 1.29, 1.421 + id);
        stack(a, b, u + 0.219, y + 2.46, -0.027, 0.206, id + j, 5);
      }
    } else {
      for (let l = -1; l <= 1; l++)
        upright(a, b, u + bay * 0.26 * l, y + 2.46, -0.109, 0.224, 0.327, 7 * j + id + 1 + l);
    }
  }
}

function table(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, number: id, depth: d } = i,
    w = b.width;
  const tall = id % 3 !== 1;
  a.block(b, 0, y + 0.096, 0, w - 0.122, 0.142, d - 0.13, core);
  a.block(b, 0, y + 0.454, 0, w - 0.058, 0.613, 0.041, oak);
  for (const k of [-1, 0, 1]) a.block(b, k * (w * 0.5 - 0.045), y + 0.454, 0, 0.04, 0.597, d - 0.092, oak);
  for (let j = 0; j < 3; j++) {
    const level = y + 0.174 + 0.292 * j;
    a.block(b, 0, level, 0, w, 0.035, d, ash);
    if (j === 2) break;
    for (const s of [1, -1]) {
      const rack = s === 1 ? b : rotated(b, 0, 0, w, Math.PI);
      for (const k of [-1, 1])
        books(
          a,
          rack,
          w * 0.25 * k,
          level + 0.019,
          -d * 0.5 + 0.068,
          w * 0.5 - 0.082,
          id * 5 + s * k + 3 * j + s + 19,
          0.247,
        );
    }
  }
  const h = y + 0.778;
  if (tall) {
    a.block(b, 0, h + 0.083, 0, w - 0.104, 0.166, 0.492, oak);
    a.block(b, 0, h + 0.183, 0, w - 0.083, 0.035, 0.513, ash);
    a.block(b, 0, h + 0.312, 0, w - 0.216, 0.267, 0.058, black);
  }
  for (const s of [-1, 1]) {
    const f = s === 1 ? b : rotated(b, 0, 0, w, Math.PI);
    for (let j = 0; j < 7; j++) {
      const x = w * ((j + 0.5) / 7 - 0.5) * 0.928 + 0.009 * Math.sin(1.21 * j + id),
        k = id * 7 + j + s * 5;
      stack(
        a,
        f,
        x,
        h,
        -0.39 + 0.011 * Math.sin(k * 3.581),
        0.181 + 0.014 * (k % 3),
        k,
        2 + ((k * 7 + 3 * j * j + id) % 5),
      );
      if (tall || j % 3 === 1)
        upright(a, f, x, h + (tall ? 0.201 : 0), -0.199, 0.213, 0.278 + (k % 4) * 0.02, k + 1, 0.079);
      else stack(a, f, x, h, -0.151, 0.16, k + 2, 4);
    }
  }
}

/** Keep the same rows visible down the long aisle as detail sectors retire.
 * Use whole atlas strips at distance instead of individual page blocks. */
export function distantBooks(a: Atelier, i: Item, y: number) {
  const { b, depth: d, number: id } = i;
  const wall = i.kind === 'wall';
  const height = wall ? 2.46 : 0.776;
  const w = b.width;
  a.block(b, 0, y + height / 2, 0, w, height, d - 0.128, ash);
  const cols = wall ? Math.max(2, Math.round(w / 1.24)) : 2;
  const width = w / cols;
  const front = -d / 2 + 0.061;
  if (wall) a.face(b, 0, y + 2.321, front, w, 0.204, black);
  for (const rack of wall ? [b] : [b, rotated(b, 0, 0, w, Math.PI)]) {
    for (let j = 0; j < cols; j++) {
      const x = (j - (cols - 1) / 2) * width;
      for (let row = 0; row < (wall ? 6 : 2); row++) {
        const crop = volumes((id + row + j) % 4);
        const h = wall ? 0.343 + row * 0.318 : 0.174 + row * 0.292;
        // The full strip represents about 2.85 metres of books.
        crop[2] = crop[0] + ((crop[2] - crop[0]) * width) / 2.85;
        folio(a, rack, x, y + h + 0.144, front, width - 0.035, 0.247, crop);
      }
    }
    if (!wall) {
      const f = id % 3 !== 1 ? 0.201 : 0;
      for (let j = 0; j < 7; j++) {
        const x = ((j - 3) * w * 0.928) / 7;
        folio(a, rack, x, y + height + f + 0.146, -0.2, 0.213, 0.292, jacket((id * 7 + j + 5) % 24));
      }
    }
  }
  if (!wall && id % 3 !== 1) a.block(b, 0, y + height + 0.1, 0, w - 0.105, 0.2, 0.48, oak);
}

export function bookItem(c: Joinery, i: Item) {
  const { a, y, mill } = c,
    { b, number: id, depth: d } = i,
    w = b.width;
  if (i.kind === 'wall') return bookWall(c, i);
  if (i.kind === 'cabinet') return table(c, i);
  if (i.kind === 'cash') {
    const white = paint(0xf8f1e7, Finish.enamel, 0.27);
    a.block(b, 0, y + 0.514, 0, w, 0.959, d, white);
    a.block(b, 0, y + 0.109, 0, w + 0.006, 0.126, d + 0.007, track);
    a.block(b, 0, y + 0.873, 0, w + 0.012, 0.014, d + 0.013, black);
    terminal(a, b, 0.356, y + 1, 0);
    for (let j = 0; j < 3; j++) stack(a, b, -0.832 + 0.244 * j, y + 0.994, -0.103, 0.179, j * 5, 1 + j);
    return;
  }
  a.block(b, 0, y + 0.371, 0, w, 0.699, d, ash);
  a.block(b, 0, y + 0.317, 0, w + 0.012, 0.572, d + 0.007, black);
  for (let k = 0; k < 5; k++) {
    const u = (k - 2) * w * 0.182;
    stack(a, b, u, y + 0.721, -0.198, 0.22, id + 3 * k, 2 + (k % 3));
    upright(a, b, u, y + 0.721, 0.039, 0.278, 0.412, k + id, 0.09);
  }
  mill.print.sign(
    a,
    b,
    0,
    y + 0.309,
    -d * 0.5 - 0.006,
    w * 0.69,
    0.151,
    id % 2 ? 'VỪA PHÁT HÀNH' : 'SÁCH HAY',
    0xffefdd,
    3,
    1.08,
  );
}

// Rail lights and the bent white strip correspond to the public interior
// photo. Leads stop before the rear wall and the storefront glazing.
export function bookCeiling(a: Atelier, d: Deck, s: Space) {
  const b = s.front,
    w = s.width,
    depth = s.depth;
  const y = d.soffit;
  a.block(b, 0, y - 0.063, depth * 0.5, w - 0.14, 0.108, depth - 0.13, paint(0xeee9dc, Finish.enamel, 0.65));
  for (const sign of [-1, 1]) {
    const u = sign * w * 0.358;
    a.block(b, u, y - 0.132, depth * 0.5, 1.48, 0.041, depth - 0.45, 0x403937);
    for (const k of [-0.632, 0.372]) a.block(b, u + k, y - 0.23, depth * 0.5, 0.068, 0.184, depth - 0.48, 0x7b7770);
    for (let j = 0; j < 12; j++) {
      const v = (depth * (j + 0.5)) / 12;
      a.block(b, u, y - 0.329, v, 1.491, 0.026, 0.041, track);
    }
    for (const k of [0.241, 0.407]) {
      const x = sign * w * k;
      a.block(b, x, y - 0.417, depth * 0.5, 0.048, 0.041, depth - 0.49, track);
      for (let j = 0; j < 11; j++) {
        const z = ((j + 0.75) * depth) / 12;
        const start = locate(b, x, y - 0.48, z);
        a.block(b, x, y - 0.43, z, 0.036, 0.207, 0.038, track);
        const end = locate(b, x + sign * (k > 0.3 ? 0.145 : -0.105), y - 0.658, z + 0.042);
        a.tube(start, end, 0.064, track, 8, 0.097);
        a.tube(end, [end[0], end[1] - 0.016, end[2]], 0.081, gold, 8);
      }
    }
    const from = locate(b, sign * 0.929, y - 0.208, 0.35);
    const elbow = locate(b, sign * 0.929, y - 0.208, depth * 0.58);
    const last = locate(b, sign * 0.286, y - 0.208, depth - 0.54);
    a.beam(from, elbow, 0.091, 0.072, daylight);
    a.beam(elbow, last, 0.091, 0.072, daylight);
  }
  for (let j = 0; j < 4; j++) {
    const v = (j + 0.5) * depth * 0.25;
    for (let p = 0; p < 5; p++) {
      const w = 0.637 - p * 0.117;
      a.block(b, 0, y - 0.126 - p * 0.008, v, w, 0.021, w, p % 2 ? track : 0xf8f4ed);
    }
  }
}

export function bookHead(a: Atelier, d: Deck, s: Space, print: PrintRoom, detail: boolean) {
  const b = s.front,
    w = s.width,
    y = d.y,
    cap = d.soffit - y - 3.14;
  a.block(b, 0, y + 3.14 + cap / 2, 0.106, w, cap, 0.241, core);
  a.block(b, 0, y + 3.142, 0.036, w, 0.064, 0.384, black);
  if (detail) {
    for (let j = 0; j < 90; j++)
      a.block(b, w * ((j + 0.5) / 90 - 0.5), y + 3.142 + cap * 0.5, -0.031, 0.047, cap - 0.011, 0.067, oak);
    a.block(b, 0, y + 3.093, 0.038, w - 0.028, 0.035, 0.129, gold);
    for (const k of [-1, 1]) {
      a.block(b, k * (w / 2 - 0.088), y + 1.557, 0.135, 0.139, 3.113, 0.328, black);
      a.block(b, k * (s.entry / 2 + 0.054), y + 1.542, 0.135, 0.103, 3.084, 0.317, brass);
      a.block(b, k * (s.entry / 2 + 0.054), y + 1.542, -0.032, 0.061, 3.082, 0.028, gold);
    }
  }
  // Only the L4-14 facade artwork changes; the bay and directory keep their existing identity.
  print.sahara(a, b, 0, y + 3.603, -0.084, 3.02 * 78 / 286);
  return 3.11;
}
