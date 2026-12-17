import { alcoveChair, alcoveSpin } from './chairPlan';
import { Atelier, axis, Finish, light, locate, paint, porcelain, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import { point, type Bay, type Point } from './geometry';
import { ribbon } from './sushiFront';
import { podRadius, sideCurve, waveSoffit } from './sushiPlan';

const origin = axis(0, 0);
const oak = veneer(0xb67c40);
const white = paint(0xe0e3df, Finish.stone, 0.338);
const marine = paint(0x133d60, Finish.textile, 0.841);
const indigo = paint(0x12324e, Finish.textile, 0.776);
const blue = paint(0x216899, Finish.textile, 0.722);
const strut = steel(0x1b2632, 0.43);
const soft = light(0xffc67f, 1.5);
const paper = paint(0xe4e4dc, Finish.granite, 0.49);
const tau = Math.PI * 2;

// Horseshoe back upholstered around an open centre. The four tapered
// feet touch the finished stone. Reuse one mesh per cloth per sector.
export function archChair(a: Atelier, tone: number) {
  // Keep the three dyes shared with cushions and tableware. Only this
  // chair is covered in cut pile, with a welt turning around its arch.
  const dye = [marine, indigo, blue][tone];
  const seat = { ...dye, finish: Finish.wovenSeat };
  const back = { ...dye, finish: Finish.wovenBack };
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      a.tube([k * 0.177, 0.397, j * 0.16], [k * 0.206, 0.0019, j * 0.193], 0.023, oak, 7, 0.016);
    }
  form(
    a,
    origin,
    0,
    0,
    0,
    [
      [0.379, 0.194, 0.187],
      [0.406, 0.225, 0.215],
      [0.452, 0.227, 0.216],
      [0.478, 0.21, 0.198],
    ],
    seat,
    14,
    0.505,
  );
  // Sweep an upholstered section around the arch. Join the rings
  // with shared tangents so the light follows a continuous stitched edge.
  function section(t: number, theta: number): [V3, V3] {
    const c = Math.cos(t),
      s = Math.sin(t),
      r = Math.cos(theta),
      q = Math.sin(theta);
    const p: V3 = [0.18 * c, 0.414 + 0.413 * s, 0.188 + 0.034 * s];
    const u = c / 0.18,
      v = s / 0.413,
      length = Math.hypot(u, v);
    const n: V3 = [(u / length) * r, (v / length) * r, q];
    const radius = 0.051 + 0.0145 * s * s;
    return [[p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * 0.044], n];
  }
  const rows = Array.from({ length: 17 }, (_, j) =>
    Array.from({ length: 10 }, (_, i) => section((Math.PI * j) / 16, (tau * i) / 10)),
  );
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 10; i++) {
      const k = (i + 1) % 10;
      const [p, np] = rows[j][i],
        [q, nq] = rows[j + 1][i],
        [r, nr] = rows[j + 1][k],
        [s, ns] = rows[j][k];
      a.quad(p, q, r, s, back, [j * 0.061, i * 0.031, (j + 1) * 0.061, (i + 1) * 0.031], np, nq, nr, ns);
    }
  a.shade(origin, 0, -0.006, 0, 0.591, 0.554, 0.35);
}

const swatches = [indigo, marine, blue];
function tableTop(a: Atelier, b: Bay, y: number, round: boolean) {
  const shade = paint(0x4d535b, Finish.steel, 0.45, 0.45);
  if (round) {
    a.round(...locate(b, 0, y + 0.0235, 0), 0.343, 0.047, shade, 22);
    a.round(...locate(b, 0, y + 0.386, 0), 0.102, 0.681, strut, 12);
    a.round(...locate(b, 0, y + 0.726, 0), 0.731, 0.064, white, 36);
    a.round(...locate(b, 0, y + 0.694, 0), 0.694, 0.018, shade, 32);
  } else {
    for (const k of [-1, 1]) {
      a.round(...locate(b, 0.34 * k, y + 0.033, 0), 0.234, 0.038, shade, 16);
      a.round(...locate(b, 0.34 * k, y + 0.388, 0), 0.048, 0.687, strut, 10);
      a.block(b, 0.351 * k, y + 0.726, 0, 0.699, 0.064, 0.872, white);
    }
  }
  a.shade(b, 0, y + (round ? -0.007 : 0.007), 0, 1.466, 1.262, 0.385);
}

function setting(a: Atelier, b: Bay, y: number) {
  a.round(...locate(b, 0, y + 0.012, 0), 0.091, 0.02, porcelain, 12);
  a.round(...locate(b, 0, y + 0.021, 0), 0.074, 0.012, 0xd8d6c8, 12);
  a.block(b, -0.037, y + 0.013, 0.142, 0.058, 0.024, 0.042, indigo);
  for (const k of [-1, 1])
    a.tube(
      locate(b, -0.126, y + 0.027, 0.143 + k * 0.008),
      locate(b, 0.12, y + 0.027, 0.143 + k * 0.008),
      0.004,
      oak,
      5,
      0.0027,
    );
  form(
    a,
    b,
    0.134,
    y,
    -0.082,
    [
      [0, 0.028, 0.028],
      [0.046, 0.038, 0.038],
      [0.074, 0.037, 0.037],
    ],
    indigo,
    9,
  );
  a.round(...locate(b, 0.134, y + 0.075, -0.082), 0.029, 0.002, 0x483322, 10);
}

// Four or five covers sit inside a 2.95 m diameter. The free end of
// the suspended fabric faces an aisle. The top ring rises and falls
// independently of the hem, visible from the entry and along the wing.
export function alcove(a: Atelier, n: number) {
  const guests = n === 0 ? 4 : 5;
  tableTop(a, origin, 0, true);
  for (let i = 0; i < guests; i++) {
    const t = (i * tau) / guests + 0.262;
    const b = axis(0, 0, t);
    const [x, z] = point(b, 0, 1.038);
    const chair = axis(x, z, t);
    // Build the low tray and chopsticks here. The seats are shared by
    // the alcoves and the banquette, instantiated separately below.
    if (i !== 1 || n === 0) setting(a, rotated(chair, 0, -0.524, 0.4), 0.758);
  }
  const angle = (t: number) => -0.844 + 4.592 * t;
  function trace(t: number, h: number, r = podRadius): V3 {
    const q = angle(t);
    return [Math.sin(q) * r, h, Math.cos(q) * r];
  }
  const top = (t: number) => 2.24 + 0.413 * Math.sin(5.21 * t + n * 0.61 - 0.53) + 0.12 * Math.cos(t * 2.1);
  const bottom = (t: number) => 0.169 + 0.081 * Math.sin(5.54 * t + 0.857);
  const count = 64;
  for (let j = 0; j < count; j++) {
    const t = j / count,
      q = (j + 1) / count;
    a.tube(trace(t, top(t)), trace(q, top(q)), 0.018, strut, 6, 0.018, false);
    a.tube(trace(t, bottom(t)), trace(q, bottom(q)), 0.015, strut, 6, 0.015, false);
    if (j % 11 === 0 || j === count - 1) {
      const at = j === count - 1 ? 1 : t;
      a.tube(trace(at, 0.0), trace(at, top(at)), 0.013, strut, 6);
      const p = trace(at, 0.009);
      a.round(...p, 0.034, 0.017, strut, 8);
    }
    const c = t + 0.17 / count,
      d = t + 0.69 / count,
      m = (c + d) * 0.5;
    const material = [indigo, indigo, marine, indigo][(j * 7 + n) % 4];
    const fold = 0.009 * Math.cos(j * 7);
    const low = bottom(m),
      high = top(m);
    a.quad(
      trace(c, low),
      trace(m, low, podRadius + fold),
      trace(m, high, podRadius + fold),
      trace(c, high),
      material,
      [0, 0, 0.027, high - low],
    );
    a.quad(
      trace(m, low, podRadius + fold),
      trace(d, low),
      trace(d, high),
      trace(m, high, podRadius + fold),
      material,
      [0.027, 0, 0.054, high - low],
    );
  }
  a.shade(origin, 0, -0.006, 0, podRadius * 2, podRadius * 2, 0.28);
}

function roundTable(c: Joinery, i: Item) {
  const { b, number: n } = i;
  const type = n % 2,
    spin = alcoveSpin(n);
  c.put('L5 alcove ' + type, (a) => alcove(a, type), b, 0, c.y + 0.014, 0, 1, 1, 1, spin);
  const covers = type === 0 ? 4 : 5;
  for (let k = 0; k < covers; k++) {
    const { u, v, angle } = alcoveChair(n, k);
    const cloth = (k + n) % 3;
    c.put('L5 indigo seat ' + cloth, (a) => archChair(a, cloth), b, u, c.y + 0.014, v, 1, 1, 1, angle);
  }
}

// Continuous curved cushion, timber toe with low amber light and a
// translucent ribbed facing 70 mm in front of the pointillist wall.
function wing(c: Joinery, i: Item) {
  const { a, y } = c,
    { b } = i,
    w = b.width,
    h = y + waveSoffit;
  const path = (z: number) =>
    Array.from({ length: 81 }, (_, j): Point => {
      const x = w * (j / 80 - 0.5);
      return [x, z - sideCurve(x)];
    });
  const base = path(1.378),
    front = path(0.74),
    edge = path(-0.982);
  const curve = (j: number, offset: number, ht: number) => locate(b, front[j][0], ht, front[j][1] + offset);
  const toPoint = ([u, v]: Point) => point(b, u, v);
  a.plane([...edge.map(toPoint), ...base.map(toPoint).reverse()], y + 0.02, paper);
  ribbon(a, b, base, y + 0.048, h - 0.024, paint(0xf7fbff, Finish.tide, 0.68, 0.014, 0.23));
  ribbon(a, b, path(1.29), y + 0.164, h - 0.024, paint(0xb6d9f2, Finish.flute, 0.209, 0.023, 0.245));
  ribbon(a, b, path(1.235), h - 0.048, h - 0.023, light(0xe5f6ff, 2.06));
  ribbon(a, b, path(0.784), y + 0.031, y + 0.102, soft);
  ribbon(a, b, path(0.773), y + 0.102, y + 0.342, oak);
  ribbon(a, b, front, y + 0.348, y + 0.473, marine);
  for (let j = 0; j + 1 < front.length; j++) {
    a.quad(
      curve(j, 0, y + 0.473),
      curve(j + 1, 0, y + 0.473),
      curve(j + 1, 0.542, y + 0.473),
      curve(j, 0.542, y + 0.473),
      marine,
    );
  }
  for (const j of [0, 80]) {
    const p = curve(j, 0, y + 0.03),
      q = curve(j, 0.541, y + 0.03);
    a.quad(p, q, curve(j, 0.541, y + 0.473), curve(j, 0, y + 0.473), oak);
  }
  for (let j = 0; j < 6; j++) {
    const x = w * ((j + 0.5) / 6 - 0.5),
      margin = sideCurve(x);
    const v = 0.271 - margin;
    const turn = Math.atan2(sideCurve(x + 0.1) - sideCurve(x - 0.1), 0.2) * 0.68;
    const table = rotated(b, x, v, 1.41, -turn);
    tableTop(a, table, y + 0.006, false);
    for (const k of [-1, 1]) {
      const cloth = (j + (k === -1 ? 1 : 0)) % 3;
      const u = x + 0.359 * k;
      const cushion = rotated(b, u, 1.065 - sideCurve(u), 0.52, -turn);
      form(
        a,
        cushion,
        0,
        y + 0.473,
        0,
        [
          [0, 0.193, 0.076],
          [0.091, 0.226, 0.106],
          [0.317, 0.221, 0.08, 0, 0.035],
          [0.38, 0.189, 0.046, 0, 0.051],
        ],
        swatches[cloth],
        10,
        0.61,
      );
      const z = 0.277 - sideCurve(u) - 0.716;
      c.put(
        'L5 indigo seat ' + cloth,
        (a) => archChair(a, cloth),
        b,
        u,
        y + 0.02,
        z,
        0.973,
        1,
        0.973,
        Math.PI + turn,
      );
      if ((j + 1) % 3 === 0) setting(a, rotated(table, k * 0.347, -0.168, 0.423, Math.PI), y + 0.764);
    }
  }
}

export function tsukiTable(c: Joinery, i: Item) {
  if (i.kind === 'banquette') wing(c, i);
  else if (i.kind === 'pod') roundTable(c, i);
}
