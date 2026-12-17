import { surfaceBrand } from './campaignArtwork';
import { fineStock } from './fineDetails';
import {
  Atelier,
  axis,
  brass,
  Finish,
  glass,
  light,
  locate,
  nickel,
  paint,
  porcelain,
  steel,
  veneer,
  type Skin,
} from './atelier';
import { basin, tray } from './b2Dining';
import { terminal, type Joinery } from './casework';
import { menuCard } from './diningPrint';
import { rotated, type Item } from './fit';
import { form, leaf } from './forms';
import { geloraBody, geloraCream, geloraFrame, geloraPanRack, geloraServewares } from './igelora';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { Mill } from './studio';
import { rootseonCard, rootseonCounter, rootseonFinish, rootseonUnit } from './rootseon';
import { waveSoffit } from './sushiPlan';

const root = axis(0, 0),
  jade = paint(0x125c4e, Finish.ceramic, 0.31),
  moss = paint(0x0d3b32, Finish.enamel, 0.54);
const amber = light(0xffdb95, 1.59),
  bronze = steel(0x94683e, 0.44),
  oak = veneer(0xb87748);
const solid = paint(0xf1e7d7, Finish.granite, 0.37),
  rail = steel(0x41352d, 0.46);
const juice = [0xe5a632, 0xad5e2b, 0xd88c5d, 0x9fab5c, 0xefaba1].map((rgb) => paint(rgb, Finish.ceramic, 0.24));
const glazing = glass(0xb6e9ec, 0.145);
function colors(s: Space): [Skin, Skin] {
  if (s.use === 'bakery') return [veneer(0xa95932), paint(0x622817, Finish.enamel, 0.43)];
  if (s.id === 'L5-18') return [geloraBody, geloraFrame];
  if (s.use === 'dessert') return [paint(0xe0aa9c, Finish.ceramic, 0.29), paint(0x682b46, Finish.enamel, 0.46)];
  if (s.id === rootseonUnit) return [rootseonFinish.maple, rootseonFinish.burgundy];
  return [jade, moss];
}

// Keep the blade visible to guests stepping off the escalator. It hangs
// wholly over the counter, clear of both the landing and the glass rail.
export function marketFront(a: Atelier, d: Deck, s: Space, mill: Mill, fine: boolean) {
  const { front: b, depth, width: w } = s,
    y = d.y,
    [body, cap] = colors(s);
  const low = s.id === 'L5-19',
    back = low ? y + waveSoffit : d.soffit;
  const c = low ? 0.65 : s.use === 'dessert' ? 2 : 0.612;
  const bottom = y + (low ? 2.42 : 2.65),
    span = w - 0.19;
  const gelora = s.id === 'L5-18', cake = s.id === 'L5-17';
  const opal = gelora ? light(0xe7fff4, 1.12) : s.use === 'dessert' ? light(0xffe8d8, 1.54) : amber;
  const height = 0.36,
    run = s.use === 'dessert' ? depth - 0.27 : s.use === 'tea' ? 0.993 : 1.24;
  const h = bottom + height;
  form(
    a,
    b,
    0,
    bottom,
    c,
    [
      [0, span / 2, run / 2],
      [height, span / 2, run / 2],
    ],
    cap,
    28,
    0.2,
  );
  for (const k of [-1, 1]) {
    const v = c - k * (run / 2 + 0.008);
    const end = rotated(b, k * (span / 2 + 0.008), c, run, (k * Math.PI) / 2);
    if (s.id === rootseonUnit) {
      for (const u of [-w * .16, w * .16])
        mill.print.suppliedSign(s.id, a, b, u, bottom + .18, v, .332, k < 0);
      mill.print.suppliedSign(s.id, a, end, 0, bottom + .176, 0, .274);
    } else if (low) {
      mill.print.suppliedSign(s.id,a,b,0,bottom+.18,v,.302,k<0);
      mill.print.suppliedSign(s.id,a,end,0,bottom+.176,0,Math.min(run*.79/3,.26));
    } else {
      if (!((gelora || cake) && mill.print.suppliedSign(s.id, a, b, 0, bottom + .18, v, .305, k < 0)))
        mill.print.sign(a, b, 0, bottom + .178, v, w * .51, .273, surfaceBrand(s), 0xfff4d6, 3, 1.35, k < 0);
      if (!((gelora || cake) && mill.print.suppliedSign(s.id, a, end, 0, bottom + .18, 0, cake ? Math.min(.25, run*.79/3) : .305)))
        mill.print.sign(a, end, 0, bottom + .176, 0, run * .8, .203, surfaceBrand(s), 0xfff3e6, 3, 1.75);
    }
    for (const x of [-0.364, 0.364]) {
      const u = x * span;
      a.block(b, u, (back + h) / 2, c + k * run * 0.31, 0.033, back - h, 0.033, rail);
    }
  }
  if (!fine) return;
  a.rug(b, 0, y + 0.016, depth * 0.5, w - 0.046, depth - 0.034, paint(0x877667, Finish.granite, 0.58));
  const wide = s.use === 'dessert';
  for (const k of [-1, 1]) {
    const z = c + k * (run / 2 - 0.123);
    a.block(b, 0, bottom - 0.015, z, span - 0.46, 0.024, 0.037, opal);
    for (const x of [-1, 1]) {
      const u = x * span * 0.332;
      a.block(b, u, bottom + 0.181, c + k * (run / 2 + 0.002), span * 0.174, 0.024, 0.013, bronze);
      a.block(b, u, bottom + 0.222, c + k * (run / 2 + 0.002), span * 0.126, 0.007, 0.011, opal);
    }
  }
  for (const k of [-1, 1]) {
    const v = wide ? c + k * (run / 2 - 0.116) : c;
    const u = k * (span / 2 - 0.475),
      H = wide ? 0.83 : 0.98;
    a.block(b, u, bottom - H / 2, v, 0.536, H, 0.066, rail);
    for (const face of [-1, 1]) {
      if (!gelora) {
        if (s.id === rootseonUnit)
          rootseonCard(a, b, u, bottom - H / 2, v + face * .036, .492, H - .046, mill, face > 0);
        else menuCard(a, b, u, bottom - H / 2, v + face * .036, .492, H - .046, s.use, face > 0);
        continue;
      }
      const front = v + face * .036;
      a.face(b, u, bottom - H / 2, front, .492, H - .046, geloraFrame, undefined, face > 0);
      mill.print.suppliedSign(s.id, a, b, u, bottom - .206, front + face * .002, .14, face > 0);
      const lines = k < 0 ? ['GELATO', 'SỮA • HẠT'] : ['SORBET', 'TRÁI CÂY'];
      for (let j = 0; j < lines.length; j++) {
        mill.print.sign(a, b, u, bottom - .431 - .114 * j, front + face * .004,
          .397, j ? .055 : .09, lines[j], j ? 0xf5b8b7 : 0xffedd0, 3, .64, face > 0);
      }
    }
  }
  if (!wide) {
    const edge = rotated(b, span / 2 - 0.048, c, 0.81, Math.PI / 2);
    // A separate cut-out food graphic at the end of the suspended sign.
    a.block(edge, 0, bottom - 0.392, 0, 0.71, 0.802, 0.063, body);
    if (s.id === rootseonUnit) rootseonCard(a, edge, 0, bottom - .397, -.036, .646, .646, mill);
    else menuCard(a, edge, 0, bottom - 0.397, -0.036, 0.646, 0.646, s.use, false, true);
    a.block(edge, 0, bottom - 0.794, 0, 0.69, 0.023, 0.072, brass);
  }
}
function carafe(a: Atelier, tone: number) {
  const color = juice[tone];
  a.round(0, 0.012, 0, 0.112, 0.024, rail, 16);
  for (const k of [-1, 1]) a.box(k * 0.073, 0.104, 0, 0.021, 0.17, 0.129, bronze);
  a.round(0, 0.179, 0, 0.121, 0.04, bronze, 16);
  a.round(0, 0.348, 0, 0.117, 0.311, color, 18, 0.12);
  a.round(0, 0.351, 0, 0.124, 0.321, glazing, 18, 0.127);
  a.round(0, 0.512, 0, 0.131, 0.024, bronze, 16, 0.103);
  a.round(0, 0.54, 0, 0.036, 0.039, rail, 9);
  for (const k of [-1, 1]) {
    a.tube([0, 0.229, k * 0.081], [0, 0.229, k * 0.167], 0.016, nickel, 7);
    a.round(0, 0.214, k * 0.157, 0.014, 0.054, nickel, 7);
    a.box(0, 0.264, k * 0.158, 0.048, 0.032, 0.021, rail);
    a.box(0, 0.368, k * 0.121, 0.098, 0.057, 0.009, porcelain);
    a.box(0, 0.368, k * 0.126, 0.063, 0.009, 0.004, moss);
  }
  for (let j = 0; j < 7; j++) {
    const t = j * 2.4;
    a.oval(
      0.109 * Math.cos(t),
      0.26 + j * 0.031,
      0.106 * Math.sin(t),
      0.029,
      0.031,
      0.019,
      j % 2 ? 0xfcedae : 0xf28c41,
      8,
      4,
    );
  }
}
export function tumbler(a: Atelier, n: number) {
  const tea = juice[n % 5];
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0, 0.037, 0.037],
      [0.011, 0.041, 0.041],
      [0.15, 0.053, 0.053],
      [0.157, 0.054, 0.054],
    ],
    tea,
    12,
  );
  for (let j = 0; j < 5; j++)
    a.box(Math.sin(j * 2.4) * 0.03, 0.155, Math.cos(j * 2.4) * 0.03, 0.021, 0.016, 0.026, 0xffe6b1, j);
  a.round(0, 0.166, 0, 0.056, 0.012, porcelain, 12);
  a.tube([0, 0.165, 0], [0.018, 0.245, 0], 0.004, 0xe5ca9c, 5);
  a.round(0, 0.085, 0, 0.049, 0.058, jade, 12, 0.052);
  a.tube([0, 0.085, -0.049], [0, 0.085, -0.053], 0.018, porcelain, 9);
}
function produce(a: Atelier, n: number) {
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0, 0.143, 0.115],
      [0.075, 0.196, 0.157],
      [0.081, 0.18, 0.141],
    ],
    oak,
    17,
    0.48,
  );
  for (let j = 0; j < 13; j++) {
    const t = j * 2.4,
      r = j > 8 ? 0.061 : 0.133,
      x = Math.cos(t) * r,
      z = 0.8 * Math.sin(t) * r;
    a.oval(
      x,
      0.109 + (j > 8 ? 0.061 : 0),
      z,
      0.046,
      0.045,
      0.046,
      n ? (j % 2 ? 0xc5cc41 : 0x698644) : j % 2 ? 0xeb762c : 0xffbe3d,
      8,
      4,
    );
  }
  for (let k = 0; k < 4; k++) leaf(a, root, 0.024, 0.16, 0.024, 0.106, 0.032, 0.05, 0.044, k * 1.04, 0x458545);
}
function caseGlass(a: Atelier, b: Bay, x: number, y: number, w: number, depth: number, h: number) {
  const front = -depth * 0.5;
  a.block(b, x, y + h + 0.019, 0, w, 0.044, depth + 0.019, brass);
  a.block(b, x, y + h - 0.012, front + 0.059, w - 0.045, 0.021, 0.043, amber);
  a.block(b, x, y + h * 0.5, front, w, h, 0.014, glazing);
  for (const k of [-1, 1]) {
    a.block(b, x + k * w * 0.5, y + h * 0.5, 0, 0.016, h, depth, glazing);
    for (const m of [-1, 1]) a.block(b, x + k * w * 0.5, y + h * 0.5, m * depth * 0.5, 0.024, h, 0.024, bronze);
  }
}
function gelato(a: Atelier, n: number) {
  const colors = [0x962d2a, 0x86482f, 0xabcf7b, 0xffc95f, 0xffe9cd, 0xdd828a];
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.208;
    a.box(x, 0.035, 0, 0.199, 0.069, 0.363, nickel);
    a.box(x, 0.069, 0, 0.175, 0.008, 0.34, colors[(j + n) % 6]);
    for (let k = 0; k < 4; k++)
      a.oval(x, 0.079, (k - 1.5) * 0.08, 0.086, 0.057 - 0.009 * (k % 2), 0.058, colors[(j + n) % 6], 9, 4);
    a.tube([x, 0.086, 0.119], [x + 0.053, 0.224, 0.156], 0.008, porcelain, 5);
    a.box(x, 0.125, -0.193, 0.129, 0.063, 0.01, rail);
    a.box(x, 0.125, -0.2, 0.088, 0.008, 0.005, porcelain);
  }
}
export function marketItem(c: Joinery, i: Item) {
  const { a, y, s } = c,
    { b, depth: d, number: n } = i,
    w = b.width,
    top = y + 1.001,
    [body, cap] = colors(s);
  const pastry = s.use === 'bakery',
    tea = s.use === 'tea';
  const edge = -d / 2;
  const gelora = s.id === 'L5-18';
  a.block(b, 0, y + 0.095, 0, w - 0.146, 0.162, d - 0.138, rail);
  form(
    a,
    b,
    0,
    y + 0.15,
    0,
    [
      [0, w / 2 - 0.024, d / 2 - 0.03],
      [0.77, w / 2 - 0.024, d / 2 - 0.03],
    ],
    body,
    24,
    0.175,
  );
  form(
    a,
    b,
    0,
    top - 0.081,
    0,
    [
      [0, w / 2 - 0.022, d / 2 - 0.021],
      [0.012, w / 2, d / 2],
      [0.081, w / 2, d / 2],
    ],
    s.id === rootseonUnit ? rootseonFinish.topWood : gelora ? geloraCream : solid,
    24,
    0.185,
  );
  for (const k of [-1, 1]) {
    const t = k * (d / 2 - 0.024);
    for (let j = 0; j < Math.floor((w - 0.54) / 0.099); j++) {
      const u = 0.099 * j - w / 2 + 0.34;
      a.block(b, u, y + 0.525, t, 0.019, 0.736, 0.024, j % 3 === 0 ? bronze : cap);
    }
    a.block(b, 0, y + 0.909, t, w - 0.491, 0.026, 0.025, amber);
    if (s.id === rootseonUnit) continue; // Plaque and artwork added on both sides by its counter finish.
    a.block(b, 0, y + 0.551, t + k * 0.019, 1.447, 0.353, 0.054, cap);
    if (s.id==='L5-19') c.mill.print.suppliedSign(s.id,a,b,0,y+.553,t+k*.050,.282,k>0);
    else if (!((gelora || (s.id==='L5-17' && !n)) && c.mill.print.suppliedSign(s.id,a,b,0,y+.553,t+k*.05,gelora ? .28 : .309,k>0)))
    c.mill.print.sign(
      a,
      b,
      0,
      y + 0.553,
      t + k * 0.05,
      1.273,
      0.189,
      n ? (tea ? 'NHẬN NƯỚC' : 'NHẬN MÓN') : 'GỌI MÓN',
      0xffe8c0,
      3,
      0.95,
      k > 0,
    );
  }
  if (!n) terminal(a, b, -w * 0.185, top, -0.017);
  if (s.id === rootseonUnit) return rootseonCounter(c, i, top);
  if (gelora) {
    const x = (n ? -1 : 1) * w * .167;
    caseGlass(a, b, x, top, 2.184, .726, .457);
    geloraPanRack(a, b, x, top, !!n);
    geloraServewares(a, b, n ? w * .281 : -w * .361, top, !!n);
    return;
  }
  if (n) {
    const h = top + 0.021;
    a.block(b, w * 0.18, top + 0.01, -0.042, 1.043, 0.02, 0.413, oak);
    if (tea)
      for (let j = 0; j < 5; j++)
        c.put(
          'L5 iced tea ' + (j % 3),
          (k) => tumbler(k, j % 3),
          b,
          w * 0.18 + (j - 2) * 0.173,
          h,
          -0.064 + 0.093 * (j % 2),
        );
    else c.put('L5 pastry 1', (k) => tray(k, 1), b, w * 0.18, h, -0.042, 0.947, 1, 0.91);
  }
  if (tea) {
    if (!n) {
      if(s.id==='L5-19') fineStock(c,s.id,b,-w*.18,top,edge+.159,.72,n);
      for (let j = 0; j < 3; j++)
        c.put('L5 infusion ' + j, (a) => carafe(a, j), b, 0.353 + 0.367 * j, top, -0.017);
      for (let k = 0; k < 2; k++)
        c.put('L5 fresh ' + k, (a) => produce(a, k), b, -0.106 + 0.411 * k, top, edge + 0.183, 0.872, 0.87, 0.855);
    } else {
      c.put(
        'L5 sink',
        basin,
        b,
        -0.836,
        top,
        0.023,
        1,
        1,
        1,
        Math.PI,
      );
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 5 + j * 2; k++)
          a.round(
            ...locate(b, -0.276 + 0.125 * j, top + 0.063 + k * 0.013, 0.14),
            0.039,
            0.126,
            porcelain,
            9,
            0.052,
          );
      const flag = rotated(b, w * 0.361, -0.305, 0.42, -0.22);
      a.block(flag, 0, top + 0.177, 0, 0.289, 0.354, 0.027, cap);
      if(s.id==='L5-19') c.mill.print.suppliedSign(s.id,a,flag,0,top+.177,-.016,.087);
      else menuCard(a, flag, 0, top + 0.177, -0.016, 0.262, 0.315, s.use, false, true);
    }
  } else {
    const x = (n ? -1 : 1) * w * 0.167;
    if (pastry) {
      caseGlass(a, b, x, top, 2.003, 0.733, 0.611);
      a.block(b, x, top + 0.286, 0, 1.947, 0.018, 0.681, glazing);
      for (const k of [-1, 1])
        for (let j = 0; j < 2; j++) {
          const flavor = (n + (k > 0 ? 1 : 0) + j) % 3;
          c.put('L5 pastry ' + flavor, (a) => tray(a, flavor), b, x + 0.47 * k, top + (j ? 0.295 : 0), -0.053);
        }
    } else {
      caseGlass(a, b, x, top, 2.184, 0.726, 0.457);
      for (let j = 0; j < 2; j++)
        c.put('L5 gelato ' + (n * 2 + j), (a) => gelato(a, n * 2 + j), b, x + (j - 0.5) * 1.055, top, 0);
    }
  }
}
