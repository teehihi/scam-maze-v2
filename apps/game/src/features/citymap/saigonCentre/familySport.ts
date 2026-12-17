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
const performanceId = 'L4-23', performancePlate = paint(0x151b24, Finish.enamel, .48);
const performanceBlue = paint(0x235daa, Finish.enamel, .42);
const performanceShelf = paint(0x5d6a77, Finish.steel, .52);
const performanceKits = [
  {upper:0x202934,tape:0x4380ed,sole:0xcdcfd2,ankle:.008},
  {upper:0xb9c1cc,tape:0x292e38,sole:0xdfd6c9,ankle:.021},
  {upper:0x354b68,tape:0xe5b140,sole:0x7c8792,ankle:.012},
] as const;

// A moulded shop dummy in a zip-front warm-up top and tapered track
// pants. The two soles share the plinth datum even on the leading leg.
export function trackLook(a: Atelier, n: number, podium = false) {
  const top = fabric(podium ? [0xf3f5ef, 0x78c7d9, 0xe2ecee][n] : dyes[n]);
  const shell = podium ? paint(0x73787d, Finish.enamel, 0.57) : porcelain;
  const sprint = podium && n === 0;
  const studio = podium && n === 2;
  const trainerUpper = sprint ? fabric(0x222a35) : top;
  const shoelace = sprint ? fabric(0x8b969c) : n % 2 ? night : fabric(0xf3e5c9);
  const sprinterBlue = fabric(0x185574);
  const leggings = podium ? (sprint ? shell : n === 1 ? fabric(0xe4d7d0) : fabric(0x222630)) : night;
  const trim = n % 2 ? night : fabric(0xf3e5c9);
  const shift = [-0.038, 0.021, 0.043, -0.016][n];
  const lead = n % 2 || sprint ? 1 : -1;
  const x = shift * -0.32;
  for (const k of [-1, 1]) {
    const front = k === lead;
    // The front foot crosses towards the opposite ankle in the two
    // outside poses. The weight-bearing knee remains above the back shoe.
    const crossed = podium && n !== 1;
    const ax = crossed ? k * (front ? 0.008 : 0.141) + shift * 0.92 : k * (front ? 0.113 : 0.149);
    const az = front ? (crossed ? -0.077 : -0.052) : crossed ? 0.108 : 0.074;
    const knee = k * (crossed && front ? 0.053 : 0.093) + shift * 0.45;
    const bend = front ? (crossed ? -0.097 : -0.058) : crossed ? 0.063 : 0.013;
    const shoe = axis(ax, az, -0.15 * k + (sprint && front ? 0.19 : 0));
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
      trainerUpper,
      10,
      0.68,
    );
    for (let j = 0; j < 3; j++) a.block(shoe, 0, 0.078 + j * 0.009, -0.138 + 0.021 * j, 0.065, 0.006, 0.008, shoelace);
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
    if (sprint) {
      form(
        a,
        b,
        0,
        0,
        0,
        [
          [0.075, 0.044, 0.055, ax, az],
          [0.126, 0.045, 0.056, ax, az],
          [0.185, 0.051, 0.062, ax, az],
        ],
        porcelain,
        10,
      );
      const dx = k * 0.088 + shift;
      form(
        a,
        b,
        0,
        0,
        0,
        [
          [0.68, 0.101, 0.115, dx, bend * 0.62],
          [0.706, 0.105, 0.122, dx, bend * 0.51],
          [0.826, 0.105, 0.132, k * 0.082 + shift],
          [0.949, 0.09, 0.122, k * 0.075 + shift],
        ],
        sprinterBlue,
        14,
        0.887,
      );
      a.tube([dx + k * 0.101, 0.696, bend * 0.62], [k * 0.175 + shift, 0.854, 0], 0.006, porcelain, 5);
      continue;
    }
    const tape: V3[] = [
      [ax + k * 0.052, 0.166, az],
      [0.5 * (ax + knee) + k * 0.062, 0.341, (az + bend) * 0.5 + 0.016],
      [knee + k * 0.052, 0.505, bend],
      [knee + k * 0.064, 0.565, bend],
      [k * 0.172 + shift, 0.814, 0],
    ];
    for (let j = 1; j < tape.length; j++) a.tube(tape[j - 1], tape[j], 0.004, top, 4, 0.004, false);
  }
  if (sprint) {
    // Sleeveless speed kit rather than a second white warm-up tee. The
    // moulded waist connects the crop to the shorts beneath the tied layer.
    form(
      a, b, 0, 0, 0,
      [
        [0.932, 0.165, 0.126, shift * 0.78],
        [1.038, 0.151, 0.114, shift * 0.54],
        [1.133, 0.15, 0.101, shift * 0.28],
        [1.161, 0.15, 0.103, shift * 0.21],
      ],
      shell, 16, 0.94,
    );
  }
  form(
    a,
    b,
    0,
    0,
    0,
    [
      ...(sprint
        ? [[1.123, 0.156, 0.106, shift * 0.24], [1.148, 0.16, 0.108, shift * 0.23]] as const
        : [[0.865, 0.185, 0.13, shift], [0.906, 0.19, 0.132, shift], [1.095, 0.154, 0.108, shift * 0.38]] as const),
      [1.291, 0.189, 0.13, x, -0.006],
      [1.405, sprint ? 0.173 : 0.214, 0.105, x],
      [1.47, 0.091, 0.079, x],
      [1.51, 0.077, 0.066, x],
    ],
    top,
    16,
    0.92,
  );
  if (sprint) {
    for (const k of [-1, 1]) {
      a.tube([x + k * 0.152, 1.389, -0.059], [x + k * 0.09, 1.463, -0.068], 0.005, night, 6);
    }
  }
  if (podium && n !== 1) {
    const belt = sprint ? fabric(0x1b222a) : night;
    const y = sprint ? 1.028 : 1.006;
    // A sleeved layer tied around the waist, with the loose cuffs
    // falling over the outer thigh. The second look has a ribbed waistband.
    form(
      a,
      b,
      shift * 0.65,
      y,
      -0.005,
      [
        [sprint ? -0.174 : -0.157, 0.19, 0.142],
        [sprint ? -0.071 : -0.12, 0.198, 0.146],
        [-0.049, 0.185, 0.142],
        [-0.016, 0.183, 0.138],
        [0.008, 0.175, 0.129],
      ],
      belt,
      18,
    );
    if (sprint) {
      for (const k of [-1, 1]) {
        const high: V3 = [shift * 0.6 + k * 0.163, y - 0.032, -0.066],
          knot: V3 = [shift - 0.037, y - 0.067, -0.159];
        a.tube(high, knot, 0.041, belt, 10, 0.031);
        const end: V3 = [-0.084 + k * 0.067, y - (k === 1 ? 0.283 : 0.362), -0.178 + k * 0.019];
        a.tube(knot, end, 0.043, belt, 10, 0.067);
        a.tube(end, [end[0], end[1] - 0.04, end[2] + 0.004], 0.059, belt, 10, 0.046);
      }
      a.oval(shift - 0.037, y - 0.065, -0.16, 0.063, 0.057, 0.041, belt, 12, 6);
    } else {
      // Original two-colour running mark on the tee and waistband.
      for (const k of [0, 0.018, 0.036]) {
        a.beam(
          [x - 0.11 + k, 1.264, -0.122],
          [x - 0.037 + k, 1.329, -0.142],
          0.008,
          0.011,
          k > 0 ? fabric(0x387482) : night,
        );
      }
      a.box(shift * 0.6, 0.949, -0.148, 0.098, 0.024, 0.012, porcelain);
    }
  }
  const zip: V3[] = [
    [shift, 0.891, -0.133],
    [shift * 0.38, 1.095, -0.108],
    [x, 1.291, -0.136],
    [x, 1.405, -0.106],
    [x, 1.47, -0.079],
    [x, 1.509, -0.066],
  ];
  if (!podium || n === 1) for (let j = 1; j < zip.length; j++) a.tube(zip[j - 1], zip[j], 0.004, trim, 5);
  a.box(x + 0.083, 1.318, -0.119, 0.043, 0.016, 0.009, trim, 0.4);
  for (const k of [-1, 1]) {
    const bent = !sprint && k === lead && n < 3;
    const pocket = studio && bent;
    const shoulder: V3 = [x + k * (sprint ? 0.185 : 0.198), 1.387, -0.003];
    const elbow: V3 = [k * (pocket ? 0.26 : bent ? 0.304 : sprint ? 0.223 : 0.247), 1.119, bent ? 0.04 : 0.012];
    const wrist: V3 = [
      pocket ? shift + k * 0.183 : bent ? shift + k * 0.17 : k * (sprint ? 0.214 : 0.235),
      pocket ? 1.063 : bent ? 0.962 : 0.871,
      pocket ? -0.104 : bent ? -0.104 : -0.043,
    ];
    const sleeve = podium && n !== 1 ? shell : top;
    a.oval(...shoulder, 0.068, 0.07, 0.081, sprint ? shell : top, 10, 6);
    if (sleeve !== top && !sprint)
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
    if (!sprint) a.oval(...wrist, 0.039, 0.031, 0.039, trim, 9, 4);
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
    if (c.s.id === performanceId) {
      const kit=performanceKits[id];
      c.put('ADISTRIDE PERFORMANCE runner ' + id, (a) => makeShoe(a, id, kit), b, x, h, v, 1, 1, 1, .31 + .073 * ((k+j)%3));
    } else c.put('Last ' + id, (a) => makeShoe(a, id), b, x, h, v, 1, 1, 1, 0.26 + 0.073 * ((k + j) % 3));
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
  const performance = s.id===performanceId;
  const back = performance ? performanceShelf : feature ? paint(0x252629, Finish.slats, 0.55) : st.lining;
  const border = feature ? black : steel(0x777674, 0.41);
  a.block(b, 0, y + 1.396, d / 2 - 0.059, w, 2.792, 0.092, back);
  a.block(b, 0, y + 0.198, 0, w, 0.39, d, st.cabinetry);
  a.block(b, 0, y + 2.677, 0, w, 0.263, d, performance ? performancePlate : feature ? black : st.fascia);
  a.block(b, 0, y + 2.54, -d / 2 + 0.077, w - 0.081, 0.017, 0.047, stripe);
  const label = performance
    ? ['GIÀY CHẠY', 'TẬP LUYỆN', 'BÓNG RỔ'][i.number % 3]
    : s.id === 'L3-38'
    ? ['GIÀY CHẠY', 'ĐỆM ÊM', 'TẬP LUYỆN'][i.number % 3]
    : s.id === 'L3-39'
      ? ['GIÀY CHẠY', 'TẬP LUYỆN', 'THỂ THAO HẰNG NGÀY'][i.number % 3]
      : s.id === 'L3-40'
        ? ['GIÀY CHẠY', 'TẬP LUYỆN', 'PHONG CÁCH THỂ THAO'][i.number % 3]
        : (s.id==='L3-37' || s.id==='L3-32') ? s.displayName ?? s.name : s.name;
  mill.print.sign(a, b, 0, y + 2.68, -d / 2 - 0.004, w - 0.14, 0.191, label, 0xfff6e7, st.style);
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
  const performance = s.id===performanceId;
  a.block(b, 0, y + 0.65, 0, w, 0.064, d, performance ? performanceShelf : warm);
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
    if (performance) {
      const h = Math.min(.23,(w-.39)/3), v = -.008;
      a.block(side,0,y+.398,.004,3*h+.10,h+.051,.021,performancePlate);
      if(!c.mill.print.suppliedSign(performanceId,a,side,0,y+.398,v,h))
        c.mill.print.sign(a,side,0,y+.398,v,3*h,h,'ADISTRIDE PERFORMANCE',0xf7f1e5,3);
      const rail=Math.max(.095,(w-3*h-.18)*.33);
      for(const p of [-1,1]) a.block(side,p*(3*h+.13+rail)*.5,y+.398,v,rail,.019,.018,performanceBlue);
    } else if (s.id === 'L3-40') {
      const logoHeight = Math.min(.145,(w-.31)*85/438);
      a.block(side,0,y+.398,.005,logoHeight*438/85+.12,logoHeight+.067,.021,black);
      c.mill.print.nyke(a,side,0,y+.398,-.008,logoHeight);
    } else if (s.id === 'L3-39') {
      const logoHeight = Math.min(.130,(w-.31)*68/480);
      a.block(side,0,y+.398,.005,logoHeight*480/68+.12,logoHeight+.067,.021,black);
      c.mill.print.adistride(a,side,0,y+.398,-.008,logoHeight);
    } else if (s.id === 'L3-38') {
      const logoHeight = Math.min(.184,(w-.31)*47/192);
      a.block(side,0,y+.398,.005,logoHeight*192/47+.11,logoHeight+.067,.021,warm);
      c.mill.print.basics(a,side,0,y+.398,-.008,logoHeight);
    } else c.mill.print.sign(a, side, 0, y + 0.398, 0.007, w - 0.22, 0.235, (s.id==='L3-37' || s.id==='L3-32') ? s.displayName ?? s.name : s.name, st.logo, st.style);
  }
}

// The chamfered platform fits in the same 2.97 by 1.14 m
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
  // Folded sleeves and a dark neckline remain legible from eye level.
  for (const k of [-1, 1]) {
    const q = rotated(b, 0.194 * k, -0.354, 0.372, -0.076 * k);
    const shirt = fabric(k === 1 ? 0xf2f3ee : 0x83cde3);
    const ink = k === 1 ? fabric(0x196379) : porcelain;
    const h = y + 0.282;
    const outline: [number, number][] = [
      [-0.092, 0.136],
      [-0.166, 0.089],
      [-0.188, 0.026],
      [-0.123, -0.016],
      [-0.12, -0.139],
      [-0.047, -0.146],
      [0.068, -0.141],
      [0.121, -0.133],
      [0.126, -0.011],
      [0.184, 0.018],
      [0.162, 0.094],
      [0.086, 0.135],
    ];
    const border = outline.map(([x, z]): [number, number] => {
      const v = locate(q, x, 0, z);
      return [v[0], v[2]];
    });
    form(
      a,
      q,
      0,
      h,
      -0.009,
      [
        [0, 0.102, 0.129],
        [0.022, 0.123, 0.137],
        [0.033, 0.119, 0.131],
      ],
      shirt,
      14,
      0.31,
    );
    a.plane(border, h + 0.041, shirt);
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i],
        [u, v] = outline[(i + 1) % outline.length];
      a.quad(
        locate(q, x, h + 0.025, z),
        locate(q, u, h + 0.025, v),
        locate(q, u, h + 0.041, v),
        locate(q, x, h + 0.041, z),
        shirt,
      );
    }
    form(
      a,
      q,
      0,
      h + 0.041,
      0.094,
      [
        [0, 0.051, 0.034],
        [0.006, 0.048, 0.031],
      ],
      ink,
      16,
    );
    form(
      a,
      q,
      0,
      h + 0.047,
      0.094,
      [
        [0, 0.043, 0.026],
        [0.002, 0.039, 0.024],
      ],
      night,
      16,
    );
    for (const t of [0, 0.015, 0.03])
      a.beam(locate(q, -0.063 + t, h + 0.043, 0.019), locate(q, 0.013 + t, h + 0.043, -0.045), 0.011, 0.002, ink);
    for (const off of [-0.127, 0.128])
      a.beam(locate(q, off, h + 0.043, 0.016), locate(q, 0.84 * off, h + 0.043, 0.101), 0.003, 0.003, ink);
    a.shade(q, 0, y + 0.274, 0, 0.418, 0.336, 0.43);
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
