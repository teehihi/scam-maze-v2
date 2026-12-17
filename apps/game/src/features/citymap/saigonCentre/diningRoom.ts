import { gogiBoothBack, gogiCloth, gogiExhaust, gogiHouseUnit, gogiPlace, gogiTabletop, gogiTimber } from './gogiHouse';
import { dinerChair } from './chairPlan';
import { sorinTableCloth, sorinUnit } from './sushiSorin';
import { asanomoriCover, asanomoriGlobe, asanomoriUnit } from './asanomori';
import { boteyoriCloth, boteyoriPendant, boteyoriTableTop, boteyoriUnit, boteyoriWood } from './boteyori';
import { tamonariCloth, tamonariPendant, tamonariUnit, tamonariWood } from './tamonari';
import { diningCeiling } from './diningFront';
import {
  type Atelier,
  axis,
  black,
  brass,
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
import { casework, type Joinery } from './casework';
import { cookLine, host, hotPass, meal } from './diningKitchen';
import { tumbler } from './diningMarket';
import { type Item, type Room } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';

const frame = steel(0x362c29, 0.426),
  copper = steel(0xb8653d, 0.39),
  walnut = veneer(0x784027);
const warm = light(0xffdc92, 1.69),
  paper = paint(0xffdda1, Finish.fabric, 0.72, 0, 0.953);
const root = axis(0, 0);
const cloth = [0x8d2c20, 0x275843, 0xb56c25].map((v) => paint(v, Finish.textile, 0.79));

// A broad lumbar roll on a bent timber sling. The apron and four shoes
// terminate at the same floor as the upholstered wall bench.
export function slingSeat(a: Atelier, tone: number, skin: Skin = cloth[tone], timber: Skin = walnut) {
  for (const k of [-1, 1])
    for (const t of [-1, 1]) {
      a.tube([0.213 * k, 0.016, 0.209 * t], [0.182 * k, 0.428, 0.164 * t], 0.016, timber, 6, 0.025);
      a.round(0.213 * k, 0.009, 0.209 * t, 0.017, 0.018, frame, 7);
    }
  form(
    a,
    root,
    0,
    0,
    0,
    [
      [0.379, 0.19, 0.201],
      [0.409, 0.228, 0.222],
      [0.451, 0.225, 0.218],
      [0.467, 0.201, 0.196],
    ],
    skin,
    12,
    0.46,
  );
  const at = (j: number, h: number): V3 => [j * 0.0465, h, 0.245 + 0.047 * (h - 0.67) - 0.0049 * j * j];
  for (const k of [-1, 1]) a.tube([k * 0.182, 0.401, 0.164], at(k * 4.15, 0.819), 0.02, timber, 7, 0.025);
  for (let j = -5; j < 5; j++) {
    const height = (t: number) => 0.858 - 0.0026 * t * t;
    const side = (t: number, h: number, dz: number): V3 => {
      const [x, y, z] = at(t, h);
      return [x, y, z + dz];
    };
    for (const v of [-0.022, 0.022])
      a.quad(
        side(j, 0.596, v),
        side(j + 1, 0.596, v),
        side(j + 1, height(j + 1), v),
        side(j, height(j), v),
        skin,
      );
    for (const h of [0.599, height(j)])
      a.tube(at(j, h), at(j + 1, h === 0.599 ? h : height(j + 1)), 0.022, timber, 6, 0.022, false);
  }
  for (const j of [-5, 5]) a.tube(at(j, 0.599), at(j, 0.796), 0.023, timber, 7);
}
function wallSeat(a: Atelier, tone: number, material: Skin = cloth[tone], timber: Skin = walnut, slatted = false) {
  a.box(0, 0.201, 0, 1.736, 0.371, 0.482, timber);
  a.box(0, 0.048, 0, 1.729, 0.063, 0.489, black);
  if (slatted) gogiBoothBack(a);
  else {
    a.box(0, 0.455, 0.244, 1.804, 0.886, 0.054, frame);
    a.box(0, 0.936, 0.238, 1.804, 0.099, 0.086, timber);
  }
  a.box(0, 0.119, -0.247, 1.705, 0.019, 0.019, warm);
  for (const k of [-1, 1]) {
    const u = k * 0.443;
    form(
      a,
      root,
      u,
      0,
      -0.041,
      [
        [0.36, 0.421, 0.241],
        [0.422, 0.44, 0.26],
        [0.462, 0.438, 0.252],
        [0.483, 0.398, 0.232],
      ],
      material,
      12,
      0.38,
    );
    if (slatted) continue;
    form(
      a,
      root,
      u,
      0,
      0.142,
      [
        [0.445, 0.416, 0.082],
        [0.529, 0.437, 0.105],
        [0.872, 0.437, 0.078, 0, 0.024],
        [0.934, 0.404, 0.069, 0, 0.029],
      ],
      material,
      12,
      0.38,
    );
    for (const m of [-1, 0, 1])
      a.tube([u + m * 0.226, 0.691, 0.054], [u + m * 0.226, 0.691, 0.031], 0.014, timber, 6);
  }
}
function covered(a: Atelier) {
  a.box(0, 0.0015, 0, 0.545, 0.003, 0.349, paint(0xc5b49d, Finish.fabric, 0.87));
  a.round(-0.016, 0.013, 0, 0.103, 0.018, porcelain, 14, 0.121);
  a.round(-0.016, 0.023, 0, 0.098, 0.003, 0xe4decc, 14);
  a.box(0.167, 0.014, 0.034, 0.049, 0.023, 0.036, 0x292527);
  for (const k of [-1, 1])
    a.tube([0.172 + k * 0.009, 0.029, -0.134], [0.172 + k * 0.009, 0.029, 0.138], 0.004, walnut, 5, 0.003);
  a.round(-0.209, 0.052, -0.095, 0.035, 0.096, 0x21433e, 10, 0.043);
  a.round(-0.209, 0.1, -0.095, 0.035, 0.003, 0x835022, 9);
}
function lantern(a: Atelier, b: Bay, h: number, drop: number, grill: boolean) {
  const level = h - drop;
  a.block(b, 0, h - drop / 2, 0, 0.014, drop, 0.014, frame);
  a.round(...locate(b, 0, level, 0), 0.07, 0.083, copper, 9);
  if (grill) {
    a.round(...locate(b, 0, level - 0.127, 0), 0.262, 0.222, frame, 14, 0.087);
    a.round(...locate(b, 0, level - 0.242, 0), 0.26, 0.026, copper, 14);
    a.round(...locate(b, 0, level - 0.257, 0), 0.248, 0.009, warm, 14);
  } else {
    form(
      a,
      b,
      0,
      level,
      0,
      [
        [-0.402, 0.092, 0.092],
        [-0.361, 0.164, 0.164],
        [-0.246, 0.207, 0.207],
        [-0.137, 0.211, 0.211],
        [-0.062, 0.179, 0.179],
        [-0.019, 0.095, 0.095],
      ],
      paper,
      12,
    );
    for (const [y, r] of [
      [-0.403, 0.101],
      [-0.35, 0.177],
      [-0.257, 0.207],
      [-0.148, 0.214],
      [-0.068, 0.188],
      [-0.02, 0.113],
    ])
      a.round(...locate(b, 0, level + y, 0), r, 0.009, frame, 12);
  }
}
function table(c: Joinery, i: Item) {
  const { a, y, s, st } = c,
    { b, number: n } = i;
  const asanomori = s.id === asanomoriUnit, boteyori = s.id === boteyoriUnit, tamonari = s.id===tamonariUnit;
  const gogi = s.id === gogiHouseUnit;
  const wood = gogi ? gogiTimber : tamonari ? tamonariWood : boteyori ? boteyoriWood : undefined;
  const cover = gogi ? gogiCloth : tamonari ? tamonariCloth : boteyori ? boteyoriCloth : undefined;
  const grill = s.use === 'grill',
    booth = i.kind === 'booth',
    tone = asanomori ? 0 : (s.variant + (booth ? 1 : 0)) % 3;
  const floor = y + 0.012,
    top = floor + 0.759;
  for (const k of [-1, 1]) {
    const p = k * 0.372;
    a.round(...locate(b, p, floor + 0.018, 0), 0.218, 0.036, frame, 12);
    a.round(...locate(b, p, floor + 0.37, 0), 0.044, 0.693, frame, 8);
    a.round(...locate(b, p, floor + 0.68, 0), 0.136, 0.039, brass, 10);
  }
  form(
    a,
    b,
    0,
    top,
    0,
    [
      [-0.062, 0.682, 0.401],
      [-0.035, 0.713, 0.422],
      [0, 0.708, 0.418],
    ],
    st.top,
    16,
    0.32,
  );
  a.block(b, 0, top - 0.083, 0, 1.283, 0.045, 0.712, asanomori || boteyori || tamonari ? st.cabinetry : walnut);
  if (gogi) {
    // Both bench backs stay inside the same table item envelope and use the
    // existing opposed chair positions; never shift the table or centre aisle.
    for(const k of [-1,1])
      c.put('GOGÌ HOUSE timber booth',a=>wallSeat(a,tone,cover,wood,true),b,0,floor,k*.709,1,1,1,k===1?0:Math.PI);
  } else if (booth) c.put(tamonari ? 'TAMONARI UDON moss booth' : boteyori ? 'BOTEYORI timber booth' : 'L5 booth ' + tone, (a) => wallSeat(a,tone,cover,wood), b, 0, floor, 0.709);
  for (const k of [-1, 1]) {
    for (const m of [-1, 1]) {
      if (!gogi && !(booth && k === 1)) {
        const { u, v, angle } = dinerChair(n, m, k);
        const sorin=s.id===sorinUnit;
        c.put(tamonari ? 'TAMONARI UDON moss chair' : boteyori ? 'BOTEYORI leather chair' : sorin ? 'SUSHI SORIN coral chair' : 'L5 chair ' + tone,
          a => slingSeat(a,tone,cover??(sorin?sorinTableCloth:undefined),wood), b,u,floor,v,1,1,1,angle);
      }
      if (gogi) gogiPlace(a,b,m,k,top);
      else if (asanomori) {
        const u=m*.398, v=k*.209;
        asanomoriCover(c,b,u,top,v,(n+(k>0?1:0)+(m>0?1:0))%3);
        if (k<0 && m>0 && n%3===0) meal(c,b,0,top,0,.014,0);
      } else if ((boteyori || tamonari) && k<0 && m>0) {
        meal(c,b,.389,top,-.179,.092,n%3);
      } else if (k < 0 && m > 0 && n % 3 === 0) {
        if (s.use === 'dining') meal(c, b, 0, top + (s.id === 'L5-12' ? 0.035 : 0), 0, 0.014, n);
        else if (s.use === 'cafe') c.put('L5 iced tea 2', (a) => tumbler(a, 2), b, m * 0.384, top, -0.192);
        else meal(c, b, m * 0.392, top, -0.192, 0.064, Math.floor(n / 3));
      } else if (m < 0 || k < 0 || n % 4 === 1)
        c.put(
          'L5 linen',
          covered,
          b,
          m * 0.384,
          top,
          k * 0.203,
          grill || s.use === 'dining' ? 0.76 : 1,
          1,
          1,
          k < 0 ? Math.PI : 0,
        );
    }
  }
  if (!gogi && !asanomori && n % 3 === 2 && n % 4 !== 1) c.put('L5 iced tea 2', (a) => tumbler(a, 2), b, 0.396, top, 0.224);
  if (gogi) gogiTabletop(a,b,top,n);
  else if (boteyori) boteyoriTableTop(a,b,top);
  else if (grill || s.id === 'L5-12') {
    // Flush clay and steel griddle between the four covers.
    a.round(...locate(b, 0, top + 0.006, 0), 0.151, 0.012, black, 14);
    a.round(...locate(b, 0, top + 0.016, 0), 0.126, 0.012, copper, 14);
    for (let j = -3; j <= 3; j++)
      a.block(b, 0.032 * j, top + 0.025, 0, 0.019, 0.008, 0.228 - 0.009 * j * j, frame);
  }
  if (asanomori) asanomoriGlobe(a,b,y+diningCeiling,n);
  else if (boteyori) boteyoriPendant(a,b,y+diningCeiling,n);
  else if (tamonari) tamonariPendant(a,b,y+diningCeiling);
  else if (gogi) gogiExhaust(a,b,y,y+diningCeiling);
  else lantern(a, b, y + diningCeiling, 1.103 + 0.051 * (n % 3), grill);
}
export function diningRoom(c: Joinery, r: Room, i: Item) {
  switch (i.kind) {
    case 'kitchen':
      return cookLine(c, i);
    case 'counter':
      return hotPass(c, i);
    case 'host':
      return host(c, i);
    case 'booth':
    case 'table':
      return table(c, i);
    default:
      return casework(c, r, i);
  }
}
