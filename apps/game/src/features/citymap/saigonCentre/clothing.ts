import {
  Atelier,
  axis,
  black,
  brass,
  Finish,
  locate,
  nickel,
  paint,
  porcelain,
  steel,
  type Skin,
  type V3,
} from './atelier';
import { arc, form, random } from './forms';
import type { Bay } from './geometry';

const origin = axis(0, 0);
const threads = (rgb: number) => paint(rgb, Finish.textile, 0.78);
const flesh = paint(0xe1d4bd, Finish.enamel, 0.35);
const swatches = [
  [0x24313e, 0x23354a, 0x375576, 0x59769a, 0x6593a7, 0xb2c9c9, 0xe8e0d0],
  [0xf7ede1, 0xeabea1, 0xcb8f80, 0x732c38, 0xa6362d, 0x3b2431, 0x202027],
  [0x1f252c, 0x262a2f, 0x4a5457, 0x546950, 0x839278, 0xacad8a, 0xe5ddc2],
  [0xdf4431, 0xfea149, 0xe0d562, 0x589e92, 0x1e576e, 0x213c62, 0x2e293b],
];

/** Neutral shop figures. The articulated limbs have a counterpose to the
 * hips. Dresses and jackets use different cross-sections from the figure. */
export function mannequin(a: Atelier, style: number) {
  const dress = style === 1 || style === 3;
  const coat = threads([0x183f56, 0xb43d36, 0xaf966e, 0xf3e2c4, 0x2a3044][style % 5]);
  const pant = threads(style === 2 ? 0x34485f : 0x222126);
  const belt = paint(0x3a241b, Finish.enamel, 0.52);
  const head = [0.04, 1.604, -0.025] as V3;
  a.round(0.02, 1.475, -0.01, 0.053, 0.192, flesh, 10, 0.048);
  a.oval(...head, 0.087, 0.121, 0.095, flesh, 12, 9, -0.22);
  a.oval(0.034, 1.554, -0.063, 0.064, 0.064, 0.062, flesh, 10, 6);
  form(
    a,
    origin,
    0,
    0,
    0,
    [
      [0.816, 0.159, 0.094],
      [0.945, 0.162, 0.103],
      [1.095, 0.126, 0.088, 0.005],
      [1.273, 0.166, 0.116, 0.022, -0.01],
      [1.403, 0.198, 0.074, 0.025],
      [1.461, 0.067, 0.064, 0.02],
    ],
    coat,
    12,
  );
  form(
    a,
    origin,
    0.02,
    0,
    0,
    [
      [1.421, 0.087, 0.076],
      [1.448, 0.081, 0.076],
      [1.483, 0.068, 0.071],
    ],
    dress ? belt : porcelain,
    10,
  );
  if (dress) {
    form(
      a,
      origin,
      0,
      0,
      0,
      [
        [0.44, 0.241, 0.174, -0.022],
        [0.63, 0.216, 0.147, -0.017],
        [0.89, 0.181, 0.114],
        [1.017, 0.149, 0.098],
      ],
      coat,
      14,
    );
    form(
      a,
      origin,
      0,
      0,
      0,
      [
        [0.441, 0.243, 0.176, -0.022],
        [0.468, 0.241, 0.172, -0.02],
      ],
      brass,
      14,
      1,
      false,
    );
  } else {
    for (const k of [-1, 1]) {
      const p = (u: number, y: number, v: number) => [0.019 + u * k, y, v] as V3;
      a.quad(
        p(0.061, 1.463, -0.057),
        p(0.141, 1.405, -0.067),
        p(0.042, 1.203, -0.11),
        p(0, 1.167, -0.118),
        porcelain,
      );
    }
    for (let i = 0; i < 3; i++) a.oval(0.017, 1.19 - i * 0.078, -0.102, 0.009, 0.009, 0.004, brass, 7, 3);
  }
  form(
    a,
    origin,
    0,
    0,
    0,
    [
      [1.016, 0.153, 0.1, 0.003],
      [1.053, 0.146, 0.099, 0.006],
    ],
    belt,
    12,
    1,
    false,
  );
  a.box(0.008, 1.034, -0.103, 0.054, 0.034, 0.012, brass);
  for (const k of [-1, 1]) {
    const elbow = [k * (k > 0 ? 0.337 : 0.197) + 0.024, 1.151, k > 0 ? 0.034 : 0.061] as V3;
    const hand = [k * (k > 0 ? 0.165 : 0.208) + 0.025, k > 0 ? 1.026 : 0.892, k > 0 ? -0.054 : -0.047] as V3;
    const shoulder = [0.024 + k * 0.176, 1.374, 0.003] as V3;
    a.oval(...shoulder, 0.07, 0.066, 0.075, coat, 8, 5);
    a.tube(shoulder, elbow, 0.064, coat, 9, 0.047);
    const cuff = elbow.map((v, i) => v * 0.28 + hand[i] * 0.72) as V3;
    a.oval(...elbow, 0.048, 0.053, 0.047, coat, 7, 4);
    a.tube(elbow, cuff, 0.047, coat, 8, 0.039);
    a.tube(cuff, hand, 0.035, flesh, 8, 0.024);
    a.oval(hand[0], hand[1] - 0.032, hand[2], 0.024, 0.06, 0.035, flesh, 7, 5);
    const knee = [k * 0.091, 0.486, k < 0 ? -0.112 : 0.026] as V3;
    const ankle = [k * (k < 0 ? 0.171 : 0.068), 0.083, k < 0 ? -0.115 : 0.105] as V3;
    const fabric = dress ? flesh : pant;
    a.tube([0.006 + k * 0.078, 0.939, 0], knee, 0.093, fabric, 10, 0.059);
    a.oval(...knee, 0.06, 0.061, 0.06, fabric, 8, 5);
    a.tube(knee, ankle, 0.06, fabric, 9, dress ? 0.026 : 0.049);
    a.oval(ankle[0], 0.047, ankle[2] - 0.047, 0.045, 0.052, 0.116, belt, 9, 5);
    a.oval(ankle[0], 0.02, ankle[2] - 0.049, 0.046, 0.019, 0.119, black, 8, 3);
  }
}

export function folded(a: Atelier, index: number, tailored = false, palette?: readonly number[]) {
  const sw = palette ?? swatches[index % 4],
    rng = random(index + 1);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.319;
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const tone = threads(sw[(j * 2 + Math.floor(rng() * 2)) % 7]);
      const b = axis(x + (rng() - 0.5) * 0.031, 0, 0.085 * (rng() - 0.5));
      if(tailored){
        form(a,b,0,i*.047,0,[[0,.132,.148],[.011,.145,.159],[.033,.145,.16],[.047,.134,.147]],tone,12,.47);
        if(i===n-1){
          form(a,b,0,(i+1)*.047,.073,[[0,.062,.038],[.019,.061,.036],[.02,.045,.028]],tone);
          for(let k=0;k<3;k++)a.round(...locate(b,0,(i+1)*.047+.001,.008-.044*k),.006,.003,porcelain,7);
        }
        continue;
      }
      a.block(b, 0, 0.025 + i * 0.047, 0, 0.291, 0.046, 0.317, tone);
      a.block(b, 0, 0.041 + i * 0.047, -0.158, 0.262, 0.013, 0.008, tone);
      if (i === n - 1) a.block(b, -0.078, 0.051 + i * 0.047, 0, 0.042, 0.003, 0.313, 0xebdfc7);
    }
  }
}

/** The model origin is the hanging bar, not the floor. One metre of rail
 * contains eight hangers with folded shoulders and shaped sleeve seams. */
export function garmentsOnRail(a: Atelier, index: number, tailored = false, palette?: readonly number[]) {
  const sw = palette ?? swatches[index % 4],
    rng = random(index * 11 + 2);
  const jeans = index === 0;
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.121;
    const b = axis(x, 0.012 * (rng() - 0.5), -1.48 + rng() * 0.27);
    const colour = threads(sw[Math.min(6, Math.floor(i * 0.86))]);
    const h = jeans ? 0.73 : 0.765 + rng() * 0.13;
    if(tailored){
      arc(a,b,0,-.005,0,.026,.028,.004,nickel,9,-.32,3.86);
      a.tube(locate(b,-.024,-.016,0),locate(b,0,-.042,0),.004,nickel,6);
    } else arc(a, b, 0, -0.019, 0, 0.031, 0.041, 0.005, nickel, 5, -0.21, 3.65);
    for (const k of [-1, 1])
      a.beam(locate(b, 0, -0.041, 0), locate(b, 0.186 * k, -0.115, 0), 0.018, 0.024, 0x987656);
    if (jeans) {
      a.block(b, 0, -0.12, 0, 0.389, 0.041, 0.057, colour);
      for (const k of [-1, 1]) a.block(b, k * 0.086, -h * 0.5 - 0.065, 0, 0.165, h - 0.105, 0.068, colour);
      continue;
    }
    form(
      a,
      b,
      0,
      0,
      0,
      [
        [-h, 0.209, 0.045, 0.003],
        [-h + 0.041, 0.219, 0.044],
        [-0.39, 0.175, 0.034],
        [-0.128, 0.187, 0.048],
        [-0.072, 0.094, 0.038],
      ],
      colour,
      tailored ? 12 : 6,
      0.54,
    );
    if(tailored){
      form(a,b,0,-.106,0,[[0,.093,.046],[.029,.085,.041],[.037,.066,.039]],colour,10);
      a.block(b,0,-.406,-.044,.02,.548,.006,colour);
      for(let j=0;j<5;j++)a.oval(...locate(b,0,-.184-j*.109,-.049),.006,.006,.004,brass,6,3);
    }
    for (const k of [-1, 1]) {
      const top = locate(b, 0.147 * k, -0.152, 0),
        end = locate(b, 0.234 * k, -0.37 - rng() * 0.06, 0);
      a.tube(top, end, 0.064, colour, 5, 0.042);
      a.tube(end, [end[0], end[1] - 0.017, end[2]], 0.043, index === 3 ? porcelain : colour, 5);
    }
  }
}

function shoe(a: Atelier, b: Bay, skin: Skin, accent: Skin) {
  const section = (y: number) =>
    [
      [-0.151, 0.014, 0.019],
      [-0.124, 0.054, 0.036],
      [-0.057, 0.059, 0.045],
      [0.02, 0.046, 0.078],
      [0.081, 0.039, 0.122],
      [0.129, 0.031, 0.096],
    ].map(([z, w, h]) => [z, w, y > 0 ? h : y]);
  const top = section(1),
    bottom = section(0.0);
  const p = (s: number[], k: number, y = 0) => locate(b, k * s[1], s[2] + y, s[0]);
  for (let j = 1; j < top.length; j++) {
    const r = top[j - 1],
      s = top[j],
      a0 = bottom[j - 1],
      a1 = bottom[j];
    for (const k of [-1, 1]) {
      a.quad(p(a0, k, 0.019), p(a1, k, 0.019), p(s, k, 0.019), p(r, k, 0.019), skin);
      a.quad(p(a0, k), p(a1, k), p(a1, k, 0.021), p(a0, k, 0.021), porcelain);
    }
    a.quad(p(r, 1, 0.016), p(s, 1, 0.016), p(s, -1, 0.016), p(r, -1, 0.016), j > 2 ? accent : skin);
  }
  for (const j of [0, 5]) {
    const t = top[j],
      b0 = bottom[j];
    a.quad(p(b0, 1), p(b0, -1), p(t, -1, 0.019), p(t, 1, 0.019), skin);
  }
  for (let j = 0; j < 4; j++) a.block(b, 0, 0.071 + j * 0.007, -0.046 + j * 0.018, 0.078, 0.008, 0.008, porcelain);
  a.block(b, 0, 0.12, 0.083, 0.06, 0.028, 0.043, black);
}
export function shoes(a: Atelier, index: number) {
  const sw = swatches[index % 4];
  for (let i = 0; i < 3; i++) {
    const b = axis((i - 1) * 0.33, 0, -0.93 + i * 0.075);
    shoe(a, b, paint(sw[(index + i * 2) % 7], Finish.fabric, 0.49), i % 2 === 0 ? porcelain : 0x3c302a);
  }
}
/** Hard-shell carry-on with retractable handle. y is the wheel contact plane. */
export function carryOn(a: Atelier, b: Bay, y: number, skin: Skin, grip = 0.73) {
  form(a, b, 0, y, 0, [
    [0.042, 0.162, 0.102],
    [0.069, 0.194, 0.124],
    [0.5, 0.194, 0.124],
    [0.527, 0.163, 0.102],
  ], skin, 12, 0.28);
  for (const k of [-1, 1]) {
    a.block(b, k * 0.079, y + (grip + 0.45) / 2, 0.069, 0.016, grip - 0.44, 0.014, nickel);
    a.block(b, k * 0.14, y + 0.03, 0, 0.046, 0.06, 0.062, black);
  }
  a.block(b, 0, y + grip, 0.07, 0.178, 0.022, 0.032, black);
  for (let j = -3; j <= 3; j++) a.block(b, 0.044 * j, y + 0.288, -0.121, 0.015, 0.409, 0.013, skin);
}

export function handBags(a: Atelier, index: number, suitcase = false) {
  const tones = [0x875038, 0x262223, 0x9c2f42, 0xa37d5a, 0xe2bb9f, 0x39465a];
  const n = suitcase ? 2 : 3;
  for (let i = 0; i < n; i++) {
    const b = axis((i - (n - 1) * 0.5) * (0.99 / n), 0.018 * (i % 2), i === 0 ? 0.19 : -0.09);
    const skin = paint(tones[(i + index) % 6], Finish.fabric, 0.37, 0.08);
    if (suitcase) {
      carryOn(a, b, 0, skin);
    } else {
      form(
        a,
        b,
        0,
        0,
        0,
        [
          [0.006, 0.139, 0.061],
          [0.165, 0.117, 0.046],
          [0.194, 0.113, 0.034],
        ],
        skin,
        10,
        0.34,
      );
      for (const k of [-1, 1]) arc(a, b, 0, 0.162, k * 0.033, 0.071, 0.119, 0.009, skin, 7);
      a.block(b, 0, 0.149, -0.05, 0.22, 0.073, 0.015, skin);
      a.block(b, 0, 0.114, -0.063, 0.041, 0.029, 0.013, i % 2 ? brass : steel(0xc3ada3));
    }
  }
}
