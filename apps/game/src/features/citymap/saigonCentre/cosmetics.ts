import { surfaceBrand } from './campaignArtwork';
import { groundMark, groundWardrobeStock } from './groundAndWardrobe';
import { Atelier, axis, Finish, light, locate, paint, steel, type Skin } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';

const gold = steel(0xe7bc78, 0.208);
const rose = steel(0xc78465, 0.28);
const ink = paint(0x21171b, Finish.enamel, 0.22, 0.08);
const ivory = paint(0xe9d8bf, Finish.enamel, 0.31);
const mirror = paint(0xc4cecb, Finish.mirror, 0.086, 0.89);
const line = light(0xffdbac, 1.62);
const palette = [0xca5a4d, 0xb03338, 0xe78275, 0x9e3543, 0x76263e, 0xb45e55, 0xa74638, 0xd5826e];
const shades = [0xf0ccac, 0xe2af86, 0xd39a70, 0xbb7049, 0x9c583b, 0x75432e];
const centre = axis(0, 0);

export function beautyIsland(s: Space) {
  return s.form === 'island' && s.id.startsWith('L1-') && (s.use === 'cosmetics' || s.use === 'perfume');
}

/** One shared mould for a turned glass flacon, a translucent shoulder and
 * stepped stopper. Bottle and label sit entirely above their support. */
function perfume(a: Atelier, x: number, z: number, y: number, style: number, print: PrintRoom) {
  const amber = [0xcd8064, 0x8a3c4b, 0x8a9782, 0xe0bc7a][style % 4];
  const tall = style % 3 === 0,
    h = tall ? 0.218 : 0.152,
    r = tall ? 0.047 : 0.072;
  const wall = paint(amber, Finish.enamel, 0.119, 0.29, 0.095);
  form(
    a,
    centre,
    x,
    y,
    z,
    [
      [0, r * 0.79, 0.036],
      [0.012, r, 0.045],
      [0.029, r, 0.045],
      [h - 0.023, r * 0.96, 0.044],
      [h, r * 0.66, 0.036],
    ],
    wall,
    12,
    tall ? 0.83 : 0.53,
  );
  a.round(x, y + h + 0.012, z, 0.021, 0.024, gold, 9);
  a.round(x, y + h + 0.046, z, tall ? 0.03 : 0.041, 0.044, style % 2 ? ink : rose, 10);
  a.round(x, y + h + 0.069, z, tall ? 0.03 : 0.041, 0.003, gold, 10);
  const center = y + h * 0.56;
  const label = tall ? 0.057 : 0.091;
  a.box(x, center, z - 0.044, label, 0.074, 0.006, ivory);
  for (const sign of [-1, 1]) a.face(centre, x, center + sign * 0.031, z - 0.0475, label - 0.008, 0.002, gold);
  print.sign(a, centre, x, center + 0.006, z - 0.048, label * 0.8, 0.026, 'EAU', 0x301923, 1, 0.04);
  a.face(centre, x, center - 0.014, z - 0.048, label * 0.48, 0.0035, ink);
  a.box(x - r * 0.68, y + h * 0.53, z - 0.039, 0.004, h * 0.7, 0.008, light(0xffedcb, 0.37));
}

function lipColour(a: Atelier, x: number, y: number, z: number, swatch: number) {
  const wax = paint(palette[swatch % palette.length], Finish.enamel, 0.33, 0.02);
  a.round(x, y + 0.036, z, 0.022, 0.072, ink, 10);
  a.round(x, y + 0.082, z, 0.019, 0.029, gold, 10);
  a.round(x, y + 0.099, z, 0.0158, 0.008, ink, 10);
  // Slanted wax tip with a bevel on the high edge.
  const p = (i: number, top: boolean) => {
    const theta = (i * Math.PI) / 5;
    const r = top ? 0.012 : 0.014;
    return locate(
      centre,
      x + Math.cos(theta) * r,
      y + (top ? 0.134 + 0.012 * Math.sin(theta) : 0.102),
      z + Math.sin(theta) * r,
    );
  };
  for (let j = 0; j < 10; j++) {
    a.quad(p(j + 1, false), p(j, false), p(j, true), p(j + 1, true), wax);
    if (j > 0 && j < 9) a.quad(p(0, true), p(j + 1, true), p(j, true), p(0, true), wax);
  }
}

function pump(a: Atelier, x: number, y: number, z: number, tone: number) {
  const coat = paint(shades[tone], Finish.enamel, 0.285, 0.087);
  a.round(x, y + 0.072, z, 0.036, 0.144, coat, 12, 0.034);
  a.round(x, y + 0.152, z, 0.034, 0.016, gold, 10);
  a.round(x, y + 0.17, z, 0.021, 0.02, ink, 10);
  a.round(x, y + 0.189, z, 0.009, 0.018, gold, 8);
  a.box(x, y + 0.201, z - 0.012, 0.029, 0.012, 0.054, ink);
  a.box(x, y + 0.078, z - 0.035, 0.039, 0.036, 0.005, ivory);
  a.box(x, y + 0.076, z - 0.038, 0.018, 0.006, 0.002, ink);
}

function brushCup(a: Atelier, x: number, y: number, z: number) {
  a.round(x, y + 0.062, z, 0.056, 0.124, ink, 14, 0.061);
  a.round(x, y + 0.124, z, 0.063, 0.011, gold, 14);
  for (let i = -2; i <= 2; i++) {
    const tip = y + 0.234 + (i % 2) * 0.025,
      t = i * 0.037;
    a.tube([x + i * 0.015, y + 0.12, z], [x + t, tip, z], 0.007, rose, 6, 0.011);
    a.tube([x + t, tip, z], [x + t * 1.1, tip + 0.038, z], 0.011, 0x574139, 8, 0.024);
    a.oval(x + t * 1.1, tip + 0.036, z, 0.024, 0.025, 0.021, 0x98715a);
  }
}

/** An 800 × 670 mm tester module. Keep the full tray, including its
 * stock, as one instance instead of one mesh per bottle. */
export function tester(a: Atelier, type: number, print: PrintRoom) {
  const front = type === 3 ? ivory : ink;
  a.box(0, 0.019, 0, 0.794, 0.038, 0.625, front);
  a.box(0, 0.043, 0, 0.779, 0.01, 0.61, gold);
  a.box(0, 0.054, 0, 0.769, 0.012, 0.599, front);
  if (type === 0) {
    for (let row = 0; row < 3; row++) {
      const z = (row - 1) * 0.154;
      const h = 0.079 + row * 0.047;
      a.box(0, (0.06 + h) / 2, z, 0.706, h - 0.06, 0.137, rose);
      a.box(0, h + 0.004, z, 0.695, 0.008, 0.128, ink);
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.083;
        lipColour(a, x, h + 0.008, z, i + row * 2);
        a.box(x, h + 0.0085, z - 0.047, 0.054, 0.002, 0.016, palette[(i + row * 2) % 8]);
      }
    }
  } else if (type === 1) {
    a.box(0, 0.089, 0.124, 0.736, 0.058, 0.242, ivory);
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.116;
      pump(a, x, 0.118, 0.12, i);
      a.round(x, 0.081, -0.12, 0.053, 0.042, rose, 12);
      a.round(x, 0.106, -0.12, 0.046, 0.008, shades[i], 12);
    }
  } else if (type === 2) {
    brushCup(a, -0.246, 0.06, 0.14);
    for (let k = 0; k < 2; k++) {
      const x = k * 0.247 + 0.014;
      a.round(x, 0.076, 0.136, 0.091, 0.032, ink, 20);
      a.round(x, 0.094, 0.136, 0.082, 0.007, gold, 20);
      a.round(x, 0.098, 0.136, 0.076, 0.004, palette[2 + k * 3], 20);
      a.tube([x, 0.176, 0.223], [x, 0.18, 0.202], 0.09, gold, 20);
      a.tube([x, 0.18, 0.202], [x, 0.181, 0.199], 0.081, mirror, 20);
    }
    a.box(0, 0.071, -0.129, 0.67, 0.022, 0.218, rose);
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 7; j++)
        a.box((j - 3) * 0.091, 0.088, -0.173 + k * 0.088, 0.081, 0.012, 0.079, k ? palette[j] : shades[j % 6]);
  } else {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.234;
      a.round(x, 0.104, 0.084, 0.111, 0.088, gold);
      const h = j === 1 ? 0.103 : 0.032;
      a.round(x, 0.148 + h / 2, 0.084, 0.105, h, ivory);
      perfume(a, x, 0.084, 0.148 + h, j + 1, print);
    }
    for (let k = 0; k < 4; k++) perfume(a, (k - 1.5) * 0.178, -0.164, 0.06, 3 + k, print);
  }
}

function vanity(a: Atelier, b: Bay, u: number, y: number, st: Scheme) {
  a.round(...locate(b, u, y + 0.013, 0), 0.169, 0.026, st.trim, 22);
  a.round(...locate(b, u, y + 0.022, 0), 0.141, 0.024, ink, 22);
  a.round(...locate(b, u, y + 0.16, 0), 0.014, 0.272, gold, 9);
  const disc = (v: number, r: number, colour: Skin) =>
    a.tube(locate(b, u, y + 0.517, v), locate(b, u, y + 0.517, v - 0.013), r, colour, 40);
  disc(0.017, 0.239, st.trim);
  disc(0.004, 0.236, ink);
  disc(-0.009, 0.224, st.lamp);
  disc(-0.022, 0.207, rose);
  disc(-0.035, 0.199, mirror);
}

export function beautyCounter(c: Joinery, item: Item) {
  const { a, s, y, st, mill } = c,
    { b, number, depth: d } = item;
  const w = b.width;
  const top = y + 0.963;
  // Rolled stone edge, recessed lights and a toe space. Remain on the
  // approved collision footprint even at the corner returns.
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0, w / 2 - 0.05, d / 2 - 0.055],
      [0.106, w / 2 - 0.05, d / 2 - 0.055],
    ],
    ink,
    20,
    0.21,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.106, w / 2 - 0.033, d / 2 - 0.032],
      [0.135, w / 2 - 0.033, d / 2 - 0.032],
    ],
    st.trim,
    20,
    0.21,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.135, w / 2 - 0.03, d / 2 - 0.03],
      [0.858, w / 2 - 0.03, d / 2 - 0.03],
    ],
    st.cabinetry,
    20,
    0.18,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.858, w / 2 - 0.023, d / 2 - 0.026],
      [0.887, w / 2 - 0.023, d / 2 - 0.026],
    ],
    gold,
    20,
    0.21,
  );
  form(
    a,
    b,
    0,
    y,
    0,
    [
      [0.887, w / 2 - 0.017, d / 2 - 0.019],
      [0.911, w / 2, d / 2],
      [0.955, w / 2, d / 2],
      [0.963, w / 2 - 0.006, d / 2 - 0.006],
    ],
    st.top,
    24,
    0.25,
  );
  for (const sign of [-1, 1]) {
    const face = rotated(b, 0, 0, w, sign < 0 ? Math.PI : 0);
    const v = -0.5 * d;
    a.block(face, 0, y + 0.822, v + 0.021, w * 0.87, 0.014, 0.021, line);
    a.block(face, 0, y + 0.492, v + 0.02, w * 0.47, 0.398, 0.027, st.fascia);
    for (const dy of [0.29, 0.694]) a.block(face, 0, y + dy, v + 0.014, w * 0.47, 0.011, 0.012, st.trim);
    if (s.id==='L1-41') groundMark(c,s.id,face,0,y+.493,v+.004,w*.416,.228);
    else if (s.id === 'L1-32') mill.print.hermoose(a,face,0,y+.493,v+.004,.34);
    else if (s.id === 'L1-35') mill.print.bearberryWord(a,face,0,y+.493,v+.004,Math.min(.17,w*.416/7.23));
    else if (!(s.id === 'L1-38' && mill.print.suppliedSign(s.id, a, face, 0, y + 0.493, v + 0.004, Math.min(.228,w*.43/3))))
      mill.print.sign(a, face, 0, y + 0.493, v + 0.004, w * 0.416, 0.239, surfaceBrand(s), st.logo, st.style, 0.795);
  }
  const count = Math.floor((w - 0.154) / 0.81);
  const step = (w - 0.154) / count;
  const seed = s.variant + number;
  const mirrorBay = s.use === 'cosmetics' && count > 2 ? 1 + (seed % (count - 2)) : -1;
  for (let j = 0; j < count; j++) {
    const u = (j - (count - 1) * 0.5) * step;
    if (j === mirrorBay) {
      vanity(a, b, u, top, st);
      continue;
    }
    const type = s.use === 'perfume' || j === count - 1 ? 3 : (seed + j) % 3;
    const at = d > 1 ? -0.102 : -0.028;
    a.shade(b, u, top - 0.006, at, Math.min(step, 0.922), Math.min(0.77, d - 2 * Math.abs(at) - 0.04), 0.44);
    if(s.id==='L1-41')groundWardrobeStock(c,s.id,b,u,top,at,step*.80,seed+j);
    else c.put('cosmetics tester ' + type, (a) => tester(a, type, mill.print), b, u, top, at);
    const width = step - 0.082;
    if (d >= 1) {
      const rear = 0.5 * d - 0.119;
      const h = 0.16 + 0.068 * ((seed + j) % 3);
      a.block(b, u, top + h / 2, rear, width, h, 0.189, st.fascia);
      a.block(b, u, top + h + 0.007, rear, width, 0.014, 0.193, st.trim);
      if (j % 3 === 1 || type === 3) {
        const plaqueWidth = width - 0.079, plaqueY = top + h * 0.53, plaqueV = rear - 0.096;
        if (s.id==='L1-41') {
          groundMark(c,s.id,b,u,plaqueY,plaqueV,plaqueWidth,.105);
        } else if (s.id === 'L1-35') {
          mill.print.bearberryWord(a,b,u,plaqueY,plaqueV,Math.min(.105,plaqueWidth*47/340));
        } else if (!(s.id === 'L1-38' && mill.print.suppliedSign(s.id,a,b,u,plaqueY,plaqueV,Math.min(.105,plaqueWidth/3)))) {
          // The full HERMOOSE crest is unreadable at this height; keep its existing larger case-face artwork.
          mill.print.sign(a,b,u,plaqueY,plaqueV,plaqueWidth,.107,surfaceBrand(s),
            st.logo,st.style,.59);
        }
        if(s.id==='L1-41')groundWardrobeStock(c,s.id,b,u,top+h+.016,rear,width*.82,seed+j+1);
        else for (let k = -1; k <= 1; k++)
          c.put(
            'beauty flacon ' + (k + 1),
            (a) => perfume(a, 0, 0, 0, k + 1, mill.print),
            b,
            u + k * 0.213,
            top + h + 0.014,
            rear,
          );
      } else {
        const label = ['ROUGE', 'TEINT', 'ÉCLAT'][type];
        mill.print.sign(a, b, u, top + h * 0.53, rear - 0.096, width - 0.074, 0.111, label, st.logo, 1, 0.61);
        a.block(b, u, top + h + 0.109, rear, width - 0.096, 0.19, 0.046, st.backing);
        a.block(b, u, top + h + 0.202, rear, width - 0.092, 0.008, 0.05, st.trim);
        mill.print.sign(
          a,
          b,
          u,
          top + h + 0.109,
          rear + 0.025,
          width - 0.174,
          0.083,
          label,
          st.logo,
          1,
          0.52,
          true,
        );
        for (let k = 0; k < 7; k++)
          a.block(
            b,
            u + ((k - 3) * (width - 0.134)) / 7,
            top + h + 0.115,
            rear - 0.026,
            (width - 0.17) / 7,
            0.126,
            0.008,
            type === 1 ? shades[k % 6] : palette[(k + seed) % 8],
          );
      }
    }
  }
}

/** A freestanding light box on the existing double counter spine. */
export function beautyScreen(c: Joinery, item: Item) {
  const { a, s, y, st, mill } = c,
    { b, depth: d } = item;
  const w = b.width;
  a.block(b, 0, y + 1.112, 0, w, 2.224, d - 0.052, st.cabinetry);
  for (const sign of [-1, 1]) {
    const face = rotated(b, 0, 0, w, sign < 0 ? Math.PI : 0);
    const v = -d / 2;
    const art = s.id === 'L1-41';
    const dx = art ? w * 0.168 : 0;
    a.block(face, 0, y + 1.224, v + 0.019, w - 0.101, 1.89, 0.014, st.fascia);
    for (const k of [-1, 1]) {
      a.block(face, k * (w / 2 - 0.06), y + 1.12, v + 0.016, 0.044, 2.208, 0.025, gold);
      a.block(face, k * (w / 2 - 0.111), y + 1.12, v + 0.017, 0.021, 2.154, 0.024, line);
      a.block(face, 0, y + 1.22 + k * 0.918, v + 0.008, w - 0.14, 0.018, 0.014, st.trim);
    }
    if (art) mill.print.portrait(a, face, -w * 0.241, y + 1.24, v + 0.004, 1.318, 1.756);
    if (s.id==='L1-41') groundMark(c,s.id,face,dx,y+1.694,v+.002,w*.432,.36);
    else if (s.id === 'L1-32') mill.print.hermoose(a,face,dx,y+1.76,v+.002,Math.min(.67,(w-.18)/1.51));
    else if (s.id === 'L1-35') {
      mill.print.bearberryMark(a,face,dx,y+1.77,v+.002,.48);
      mill.print.bearberryWord(a,face,dx,y+1.35,v+.002,Math.min(.18,(w-.22)/7.23));
    } else if (!(s.id === 'L1-38' && mill.print.suppliedSign(s.id,a,face,dx,y+1.694,v+.002,Math.min(.31,w*.432/3))))
      mill.print.sign(a, face, dx, y + 1.694, v + 0.002, w * 0.432, 0.409, surfaceBrand(s), st.logo, 1, 1.32);
    const mark = s.use === 'cosmetics' ? 'C O U L E U R' : 'P A R F U M';
    if (s.id !== 'L1-35') mill.print.sign(a, face, dx, y + 1.458, v + 0.004, w * 0.412, 0.121, mark, 0xf6d8b2, 0, 0.79);
    a.block(face, dx, y + 1.214, v + 0.005, 0.554, 0.013, 0.009, gold);
  }
}

/** Cheap counter outlines while a higher-detail retail tile streams. */
export function beautySilhouette(a: Atelier, i: Item, y: number, st: Scheme) {
  const { b, depth: d } = i;
  a.block(b, 0, y + 0.45, 0, b.width - 0.052, 0.9, d - 0.037, st.cabinetry);
  a.block(b, 0, y + 0.931, 0, b.width, 0.062, d, st.top);
  a.block(b, 0, y + 0.847, -0.5 * d + 0.021, b.width - 0.122, 0.024, 0.025, line);
  const n = Math.floor((b.width - 0.123) / 0.42);
  for (let j = 0; j < n; j++) {
    const u = ((j - (n - 1) * 0.5) * (b.width - 0.123)) / n;
    const h = 0.205 + 0.043 * ((j + i.number) % 3);
    a.block(b, u, y + 1.004, 0, 0.376, 0.084, 0.457, ink);
    for (const k of [-1, 0, 1]) {
      const height = h - 0.031 * Math.abs(k);
      a.round(
        ...locate(b, u + k * 0.109, y + 1.046 + height / 2, 0),
        0.045,
        height,
        (j + k) % 2 === 0 ? rose : palette[j % 8],
        6,
        0.038,
      );
    }
  }
}
