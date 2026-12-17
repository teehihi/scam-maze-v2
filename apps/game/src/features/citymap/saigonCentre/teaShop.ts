import { teaChair } from './chairPlan';
import {
  axis,
  Atelier,
  black,
  brass,
  Finish,
  glass,
  light,
  locate,
  nickel,
  paint,
  steel,
  type V3,
} from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import { botanical, drinkCard, folio, phucCupBadge } from './folio';
import { form, leaf, random } from './forms';
import type { Bay } from './geometry';
import { teaFloor } from './gardenPlan';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { PrintRoom } from './printRoom';

const o = axis(0, 0);
const timber = paint(0xd8ad79, Finish.wood, 0.571),
  honey = paint(0xb57b4c, Finish.wood, 0.546);
const marble = paint(0xefe7d9, Finish.marble, 0.375);
const olive = paint(0x65784b, Finish.textile, 0.731);
const celadon = paint(0x214d3a, Finish.enamel, 0.33);
const cream = paint(0xfaf2e0, Finish.ceramic, 0.36);
const amber = light(0xffdf9a, 1.59),
  white = light(0xfff9eb, 2.47);
const copper = steel(0xaf6a3d, 0.385);
const tea = [0xe1a15b, 0xdb6f2a, 0x733a1f, 0x80a04d];

function chair(a: Atelier, green: boolean) {
  for (const k of [-1, 1]) {
    for (const s of [-1, 1]) {
      const A: V3 = [s * 0.222, 0.012, k * 0.222],
        B: V3 = [s * 0.19, 0.438, k * 0.184];
      a.tube(A, B, 0.0195, timber, 7, 0.026);
      if (k === 1) a.tube(B, [s * 0.195, 0.811, 0.227], 0.025, timber, 7, 0.024);
    }
    a.block(o, k * 0.194, 0.392, 0, 0.037, 0.043, 0.413, honey);
  }
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0.402, 0.22, 0.212],
      [0.429, 0.231, 0.222],
    ],
    timber,
    12,
    0.45,
  );
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0.428, 0.214, 0.211],
      [0.468, 0.228, 0.217],
      [0.49, 0.211, 0.208],
    ],
    green ? olive : timber,
    12,
    0.51,
  );
  // Steam-bent shell, padded inner face and a gap above the seat.
  const point = (t: number, h: number, v: number): V3 => [
    0.248 * Math.sin(t),
    h,
    0.109 + 0.14 * Math.cos(t) + v + (h - 0.64) * 0.112,
  ];
  for (let i = 0; i < 10; i++) {
    const t = (i / 10 - 0.5) * 2.36,
      t2 = t + 0.236,
      top = 0.899 - 0.064 * t * t,
      edge = 0.899 - 0.064 * t2 * t2;
    const p = point(t, 0.647, 0.008),
      q = point(t2, 0.647, 0.008);
    const a0 = point(t, top, 0.008),
      a1 = point(t2, edge, 0.008);
    const f = point(t, 0.647, -0.035),
      g = point(t2, 0.647, -0.035);
    const f0 = point(t, top, -0.035),
      f1 = point(t2, edge, -0.035);
    a.quad(p, q, a1, a0, timber);
    a.quad(g, f, f0, f1, green ? olive : honey);
    a.quad(a0, a1, f1, f0, timber);
    if (green) a.tube(f0, f1, 0.004, olive, 5);
    a.quad(q, p, f, g, honey);
    if (i === 0) a.quad(f, p, a0, f0, honey);
    if (i === 9) a.quad(q, g, f1, a1, honey);
  }
}

const sleeve = [[0.046, 0.041, 0.041], [0.111, 0.047, 0.047]] as const;
const cupSides = 11;
const badgeInk = paint(0xfffdf6, Finish.insert, 0.55, 0.01, 0.1);

// Follow two facets around the front (-v). A flat rectangle floats off
// this tapered sleeve when the player looks sideways along the counter.
function cupBadge(a: Atelier, b: Bay, u: number, h: number, v: number) {
  const [left, bottom, right, top] = phucCupBadge;
  const facing = cupSides * 0.75;
  const cuts = [facing + 1, Math.ceil(facing), Math.floor(facing), facing - 1];
  const edge = (j: number, y: number) => {
    const f = (y - sleeve[0][0]) / (sleeve[1][0] - sleeve[0][0]);
    const r = sleeve[0][1] + f * (sleeve[1][1] - sleeve[0][1]) + 0.00065;
    const k = Math.floor(j), t = j - k, angle = Math.PI * 2 / cupSides;
    const x = (1 - t) * Math.cos(k * angle) + t * Math.cos((k + 1) * angle);
    const z = (1 - t) * Math.sin(k * angle) + t * Math.sin((k + 1) * angle);
    return locate(b, u + r * x, h + y, v + r * z);
  };
  const along = (j: number) => left + (right - left) * (facing + 1 - j) / 2;
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1], r = cuts[i];
    a.quad(edge(l, 0.061), edge(r, 0.061), edge(r, 0.093), edge(l, 0.093),
      badgeInk, [along(l), bottom, along(r), top]);
  }
}

function drink(a: Atelier, b: Bay, u: number, h: number, v: number, k: number, sealed = false) {
  const colour = paint(tea[k % 4], Finish.ceramic, 0.23);
  form(
    a,
    b,
    u,
    h,
    v,
    [
      [0, 0.035, 0.035],
      [0.142, 0.048, 0.048],
      [0.151, 0.046, 0.046],
    ],
    colour,
    11,
  );
  form(a, b, u, h, v, sleeve, celadon, cupSides, 1, false);
  form(
    a,
    b,
    u,
    h,
    v,
    [
      [0.149, 0.051, 0.051],
      [0.158, 0.051, 0.051],
      [0.168, 0.043, 0.043],
    ],
    cream,
    12,
  );
  // The pastry case has 220 mm between shelves. Insert a straw only
  // when the drink is served at the counter or carried to a table.
  if (!sealed) a.tube(locate(b, u, h + 0.161, v), locate(b, u + 0.014, h + 0.236, v + 0.009), 0.006, 0xf3dab0, 6);
  cupBadge(a, b, u, h, v);
}
function tray(a: Atelier, blackTea: boolean, sealed = false) {
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0, 0.198, 0.129],
      [0.013, 0.214, 0.147],
      [0.022, 0.214, 0.147],
    ],
    honey,
    12,
    0.23,
  );
  drink(a, o, -0.116, 0.022, 0, blackTea ? 2 : 3, sealed);
  form(
    a,
    o,
    0.069,
    0.023,
    0,
    [
      [0.001, 0.061, 0.061],
      [0.021, 0.093, 0.093],
    ],
    cream,
    12,
  );
  form(
    a,
    o,
    0.069,
    0.043,
    0,
    [
      [0, 0.062, 0.055],
      [0.047, 0.061, 0.054],
      [0.054, 0.055, 0.048],
    ],
    0xeacc92,
    10,
  );
  for (const k of [-1, 1])
    a.block(o, 0.069, 0.067 + k * 0.011, 0, 0.111, 0.004, 0.105, k === 1 ? cream : 0x905133);
  for (let j = 0; j < 3; j++) {
    const p = locate(o, 0.058 + 0.018 * j, 0.102, j * 0.017 - 0.018);
    a.oval(p[0], p[1], p[2], 0.011, 0.014, 0.012, 0xa42c24, 5, 3);
  }
}
function teaUrn(a: Atelier) {
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0, 0.156, 0.139],
      [0.039, 0.159, 0.14],
      [0.061, 0.14, 0.131],
      [0.26, 0.123, 0.107],
      [0.293, 0.143, 0.127],
      [0.576, 0.147, 0.128],
      [0.627, 0.129, 0.121],
    ],
    nickel,
    14,
    0.615,
  );
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0.283, 0.148, 0.134],
      [0.334, 0.15, 0.135],
      [0.524, 0.153, 0.136],
    ],
    celadon,
    14,
    0.615,
    false,
  );
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0.562, 0.153, 0.134],
      [0.583, 0.152, 0.134],
    ],
    brass,
    14,
    0.615,
    false,
  );
  form(
    a,
    o,
    0,
    0,
    0,
    [
      [0.626, 0.139, 0.127],
      [0.645, 0.138, 0.13],
      [0.674, 0.04, 0.029],
      [0.696, 0.027, 0.025],
    ],
    black,
    14,
    0.615,
  );
  a.block(o, 0, 0.342, -0.188, 0.046, 0.059, 0.137, black);
  a.tube([0, 0.361, -0.243], [0, 0.269, -0.243], 0.023, nickel);
  a.block(o, 0, 0.405, -0.205, 0.029, 0.093, 0.019, brass);
  for (const k of [-1, 1]) a.block(o, k * 0.161, 0.498, 0, 0.061, 0.045, 0.047, black);
}

function stand(a: Atelier, b: Bay, u: number, h: number, v: number) {
  form(
    a,
    b,
    u,
    h,
    v,
    [
      [0.0, 0.174, 0.174],
      [0.357, 0.218, 0.218],
      [0.38, 0.22, 0.22],
    ],
    celadon,
    18,
  );
  form(
    a,
    b,
    u,
    h,
    v,
    [
      [0.37, 0.224, 0.224],
      [0.391, 0.225, 0.225],
    ],
    brass,
    18,
    1,
    false,
  );
  for (let j = 0; j < 13; j++) {
    const ang = j * 2.4,
      t = 0.152 + (j % 4) * 0.091;
    const x = u + Math.cos(ang) * t * 0.4,
      z = v + Math.sin(ang) * t * 0.4;
    a.tube(locate(b, u, h + 0.353, v), locate(b, x, h + 0.429 + t, z), 0.008, olive, 4, 0.005, false);
    leaf(
      a,
      b,
      x,
      h + 0.429 + t,
      z,
      0.124 + t * 0.13,
      0.046,
      0.095 + (j % 4) * 0.041,
      0.041,
      ang,
      j % 2 ? olive : celadon,
    );
  }
}

const fasciaBottom = 3.07;

// The seats face one another, with room for trays along the brass
// ledge behind the banquette. The entire assembly stays inside the
// footprint used by the stair-to-tea route, including pulled-out chairs.
function teaBooth(c: Joinery, i: Item) {
  const { a, y, put } = c,
    { b, depth: d } = i,
    w = b.width;
  const cloth = paint(0xbca182, Finish.textile, 0.736);
  const stem = steel(0x433932, 0.306);
  const back = d * 0.5 - 0.142;
  const right = i.number % 2 === 0;
  a.shade(b, 0, y + 0.016, back - 0.239, w + 0.25, 1.048, 0.49);
  a.block(b, 0, y + 0.197, back - 0.214, w - 0.131, 0.363, 0.626, timber);
  a.block(b, 0, y + 0.076, back - 0.228, w - 0.095, 0.096, 0.644, brass);
  a.block(b, 0, y + 0.703, back, w - 0.086, 0.777, 0.203, timber);
  a.block(b, 0, y + 1.067, back - 0.071, w - 0.058, 0.039, 0.21, brass);
  const panels = 5;
  for (let j = 0; j < panels; j++) {
    const size = (w - 0.131) / panels,
      off = (j - panels * 0.5 + 0.5) * size;
    const rx = size * 0.5 - 0.004;
    form(
      a,
      b,
      off,
      y,
      back - 0.342,
      [
        [0.346, rx - 0.006, 0.234],
        [0.422, rx, 0.237],
        [0.457, rx - 0.017, 0.229],
      ],
      cloth,
      12,
      0.29,
    );
    form(
      a,
      b,
      off,
      y,
      back - 0.174,
      [
        [0.425, rx, 0.088],
        [0.931, rx, 0.071, 0, 0.045],
        [0.99, rx - 0.022, 0.062, 0, 0.046],
      ],
      cloth,
      12,
      0.25,
    );
  }
  // Twin art panels on grooved ash with warm perimeter lighting.
  const z = back + 0.054;
  for (const k of [-1, 1]) {
    const center = k * (w * 0.5 - 0.104);
    a.block(b, center, y + fasciaBottom / 2, z, 0.208, fasciaBottom, 0.146, timber);
    a.block(b, center - 0.097 * k, y + 2.058, z - 0.095, 0.021, 1.99, 0.021, amber);
  }
  for (let j = 0; j < 20; j++) a.block(b, (j - 9.5) * 0.089, y + 2.058, z + 0.005, 0.061, 1.995, 0.082, honey);
  // The backing sits in front of the rib faces. A narrow reveal and a
  // brass return cast a dark rim around the two botanical prints.
  a.block(b, 0, y + 2.188, z - 0.049, 1.164, 1.655, 0.021, brass);
  a.block(b, 0, y + 2.188, z - 0.075, 1.143, 1.634, 0.031, black);
  folio(a, b, 0, y + 2.188, z - 0.093, 1.084, 1.571, botanical(right ? 0 : 1));
  for (let n = 0; n < 3; n++) {
    const u = (n - 1) * w * 0.304;
    const offset = n === 1 ? 0.045 : -0.013;
    const at = y + 0.738;
    form(
      a,
      b,
      u,
      y,
      offset,
      [
        [0.022, 0.241, 0.241],
        [0.057, 0.202, 0.202],
        [0.095, 0.064, 0.064],
        [0.665, 0.046, 0.046],
        [0.703, 0.166, 0.166],
      ],
      stem,
      14,
    );
    form(
      a,
      b,
      u,
      at,
      offset,
      [
        [-0.057, 0.342, 0.342],
        [-0.027, 0.345, 0.345],
        [0, 0.339, 0.339],
      ],
      right ? honey : marble,
      18,
    );
    a.shade(b, u, y + 0.015, offset, 0.758, 0.749, 0.59);
    const twist = right ? -0.094 : 0.072;
    put(
      'MỘC beech seats',
      (k) => chair(k, false),
      b,
      u,
      y + 0.016,
      -0.657 + offset,
      1,
      1,
      1,
      Math.PI + twist * (n - 1),
    );
    a.shade(b, u, y + 0.017, -0.654 + offset, 0.773, 0.816, 0.355);
    if ((i.number + n) % 3 !== 0) {
      const matcha = (i.number + n) % 2 === 1;
      put(
        matcha ? 'MỘC matcha tray' : 'MỘC filter tray',
        (k) => tray(k, !matcha),
        b,
        u,
        at + 0.001,
        offset,
        1,
        1,
        1,
        twist,
      );
    }
  }
}
function serviceStation(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, depth: d } = i,
    w = b.width;
  const base = d * 0.5;
  a.block(b, 0, y + 0.468, 0, w - 0.087, 0.874, d - 0.1, timber);
  a.block(b, 0, y + 0.067, 0, w - 0.157, 0.098, d - 0.173, brass);
  a.block(b, 0, y + 0.918, 0, w, 0.059, d, marble);
  a.block(b, 0, y + 0.816, -base + 0.047, w - 0.117, 0.026, 0.029, amber);
  a.block(b, 0, y + 0.443, -base + 0.041, 0.009, 0.634, 0.033, brass);
  for (const k of [-1, 1]) {
    a.block(b, k * 0.075, y + 0.714, -base + 0.017, 0.065, 0.024, 0.024, brass);
    a.block(b, 0.142 * k, y + 1.09, base - 0.13, 0.242, 0.273, 0.229, honey);
    for (let j = 0; j < 5; j++)
      a.block(b, k * 0.142 + (j - 2) * 0.031, y + 1.259 + 0.005 * j, base - 0.145, 0.027, 0.18, 0.155, cream);
  }
  for (let j = 0; j < 9; j++)
    form(
      a,
      b,
      -0.27,
      y + 0.953 + 0.015 * j,
      -0.089,
      [
        [0, 0.085, 0.083],
        [0.033, 0.112, 0.114],
      ],
      cream,
      14,
    );
  for (let j = 0; j < 2; j++) drink(a, b, 0.063 + j * 0.164, y + 0.948, -0.132, j + 1);
  a.shade(b, 0, y + 0.012, 0, w + 0.38, d + 0.46, 0.46);
}

function tableGarden(c: Joinery, b: Bay, end: number) {
  const { a, y } = c;
  a.block(b, end, y + 0.085, 0, 0.523, 0.117, 1.74, brass);
  form(
    a,
    b,
    end,
    y,
    0,
    [
      [0.12, 0.277, 0.859],
      [0.817, 0.312, 0.93],
      [0.948, 0.311, 0.93],
    ],
    celadon,
    24,
    0.323,
  );
  form(
    a,
    b,
    end,
    y,
    0,
    [
      [0.938, 0.313, 0.93],
      [1.045, 0.315, 0.935],
    ],
    timber,
    24,
    0.322,
  );
  form(
    a,
    b,
    end,
    y,
    0,
    [
      [1.037, 0.279, 0.896],
      [1.048, 0.277, 0.898],
    ],
    0x302820,
    24,
    0.32,
  );
  const rng = random(1992);
  for (let j = 0; j < 62; j++) {
    const phi = rng() * Math.PI * 2;
    const u = end + (rng() - 0.5) * 0.36,
      z = (rng() - 0.5) * 1.567;
    const h = 1.08 + rng() * 0.175;
    const tx = u + Math.cos(phi) * 0.051,
      tz = z + Math.sin(phi) * 0.052;
    a.tube(locate(b, u, y + 1.032, z), locate(b, tx, y + h, tz), 0.005, olive, 4, 0.003, false);
    leaf(
      a,
      b,
      tx,
      y + h,
      tz,
      0.134 + rng() * 0.16,
      0.052 + rng() * 0.041,
      0.08 + rng() * 0.207,
      0.047 + rng() * 0.055,
      phi,
      [0x30582c, 0x677730, 0x39571a, 0x819845, 0x466536][j % 5],
    );
  }
  a.shade(b, end, y + 0.017, 0, 0.95, 2.197, 0.485);
}
function table(c: Joinery, i: Item) {
  const { a, y, put } = c,
    { b, number: id } = i,
    w = b.width;
  const communal = w > 4;
  const pairs = communal ? 7 : 2;
  const width = communal ? 0.49 : 0.355;
  const topW = communal ? w - 1.259 : 1.287;
  const surface = y + 0.79;
  const legW = topW * 0.391;
  for (const f of communal ? [-1, 0, 1] : [-1, 1]) {
    a.shade(b, f * legW, y + 0.014, 0, 0.552, 0.992, 0.644);
    a.block(b, f * legW, y + 0.369, 0, 0.132, 0.711, 0.572, timber);
    a.block(b, f * legW, y + 0.049, 0, 0.266, 0.052, 0.683, brass);
  }
  a.block(b, 0, surface - 0.119, 0, topW - 0.125, 0.108, 0.585, honey);
  form(
    a,
    b,
    0,
    surface,
    0,
    [
      [-0.071, topW * 0.5 - 0.014, width - 0.015],
      [-0.048, topW * 0.5, width],
      [0, topW * 0.5, width],
    ],
    communal ? marble : timber,
    24,
    0.19,
  );
  for (let j = 0; j < pairs; j++) {
    for (const side of [-1, 1]) {
      const green = communal || side > 0;
      const { u, v, angle } = teaChair(id, j, side, w);
      put(
        green ? 'MỘC moss seats' : 'MỘC beech seats',
        (k) => chair(k, green),
        b,
        u,
        y + 0.017,
        v,
        1,
        1,
        1,
        angle,
      );
      a.shade(b, u, y + 0.017, v, 0.728, 0.722, 0.428);
      if (communal ? (j === 2 && side === 1) || (j === 5 && side === -1) : (j + id + side + 1) % 3 === 1)
        put(
          side === 1 ? 'MỘC filter tray' : 'MỘC matcha tray',
          (k) => tray(k, side === 1),
          b,
          u,
          surface,
          side * 0.17,
          1,
          1,
          1,
          side * 0.094,
        );
    }
  }
  if (communal) {
    for (const k of [-1, 1]) {
      put(
        'MỘC moss seats',
        (a) => chair(a, true),
        b,
        -3.074,
        y + 0.016,
        k * 0.266,
        1,
        1,
        1,
        -Math.PI / 2 + k * 0.025,
      );
      a.shade(b, -3.08, y + 0.017, k * 0.266, 0.806, 0.648, 0.44);
    }
    tableGarden(c, b, 3.083);
  }
}

function counter(c: Joinery, i: Item) {
  const { a, y, mill, put } = c,
    { b, depth: d } = i,
    w = b.width,
    h = y + 1.058;
  a.block(b, 0, y + 0.518, 0, w - 0.068, 0.976, d - 0.038, celadon);
  a.block(b, 0, y + 0.078, 0, w, 0.104, d - 0.011, brass);
  const spans = Math.floor(w / 0.083);
  for (let j = 0; j < spans; j++)
    a.block(
      b,
      w * ((j + 0.5) / spans - 0.5),
      y + 0.558,
      -d * 0.5 + 0.009,
      0.046,
      0.842,
      0.048,
      j % 9 === 0 ? honey : timber,
    );
  a.block(b, 0, h - 0.079, -d * 0.5, w - 0.029, 0.033, 0.072, amber);
  form(
    a,
    b,
    0,
    h,
    0,
    [
      [-0.074, w * 0.5 - 0.007, d * 0.5],
      [-0.067, w * 0.5 + 0.018, d * 0.5 + 0.02],
      [0, w * 0.5 + 0.018, d * 0.5 + 0.02],
    ],
    marble,
    30,
    0.134,
  );
  terminal(a, b, w * 0.296, h, -0.045);
  const glassCase = w * 0.31;
  a.block(b, 0, y + 0.561, -0.483, w * 0.27, 0.511, 0.063, celadon);
  mill.print.phucLuoi(a, b, 0, y + 0.561, -0.521, Math.min(w * 0.145, 0.405));
  const base = -w * 0.291;
  for (const k of [-1, 1]) {
    a.block(b, base + k * glassCase * 0.5, h + 0.409, 0, 0.034, 0.812, 0.728, brass);
    a.block(b, base + k * glassCase * 0.5, h + 0.398, -0.363, 0.038, 0.792, 0.039, copper);
  }
  for (let j = 0; j < 3; j++) {
    a.block(b, base, h + 0.109 + j * 0.237, 0, glassCase, 0.017, 0.729, cream);
    a.block(b, base, h + 0.097 + j * 0.237, -0.362, glassCase, 0.018, 0.029, amber);
    for (let k = 0; k < 5; k++) {
      const x = base + glassCase * ((k + 0.5) / 5 - 0.5);
      if (j === 2) drink(a, b, x, h + 0.119 + j * 0.237, -0.051, k, true);
      else
        put(
          j === 0 ? 'MỘC sealed filter tray' : 'MỘC sealed matcha tray',
          (m) => tray(m, j === 0, true),
          b,
          x,
          h + 0.12 + j * 0.237,
          -0.163,
        );
    }
  }
  a.block(b, base, h + 0.833, 0, glassCase + 0.051, 0.039, 0.755, brass);
  a.face(b, base, h + 0.414, -0.362, glassCase, 0.789, glass(0xbfdeda, 0.157));
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 1.022;
    a.block(b, x, y + 2.643, 0.216, 1.015, 0.775, 0.081, black);
    folio(a, b, x, y + 2.643, 0.171, 0.979, 0.728, drinkCard(j), false, true);
    a.block(b, x, (c.soffit + y + 3.021) * 0.5, 0.239, 0.037, c.soffit - y - 3.021, 0.04, black);
  }
  const card = rotatedSign(b, w * 0.132, -0.191);
  a.block(card, 0, h + 0.243, 0, 0.444, 0.48, 0.021, brass);
  folio(a, card, 0, h + 0.244, -0.013, 0.409, 0.411, drinkCard(1));
  for (let i = 0; i < 4; i++) drink(a, b, -0.696 + i * 0.193, h, -0.168 + 0.096 * (i % 2), i);
  stand(a, b, w * 0.5 - 0.267, h, 0.069);
}
function rotatedSign(b: Bay, u: number, v: number) {
  const [x, , z] = locate(b, u, 0, v);
  return axis(x, z, Math.atan2(-b.dz, b.dx) - 0.196, 0.459);
}
function brewing(c: Joinery, i: Item) {
  const { a, y, put, mill } = c,
    { b, depth: d } = i,
    w = b.width,
    h = y + 0.954;
  a.block(b, 0, y + 0.478, 0, w, 0.908, d - 0.042, honey);
  a.block(b, 0, h - 0.041, 0, w, 0.081, d, marble);
  a.block(b, 0, y + 1.976, 0.348, w, 2.075, 0.075, paint(0x386049, Finish.ceramic, 0.31));
  for (let j = 0; j < 4; j++) {
    put('MỘC tea urn', teaUrn, b, -w * 0.5 + 0.417 + j * 0.609, h, 0.054);
  }
  for (let j = 0; j < 2; j++) {
    const at = h + 1.001 + 0.416 * j;
    a.block(b, 0, at, 0.154, w, 0.042, 0.329, timber);
    a.block(b, 0, at - 0.027, 0.026, w, 0.02, 0.059, amber);
    for (let k = 0; k < 13; k++) {
      const x = w * ((k + 0.5) / 13 - 0.5);
      const tone = (k + j) % 5 === 0 ? cream : k % 4 === 1 ? copper : celadon;
      const height = 0.181 + 0.028 * ((j + Math.floor(k / 3)) % 4);
      const v = 0.123 + 0.033 * Math.sin(k + 2 * j);
      const base = at + 0.021;
      a.shade(b, x, base - 0.007, v, 0.225, 0.209, 0.47);
      form(
        a,
        b,
        x,
        base,
        v,
        [
          [0, 0.072, 0.072],
          [height - 0.016, 0.072, 0.072],
          [height, 0.065, 0.065],
        ],
        tone,
        8,
      );
      a.round(...locate(b, x, base + height + 0.009, v), 0.071, 0.018, tone === copper ? black : copper, 8);
      a.block(b, x, base + height * 0.54, v - 0.068, 0.065, 0.07, 0.014, brass);
    }
  }
  for (let j = 0; j < 3; j++)
    form(
      a,
      b,
      0.383 + 0.238 * j,
      h,
      0.091,
      [
        [0, 0.071, 0.071],
        [0.321, 0.067, 0.067],
        [0.359, 0.052, 0.052],
      ],
      j % 2 ? copper : cream,
      10,
    );
  a.block(b, w * 0.31, h + 0.324, 0.015, 0.69, 0.61, 0.543, nickel);
  a.block(b, w * 0.31, h + 0.362, -0.263, 0.621, 0.518, 0.032, black);
  for (const k of [-1, 1]) a.block(b, w * 0.31 + k * 0.168, h + 0.411, -0.302, 0.126, 0.046, 0.064, cream);
  mill.print.phucLuoi(a, b, w * 0.31, h + 0.531, -0.282, 0.131);
}

export function teaItem(c: Joinery, i: Item) {
  if (i.kind === 'booth') teaBooth(c, i);
  else if (i.kind === 'host') serviceStation(c, i);
  else if (i.kind === 'kitchen') brewing(c, i);
  else if (i.kind === 'counter') counter(c, i);
  else if (i.kind === 'table') table(c, i);
  else stand(c.a, i.b, 0, c.y + 0.017, 0);
}

// A bent timber box with an illuminated lower diffuser, hung on four rods.
// The 2024 photograph shows two nested pendants over the sharing table.
function pendant(a: Atelier, b: Bay, y: number, v: number, w: number, d: number, ceiling: number) {
  const n = 10,
    r = Math.min(0.297, d * 0.268);
  const path: [number, number][] = [];
  for (let k = 0; k < 4; k++)
    for (let j = 0; j <= n; j++) {
      const phi = (k + j / n) * Math.PI * 0.5;
      const dx = k === 0 || k === 3 ? 1 : -1,
        dz = k < 2 ? 1 : -1;
      path.push([dx * (w * 0.5 - r) + Math.cos(phi) * r, dz * (d * 0.5 - r) + Math.sin(phi) * r]);
    }
  for (let j = 0; j < path.length; j++) {
    const p = path[j],
      q = path[(j + 1) % path.length];
    a.beam(locate(b, p[0], y, v + p[1]), locate(b, q[0], y, v + q[1]), 0.154, 0.235, timber);
    a.beam(locate(b, p[0], y - 0.124, v + p[1]), locate(b, q[0], y - 0.124, v + q[1]), 0.129, 0.017, white);
  }
  for (const k of [-1, 1])
    for (const s of [-1, 1]) {
      const x = s * (w * 0.5 - r - 0.104),
        z = v + k * d * 0.5;
      a.tube(locate(b, x, y + 0.106, z), locate(b, x, ceiling, z), 0.009, black, 4);
    }
}

export function teaCeiling(a: Atelier, d: Deck, s: Space, print: PrintRoom) {
  const b = s.front,
    y = d.y,
    deck = d.soffit,
    open = s.form === 'open';
  const w = s.width,
    depth = s.depth;
  if (open) a.block(b, 0, deck - 0.078, depth * 0.5, w - 0.077, 0.137, depth - 0.04, 0x292322);
  else a.plane(teaFloor, deck - 0.14, 0x292322, [], true);
  const length = open ? 9.84 : 8.51;
  const shift = open ? 0 : -1.237;
  for (const z of open ? [0.52, 4.14, 6.79] : [0.477, 3.64, 5.85]) {
    a.block(b, shift, deck - 0.217, z, length, 0.044, 0.055, black);
    for (let j = 0; j < 7; j++) {
      const u = shift + length * ((j + 0.5) / 7 - 0.5);
      const A = locate(b, u, deck - 0.22, z),
        B = locate(b, u, deck - 0.462, z + 0.123);
      a.tube(A, B, 0.064, black, 8, 0.077);
      a.tube(B, [B[0], B[1] - 0.018, B[2]], 0.066, amber, 8);
    }
  }
  const run = open ? 2.08 : 2.173;
  pendant(a, b, y + 2.873, run, open ? 6.883 : 5.888, 1.982, deck - 0.143);
  pendant(a, b, y + 2.621, run, open ? 4.155 : 3.712, 1.075, deck - 0.143);
  if (open) {
    const pad = depth - 0.09;
    a.block(b, 0, y + 1.951, pad, w - 0.094, 3.902, 0.114, timber);
    // One fascia spans both booths, with the lettering outboard of the
    // pilasters. Stop the battens below the continuous light strip.
    const face = depth - 0.51;
    const center = y + fasciaBottom + 0.36;
    a.block(b, 0, center, face + 0.185, w - 0.323, 0.72, 0.37, celadon);
    a.block(b, 0, y + fasciaBottom - 0.013, face + 0.069, w - 0.44, 0.026, 0.052, amber);
    print.phucLuoi(a, b, 0, center, face - 0.008, 0.58);
    for (const k of [-1, 1]) a.block(b, k * 3.957, center, face - 0.009, 0.462, 0.016, 0.012, brass);
  }
}
