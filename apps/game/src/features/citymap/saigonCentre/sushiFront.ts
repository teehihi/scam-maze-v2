import { menuCard } from './diningPrint';
import {
  Atelier,
  black,
  Finish,
  light,
  locate,
  paint,
  porcelain,
  steel,
  veneer,
  type Skin,
  type V3,
} from './atelier';
import type { Deck } from './plan';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';
import { point, type Bay, type Point } from './geometry';
import { waveSoffit, windowPath } from './sushiPlan';

const lip = steel(0xc6ced4, 0.36);
const plaster = paint(0xf3f4f2, Finish.enamel, 0.71);
const panel = paint(0x9ab8c8, Finish.flute, 0.13, 0.07, 0.308);
const bulb = light(0xfff4da, 1.79);
const dark = paint(0x171922, Finish.steel, 0.46, 0.55);

export function ribbon(a: Atelier, b: Bay, points: Point[], base: number, top: number, finish: Skin) {
  let s = 0;
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1],
      [u, v] = points[j],
      t = s + Math.hypot(u - x, v - z);
    a.quad(locate(b, x, base, z), locate(b, u, base, v), locate(b, u, top, v), locate(b, x, top, z), finish, [
      s,
      0,
      t,
      top - base,
    ]);
    s = t;
  }
}

// Raised lettering hangs in front of the curved sheets. The crescent is
// drawn from two offset arcs. No tenant logo or commercial font texture.
function moon(a: Atelier, b: Bay, u: number, h: number, v: number, r: number) {
  const red = light(0xe54439, 0.97);
  const arc = (t: number, inner: boolean) => {
    const sweep = inner ? 2.044 : 2.67;
    const angle = (2 * t - 1) * sweep + 0.39;
    const scale = inner ? Math.sin(2.67) / Math.sin(2.044) : 1;
    const shift = inner ? Math.cos(2.67) - scale * Math.cos(2.044) : 0;
    return locate(
      b,
      u + r * (Math.cos(angle) * scale + shift * Math.cos(0.39)),
      h + r * (Math.sin(angle) * scale + shift * Math.sin(0.39)),
      v,
    );
  };
  for (let j = 0; j < 39; j++) {
    const p = j / 39,
      q = (j + 1) / 39;
    a.quad(arc(p, false), arc(q, false), arc(q, true), arc(p, true), red);
  }
  // A porcelain disc rests in the cut-out of the red arc.
  a.oval(...locate(b, u - 0.445 * r, h - 0.16 * r, v), r * 0.245, r * 0.245, 0.032, light(0xffe7a5, 1.83), 18, 8);
}

function symbols(a: Atelier, b: Bay, y: number, p: PrintRoom, high: boolean) {
  const ink = 0xf1f7ff;
  const sign = (u: number, h: number, z: number, w: number, px: number, text: string, face = 1) =>
    p.sign(a, b, u, y + h, z, w, px, text, ink, face, 2.14);
  // The recess at positive u frames the sample display. Keep all
  // horizontal lettering in front of the nearest rib of its panel.
  for (const k of [-1, 1]) {
    const x = k > 0 ? 6.052 : -6.04,
      height = k > 0 ? 0.776 : 0.548;
    const w = k > 0 ? 4.386 : 2.934;
    const z = k > 0 ? 0.158 : 0.25;
    const level = k > 0 ? 2.125 : 1.901;
    a.block(b, x, y + level, z + 0.021, w, 0.049, 0.034, dark);
    for (const s of [-1, 1])
      a.block(
        b,
        x + s * w * 0.406,
        y + (waveSoffit + level) / 2,
        z + 0.027,
        0.026,
        waveSoffit - level,
        0.025,
        dark,
      );
    sign(x, level, z, w, height, 'T S U K I');
    sign(x + 0.114 * w, level + 0.65 * height, z, w * 0.687, 0.206, 'S U S H I', 3);
    moon(a, b, x - w * 0.48, y + level + 0.441 * height, z - 0.03, height * 0.605);
    if (high) {
      a.halo(b, x, y + level, z + 0.008, w, height * 1.65, 0xb1deff, 0.133);
      sign(x - 0.309 * w, level - height * 0.596, z, w * 0.465, 0.184, 'SÀI GÒN', 0);
    }
  }
  for (let j = 0; j < 5; j++) sign(1.725, 2.791 - 0.441 * j, 0.19, 0.412, 0.442, 'TSUKI'[j]);
}

export function waveFront(a: Atelier, deck: Deck, s: Space, p: PrintRoom, fine: boolean) {
  const { front: b, depth: d, width: w } = s;
  const y = deck.y,
    h = y + waveSoffit,
    cap = deck.soffit - h;
  const frame = veneer(0x784b33);
  const skirt = paint(0xe7e6dc, Finish.granite, 0.361);
  a.block(b, 0, h + cap / 2, 0.102, w, cap, 0.23, plaster);
  a.block(b, 0, h + 0.07, -0.089, w, 0.16, 0.193, plaster);
  for (const k of [-1, 1]) {
    const path = windowPath(s, k);
    ribbon(a, b, path, y + 0.036, h - 0.027, panel);
    for (const height of [y + 0.037, h - 0.025]) {
      ribbon(a, b, path, height - 0.025, height + 0.025, lip);
    }
    for (const [u, v] of [path[0], path[path.length - 1]])
      a.block(b, u, y + waveSoffit / 2, v, 0.039, waveSoffit, 0.064, lip);
  }
  symbols(a, b, y, p, fine);
  if (fine) {
    // A portrait menu hangs on the fixed return, off the doorway axis.
    for (const k of [-1, 1]) a.block(b, -2.008 + k * 0.243, y + 2.72, 0.119, 0.017, 1.282, 0.018, dark);
    a.block(b, -2.008, y + 1.515, 0.119, 0.732, 1.416, 0.083, dark);
    menuCard(a, b, -2.008, y + 1.515, 0.073, 0.67, 1.344, 'sushi');
  }
  a.block(b, 0, h + 0.052, d * 0.5, w - 0.19, 0.101, d - 0.21, plaster);
  // The public arcade has dark lengthwise fins. This suspended raft
  // ends before the moving handrails and leaves the fire escape clear.
  const run = 3.517;
  a.block(b, 0, h + 0.208, -run / 2, w, 0.148, run, black);
  a.block(b, 0, h + 0.159, -run + 0.04, w, 0.212, 0.082, frame);
  if (!fine) return;
  for (let j = 0; j < 21; j++) {
    const v = -0.166 - j * 0.158;
    a.block(b, 0, h + 0.074, v, w - 0.058, 0.138, 0.06, j % 3 === 1 ? veneer(0x73422f) : veneer(0x422d2a));
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * 2.468;
    a.block(b, x, h + 0.009, -run / 2, 0.12, 0.07, run - 0.39, black);
    a.block(b, x, h - 0.028, -run / 2, 0.054, 0.027, run - 0.417, light(0xf4f3ed, 2.27));
  }

  // Two non-overlapping floor parts meet in a shallow scallop under
  // the glazing. The adjacent floor masks neither threshold nor timber.
  const seam = Array.from({ length: 97 }, (_, j): Point => {
    const u = (j / 96 - 0.5) * (w - 0.257);
    return point(b, u, 0.85 + 0.365 * Math.sin(0.87 * u - 0.41) + 0.074 * Math.sin(u * 2));
  });
  const side = w * 0.5 - 0.128;
  a.plane([...seam, point(b, side, d - 0.158), point(b, -side, d - 0.158)], y + 0.014, veneer(0xa87046));
  a.plane([point(b, -side, 0.004), point(b, side, 0.004), ...seam.reverse()], y + 0.014, skirt);

  // Diffusers, adjustable display heads, slot returns and a cut-off
  // cove run at the head of the two pointillist side walls.
  for (const k of [-1, 1]) {
    const u = k * (w * 0.5 - 0.717);
    a.block(b, u, h - 0.029, d * 0.51, 0.101, 0.042, d - 1.66, bulb);
    a.block(b, u - k * 0.152, h - 0.044, d * 0.51, 0.105, 0.11, d - 1.536, plaster);
  }
  for (let j = 0; j < 5; j++) {
    const z = 1.231 + j * 2.768;
    for (const x of [-9.125, -5.818, -2.951, 0, 2.951, 5.818, 9.125]) {
      if (j % 2 === 0 && x !== 0 && Math.abs(x) < 4) continue;
      const pos = locate(b, x, h - 0.014, z);
      a.round(...pos, 0.076, 0.027, dark, 12);
      a.round(pos[0], pos[1] - 0.016, pos[2], 0.049, 0.011, bulb, 12);
    }
    if (j === 4) continue;
    for (const x of [-7.982, 0, 7.982]) {
      a.block(b, x, h - 0.012, z + 1.17, 0.222, 0.017, 1.048, porcelain);
      for (const off of [-0.044, 0.044]) a.block(b, x + off, h - 0.023, z + 1.17, 0.033, 0.009, 1.004, black);
    }
  }
  for (let j = 0; j < 11; j++) {
    const u = (j - 5) * 1.41;
    const from: V3 = locate(b, u, h - 0.017, d - 2.322),
      tip: V3 = locate(b, u, h - 0.16, d - 2.16);
    a.tube(from, tip, 0.067, plaster, 9, 0.091);
    a.tube(tip, locate(b, u, h - 0.173, d - 2.145), 0.077, bulb, 9);
  }
}

// A glimpse from the opposite side of the court still reads as an
// open dining room. Near-sector batches replace this reduced silhouette.
export function waveProxy(a: Atelier, i: import('./fit').Item, y: number) {
  const { b, kind, depth: d } = i,
    w = b.width;
  if (kind === 'pod') {
    a.round(...locate(b, 0, y + 0.73, 0), 0.733, 0.076, plaster, 16);
    a.block(b, 0, y + 0.36, 0, 0.11, 0.72, 0.11, black);
    for (let j = 0; j < 23; j++) {
      const t = (j / 22 - 0.5) * 4.592 + (i.number % 5 < 2 ? 1 : -1) * (i.number < 4 ? -1 : 1) * Math.PI * 0.5;
      const h = 2.21 + 0.301 * Math.cos(j / 5);
      a.block(b, 1.466 * Math.sin(t), y + h / 2, 1.466 * Math.cos(t), 0.078, h, 0.078, 0x183752);
    }
  } else if (kind === 'banquette') {
    a.block(b, 0, y + 1.586, 1.023, w, 3.16, 0.079, 0x547c91);
    a.block(b, 0, y + 0.29, 0.643, w, 0.573, 0.513, 0x14547b);
    for (let j = 0; j < 6; j++) a.block(b, w * ((j + 0.5) / 6 - 0.5), y + 0.734, 0, 1.395, 0.071, 0.872, plaster);
  } else if (kind === 'cabinet') {
    for (let j = 0; j < 7; j++) {
      const h = 0.81 + 0.112 * Math.sin(j);
      a.block(b, (j - 3) * 0.455, y + h / 2, 0, 0.038, h, 0.038, plaster);
      a.block(b, (j - 3) * 0.455, y + h, 0, 0.432, 0.042, 0.341, plaster);
    }
  } else {
    const back = kind === 'kitchen';
    a.block(
      b,
      0,
      y + (back ? 1.61 : kind === 'seat' ? 0.232 : 0.451),
      0,
      w,
      back ? 3.22 : kind === 'seat' ? 0.44 : 0.89,
      kind === 'counter' ? d * 0.51 : d,
      veneer(0xae6b3b),
    );
    if (kind === 'seat') a.block(b, 0, y + 0.471, 0, w, 0.065, d, 0x236092);
  }
}
