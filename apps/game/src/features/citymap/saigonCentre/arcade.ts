import { inlayFrame, posterCase } from './l1/lightwell';
import { featureCampaign, surfaceBrand, tenantCampaign } from './campaignArtwork';
import { Atelier, axis, brass, black, Finish, light, locate, paint, steel, veneer, type Skin } from './atelier';
import { carryOn } from './clothing';
import { arc, form } from './forms';
import { rotated } from './fit';
import type { Bay } from './geometry';
import { GROUND } from './plan';
import type { Space } from './programme';
import type { Mill } from './studio';

const champagne = steel(0xe2bf82, 0.25);
const edge = light(0xffd68e, 1.27);
const satin = paint(0x272023, Finish.fabric, 0.65);
const limestone = paint(0xd9c39e, Finish.stone, 0.38);
const lamp = light(0xffecd2, 1.63);
const leather = [0x86472d, 0x301e25, 0xb75c37, 0xc5aa77, 0x702232, 0x385347];

/** The paired side walls and shelves already occupy the returns into the
 * Lê Lợi vestibule. Glaze just the outward side of those bays. */
export function entryReturn(s: Space, b: Bay) {
  switch (s.id) {
    case 'L1-03':
      return b.dx < -0.8 && b.dz < -0.4;
    case 'L1-04':
      return b.dx > 0.8 && b.dz > 0.4;
    case 'L1-08':
    case 'L1-09':
      return b.dz > 0.99;
    default:
      return false;
  }
}

/** A shallow window bag. The base is exactly at y and the gusset, clasp
 * and handles all stay within 11 cm of the display centre in depth. */
export function bag(a: Atelier, b: Bay, u: number, y: number, v: number, style: number, fine = true) {
  const skin = paint(leather[style % leather.length], Finish.fabric, 0.46);
  const tote = style % 4 === 2,
    weekender = style % 4 === 0;
  const w = weekender ? 0.203 : tote ? 0.174 : style % 2 ? 0.19 : 0.162;
  const h = weekender ? 0.182 : tote ? 0.276 : style % 3 === 1 ? 0.198 : 0.237;
  const lip = weekender ? 0.107 : tote ? 0.195 : w - 0.027;
  const trim = weekender ? paint(0x44241b, Finish.enamel, 0.461) : skin;

  form(
    a,
    b,
    u,
    y,
    v,
    [
      [0, w - 0.017, 0.066],
      [0.018, w, 0.077],
      [h * 0.63, tote ? w + 0.008 : w - 0.009, 0.066],
      [h * 0.87, weekender ? 0.173 : lip, 0.061],
      [h, lip, 0.046],
    ],
    skin,
    fine ? 12 : 8,
    weekender ? 0.78 : 0.47,
  );
  const strap = weekender ? 0.088 : tote ? 0.149 : 0.118;
  const gap = w * (weekender ? 0.46 : 0.55);
  if (fine) {
    for (const k of [-1, 1]) {
      arc(a, b, u, y + h - 0.02, v + k * 0.039, gap, strap, 0.009, trim, 8);
      a.block(b, u + k * gap, y + h - 0.021, v - 0.052, 0.023, 0.039, 0.014, brass);
    }
  } else {
    // Preserve the opening under the handle even on the street tier.
    const handle = (k: number, r: number) => {
      const t = (k * Math.PI) / 7;
      return locate(b, u + (gap + r) * Math.cos(t), y + h - 0.013 + (strap + r) * Math.sin(t), v - 0.038);
    };
    for (let k = 0; k < 7; k++)
      a.quad(handle(k, -0.011), handle(k + 1, -0.011), handle(k + 1, 0.011), handle(k, 0.011), trim);
  }
  if (weekender) {
    for (const k of [-1, 1]) {
      a.block(b, u + gap * k, y + h * 0.5, v - 0.069, 0.034, h - 0.026, 0.015, trim);
      if (fine) a.block(b, u + gap * k, y + h * 0.655, v - 0.079, 0.026, 0.019, 0.006, champagne);
    }
  } else if (tote) {
    a.block(b, u, y + h - 0.027, v - 0.058, lip * 1.84, 0.024, 0.01, trim);
    a.block(b, u, y + h * 0.68, v - 0.069, 0.047, 0.015, 0.007, champagne);
  } else {
    a.block(b, u, y + h * 0.65, v - 0.067, 2 * w - 0.048, 0.078, 0.013, skin);
    a.block(b, u, y + h * 0.5, v - 0.079, 0.048, 0.032, 0.013, champagne);
    if (fine) a.block(b, u, y + h * 0.5, v - 0.088, 0.022, 0.009, 0.007, black);
  }
}

const travelColours = [0x6c8991, 0x873439, 0xc79f75, 0x333338, 0x748071];
function travelCase(a: Atelier, display: Bay, h: number, id: number) {
  const colour = travelColours[id % travelColours.length];
  carryOn(a, display, h, paint(colour, Finish.enamel, 0.31, 0.18), [0.599, 0.548, 0.639][id % 3]);
  if (id % 3 === 0) {
    a.block(display, 0, h + 0.29, -0.133, 0.361, 0.043, 0.014, satin);
    a.block(display, 0.036, h + 0.29, -0.142, 0.057, 0.041, 0.009, champagne);
  } else if (id % 3 === 2) {
    a.block(display, -0.113, h + 0.434, -0.133, 0.059, 0.079, 0.013, limestone);
    a.block(display, -0.113, h + 0.434, -0.141, 0.035, 0.012, 0.003, satin);
  }
}

/** Pairs occupy at most one metre of shelf. Different mixes of travel
 * cases, weekenders and leather goods share the same instancing budget. */
export function lobbyStock(a: Atelier, index: number, travel: boolean) {
  const solo = index === 2;
  for (let j = 0; j < (solo ? 1 : 2); j++) {
    const id = [4, 2, 5, 1, 0, 7, 3, 6][2 * index + j];
    const b = axis(solo ? 0 : (j - 0.5) * 0.484, 0, ((id % 3) - 1) * 0.137);
    if (travel && (!j || index === 1)) travelCase(a, b, 0, id);
    else bag(a, b, 0, 0, 0, id);
  }
}

function dial(a: Atelier, b: Bay, x: number, y: number, v: number, radius: number, dark: boolean) {
  function disc(z: number, r: number, mat: Skin) {
    a.tube(locate(b, x, y, v + z), locate(b, x, y, v + z - 0.018), r, mat, radius < 0.18 ? 16 : 32);
  }
  disc(0.017, radius, champagne);
  disc(-0.003, radius * 0.93, dark ? 0x11212a : limestone);
  const trim = dark ? champagne : black;
  const hand = (angle: number, lo: number, hi: number, thick: number) => {
    // Printed indices read cleanly at a distance with a single quad each.
    const cs = Math.cos(angle),
      sn = Math.sin(angle);
    const p = (length: number, side: number) =>
      locate(
        b,
        x + radius * (length * sn + side * thick * cs),
        y + radius * (length * cs - side * thick * sn),
        v - (lo < 0 ? 0.029 : 0.025),
      );
    a.quad(p(lo, -1), p(hi, -1), p(hi, 1), p(lo, 1), trim);
  };
  for (let i = 0; i < 12; i++) hand((i * Math.PI) / 6, 0.73, 0.86, 0.016);
  hand(-1.07, -0.12, 0.47, 0.034);
  hand(0.81, -0.14, 0.69, 0.02);
}

function flacon(a: Atelier, b: Bay, u: number, y: number, v: number, style: number) {
  const tall = style % 2 === 0,
    w = tall ? 0.065 : 0.093;
  const h = tall ? 0.245 : 0.162;
  const colour = paint([0xdda579, 0x7b3744, 0x5a847f][style % 3], Finish.enamel, 0.136, 0.23);
  form(
    a,
    b,
    u,
    y,
    v,
    [
      [0, w * 0.9, 0.044],
      [0.019, w, 0.056],
      [h * 0.83, w, 0.056],
      [h, w * 0.67, 0.038],
    ],
    colour,
    10,
    0.47,
  );
  a.block(b, u, y + h + 0.043, v, 0.081, 0.086, 0.067, champagne);
  a.block(b, u, y + h * 0.48, v - 0.057, w * 1.37, 0.072, 0.008, 0xffefd6);
  a.block(b, u, y + h * 0.47, v - 0.062, w * 0.83, 0.009, 0.003, black);
}

/** Split the 390 mm setback between the actual street glazing and lease
 * back into lit display niches. Keep the design visible at sidewalk LOD. */
export function leLoiWindow(a: Atelier, s: Space, b: Bay, mill: Mill, fine: boolean) {
  const y = GROUND.y,
    w = b.width,
    watches = s.use === 'watch';
  const bags = s.use === 'bags' || s.use === 'fashion' || s.use === 'shoes';
  const count = Math.max(3, Math.round(w / 2.05) | 1);
  const pitch = (w - 0.26) / count;
  const lining = watches ? 0x172731 : bags ? 0x713e2d : 0x602f3b;
  const trim = watches ? steel(0x8e928f) : champagne;
  a.block(b, 0, y + 2.075, -0.056, w - 0.024, 4.15, 0.061, paint(lining, Finish.slats, 0.38));
  a.block(b, 0, y + 0.31, -0.191, w - 0.089, 0.605, 0.242, satin);
  a.block(b, 0, y + 3.862, -0.206, w - 0.081, 0.564, 0.198, lining);
  for (const ht of [0.602, 3.535]) {
    a.block(b, 0, y + ht, -0.19, w - 0.022, 0.085, 0.264, trim);
    a.block(b, 0, y + ht - 0.052, -0.272, w - 0.08, 0.02, 0.043, edge);
  }
  for (let i = 0; i < count; i++) {
    const u = (i - (count - 1) * 0.5) * pitch;
    const bay = rotated(b, u, 0, pitch);
    const hero = i === (count - 1) / 2;
    for (const k of [-1, 1]) {
      a.block(bay, k * (pitch * 0.5 - 0.042), y + 2.055, -0.192, 0.078, 2.88, 0.211, trim);
      a.block(bay, k * (pitch * 0.5 - 0.101), y + 2.055, -0.151, 0.021, 2.83, 0.024, edge);
    }
    if (hero && watches) {
      if (s.id === 'L1-04') mill.print.hourGlancePoster(a, bay, 0, y + 2.08, -0.147, pitch - 0.25, 2.73);
      else mill.print.poster(a, bay, 0, y + 2.08, -0.147, pitch - 0.25, 2.73, 1, false, false, tenantCampaign(s));
      continue;
    }
    a.block(
      bay,
      0,
      y + 2.08,
      -0.1,
      pitch - 0.224,
      2.785,
      0.02,
      paint(hero || i % 2 ? 0xd9a976 : watches ? 0x193140 : 0x552d29, Finish.enamel, 0.52, 0.05, 0.18),
    );
    if (watches) {
      // Alternate two full strap displays with much smaller sets on risers.
      if (i % 2 === 1) {
        const width = Math.min(0.47, pitch * 0.27);
        a.block(bay, 0, y + 2.08, -0.139, width, 2.72, 0.053, satin);
        for (let j = -8; j <= 8; j++) a.face(bay, 0, y + 2.08 + j * 0.151, -0.166, width - 0.031, 0.018, trim);
        dial(a, bay, 0, y + 2.09, -0.181, Math.min(0.488, pitch * 0.31), i < count / 2);
      } else {
        const center = y + 1.584;
        a.block(bay, 0, center - 0.47, -0.204, pitch * 0.641, 0.94, 0.194, satin);
        a.block(bay, 0, center, -0.214, pitch * 0.694, 0.028, 0.202, trim);
        for (const j of [-1, 0, 1]) {
          const x = j * pitch * 0.217;
          const h = j === 0 ? 0.546 : 0.312;
          a.block(bay, x, center + h / 2 + 0.014, -0.195, 0.153, h, 0.064, limestone);
          dial(a, bay, x, center + h, -0.242, j ? 0.099 : 0.161, j === 0);
        }
        if (s.id === 'L1-04') mill.print.suppliedSign(s.id, a, bay, 0, y + 2.677, -0.129, Math.min(0.237, (pitch - 0.28) / 3));
        else mill.print.sign(a, bay, 0, y + 2.677, -0.129, pitch - 0.28, 0.237, surfaceBrand(s), 0xffe3a7, 1, 0.49);
      }
    } else {
      const levels = hero ? 1 : 3;
      for (let j = 0; j < levels; j++) {
        const h = y + (hero ? 1.457 : 0.954 + j * 0.808);
        a.block(bay, 0, h - 0.034, -0.225, pitch - 0.238, 0.068, 0.206, limestone);
        a.block(bay, 0, h - 0.058, -0.329, pitch - 0.256, 0.021, 0.012, edge);
        const n = hero ? 1 : (i + j) % 2 === 0 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const dx = (k - (n - 1) / 2) * pitch * 0.32;
          if (bags) bag(a, bay, dx, h, -0.219, s.variant + i + j + k, fine);
          else flacon(a, bay, dx, h, -0.213, s.variant + i + j + k);
        }
      }
      if (hero) {
        const width = pitch - 0.29, titleY = y + 2.619, titleV = -0.137;
        const streetFashion = s.id==='L1-01' || s.id==='L1-02';
        if (s.id==='L1-03') {
          // This dark wordmark reads on the existing warm niche, unlike the dark outer fascia.
          mill.print.vuituoiWord(a,bay,0,titleY,titleV,Math.min(.15,width*38/328));
        } else if (!(streetFashion && mill.print.suppliedSign(s.id,a,bay,0,titleY,titleV,Math.min(.32,width/3)))) {
          mill.print.sign(a,bay,0,titleY,titleV,width,.32,
            surfaceBrand(s),0x261d1e,1,.11);
        }
      }
    }
    a.halo(bay, 0, y + 3.12, -0.124, pitch - 0.25, 1.9, 0xffd5a2, 0.38);
    if (fine) {
      for (const k of [-1, 1]) a.round(...locate(bay, k * pitch * 0.22, y + 3.467, -0.236), 0.043, 0.047, lamp, 9);
    }
  }
}

/** Face the existing L1 wall at the drop-off recess into the atrium.
 * Millwork stays within 85 mm of the wall, including the backlit frames. */
export function galleryPanels(a: Atelier, mill: Mill) {
  const y = GROUND.y;
  const walnut = veneer(0x694532);
  const inlay = paint(0x3a2527, Finish.enamel, 0.38, 0.16);
  const linen = paint(0xd2b693, Finish.stone, 0.51);
  for (const i of [12, 13, 14, 15]) {
    const wall = GROUND.walls[i],
      w = wall.width;
    const b = rotated(wall, 0, 0, w, Math.PI);
    // The edge of the void leaves the tops of these two walls exposed.
    const h = i === 13 || i === 14 ? 5.81 : GROUND.soffit - y;
    const section = Math.round(w / 1.47);
    a.face(b, 0, y + h / 2, -0.006, w, h, walnut);
    a.block(b, 0, y + 0.137, -0.028, w, 0.274, 0.042, black);
    a.block(b, 0, y + 0.287, -0.039, w, 0.029, 0.023, champagne);
    a.block(b, 0, y + h - 0.073, -0.031, w, 0.146, 0.051, champagne);
    a.block(b, 0, y + h - 0.17, -0.052, w, 0.033, 0.032, edge);
    a.block(b, 0, y + 4.282, -0.027, w, 0.184, 0.039, inlay);
    a.block(b, 0, y + 4.184, -0.042, w, 0.029, 0.04, lamp);
    for (let j = 0; j < section; j++) {
      const x = ((j + 0.5) * w) / section - w / 2;
      a.face(b, x, y + 2.233, -0.013, w / section - 0.034, 3.808, linen);
      a.block(b, x - w / section / 2, y + 2.233, -0.017, 0.012, 3.811, 0.019, champagne);
    }
    // A continuous upper band with vertical bronze fins wraps the corner.
    const ribs = Math.round(w / 0.142);
    for (let j = 0; j < ribs; j++) {
      const x = ((j + 0.5) * w) / ribs - w / 2;
      const top = h - 0.213;
      a.block(b, x, y + (top + 4.381) / 2, -0.029, 0.034, top - 4.381, 0.041, brass);
    }
    if (i === 13) {
      // Folded, two-tone petals inlaid over a lacquer panel.
      inlayFrame(a,b,y);
      a.block(b, 0, y + 2.249, -0.028, 4.854, 3.036, 0.027, inlay);
      for (const k of [-1, 1]) {
        a.block(b, 0, y + 2.249 + k * 1.514, -0.043, 4.869, 0.036, 0.033, edge);
        a.block(b, k * 2.426, y + 2.249, -0.043, 0.036, 3.05, 0.033, champagne);
      }
      for (let j = 0; j < 12; j++) {
        const t = (j * Math.PI) / 6;
        const petal = (distance: number, offset: number, lift = 0) =>
          locate(
            b,
            Math.sin(t) * distance + Math.cos(t) * offset,
            y + 2.614 + Math.cos(t) * distance - Math.sin(t) * offset,
            -0.046 - lift,
          );
        for (const k of [-1, 1])
          a.quad(
            petal(0.098, 0),
            petal(0.511, k * 0.098),
            petal(j % 2 ? 0.654 : 0.824, 0),
            petal(0.49, 0, 0.029),
            k > 0 ? edge : champagne,
          );
      }
      mill.print.sign(a, b, 0, y + 1.448, -0.061, 4.14, 0.578, 'SAIGON CENTRE', 0xffe7b8, 1, 1.37);
    } else if (i === 14 || i === 12) {
      const prints = i === 14
        ? [featureCampaign('L1-08', 'bags'), featureCampaign('L1-04', 'watch'), featureCampaign('L1-22', 'jewels')]
        : [featureCampaign('L1-06', 'perfume'), featureCampaign('L1-07', 'cosmetics')];
      for (const [j, art] of prints.entries()) {
        const x = ((j - (prints.length - 1) / 2) * w) / prints.length;
        a.block(b, x, y + 2.221, -0.029, 1.714, 3.297, 0.031, walnut);
        a.block(b, x, y + 2.221, -0.052, 1.499, 3.143, 0.023, edge);
        mill.print.poster(a, b, x, y + 2.221, -0.067, 1.44, 3.092, j, false, false, art);
        posterCase(a,b,x,y+2.221);
        for (const k of [-1, 1]) a.block(b, x + k * 0.829, y + 2.221, -0.052, 0.023, 3.28, 0.053, champagne);
      }
    }
  }
}

/** Real display stock on the existing 660 mm side shelves. */
export function arcadeShelf(a: Atelier, s: Space, b: Bay, y: number, depth: number, fine: boolean) {
  const w = b.width,
    watch = s.use === 'watch',
    n = Math.max(2, Math.round(w / 1.42));
  const trim = watch ? steel(0x9c9184) : champagne;
  const bg = watch ? paint(0x162934, Finish.enamel, 0.38) : veneer(s.use === 'luggage' ? 0x593b2f : 0x844c32);
  a.block(b, 0, y + 1.52, depth * 0.5 - 0.031, w, 3.04, 0.061, bg);
  a.block(b, 0, y + 0.192, 0, w, 0.383, depth, satin);
  a.block(b, 0, y + 0.395, 0, w, 0.029, depth, trim);
  a.block(b, 0, y + 2.948, 0, w, 0.184, depth, bg);
  for (let k = 0; k <= n; k++) a.block(b, (k / n - 0.5) * (w - 0.041), y + 1.625, 0, 0.041, 2.444, depth, trim);
  for (let j = 0; j < n; j++) {
    const u = ((j - (n - 1) / 2) * w) / n;
    const span = w / n - 0.065;
    a.block(b, u, y + 2.842, -0.129, span, 0.024, 0.083, lamp);
    a.halo(b, u, y + 2.432, depth / 2 - 0.07, span, 1.49, 0xffd599, 0.35);
    if (watch && j === 0) {
      a.block(b, u, y + 1.63, 0.168, 0.307, 2.44, 0.187, satin);
      dial(a, b, u, y + 1.696, 0.06, Math.min(0.43, span * 0.39), b.x < -66);
      continue;
    }
    for (let k = 0; k < 3; k++) {
      const h = y + 0.684 + k * 0.718;
      a.block(b, u, h - 0.025, 0, span, 0.05, 0.504, limestone);
      a.block(b, u, h - 0.061, -0.185, span, 0.022, 0.048, edge);
      if (watch) {
        for (const dx of fine ? [-0.25, 0, 0.25] : [0]) {
          a.block(b, u + dx, h + 0.105, 0, 0.164, 0.21, 0.132, satin);
          dial(a, b, u + dx, h + 0.162, -0.081, 0.066, dx === 0 ? k % 2 === 1 : k % 2 === 0);
        }
      } else {
        const luggage = s.use === 'luggage' && k !== 2;
        // A full return can span two sectors. Keep its colour run and
        // the double displays from restarting at the same shelf in each.
        const bay = Math.round(Math.abs(b.x) + Math.abs(b.z) * 2.7) + j;
        const count = (luggage ? (k + bay) % 2 === 0 : k === bay % 3) && span > 1 ? 2 : 1;
        for (let p = 0; p < count; p++) {
          const id = s.variant + k * 2 + p + bay;
          const x = u + (p - (count - 1) * 0.5) * 0.491;
          const display = rotated(b, x, 0, 0.48, ((id % 4) - 1.5) * 0.164);
          if (luggage) travelCase(a, display, h, id);
          else bag(a, display, 0, h, 0, id, fine);
        }
      }
    }
  }
}
