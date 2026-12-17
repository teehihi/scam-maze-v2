import { gogiCeilingGrid, gogiHouseUnit, gogiOlive, gogiTile, gogiWall } from './gogiHouse';
import { surfaceBrand } from './campaignArtwork';
import { type Atelier, black, brass, Finish, glass, light, locate, paint, steel, veneer } from './atelier';
import { menuCard } from './diningPrint';
import { sorinUnit, sorinWindowMenu } from './sushiSorin';
import { asanomoriMenu, asanomoriSoffit, asanomoriUnit } from './asanomori';
import { boteyoriCard, boteyoriUnit } from './boteyori';
import { tamonariCard, tamonariUnit } from './tamonari';
import { rotated } from './fit';
import { leaf } from './forms';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

const ebon = steel(0x302b27, 0.47),
  gold = steel(0xc28f55, 0.39),
  cedar = veneer(0xb37142);
const bulb = light(0xffe1a8, 1.76),
  chalk = paint(0xf5ecdd, Finish.stone, 0.68);
const verdure = [0x17432b, 0x457b36, 0x85a03f].map((c) => paint(c, Finish.fabric, 0.66));
export const diningCeiling = 3.356;

export function restaurantHead(a: Atelier, d: Deck, s: Space, mill: Mill, st: Scheme, fine: boolean) {
  const { front: b, width: w, use, entry } = s,
    y = d.y,
    h = d.soffit - y;
  const noodle = use === 'noodles',
    grill = use === 'grill';
  const fascia = s.id===boteyoriUnit || s.id===tamonariUnit || s.id===gogiHouseUnit ? st.fascia : noodle ? paint(0x892a1d, Finish.enamel, 0.385) : grill ? ebon : st.fascia;
  const height = noodle ? 2.56 : grill ? 2.687 : 2.756,
    cap = diningCeiling - height;
  const gogi=s.id===gogiHouseUnit;
  a.block(b, 0, y + (diningCeiling + h) / 2, 0.098, w, h - diningCeiling, 0.222, grill && !gogi ? ebon : chalk);
  a.block(b, 0, y + height + cap / 2, 0.031, w, cap, 0.384, fascia);
  a.block(b, 0, y + height + 0.019, -0.033, w, 0.044, 0.528, st.trim);
  const signY=y+height+cap*.538;
  if (gogi) {
    const letters=surfaceBrand(s);
    a.face(b,.83,signY,-.173,Math.min(w*.46,4.75),.595,paint(0xffffff,Finish.sign,.34,.04,1.84),mill.print.label(letters,3));
    mill.print.sign(a,b,-Math.min(w*.337,5.35),signY+.078,-.173,2.38,.14,'QUÁN THỊT NƯỚNG',0xfff6e9,3,1.47);
    mill.print.sign(a,b,-Math.min(w*.337,5.35),signY-.091,-.173,1.83,.14,'HÀN QUỐC',0xfff6e9,3,1.47);
    const badge=Math.min(w*.376,5.46), at=(v:number)=>locate(b,badge,signY,v);
    a.tube(at(-.16),at(-.185),.202,paint(0x9a2720,Finish.enamel,.41),20);
    mill.print.sign(a,b,badge,signY,-.192,.245,.19,'집',0xfff5e6,3,1.65);
  } else if(s.id==='L5-23'||!mill.print.suppliedSign(s.id,a,b,0,signY,-.168,Math.min(cap*.83,w*.216,.57)))
    mill.print.sign(
    a,
    b,
    0,
    y + height + cap * 0.538,
    -0.168,
    Math.min(w * 0.616, 5.37),
    Math.min(cap * 0.73, 0.512),
    s.id==='L5-23' && mill.print.hasSuppliedSign(s.id) ? 'SUSHI' : surfaceBrand(s),
    0xffefcb,
    st.style,
    1.474,
  );
  if (!fine) return height;
  const run = Math.floor(w / 0.253);
  if (s.id!==gogiHouseUnit && (grill || use === 'sushi')) {
    for (let j = 0; j < run; j++)
      a.block(
        b,
        ((j + 0.5) / run - 0.5) * w,
        y + (h + diningCeiling) / 2,
        -0.054,
        0.074,
        h - diningCeiling,
        0.155,
        j % 2 ? cedar : st.cabinetry,
      );
  }
  a.block(b, 0, y + diningCeiling + 0.012, -0.043, w - 0.024, 0.026, 0.238, bulb);
  a.rug(b, 0, y + 0.018, 0.138, entry, 0.416, st.trim);
  for (const k of [-1, 1]) {
    const x = k * (entry / 2 + 0.063);
    a.block(b, x, y + height / 2, 0.112, 0.126, height, 0.32, gogi ? gogiOlive : fascia);
    if (!gogi) a.block(b, x, y + 1.09, -0.056, 0.103, 0.113, 0.043, gold);
    a.block(b, x, y + 0.138, -0.032, 0.129, 0.276, 0.074, st.trim);
  }
  if (noodle || use === 'sushi') {
    const count = Math.ceil(entry / 0.626);
    for (let n = 0; n < count; n++) {
      const u = entry * ((n + 0.5) / count - 0.5),
        len = height - 2.142 + 0.041 * Math.cos(n * 1.46);
      const v = 0.344;
      const pt = (side: number, t: number) =>
        locate(
          b,
          u + side * (entry / count - 0.023) * 0.5,
          y + height - len * t,
          v + 0.043 * Math.sin(4 * t + n) + side * 0.014 * t,
        );
      for (let j = 0; j < 4; j++)
        a.quad(pt(1, j / 4), pt(-1, j / 4), pt(-1, (j + 1) / 4), pt(1, (j + 1) / 4), st.fabric);
      a.quad(pt(1, 0.864), pt(-1, 0.864), pt(-1, 0.926), pt(1, 0.926), gold);
    }
    a.block(b, 0, y + height + 0.006, 0.342, entry + 0.334, 0.042, 0.14, cedar);
  }
  return height;
}

// Black divisions, relief and illuminated menu screens within the original
// shop window. The clear portion still looks through to the tables.
export function restaurantWindow(
  a: Atelier,
  b: Bay,
  s: Space,
  y: number,
  height: number,
  st: Scheme,
  fine: boolean,
  mill?: Mill,
) {
  const w = b.width,
    grill = s.use === 'grill',
    tea = s.use === 'cafe',
    noodle = s.use === 'noodles',
    hot = s.id === 'L5-12';
  const base = s.id===gogiHouseUnit ? .315 : hot ? .732 : grill ? .637 : .418;
  const frame = s.id===boteyoriUnit || s.id===tamonariUnit || s.id===gogiHouseUnit ? st.trim : noodle ? cedar : grill || hot ? ebon : st.trim;
  const gogi = s.id === gogiHouseUnit;
  a.block(b, 0, y + base * 0.5, 0, w, base, 0.164, gogi ? gogiOlive : st.cabinetry);
  a.face(b, 0, y + (base + height) * 0.5, 0.024, w, height - base, glass(0x9ebfba, grill ? 0.128 : 0.103));
  const n = Math.max(2, Math.round(w / (grill ? 0.944 : 1.374)));
  for (let j = 0; j <= n; j++)
    a.block(b, w * (j / n - 0.5), y + (base + height) * 0.5, 0, 0.046, height - base, 0.126, frame);
  a.block(b, 0, y + base, 0, w, 0.058, 0.19, frame);
  if (!fine) return;
  if (gogi) {
    const side=(b.x-s.front.x)*s.front.dx+(b.z-s.front.z)*s.front.dz;
    if(side>0) a.block(b,-w*.201,y+1.185,.154,Math.min(w*.56,2.88),1.601,.048,gogiTile);
    else if(mill){
      const x=-w*.206, z=.109;
      a.block(b,x,y+1.105,z,1.105,1.934,.111,ebon);
      menuCard(a,b,x,y+1.101,z-.062,1.026,1.833,'grill');
      a.face(b,x,y+1.886,z-.068,.984,.237,ebon);
      mill.print.sign(a,b,x,y+1.886,z-.073,.929,.105,surfaceBrand(s),0xffeee5,3,1.25);
    }
    return;
  }
  const left = (b.x - s.front.x) * s.front.dx + (b.z - s.front.z) * s.front.dz < 0;
  const sign = left ? 1 : -1;
  a.block(b, 0, y + 0.081, -0.084, w, 0.129, 0.017, ebon);
  a.block(b, 0, y + base - 0.055, -0.089, w - 0.066, 0.023, 0.024, bulb);
  a.block(b, 0, y + height - 0.284, 0, w, 0.036, 0.119, frame);
  if (left) {
    const x = sign * (w * 0.5 - 0.613),
      v = -0.116;
    a.block(b, x, y + 1.418, v, 0.857, 1.65, 0.099, ebon);
    a.block(b, x, y + 1.418, v - 0.056, 0.803, 1.594, 0.016, gold);
    if(s.id===sorinUnit && mill) sorinWindowMenu(a,b,x,y+1.418,v-.068,mill);
    else if (s.id===asanomoriUnit && mill) asanomoriMenu(a,b,x,y+1.418,v-.068,.767,1.548,mill);
    else if (s.id===boteyoriUnit && mill) boteyoriCard(a,b,x,y+1.418,v-.068,.767,1.548,mill);
    else if (s.id===tamonariUnit && mill) tamonariCard(a,b,x,y+1.418,v-.068,.767,1.548,mill);
    else {
      menuCard(a,b,x,y+1.418,v-.068,.767,1.548,s.use);
    }
    for (const k of [-1, 1]) a.block(b, x + k * 0.312, y + 1.409, -0.064, 0.026, 1.616, 0.106, frame);
  }
  if (s.id === asanomoriUnit) return; // keep the original display glazing open to the timber-and-opal interior
  if (hot || tea || s.use === 'dining') {
    // Wire rails and planted pots hang inside the window. Vary the drop
    // along the bay so the view into the dining room stays open.
    for (let j = 0; j < n; j++) {
      if (left && j === n - 1) continue;
      const u = w * ((j + 0.5) / n - 0.5),
        v = 0.19,
        high = height - 0.482 - 0.362 * (j % 2);
      const at = locate(b, u, y + high, v);
      a.round(...at, 0.129, 0.221, hot ? cedar : st.cabinetry, 10, 0.17);
      for (const k of [-1, 1])
        a.block(b, u + k * 0.139, y + (high + height) / 2, v, 0.011, height - high, 0.012, frame);
      for (let k = 0; k < 9; k++) {
        const t = k * 2.399;
        leaf(
          a,
          b,
          u,
          y + high + 0.091,
          v,
          0.151 + 0.066 * (k % 3),
          0.051,
          k % 4 ? 0.099 : -0.162,
          0.147,
          t,
          verdure[k % 3],
        );
      }
    }
  } else if (grill) {
    for (let j = 0; j < n; j++) {
      if (left && j === n - 1) continue;
      const u = w * ((j + 0.5) / n - 0.5);
      a.block(b, u, y + 1.354, 0.071, w / n - 0.031, 0.041, 0.067, ebon);
      for (let k = 0; k < 5; k++) a.block(b, u + (k - 2) * 0.157, y + 0.988, 0.077, 0.014, 0.702, 0.017, brass);
    }
  }
}

// Shallow lacquer panels above the bench line. The view from the door
// crops a different part of the landscape on each side of the room.
function landscape(a: Atelier, s: Space, side: number, y: number, st: Scheme) {
  const len = s.depth - 4.18;
  if (len < 2.46) return;
  const b = rotated(s.front, side * (s.width / 2 - 0.143), len * 0.5 + 1.138, len, (-side * Math.PI) / 2);
  if (s.id === gogiHouseUnit) return gogiWall(a,b,y+2.159,len);
  const seed = (s.variant % 19) * 0.387 + side * 1.52;
  const hot = s.use === 'grill';
  const top = y + 2.159;
  const shade = s.id===tamonariUnit ? [0xc4b498,0x8b9475,0x64745c,0x435949] : s.id===boteyoriUnit ? [0xb38c62,0xceae78,0xa26d49,0x75503b] : hot ? [0x63312b, 0x9c5132, 0x6c382a, 0x40251f] : [0xc8b785, 0xa59970, 0x5a8272, 0x1b4945];
  a.block(b, 0, top, 0, len, 1.453, 0.052, st.trim);
  a.face(b, 0, top, -0.028, len - 0.057, 1.389, paint(shade[0], Finish.fabric, 0.84));
  const sun = len * 0.227 * Math.sin(seed),
    r = 0.282;
  const disk = (i: number) =>
    locate(b, sun + r * Math.cos((i * Math.PI) / 14), top + 0.242 + r * Math.sin((i * Math.PI) / 14), -0.032);
  for (let i = 0; i < 14; i++) a.quad(disk(i), disk(i + 1), disk(27 - i), disk(28 - i), bulb);
  // Three contours assembled as overlapping cut-paper screens.
  const n = Math.ceil(len / 0.135);
  for (let j = 0; j < 3; j++) {
    const colour = paint(shade[j + 1], Finish.fabric, 0.69);
    const at = (i: number, low = false) => {
      const u = (len - 0.075) * (i / n - 0.5),
        t = u * (1 + j * 0.218) + seed + j * 1.858;
      const h = low
        ? -0.667
        : 0.011 - 0.201 * j + 0.153 * Math.sin(t) + 0.073 * Math.cos(t * 1.46) + 0.027 * Math.cos(3 * t);
      return locate(b, u, top + h, -0.036 - 0.004 * j);
    };
    for (let i = 0; i < n; i++) a.quad(at(i + 1, true), at(i, true), at(i), at(i + 1), colour);
  }
  for (const k of [-1, 1]) {
    a.block(b, 0, top + k * 0.686, -0.036, len - 0.061, 0.035, 0.066, gold);
    a.block(b, 0, top + k * 0.736, 0.009, len - 0.079, 0.022, 0.056, bulb);
  }
  const panels = Math.round(len / 1.452);
  for (let j = 0; j <= panels; j++)
    a.block(b, (len - 0.056) * (j / panels - 0.5), top, -0.055, 0.029, 1.371, 0.026, st.trim);
}

export function restaurantSoffit(a: Atelier, d: Deck, s: Space, st: Scheme) {
  const { front: b, width: w, depth } = s,
    h = d.y + diningCeiling;
  if (s.id===asanomoriUnit) return asanomoriSoffit(a,s,d.y,h,st);
  const tableLight = light(s.use === 'cafe' ? 0xffe0b7 : 0xffe8cc, 1.34);
  const hot = s.use === 'grill' || s.use === 'noodles';
  const finish = s.id===boteyoriUnit || s.id===tamonariUnit ? st.ceiling : hot ? black : chalk;
  a.block(b, 0, h + 0.084, depth * 0.5, w - 0.192, 0.168, depth - 0.268, finish);
  if (s.id === gogiHouseUnit) {
    for (const sign of [-1, 1]) landscape(a,s,sign,d.y,st);
    gogiCeilingGrid(a,b,w,depth,h);
    return;
  }
  for (const sign of [-1, 1]) {
    landscape(a, s, sign, d.y, st);
    const x = sign * (w / 2 - 0.379);
    a.block(b, x, h - 0.021, depth / 2, 0.086, 0.027, depth - 0.426, bulb);
    a.block(b, x - sign * 0.084, h - 0.045, depth / 2, 0.108, 0.112, depth - 0.381, hot ? cedar : st.cabinetry);
  }
  if (hot) {
    const count = Math.floor((w - 0.884) / 0.285);
    for (let k = 0; k < count; k++) {
      const x = (w - 0.925) * ((k + 0.5) / count - 0.5);
      a.block(b, x, h - 0.03, depth / 2, 0.055, 0.064, depth - 0.32, k % 3 ? st.cabinetry : cedar);
    }
  }
  const lines = Math.max(1, Math.round((depth - 1) / 3.1));
  for (let j = 0; j < lines; j++) {
    const z = 0.646 + ((depth - 1) * (j + 0.5)) / lines;
    if (hot) {
      a.block(b, 0, h - 0.068, z, w - 0.837, 0.059, 0.129, ebon);
      a.block(b, 0, h - 0.099, z, w - 0.953, 0.013, 0.055, bulb);
    } else {
      for (let k = -2; k <= 2; k++) {
        const x = (k * (w - 1.351)) / 5;
        a.round(...locate(b, x, h - 0.021, z), 0.095, 0.052, ebon, 11);
        a.round(...locate(b, x, h - 0.052, z), 0.072, 0.018, tableLight, 11);
      }
    }
  }
  a.block(b, 0, h - 0.071, depth - 1.566, w - 1.29, 0.124, 0.252, finish);
  a.block(b, 0, h - 0.14, depth - 1.566, w - 1.47, 0.016, 0.104, bulb);
}
