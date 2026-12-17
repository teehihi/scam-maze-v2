import { gogiCabinet, gogiHouseUnit, gogiTile } from './gogiHouse';
import {
  Atelier,
  axis,
  black,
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
} from './atelier';
import { basin, brothLine, coffeeMachine, stackKitchen } from './b2Dining';
import { terminal, type Joinery } from './casework';
import { diningCeiling } from './diningFront';
import { menuCard } from './diningPrint';
import { sorinBackplate, sorinMeal, sorinTill, sorinUnit } from './sushiSorin';
import { asanomoriCover, asanomoriMenu, asanomoriUnit } from './asanomori';
import { boteyoriBackbar, boteyoriCard, boteyoriFlatTop, boteyoriMeal, boteyoriPrep, boteyoriUnit } from './boteyori';
import { tamonariBackbar, tamonariBlancher, tamonariCard, tamonariMeal, tamonariPrep, tamonariUnit } from './tamonari';
import { rotated, type Item } from './fit';
import { form, leaf } from './forms';
import type { Bay } from './geometry';
import { sashimi } from './sushiService';

const root = axis(0, 0),
  trim = steel(0x635148, 0.36),
  iron = steel(0x272428, 0.54),
  rim = steel(0x908f89, 0.39);
const bronze = steel(0xac7549, 0.4),
  rail = steel(0x554740, 0.43);
const lit = light(0xffdfa6, 1.88),
  ember = light(0xf16e25, 1.46),
  wood = veneer(0x9c5737);
const jade = paint(0x1b4442, Finish.ceramic, 0.25),
  card = paint(0x422629, Finish.enamel, 0.65);
const bowl = paint(0x265665, Finish.ceramic, 0.28),
  stock = paint(0xab4e19, Finish.enamel, 0.22);
const straw = paint(0xfed282, Finish.enamel, 0.57);
const tau = 2 * Math.PI;
const verdant = [0x345332, 0x879437, 0x618f36];
function noodles(a: Atelier, n: number) {
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0, 0.071, 0.071],
      [0.012, 0.076, 0.076],
      [0.046, 0.117, 0.117],
      [0.108, 0.144, 0.144],
      [0.113, 0.146, 0.146],
      [0.113, 0.137, 0.137],
      [0.087, 0.132, 0.132],
    ],
    [bowl, jade, porcelain][n],
    18,
  );
  a.round(0, 0.101, 0, 0.142, 0.008, porcelain, 18, 0.145);
  a.round(0, 0.094, 0, 0.134, 0.004, [stock, 0xd8a745, 0xa64821][n], 18);
  for (let j = 0; j < 4; j++) {
    const r = 0.039 + j * 0.014;
    const noodle = (i: number): [number, number, number] => [
      r * Math.sin(i * 0.571 + j),
      0.097 + 0.007 * Math.cos(i * 1.71),
      r * Math.cos(i * 0.571 + j),
    ];
    for (let i = 0; i < 10; i++) a.tube(noodle(i), noodle(i + 1), 0.0035, straw, 4, 0.0035, false);
  }
  for (const k of [-1, 1]) {
    a.oval(0.072, 0.108, k * 0.039, 0.032, 0.017, 0.041, porcelain, 10, 4);
    a.oval(0.074, 0.122, k * 0.039, 0.018, 0.009, 0.019, 0xf9a11f, 8, 3);
    a.tube([-0.15, 0.123, -0.062 + k * 0.01], [0.119, 0.122, -0.107 + k * 0.01], 0.004, wood, 6, 0.003);
    if (n === 2) {
      for (let t = 0; t < 2; t++) {
        const x = -0.035 - t * 0.04;
        a.oval(x, 0.117, k * 0.046, 0.032, 0.024, 0.024, 0xffd88e, 8, 4);
        a.oval(x, 0.138, k * 0.046, 0.012, 0.011, 0.013, 0xf3d99e, 6, 3);
      }
    } else
      for (let t = 0; t < 3; t++)
        a.oval(
          -0.067 + t * 0.012,
          0.106 + t * 0.006,
          k * 0.044,
          0.041,
          0.007,
          0.027,
          n ? 0xe9bf87 : 0xae4731,
          9,
          3,
        );
  }
  for (let j = 0; j < 8; j++)
    leaf(a, root, 0.006, 0.103, 0.034, 0.057, 0.014, 0.029, 0.016, (tau * j) / 8, 0x71ad35);
}
function skewer(a: Atelier, n: number) {
  a.box(0, 0.074, 0, 0.012, 0.013, 0.351, wood);
  for (let i = 0; i < 5; i++) {
    const v = (i - 2) * 0.053 + 0.028;
    if ((i + n) % 3 === 1) {
      a.box(0, 0.079, v, 0.07, 0.048, 0.027, i ? 0xc74b23 : 0x749541, 0.07 * i);
    } else {
      a.oval(0, 0.078, v, 0.046, 0.037, 0.038, 0xb95826, 7, 4);
      for (const k of [-1, 1]) a.box(0.003, 0.113, v + 0.01 * k, 0.042, 0.004, 0.004, 0x65291c, 0.13);
    }
  }
}
// Rib platter, grilled sweet corn and garnishes share the pass but use
// separate serving ware. Keep the underside of every dish at table height.
function platter(a: Atelier, kind: number) {
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0, 0.15, 0.102],
      [0.019, 0.187, 0.132],
      [0.029, 0.204, 0.144],
      [0.03, 0.196, 0.137],
      [0.021, 0.181, 0.12],
    ],
    kind === 1 ? porcelain : iron,
    16,
  );
  if (kind === 1) {
    for (let j = -1; j <= 1; j++) {
      const x = 0.073 * j;
      a.oval(x, 0.052, -0.018, 0.049, 0.032, 0.096, 0x9b401f, 9, 4);
      a.oval(x, 0.056, 0.075, 0.015, 0.013, 0.044, 0xecd3a4, 7, 3);
      for (let k = -1; k <= 1; k++)
        a.box(x + 0.003, 0.083 - 0.004 * k * k, -0.023 + 0.033 * k, 0.066, 0.004, 0.006, 0x581e14, 0.252);
    }
  } else {
    for (const k of [-1, 1]) {
      for (let j = -5; j <= 5; j++) {
        const x = j * 0.023;
        a.tube(
          [x - 0.012, 0.073, k * 0.048],
          [x + 0.012, 0.073, k * 0.048],
          0.046,
          j % 4 === k ? 0xc77019 : 0xffc138,
          9,
          0.042,
        );
        if (j % 3 !== k)
          a.oval(x, 0.116, k * 0.048 + 0.009, 0.009, 0.004, 0.016, j % 2 ? 0xa64417 : 0xffed8a, 6, 3);
      }
    }
  }
  for (let k = 0; k < 6; k++) leaf(a, root, 0.127, 0.031, -0.043, 0.068, 0.018, 0.047, 0.037, 0.52 * k, 0x78ae37);
  for (let j = 0; j < 3; j++)
    a.oval(-0.139, 0.054, 0.028 * j, 0.022, 0.022, 0.022, j === 1 ? 0xffb32f : 0xe83f25, 7, 4);
}
function splitPot(a: Atelier) {
  a.round(0, 0.016, 0, 0.128, 0.032, iron, 16, 0.162);
  a.round(0, 0.083, 0, 0.155, 0.114, rim, 20, 0.174);
  a.round(0, 0.143, 0, 0.179, 0.014, nickel, 20);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const onArc = (i: number): [number, number, number] => [
        0.169 * Math.sin((i * Math.PI) / 12) * sign,
        0.151,
        0.169 * Math.cos((i * Math.PI) / 12),
      ];
      a.quad([0, 0.151, 0], onArc(j), onArc(j + 1), [0, 0.151, 0], sign < 0 ? stock : 0xedbc62);
    }
    a.box(sign * 0.182, 0.108, 0, 0.063, 0.027, 0.094, iron);
    for (let j = -1; j <= 1; j++) {
      a.oval(
        sign * (0.104 - 0.021 * Math.abs(j)),
        0.156,
        j * 0.071,
        0.039,
        0.019,
        0.029,
        sign < 0 ? 0xf6d8ab : 0xb9895c,
        9,
        4,
      );
      leaf(a, root, 0.051 * sign, 0.153, 0, 0.079, 0.024, 0.019, 0.018, j * 1.684, 0x749139);
    }
  }
  a.box(0, 0.155, 0, 0.012, 0.027, 0.349, nickel);
}
function charcoal(a: Atelier) {
  a.box(0, 0.036, 0, 1.164, 0.072, 0.668, iron);
  a.box(0, 0.076, 0, 1.118, 0.012, 0.617, ember);
  for (let i = 0; i < 17; i++) a.box((i - 8) * 0.067, 0.099, 0, 0.043, 0.036, 0.659, black);
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.148;
    a.oval(x, 0.15, 0.024, 0.059, 0.045, 0.142, 0xb75931, 8, 4);
    for (let k = -2; k <= 2; k++) a.box(x, 0.192, k * 0.036, 0.076, 0.003, 0.009, 0x643124, 0.265);
    a.box(x, 0.142, -0.182, 0.016, 0.016, 0.358, wood);
  }
  for (let k = -2; k <= 2; k++) a.tube([k * 0.197, 0.039, -0.33], [k * 0.197, 0.039, -0.37], 0.024, nickel, 8);
}
export function meal(c: Pick<Joinery, 'put' | 's'>, b: Bay, u: number, h: number, v: number, yaw = 0, order = 0) {
  const use = c.s.use,
    n = (order + c.s.variant) % 3;
  if(c.s.id===sorinUnit) return sorinMeal(c,b,u,h,v,yaw,order);
  if(c.s.id===boteyoriUnit) return boteyoriMeal(c,b,u,h,v,yaw,n);
  if(c.s.id===tamonariUnit) return tamonariMeal(c,b,u,h,v,yaw,n);
  if (c.s.id===asanomoriUnit) {
    // Seasonal personal lidded stock and an occasional original divided broth.
    if (order===0) c.put('ASANOMORI divided two broths',splitPot,b,u,h,v,1,1,1,yaw);
    else asanomoriCover(c,b,u,h,v,n,true);
    return;
  }
  if (use === 'sushi') {
    c.put('L5 tasting ' + n, (a) => sashimi(a, n), b, u, h, v, 0.92, 0.92, 0.92, yaw);
  } else if (use === 'grill' && n) {
    c.put('L5 charcoal platter ' + n, (a) => platter(a, n), b, u, h, v, 1, 1, 1, yaw);
  } else if (use === 'grill') {
    c.put(
      'L5 lacquer tray',
      (a) => {
        form(
          a,
          root,
          0,
          0,
          0,
          [
            [0, 0.155, 0.103],
            [0.023, 0.198, 0.163],
            [0.027, 0.181, 0.148],
          ],
          jade,
          12,
          0.42,
        );
        for (let k = -1; k <= 1; k++) {
          const x = 0.108 * k;

          // Narrow rails catch drips below each skewer.
          a.box(x, 0.036, 0, 0.087, 0.016, 0.205, 0x984426);
        }
      },
      b,
      u,
      h,
      v,
      1,
      1,
      1,
      yaw,
    );
    const at = rotated(b, u, v, 0.4, -yaw);
    for (let k = -1; k <= 1; k++)
      c.put('L5 skewer ' + Math.abs(k), (a) => skewer(a, Math.abs(k)), at, k * 0.108, h, 0);
  } else if (use === 'dining') {
    c.put('L5 shared hot pot', splitPot, b, u, h, v, 1, 1, 1, yaw);
  } else {
    c.put('L5 noodle bowl ' + n, (a) => noodles(a, n), b, u, h, v, 1, 1, 1, yaw);
  }
}
export function cookLine(c: Joinery, i: Item) {
  const { a, s, y, st } = c,
    { b, depth: d, number: n } = i,
    w = b.width,
    edge = -d / 2;
  const grill = s.use === 'grill',
    cold = s.use === 'sushi',
    coffee = s.use === 'cafe',
    hot = !cold && !coffee;
  const mid = y + 0.947;
  a.block(b, 0, y + 0.081, 0, w - 0.085, 0.138, d - 0.061, iron);
  a.block(b, 0, y + 0.514, 0, w - 0.026, 0.791, d - 0.041, hot ? rim : st.cabinetry);
  a.block(b, 0, mid - 0.036, 0, w, 0.072, d, hot ? nickel : porcelain);
  const panels = Math.round(w / 0.72);
  for (let j = 0; j < panels; j++) {
    const x = ((j - (panels - 1) / 2) * w) / panels;
    a.block(b, x, y + 0.494, edge + 0.009, w / panels - 0.029, 0.719, 0.039, hot ? nickel : wood);
    a.block(b, x, y + 0.753, edge - 0.025, 0.302, 0.021, 0.049, trim);
  }
  a.block(b, 0, y + 1.854, d / 2 - 0.061, w - 0.013, 1.833, 0.094, hot ? st.backing : st.cabinetry);
  const half = w * 0.227;
  if (s.id===boteyoriUnit && n%2===1) {
    c.put('BOTEYORI cabbage and spice mise',a=>boteyoriPrep(a,n),b,-half,mid,-.031);
  } else if (s.id===tamonariUnit && n%2===1) {
    c.put('TAMONARI UDON tempura mise',tamonariPrep,b,-half,mid,-.033);
  } else if (hot && n % 2 === 1) {
    // The second module is a prep sink and chopping board. A second
    // extractor here would repeat the entire cook line at the same pitch.
    a.block(b, -half, mid + 0.023, -0.042, 1.043, 0.046, 0.56, wood);
    for (let k = -1; k <= 1; k++) {
      const u = -half - k * 0.127;
      a.round(...locate(b, u, mid + 0.109, -0.096), 0.046, 0.129, 0xd9e2c8, 9, 0.061);
      for (let j = 0; j < 6; j++)
        leaf(a, b, u, mid + 0.115, -0.096, 0.118, 0.036, 0.168, 0.031, j * 1.047, verdant[j % 3]);
    }
    for (let j = 0; j < 2; j++) {
      const h = y + 1.532 + j * 0.303;
      a.block(b, -half, h, 0.077, w * 0.415, 0.042, 0.384, wood);
      for (let k = -2; k <= 2; k++) {
        const pt = locate(b, -half + 0.237 * k, h + 0.092, 0.074);
        a.round(...pt, 0.091, 0.143, porcelain, 11, 0.073);
        a.round(pt[0], pt[1] + 0.081, pt[2], 0.078, 0.025, j === 0 ? wood : iron, 11);
        a.block(b, -half + 0.237 * k, h + 0.097, -0.012, 0.048, 0.081, 0.013, k % 2 ? jade : card);
      }
    }
  } else if (hot) {
    c.put(
      s.id===boteyoriUnit ? 'BOTEYORI loaded flat-top '+n : s.id===tamonariUnit ? 'TAMONARI UDON blanching baskets' : grill ? 'L5 grill' : 'L5 stock ' + (n % 2),
      s.id===boteyoriUnit ? (a)=>boteyoriFlatTop(a,n%3) : s.id===tamonariUnit ? tamonariBlancher : grill ? charcoal : (a) => brothLine(a, n % 2),
      b,
      -half,
      mid,
      -0.051,
    );
    // A folded extractor covers the flames. Its filter bank is visible
    // from the host desk instead of a blank band over the servery.
    const h = y + 2.112,
      span = w * 0.49;
    a.block(b, -half, h, 0.004, span, 0.297, 0.847, grill ? iron : nickel);
    a.block(b, -half, h + 0.694, 0.173, span * 0.47, 1.137, 0.384, rim);
    a.block(b, -half, h - 0.152, -0.39, span, 0.035, 0.053, lit);
    for (let j = -4; j <= 4; j++)
      a.block(b, -half + span * j * 0.091, h - 0.157, 0.019, 0.035, 0.021, 0.595, black);
    for (const k of [-1, 1]) {
      a.block(b, -half + k * (span * 0.5 - 0.045), h - 0.013, -0.421, 0.035, 0.254, 0.046, trim);
    }
    if (!grill)
      for (let j = 0; j < 4; j++) {
        const x = -half - 0.478 + j * 0.289;
        a.round(...locate(b, x, y + 1.695, 0.232), 0.068, 0.124, rim, 9);
        a.round(...locate(b, x, y + 1.753, 0.232), 0.071, 0.012, nickel, 9);
        a.block(b, x, y + 1.848, 0.242, 0.016, 0.173, 0.016, iron);
      }
  } else if (coffee) c.put('L5 coffee', (a) => coffeeMachine(a, false), b, -half, mid, -0.073);
  else {
    for (let j = -1; j <= 1; j++) meal(c, b, -half + j * 0.456, mid, -0.083, 0.015 * j, j + 1);
    a.block(b, -half, y + 1.23, -0.372, w * 0.442, 0.543, 0.017, glass());
    a.block(b, -half, y + 1.525, 0, w * 0.45, 0.069, 0.794, wood);
    for (const k of [-1, 1]) a.block(b, -half + k * w * 0.215, y + 1.236, -0.371, 0.028, 0.577, 0.028, brass);
  }
  if(n===1 && s.id===sorinUnit) sorinBackplate(a,b,w,y,d,c.mill);
  if(s.id===boteyoriUnit) boteyoriBackbar(c,i);
  else if(s.id===tamonariUnit) tamonariBackbar(c,i);
  if (n % 2 === 0) c.put('L5 sink', basin, b, half, mid, -0.045);
  else c.put('L5 kitchen ' + (n % 3), (a) => stackKitchen(a, n % 3), b, half, mid, -0.024);
  for (let j = 0; j < 2; j++) {
    const v = 0.178,
      h = y + 1.536 + j * 0.398;
    a.block(b, half, h, v, w * 0.429, 0.049, 0.398, st.trim);
    a.block(b, half, h - 0.03, -0.001, w * 0.416, 0.019, 0.026, lit);
    for (const k of [-1, 1]) {
      const kind = (n + j + (k > 0 ? 1 : 0)) % 3;
      c.put(
        'L5 kitchen ' + kind,
        (a) => stackKitchen(a, kind),
        b,
        half + k * w * 0.098,
        h + 0.0245,
        v,
        0.83,
        0.91,
        0.86,
      );
    }
  }
}
export function hotPass(c: Joinery, i: Item) {
  const { a, s, y, st, mill } = c,
    { b, depth: d } = i,
    w = b.width,
    edge = -d / 2;
  const grilled = s.use === 'grill',
    coffee = s.use === 'cafe',
    cold = s.use === 'sushi';
  const skin = s.id===sorinUnit || s.id===boteyoriUnit || s.id===tamonariUnit ? st.fascia : grilled ? iron : coffee ? jade : cold ? wood : paint(0x8b3425, Finish.tile, 0.378);
  const top = y + 1.016;
  a.block(b, 0, y + 0.092, 0, w - 0.152, 0.16, d - 0.132, black);
  a.block(b, 0, y + 0.537, 0, w - 0.034, 0.804, d - 0.046, skin);
  a.block(b, 0, y + 0.935, 0, w, 0.026, d - 0.035, lit);
  a.block(b, 0, y + 0.982, 0, w, 0.068, d, cold ? st.top : porcelain);
  a.block(b, 0, y + 0.21, edge + 0.019, w - 0.053, 0.031, 0.028, brass);
  const n = Math.floor(w / 0.163);
  for (let j = 0; j < n; j++)
    a.block(b, (j - (n - 1) * 0.5) * 0.162, y + 0.546, edge + 0.012, 0.022, 0.724, 0.031, s.id===boteyoriUnit || s.id===tamonariUnit ? st.cabinetry : grilled ? wood : trim);
  const left = -w * 0.337,
    right = -left;
  for (const x of [left, right]) {
    a.block(b, x, y + 0.591, edge - 0.027, 1.416, 0.378, 0.058, card);
    if(s.id===sorinUnit && x<0){ sorinTill(a,b,x,y+.594,edge-.060,mill); continue; }
    if((s.id===boteyoriUnit || s.id===tamonariUnit) && mill.print.suppliedSign(s.id,a,b,x,y+.596,edge-.065,.251)) continue;
    if((s.id==='L5-23' || s.id===gogiHouseUnit) && x<0 && mill.print.suppliedSign(s.id,a,b,x,y+.594,edge-.062,.301)) continue;
    mill.print.sign(
      a,
      b,
      x,
      y + 0.594,
      edge - 0.062,
      1.247,
      0.209,
      x < 0 ? 'GỌI MÓN' : 'NHẬN MÓN',
      0xffdfb5,
      3,
      1.064,
    );
  }
  terminal(a, b, left, top, -0.026);
  if (coffee) c.put('L5 coffee', (a) => coffeeMachine(a, false), b, 0, top, 0, 1.1, 1.1, 1.1, Math.PI);
  const span = w * 0.413;
  if (!coffee) {
    a.block(b, 0, top + 0.304, edge + 0.049, span, 0.608, 0.015, glass(0xa4cfcb, 0.172));
    a.block(b, 0, top + 0.625, 0, span + 0.066, 0.046, d - 0.082, st.cabinetry);
    a.block(b, 0, top + 0.598, edge + 0.153, span - 0.045, 0.022, 0.042, lit);
    for (const k of [-1, 1]) a.block(b, k * span * 0.5, top + 0.3, edge + 0.048, 0.03, 0.605, 0.031, bronze);
    // Leave worktop around the plates and a clean set of bowls for the
    // next orders. A finished dish is slid forward to the handover tray.
    const count = Math.min(5, Math.floor((span - 0.86) / 0.617));
    for (let j = 0; j < count; j++) {
      const x = -0.5 * span + 0.359 + j * 0.611;
      meal(c, b, x, top, j % 2 ? 0.136 : -0.162, j % 2 ? 0.105 : -0.061, j);
    }
    c.put('L5 kitchen 2', (a) => stackKitchen(a, 2), b, span * 0.5 - 0.52, top, 0.124, 0.87, 1, 0.92);
    const ledge = span * 0.5 - 0.522;
    a.block(b, ledge, top + 0.016, -0.188, 0.826, 0.032, 0.184, st.cabinetry);
    for (let j = -2; j <= 2; j++) {
      a.round(...locate(b, ledge + j * 0.149, top + 0.102, -0.186), 0.063, 0.14, j % 2 ? jade : porcelain, 9);
      a.round(...locate(b, ledge + j * 0.149, top + 0.183, -0.186), 0.066, 0.026, trim, 9);
    }
  }
  // A runner can pick up the tray from the other side of the pass.
  a.block(b, right, top + 0.016, -0.063, 1.058, 0.032, 0.509, wood);
  if (coffee)
    for (let j = -1; j <= 1; j++)
      a.round(...locate(b, right + j * 0.253, top + 0.09, -0.067), 0.057, 0.117, porcelain, 10, 0.068);
  else for (const k of [-1, 1]) meal(c, b, right + k * 0.244, top + 0.032, -0.065, 0.034 * k, k + 1);
  for (const k of [-1, 1]) {
    const x = right * k,
      high = y + 2.515;
    const post = (u: number) =>
      a.block(
        b,
        u,
        (y + diningCeiling + high + 0.122) / 2,
        0.12,
        0.018,
        y + diningCeiling - high - 0.122,
        0.018,
        rail,
      );
    post(x - 0.274);
    post(x + 0.274);
    a.block(b, x, high, 0.12, 0.927, 0.263, 0.076, card);
    mill.print.sign(a, b, x, high, 0.079, 0.837, 0.166, k < 0 ? 'GỌI MÓN' : 'NHẬN MÓN', 0xffeacc, 3, 1.29);
  }
}

export function host(c: Joinery, i: Item) {
  const { a, y, st, s, mill } = c,
    { b, depth: d } = i;
  const w = b.width;
  if(s.id===gogiHouseUnit){
    a.block(b,0,y+.105,0,w-.12,.16,d-.098,iron);
    a.block(b,0,y+.561,0,w-.035,.855,d-.039,gogiCabinet);
    a.block(b,0,y+1.005,0,w,.052,d,black);
    // The tiled backboard is behind the POS, not between the host and corridor.
    a.block(b,0,y+1.633,d/2-.025,w-.027,1.22,.043,gogiTile);
    for(const x of [-w/6,w/6])
      a.block(b,x,y+.565,-d/2+.003,.009,.844,.022,iron);
    mill.print.sign(a,b,0,y+.774,-d/2+.007,.71,.106,'GOGÌ HOUSE',0xffefe2,3,.94);
    terminal(a,b,-w*.25,y+1.031,.029);
    return;
  }

  a.block(b, 0, y + 0.098, 0, w - 0.121, 0.164, d - 0.126, iron);
  a.block(b, 0, y + 0.587, 0, w - 0.039, 0.849, d - 0.056, st.cabinetry);
  a.block(b, 0, y + 0.982, 0, w, 0.069, d, st.top);
  a.block(b, 0, y + 0.932, -d / 2 + 0.029, w - 0.047, 0.027, 0.023, lit);
  a.block(b, 0, y + 0.56, -d / 2 + 0.002, 0.834, 0.699, 0.058, iron);
  if (s.id===asanomoriUnit) asanomoriMenu(a,b,0,y+.56,-d/2-.032,.761,.651,mill);
  else if (s.id===boteyoriUnit) boteyoriCard(a,b,0,y+.56,-d/2-.032,.761,.651,mill);
  else if (s.id===tamonariUnit) tamonariCard(a,b,0,y+.56,-d/2-.032,.761,.651,mill);
  else if (!(s.id===gogiHouseUnit && mill.print.suppliedSign(s.id,a,b,0,y+.56,-d/2-.032,.235)))
    menuCard(a, b, 0, y + 0.56, -d / 2 - 0.032, 0.761, 0.651, s.use, false, true);
  terminal(a, b, 0.078, y + 1.0165, 0.012);
  const edge = rotated(b, -0.285, -0.225, 0.251, 0.04);
  a.block(edge, 0, y + 1.236, 0, 0.243, 0.44, 0.031, trim);
  if (s.id===asanomoriUnit) asanomoriMenu(a,edge,0,y+1.236,-.019,.209,.411,mill);
  else if (s.id===boteyoriUnit) boteyoriCard(a,edge,0,y+1.236,-.019,.209,.411,mill);
  else if (s.id===tamonariUnit) tamonariCard(a,edge,0,y+1.236,-.019,.209,.411,mill);
  else menuCard(a, edge, 0, y + 1.236, -0.019, 0.209, 0.411, s.use);
}
