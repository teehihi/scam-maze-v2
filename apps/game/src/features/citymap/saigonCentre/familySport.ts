import { Atelier, axis, black, Finish, light, locate, paint, porcelain, steel, type V3 } from './atelier';
import { hangingRange } from './apparel';
import { trackRail, trackTable, trackWall, trackWindow } from './trackStore';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { makeShoe } from './footwear';
import { form } from './forms';
import type { Bay } from './geometry';

const b = axis(0, 0);
const fabric = (rgb: number) => paint(rgb, Finish.textile, 0.72);
const night = fabric(0x252934);
const shell = paint(0x212425, Finish.enamel, 0.45);
const stripe = light(0xfff3d2, 1.58);
const warm = paint(0xd8c9b7, Finish.stone, 0.47);
const rubber = paint(0x312c2d, Finish.fabric, 0.87);
const dyes = [0xd65530, 0x88b8aa, 0x344663, 0xf7efd8];

// A moulded shop dummy in a zip-front warm-up top and tapered track
// pants. The two soles share the plinth datum even on the leading leg.
export function trackLook(a: Atelier, n: number, podium = false) {
  const top = fabric(podium ? [0xf3f5ef, 0x78c7d9, 0xf5f4ee][n] : dyes[n]);
  const shell = podium ? paint(0x73787d, Finish.enamel, 0.57) : porcelain;
  const leggings = podium && n === 1 ? fabric(0xdbcac8) : night;
  const trim = n % 2 ? night : fabric(0xf3e5c9);
  const shift = [-0.038, 0.021, 0.043, -0.016][n];
  const lead = n % 2 ? 1 : -1;
  const x = shift * -0.32;
  for (const k of [-1, 1]) {
    const front = k === lead;
    const ax = k * (front ? 0.113 : 0.149);
    const az = front ? -0.052 : 0.074;
    const knee = k * 0.093 + shift * 0.45;
    const bend = front ? -0.058 : 0.013;
    const shoe = axis(ax, az, -0.15 * k);
    form(
      a,
      shoe,
      0,
      0,
      0,
      [
        [0, 0.05, 0.132, 0, -0.061],
        [0.036, 0.056, 0.14, 0, -0.062],
      ],
      porcelain,
      10,
      0.68,
    );
    form(
      a,
      shoe,
      0,
      0,
      0,
      [
        [0.036, 0.055, 0.136, 0, -0.062],
        [0.07, 0.05, 0.128, 0, -0.05],
        [0.112, 0.042, 0.076, 0, -0.003],
      ],
      top,
      10,
      0.68,
    );
    for (let j = 0; j < 3; j++) a.block(shoe, 0, 0.078 + j * 0.009, -0.138 + 0.021 * j, 0.065, 0.006, 0.008, trim);
    form(
      a,
      b,
      0,
      0,
      0,
      [
        [0.089, 0.038, 0.051, ax, az],
        [0.132, 0.041, 0.052, ax, az],
        [0.166, 0.052, 0.059, ax, az],
        [0.341, 0.063, 0.074, (ax + knee) / 2, (az + bend) * 0.5 + 0.016],
        [0.505, 0.052, 0.064, knee, bend],
        [0.565, 0.064, 0.071, knee, bend],
        [0.814, 0.088, 0.107, k * 0.084 + shift, 0],
        [0.983, 0.091, 0.109, k * 0.076 + shift, 0],
      ],
      leggings,
      12,
    );
    const tape: V3[] = [
      [ax + k * 0.052, 0.166, az],
      [0.5 * (ax + knee) + k * 0.062, 0.341, (az + bend) * 0.5 + 0.016],
      [knee + k * 0.052, 0.505, bend],
      [knee + k * 0.064, 0.565, bend],
      [k * 0.172 + shift, 0.814, 0],
    ];
    for (let j = 1; j < tape.length; j++) a.tube(tape[j - 1], tape[j], 0.004, top, 4, 0.004, false);
  }
  form(
    a,
    b,
    0,
    0,
    0,
    [
      [0.865, 0.185, 0.13, shift],
      [0.906, 0.19, 0.132, shift],
      [1.095, 0.154, 0.108, shift * 0.38],
      [1.291, 0.189, 0.13, x, -0.006],
      [1.405, 0.214, 0.105, x],
      [1.47, 0.091, 0.079, x],
      [1.51, 0.077, 0.066, x],
    ],
    top,
    16,
    0.92,
  );
  const zip: V3[] = [
    [shift, 0.891, -0.133],
    [shift * 0.38, 1.095, -0.108],
    [x, 1.291, -0.136],
    [x, 1.405, -0.106],
    [x, 1.47, -0.079],
    [x, 1.509, -0.066],
  ];
  for (let j = 1; j < zip.length; j++) a.tube(zip[j - 1], zip[j], 0.004, trim, 5);
  a.box(x + 0.083, 1.318, -0.119, 0.043, 0.016, 0.009, trim, 0.4);
  for (const k of [-1, 1]) {
    const bent = k === lead && n < 3;
    const shoulder: V3 = [x + k * 0.198, 1.387, -0.003];
    const elbow: V3 = [k * (bent ? 0.304 : 0.247), 1.119, bent ? 0.04 : 0.012];
    const wrist: V3 = [bent ? shift + k * 0.17 : k * 0.235, bent ? 0.962 : 0.871, bent ? -0.104 : -0.043];
    const sleeve = podium && n !== 1 ? shell : top;
    a.oval(...shoulder, 0.068, 0.07, 0.081, top, 10, 6);
    if (sleeve !== top)
      a.tube(
        shoulder,
        [(shoulder[0] + elbow[0]) * 0.5, (shoulder[1] + elbow[1]) * 0.5, (shoulder[2] + elbow[2]) * 0.5],
        0.074,
        top,
        10,
        0.067,
      );
    a.tube(shoulder, elbow, 0.068, sleeve, 10, 0.053);
    a.oval(...elbow, 0.054, 0.058, 0.056, sleeve, 10, 5);
    a.tube(elbow, wrist, 0.053, sleeve, 10, 0.035);
    const hand: V3 = [wrist[0] - 0.009 * k, wrist[1] - 0.072, wrist[2] - 0.027];
    a.tube(wrist, hand, 0.03, shell, 8, 0.028);
    a.oval(...hand, 0.027, 0.064, 0.042, shell, 8, 5);
    a.oval(hand[0] - k * 0.023, hand[1] + 0.009, hand[2] - 0.024, 0.014, 0.038, 0.015, shell, 7, 4);
    a.oval(...wrist, 0.039, 0.031, 0.039, trim, 9, 4);
  }
  form(
    a,
    b,
    x,
    0,
    0,
    [
      [1.463, 0.064, 0.062],
      [1.552, 0.055, 0.053],
      [1.572, 0.07, 0.058],
    ],
    shell,
    12,
  );
  if (podium) return;
  const head = axis(x, 0, (n - 1.5) * 0.21);
  form(
    a,
    head,
    0,
    0,
    0,
    [
      [1.535, 0.029, 0.034, 0, -0.044],
      [1.565, 0.059, 0.072, 0, -0.025],
      [1.646, 0.084, 0.103],
      [1.708, 0.079, 0.094, 0, 0.008],
      [1.748, 0.053, 0.065, 0, 0.013],
      [1.76, 0.024, 0.03, 0, 0.012],
    ],
    porcelain,
    16,
  );
  if (n !== 1) {
    form(
      a,
      head,
      0,
      0,
      0,
      [
        [1.67, 0.095, 0.112],
        [1.709, 0.091, 0.104],
        [1.764, 0.053, 0.071],
        [1.773, 0.016, 0.019],
      ],
      trim,
      12,
    );
    form(
      a,
      head,
      0,
      1.672,
      -0.106,
      [
        [0, 0.096, 0.069],
        [0.009, 0.09, 0.064],
      ],
      trim,
      12,
      0.71,
    );
  }
}

export function sportsWindow(c: Joinery, i: Item) {
  if (c.s.id === 'L3-28' && i.number === 8) return trackWindow(c, i);
  const { a, y, s, put } = c,
    { b, depth: d } = i,
    w = b.width;
  const count = Math.max(1, Math.min(3, Math.floor(w / 0.879)));
  a.block(b, 0, y + 0.137, 0, w - 0.061, 0.246, d - 0.039, shell);
  a.block(b, 0, y + 0.276, 0, w, 0.032, d, rubber);
  a.block(b, 0, y + 0.059, -d / 2 + 0.014, w - 0.095, 0.017, 0.017, stripe);
  // Keep the shoes and elbows inside the display even after yaw.
  for (let j = 0; j < count; j++) {
    const look = (j + s.variant + 2 * i.number) % 4;
    const size = Math.min(1.0 - 0.034 * ((j + i.number) % 3), (w / count) * 1.16, d / 0.73);
    const u = ((j - (count - 1) / 2) * (w - 0.095)) / count;
    const v = 0.032 * Math.sin(j * 4 + s.variant);
    put('Warm-up ' + look, (a) => trackLook(a, look), b, u, y + 0.292, v, size, size, size, (j - 1) * -0.139);
    a.shade(b, u, y + 0.284, v, 0.573, 0.566, 0.68);
  }
}

function runningSelection(c: Joinery, b: Bay, u: number, h: number, v: number, span: number, j: number) {
  const count = Math.max(1, Math.floor(span / 0.473));
  for (let k = 0; k < count; k++) {
    const id = (j + Math.floor(k / 2)) % 3;
    const x = u + span * ((k + 0.5) / count - 0.5);
    c.put('Last ' + id, (a) => makeShoe(a, id), b, x, h, v, 1, 1, 1, 0.26 + 0.073 * ((k + j) % 3));
    c.a.shade(b, x, h - 0.008, v, 0.368, 0.212, 0.59);
    c.a.block(b, x + 0.12, h + 0.019, v - 0.146, 0.082, 0.038, 0.009, porcelain);
    c.a.block(b, x + 0.12, h + 0.021, v - 0.151, 0.052, 0.009, 0.003, black);
  }
}
export function trainingWall(c: Joinery, i: Item) {
  if (c.s.id === 'L3-28') return trackWall(c, i);
  const { a, y, s, st, mill } = c,
    { b, depth: d } = i,
    w = b.width;
  const bays = Math.max(1, Math.round(w / 1.79)),
    step = (w - 0.048) / bays;
  const code = s.variant + i.number,
    feature = code % 3 === 1;
  const back = feature ? paint(0x252629, Finish.slats, 0.55) : st.lining;
  const border = feature ? black : steel(0x777674, 0.41);
  a.block(b, 0, y + 1.396, d / 2 - 0.059, w, 2.792, 0.092, back);
  a.block(b, 0, y + 0.198, 0, w, 0.39, d, st.cabinetry);
  a.block(b, 0, y + 2.677, 0, w, 0.263, d, feature ? black : st.fascia);
  a.block(b, 0, y + 2.54, -d / 2 + 0.077, w - 0.081, 0.017, 0.047, stripe);
  mill.print.sign(a, b, 0, y + 2.68, -d / 2 - 0.004, w - 0.14, 0.191, s.name, 0xfff6e7, st.style);
  for (let j = 0; j <= bays; j++) {
    const x = (j - bays / 2) * step;
    a.block(b, x, y + 1.46, 0, 0.041, 2.181, d - 0.037, border);
    if (j === bays) continue;
    const center = x + step / 2;
    if (feature && j === 0) {
      const v = d / 2 - 0.119;
      const face = rotated(b, center, v, step);
      for (let k = 0; k < 8; k++) {
        const u = (k - 3.5) * 0.092;
        a.beam(
          locate(face, u - 0.308, y + 0.58, 0),
          locate(face, u + 0.308, y + 2.399, 0),
          0.044,
          0.026,
          k % 3 ? 0x9e4128 : 0xedc095,
        );
      }
      // Three back-lit launch pairs on staggered brackets.
      for (let k = 0; k < 3; k++) {
        const h = y + 0.745 + 0.606 * k;
        const xx = center + (k - 1) * 0.205;
        a.block(b, xx, h - 0.026, -0.016, 0.539, 0.052, d - 0.106, warm);
        a.block(b, xx, h - 0.055, -d / 2 + 0.07, 0.479, 0.012, 0.026, stripe);
        runningSelection(c, b, xx, h, -0.083, 0.54, code + k);
      }
    } else {
      for (let k = 0; k < 5; k++) {
        const h = y + 0.47 + 0.43 * k;
        a.block(b, center, h - 0.018, -0.019, step - 0.046, 0.036, d - 0.101, warm);
        a.block(b, center, h - 0.041, -d / 2 + 0.069, step - 0.074, 0.014, 0.033, stripe);
        runningSelection(c, b, center, h, -0.061, step - 0.128, code + Math.floor(k / 2) + j);
      }
    }
  }
}

export function sportsTable(c: Joinery, i: Item) {
  if (c.s.id === 'L3-28') return trackTable(c, i);
  const { a, y, st, s } = c,
    { b, depth: d } = i,
    w = b.width;
  a.block(b, 0, y + 0.063, 0, w - 0.132, 0.115, d - 0.094, rubber);
  a.block(b, 0, y + 0.37, 0, w - 0.076, 0.505, d - 0.069, st.cabinetry);
  a.block(b, 0, y + 0.65, 0, w, 0.064, d, warm);
  const x = (i.number % 2 === 0 ? 1 : -1) * w * 0.182;
  const length = w * 0.55;
  const high = y + 0.951;
  a.block(b, x, y + 0.794, 0.052, length - 0.104, 0.226, d - 0.293, st.fascia);
  a.block(b, x, high - 0.022, 0.052, length, 0.044, d - 0.205, st.top);
  runningSelection(c, b, x, high, 0.023, length - 0.07, s.variant + i.number);
  const low = -Math.sign(x) * w * 0.29;
  runningSelection(c, b, low, y + 0.682, -0.096, w * 0.349, s.variant + 2);
  for (const k of [-1, 1]) {
    const side = rotated(b, 0, k * (d / 2 - 0.022), w, k === 1 ? Math.PI : 0);
    c.mill.print.sign(a, side, 0, y + 0.398, 0.007, w - 0.22, 0.235, s.name, st.logo, st.style);
  }
}

// The lowered hexagonal platform fits in the same 2.97 by 1.14 m
// fixture as the rail, leaving both longitudinal aisles untouched.
function trainingPodium(c: Joinery, i: Item) {
  const { a, y } = c,
    { b } = i;
  const half = b.width / 2 - 0.025;
  const rim = [
    [-half + 0.29, -0.538],
    [half - 0.29, -0.538],
    [half, -0.256],
    [half, 0.255],
    [half - 0.29, 0.538],
    [-half + 0.29, 0.538],
    [-half, 0.255],
    [-half, -0.256],
  ];
  const polygon = rim.map(([x, z]): [number, number] => {
    const p = locate(b, x, 0, z);
    return [p[0], p[2]];
  });
  a.plane(polygon, y + 0.281, rubber);
  for (let j = 0; j < rim.length; j++) {
    const [u, v] = rim[j],
      [x, z] = rim[(j + 1) % rim.length];
    for (const [h, t] of [
      [0.145, 0.214],
      [0.266, 0.03],
      [0.031, 0.032],
    ]) {
      a.beam(locate(b, u, y + h, v), locate(b, x, y + h, z), t > 0.2 ? 0.014 : 0.028, t, t > 0.2 ? shell : black);
    }
  }
  for (let j = 0; j < 3; j++) {
    const u = (j - 1) * 0.812,
      z = j === 1 ? 0.133 : -0.122;
    const rise = j === 1 ? 0.356 : 0.065,
      base = y + 0.281 + rise;
    a.block(b, u, base - rise / 2, z, 0.69, rise, 0.64, shell);
    a.block(b, u, base - 0.017, z, 0.712, 0.034, 0.659, rubber);
    const size = [1.04, 1.046, 1.021][j];
    c.put('L3 training dummy ' + j, (a) => trackLook(a, j, true), b, u, base, z, size, size, size, (j - 1) * 0.24);
    a.shade(b, u, base - 0.008, z, 0.533, 0.521, 0.67);
    a.shade(b, u, y + 0.273, z, 0.923, 0.823, 0.57);
  }
  for (const k of [-1, 1]) {
    const q = rotated(b, 0.156 * k, -0.358, 0.29, 0.115 * k);
    const shirt = fabric(k === 1 ? 0x9ec4d3 : 0xeff1ee);
    form(
      a,
      q,
      0,
      y + 0.281,
      0,
      [
        [0, 0.122, 0.136],
        [0.017, 0.137, 0.146],
        [0.038, 0.127, 0.142],
      ],
      shirt,
      12,
      0.54,
    );
    form(
      a,
      q,
      0,
      y + 0.319,
      0.065,
      [
        [0, 0.066, 0.046],
        [0.015, 0.055, 0.038],
        [0.016, 0.046, 0.031],
      ],
      shirt,
      12,
      0.87,
      false,
    );
    a.block(q, -0.079, y + 0.321, -0.05, 0.023, 0.004, 0.009, night);
  }
}

export function clothingRail(c: Joinery, i: Item) {
  if (c.s.id === 'L3-28' && i.number === 13) return trainingPodium(c, i);
  if (c.s.id === 'L3-28') return trackRail(c, i);
  const { b, depth: d } = i,
    w = b.width,
    { a, y, s, st } = c;
  const child = s.use === 'kids',
    height = child ? 1.379 : 1.678;
  const trim = child ? st.trim : black;
  const at = w / 2 - 0.094,
    span = 2 * at - 0.119;
  const count = Math.max(1, Math.round(span / (child ? 0.808 : 0.98)));
  a.block(b, 0, y + 0.089, 0, w - 0.045, 0.136, d - 0.072, st.cabinetry);
  a.block(b, 0, y + 0.167, 0, w, 0.027, d, st.top);
  for (const sign of [-1, 1]) {
    a.block(b, sign * at, y + (height + 0.18) / 2, 0, 0.047, height - 0.154, 0.052, trim);
    a.block(b, sign * at, y + 0.215, 0, 0.068, 0.088, d * 0.51, trim);
  }
  a.tube(locate(b, -at, y + height, 0), locate(b, at, y + height, 0), 0.018, trim, 9);
  const scale = child ? 0.693 : 1;
  for (let j = 0; j < count; j++) {
    const u = span * ((j + 0.5) / count - 0.5);
    const tone = (s.variant + i.number + j) % 2 ? 0 : 2;
    c.put(
      'Drape • ' + tone,
      (a) => hangingRange(a, tone),
      b,
      u,
      y + height,
      0,
      span / count,
      scale,
      Math.min(scale, (d - 0.056) / 0.687),
    );
  }
  a.shade(b, 0, y + 0.172, 0, span, 0.714, 0.63);
}
