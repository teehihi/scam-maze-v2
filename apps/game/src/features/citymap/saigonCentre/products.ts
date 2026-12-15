import { Atelier, axis, black, brass, Finish, light, nickel, paint, porcelain, steel } from './atelier';
import { arc, form, random } from './forms';
import { folded, handBags, shoes } from './clothing';
import type { Use } from './programme';

const root = axis(0, 0);
const ink = paint(0x272731, Finish.enamel, 0.25);
const rose = steel(0xd49977, 0.22);
const tones = [0x203948, 0xa74442, 0xeda955, 0xd7d6c8, 0x668276, 0x362b3b, 0xbcceca, 0xb3a076];
const ceramic = (rgb: number) => paint(rgb, Finish.ceramic, 0.23);

function scent(a: Atelier, variant: number, care: boolean) {
  const palette = [0xf7d4bf, 0xc5928c, 0xa03234, 0x4e1b25, 0xe4bf89, 0x252425, 0xebeaea, 0x436457];
  const metallic = variant % 2 ? brass : rose;
  a.box(0, 0.012, 0.056, 0.955, 0.024, 0.243, variant % 2 ? 0x493d42 : 0xeadfd1);
  for (let i = 0; i < 7; i++) {
    const k = (i + variant * 3) % 8,
      x = (i - 3) * 0.133;
    const finish = paint(palette[k], Finish.enamel, 0.14, 0.18);
    const h = 0.073 + (k % 3) * 0.024 + (care ? 0.055 : 0);
    if (k % 3 === 0) a.round(x, 0.026 + h * 0.5, 0.019, 0.049, h, finish, 8, 0.042);
    else a.box(x, 0.026 + h * 0.5, 0.019, 0.089, h, 0.069, finish);
    const rim = 0.026 + h;
    a.round(x, rim + 0.005, 0.019, 0.026, 0.016, metallic, 8);
    a.box(x, rim + 0.031, 0.019, 0.05, 0.042, 0.046, k % 2 ? ink : metallic);
    a.box(x, 0.027 + h * 0.495, -0.022, 0.055, h * 0.48, 0.006, 0xfff4d9);
    a.box(x, 0.028 + h * 0.52, -0.026, 0.039, 0.008, 0.001, 0x4d3836);
    a.box(x, h * 0.5 + 0.069, 0.121, 0.114, h + 0.089, 0.084, k % 2 ? 0xe9d5bf : 0x453c37);
    a.box(x, h + 0.058, 0.076, 0.093, 0.013, 0.006, metallic);
  }
  if (care) {
    a.box(0, 0.018, -0.106, 0.952, 0.036, 0.102, ink);
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 0.076;
      a.round(x, 0.062, -0.106, 0.019, 0.056, metallic, 6);
      a.round(x, 0.107, -0.106, 0.015, 0.032, [0x9b2f3b, 0x781c2f, 0xc75146, 0xc0777b][i % 4], 6, 0.012);
    }
  }
}
function timepieces(a: Atelier, v: number) {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.235,
      tint = i % 2 ? brass : nickel;
    const rest = paint(i % 2 ? 0xede5d9 : 0x353238, Finish.fabric, 0.79);
    a.box(x, 0.041, 0, 0.195, 0.082, 0.186, rest);
    a.box(x, 0.096, 0, 0.061, 0.026, 0.179, ink);
    for (let j = 0; j < 7; j++) a.box(x, 0.111, (j - 3) * 0.023, 0.058, 0.009, 0.021, tint);
    a.round(x, 0.127, 0.0, 0.057, 0.032, tint, 14);
    a.round(x, 0.146, 0.0, 0.05, 0.011, ceramic(tones[(i + v) % 8]), 14);
    a.box(x, 0.154, -0.014, 0.004, 0.006, 0.034, porcelain);
    a.box(x + 0.013, 0.154, 0.004, 0.034, 0.006, 0.005, porcelain, 0.36);
    a.box(x, 0.017, -0.125, 0.094, 0.027, 0.032, 0xf6eada);
  }
}
function pendants(a: Atelier, v: number) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.32;
    const chain = (v + i) % 2 ? brass : rose;
    form(
      a,
      root,
      x,
      0,
      0,
      [
        [0.01, 0.084, 0.058],
        [0.077, 0.127, 0.062],
        [0.151, 0.121, 0.065],
        [0.224, 0.066, 0.043],
        [0.287, 0.044, 0.039],
      ],
      v % 2 ? 0xe4d6ca : 0x312932,
      10,
    );
    arc(a, root, x, 0.216, -0.062, 0.077, 0.111, 0.004, chain, 9, Math.PI);
    a.oval(x, 0.098, -0.073, 0.019, 0.03, 0.011, chain, 7, 4);
    a.oval(x, 0.096, -0.085, 0.011, 0.022, 0.006, ceramic(tones[(i + v) % 5]), 6, 4);
  }
}
function spectacles(a: Atelier, v: number) {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.234;
    const colour = v === 1 ? brass : i % 2 === 0 ? black : 0x842a22;
    a.box(x, 0.014, 0, 0.207, 0.028, 0.164, porcelain);
    a.box(x, 0.073, -0.051, 0.056, 0.006, 0.006, colour);
    for (const k of [-1, 1]) {
      arc(a, root, x + k * 0.044, 0.067, -0.052, 0.035, 0.027, 0.004, colour, 10, 0, Math.PI * 2);
      a.oval(x + k * 0.044, 0.067, -0.049, 0.032, 0.023, 0.005, paint(0x678698, Finish.enamel, 0.19, 0.37), 7, 4);
      a.box(x + k * 0.081, 0.078, 0.018, 0.006, 0.006, 0.14, colour);
    }
  }
}
function volumes(a: Atelier, variant: number, packaged: boolean) {
  const rng = random(variant * 3 + 9);
  let x = -0.49;
  for (let i = 0; i < (packaged ? 9 : 18); i++) {
    const w = packaged ? 0.112 : 0.024 + rng() * 0.051;
    if (x + w > 0.5) break;
    const h = 0.19 + 0.108 * rng(),
      tone = tones[Math.floor(rng() * 8)];
    const depth = packaged ? 0.143 : 0.206;
    a.box(x + w / 2, h * 0.5, 0, w - 0.002, h, depth, tone);
    a.box(x + w / 2, h * 0.524, -depth * 0.5 - 0.003, w * 0.68, h * 0.26, 0.006, 0xede2cb);
    a.box(x + w / 2, h * 0.548, -depth * 0.5 - 0.007, w * 0.54, 0.014, 0.003, 0x592d29);
    if (!packaged) a.box(x + w / 2, h - 0.003, 0.008, w - 0.011, 0.008, depth - 0.014, 0xe5decd);
    else a.box(x + w / 2, h * 0.2, -depth * 0.5 - 0.006, w * 0.8, 0.011, 0.006, 0xe8b879);
    x += w;
  }
}
function audio(a: Atelier, v: number) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.331,
      tint = paint(tones[(v + i) % 8], Finish.fabric, 0.63);
    if (i !== 1) {
      a.box(x, 0.148, 0.021, 0.237, 0.296, 0.18, tint);
      for (let j = 0; j < 2; j++) {
        a.tube([x, 0.086 + j * 0.139, -0.064], [x, 0.086 + j * 0.139, -0.077], j ? 0.045 : 0.072, black, 11);
        a.tube(
          [x, 0.086 + j * 0.139, -0.078],
          [x, 0.086 + j * 0.139, -0.086],
          j ? 0.03 : 0.049,
          steel(0x59473b),
          10,
          0.012,
        );
      }
    } else {
      a.box(x, 0.011, 0, 0.2, 0.022, 0.193, black);
      a.box(x, 0.146, 0, 0.022, 0.28, 0.025, nickel);
      arc(a, root, x, 0.164, 0, 0.116, 0.139, 0.016, tint, 11);
      for (const k of [-1, 1]) {
        a.oval(x + 0.11 * k, 0.142, 0, 0.037, 0.067, 0.062, black, 8, 5);
        a.oval(x + 0.091 * k, 0.142, 0, 0.037, 0.059, 0.061, tint, 8, 4);
      }
    }
  }
}
function electronics(a: Atelier, v: number) {
  for (let i = 0; i < 2; i++) {
    const x = (i - 0.5) * 0.446;
    a.box(x, 0.012, 0.001, 0.389, 0.021, 0.248, nickel);
    a.box(x, 0.024, 0.024, 0.331, 0.004, 0.111, black);
    a.box(x, 0.025, -0.069, 0.124, 0.004, 0.079, steel(0x92969b));
    a.box(x, 0.143, 0.114, 0.391, 0.254, 0.014, black);
    a.box(x, 0.143, 0.101, 0.367, 0.229, 0.014, light(tones[(v + i + 2) % 8], 1.26));
    for (let k = 0; k < 5; k++)
      a.box(x - 0.138 + k * 0.031, 0.056, 0.092, 0.019, 0.018, 0.004, light(tones[(k + v) % 6], 1.86));
    a.box(x - 0.034, 0.163, 0.096, 0.207, 0.019, 0.01, 0xffefdf);
    a.box(x - 0.072, 0.128, 0.096, 0.129, 0.006, 0.011, 0xffefdf);
  }
}
function household(a: Atelier, v: number) {
  const glaze = ceramic(tones[v % 8]);
  for (const k of [-1, 0, 1]) {
    const x = 0.318 * k;
    if (k !== 0 && v % 2) {
      a.round(x, 0.124, 0, 0.111, 0.247, glaze, 12, 0.122);
      a.round(x, 0.255, 0, 0.126, 0.025, nickel, 12, 0.09);
      a.box(x, 0.273, 0, 0.073, 0.023, 0.028, black);
      a.box(x, 0.102, -0.118, 0.105, 0.078, 0.027, black);
      a.box(x, 0.12, -0.133, 0.051, 0.026, 0.007, light(0x4ec3d3));
    } else {
      for (let j = 0; j < 4; j++) {
        const y = 0.036 * j;
        a.round(x, y + 0.032, 0, 0.062, 0.067, porcelain, 12, 0.128);
        a.round(x, y + 0.069, 0, 0.129, 0.008, glaze, 12);
      }
      a.round(x, 0.22, 0, 0.052, 0.092, glaze, 10, 0.059);
      arc(a, root, x + 0.053, 0.22, 0, 0.038, 0.034, 0.009, glaze, 8, -Math.PI * 0.5);
    }
  }
}
function tinyCars(a: Atelier, v: number) {
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.328;
    const skin = paint(tones[(j + v) % 8], Finish.enamel, 0.15, 0.31);
    a.box(x, 0.117, 0.046, 0.305, 0.238, 0.157, paint(j % 2 ? 0xe3b833 : 0xca4846, Finish.enamel, 0.34));
    a.box(x, 0.062, -0.101, 0.238, 0.054, 0.089, skin);
    a.box(x - 0.018, 0.099, -0.101, 0.144, 0.044, 0.079, 0x24313c);
    a.box(x - 0.018, 0.124, -0.101, 0.123, 0.009, 0.079, skin);
    for (const k of [-1, 1])
      a.tube([x + 0.073 * k, 0.037, -0.163], [x + 0.073 * k, 0.037, -0.048], 0.031, black, 8);
  }
}
/** Mixed instant and compact camera stock for the dedicated photo kiosk. */
export function cameraKioskStock(a: Atelier, variant: number) {
  const graphite = paint(0x23282b, Finish.enamel, .38);
  const lens = paint(0x243f50, Finish.enamel, .18, .24);
  const shells = [0xcdd6cb, 0xe2b6b2, 0xb0cbd0, 0xe7d7b7, 0x434b51];
  for (let j=0;j<3;j++) {
    const seed=(variant+j*2)%shells.length, instant=seed<3, x=(j-1)*.32;
    const skin=paint(shells[seed],Finish.enamel,.39);
    const centre=instant?.112:.094, height=instant?.207:.17;
    a.box(x,centre,0,instant?.242:.255,height,.111,skin);
    a.box(x,centre-.013,-.048,instant?.226:.238,height*.52,.027,graphite);
    a.tube([x,centre,-.058],[x,centre,-.118],instant?.058:.065,graphite,16);
    a.tube([x,centre,-.118],[x,centre,-.124],instant?.038:.046,lens,16);
    a.box(x+.071,centre+.052,-.058,.043,.025,.016,0xe9eee8);
    a.box(x-.071,centre+.051,-.059,.022,.017,.014,0x455c62);
    a.box(x+.053,centre+height*.5,0,.042,.016,.027,graphite);
    if(instant) {
      a.box(x,centre-height*.5+.035,-.059,.135,.015,.014,0x343c3d);
      a.box(x-.086,.012,-.076,.061,.014,.088,porcelain);
    }
  }
}

export function retailStock(a: Atelier, use: Use, v: number) {
  switch (use) {
    case 'luggage':
    case 'bags':
      return handBags(a, v, use === 'luggage');
    case 'shoes':
    case 'sport':
      return shoes(a, v);
    case 'perfume':
    case 'cosmetics':
    case 'salon':
      return scent(a, v, use !== 'perfume');
    case 'watch':
      return timepieces(a, v);
    case 'jewels':
      return pendants(a, v);
    case 'optics':
      return spectacles(a, v);
    case 'tech':
      return electronics(a, v);
    case 'audio':
      return audio(a, v);
    case 'books':
      return volumes(a, v, false);
    case 'toys':
      return tinyCars(a, v);
    case 'home':
      return household(a, v);
    case 'kids':
    case 'denim':
    case 'fashion':
      return folded(a, v);
    case 'bedding':
      a.box(0, 0.1, 0, 0.81, 0.2, 0.35, 0xf4efde);
      return;
    default:
      return volumes(a, v, true);
  }
}
