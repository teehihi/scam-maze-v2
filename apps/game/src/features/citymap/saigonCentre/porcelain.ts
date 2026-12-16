import { Atelier, axis, Finish, light, locate, paint, type Skin, type V3 } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';

const root = axis(0, 0);
const glaze = paint(0xfffaf1, Finish.enamel, 0.26, 0, 0.08);
const gilt = paint(0xf2c676, Finish.brushedBand, 0.31, 0.74);
const inks = [0x183c79, 0x21635a, 0x963f2a] as const;
const warm = light(0xffedc9, 1.81);

// The two rims run around the vessel, or out from the centre of an
// upright platter. Keep a full number of repeats across the closing edge.
function band(a: Atelier, ink: number, repeats: number, rim: (t: number, outer: boolean) => V3) {
  const n = 2 * repeats;
  const china = paint(ink, Finish.underglaze, 0.25, 0, 0.09);
  for (let j = 0; j < n; j++) {
    const p = (j * 2 * Math.PI) / n, q = ((j + 1) * 2 * Math.PI) / n;
    a.quad(rim(p, false), rim(q, false), rim(q, true), rim(p, true), china, [j / 2, 0, (j + 1) / 2, 1]);
  }
}

function platter(a: Atelier, x: number, ink: number) {
  // Seat the plate on a pair of small feet. Its painted annulus
  // follows the raised lip instead of projecting onto the cabinet wall.
  for (const k of [-1, 1]) a.box(x + 0.072 * k, 0.03, 0.055, 0.019, 0.06, 0.122, gilt);
  a.tube([x, 0.201, 0.103], [x, 0.201, 0.062], 0.125, glaze, 24, 0.165);
  a.tube([x, 0.201, 0.062], [x, 0.201, 0.056], 0.168, gilt, 24);
  a.tube([x, 0.201, 0.056], [x, 0.201, 0.052], 0.163, glaze, 24);
  band(a, ink, 12, (t, outer) => {
    const r = outer ? 0.161 : 0.074;
    return [x + r * Math.cos(t), 0.201 + r * Math.sin(t), outer ? 0.039 : 0.051];
  });
  a.tube([x, 0.201, 0.052], [x, 0.201, 0.049], 0.067, gilt, 20);
  a.tube([x, 0.201, 0.049], [x, 0.201, 0.047], 0.062, glaze, 20);
}

function vessel(a: Atelier, x: number, z: number, ink: number, tall: boolean) {
  const shoulder = tall ? 0.298 : 0.184;
  const r = tall ? 0.145 : 0.13;
  const neck = tall ? 0.083 : 0.077;
  a.round(x, 0.011, z, 0.09, 0.022, gilt);
  a.round(x, 0.044, z, 0.089, 0.044, glaze, 16, r - 0.013);
  band(a, ink, 8, (t, upper) => {
    const radius = upper ? r : r - 0.013;
    return [x + radius * Math.cos(t), upper ? shoulder : 0.066, z + radius * Math.sin(t)];
  });
  a.round(x, shoulder + 0.029, z, r, 0.058, glaze, 16, neck);
  a.round(x, shoulder + 0.066, z, neck + 0.008, 0.016, gilt);
  a.round(x, shoulder + 0.086, z, neck, 0.024, ink, 16, 0.038);
  a.oval(x, shoulder + 0.109, z, 0.026, 0.02, 0.026, gilt);
  if (tall) return;
  arc(a, root, x + 0.08, 0.147, z, 0.124, 0.081, 0.012, gilt, 10, -Math.PI / 2);
  a.tube([x - 0.091, 0.107, z], [x - 0.176, 0.173, z], 0.05, glaze, 10, 0.026);
  a.tube([x - 0.172, 0.166, z], [x - 0.206, 0.238, z], 0.027, glaze, 10, 0.019);
  a.tube([x - 0.206, 0.238, z], [x - 0.21, 0.246, z], 0.022, gilt, 10);
}

function teaPair(a: Atelier, x: number, z: number, ink: number) {
  a.round(x, 0.012, z, 0.066, 0.024, glaze, 16, 0.113);
  a.round(x, 0.026, z, 0.114, 0.004, gilt);
  a.round(x, 0.055, z, 0.04, 0.054, glaze, 12, 0.068);
  band(a, ink, 6, (t, high) => {
    const radius = high ? 0.075 : 0.068;
    return [x + radius * Math.cos(t), high ? 0.139 : 0.082, z + radius * Math.sin(t)];
  });
  form(a, root, x, 0, z, [[0.139, 0.075, 0.075], [0.146, 0.075, 0.075], [0.146, 0.068, 0.068]], gilt, 12, 1, false);
  form(a, root, x, 0, z, [[0.146, 0.068, 0.068], [0.057, 0.037, 0.037], [0.056, 0, 0]], glaze, 12, 1, false);
  arc(a, root, x + 0.05, 0.095, z, 0.057, 0.036, 0.007, gilt, 8, -Math.PI / 2);
}

// The bird group is a focal piece among the tea services. Two kiln colours,
// a low lacquer base and a single gilt branch keep the silhouette readable.
function songbirds(a: Atelier) {
  const dark = paint(0x302627, Finish.enamel, 0.29);
  const moss = paint(0x265953, Finish.enamel, 0.27);
  const coral = paint(0xcf5841, Finish.enamel, 0.24);
  const blue = paint(0x13718c, Finish.enamel, 0.22);
  form(a, root, 0, 0, 0, [
    [0, 0.286, 0.147], [0.044, 0.318, 0.163], [0.084, 0.28, 0.14],
  ], dark, 20);
  a.tube([-0.09, 0.071, 0], [0.088, 0.233, 0], 0.058, moss, 9, 0.029);
  a.tube([-0.242, 0.155, 0], [0.251, 0.26, 0], 0.019, gilt, 8, 0.012);
  for (const k of [-1, 1]) {
    const x = k * 0.159, y = 0.293 + k * 0.034, colour = k < 0 ? blue : coral;
    a.tube([x + k * 0.053, y, 0.016], [x + k * 0.245, y - 0.109, 0.035], 0.049, colour, 9, 0.012);
    a.oval(x, y, 0, 0.127, 0.097, 0.083, glaze, 14, 8);
    a.oval(x + 0.043 * k, y + 0.016, -0.047, 0.101, 0.063, 0.041, colour, 12, 6);
    const head = x - 0.064 * k;
    a.oval(head, y + 0.089, 0, 0.077, 0.081, 0.072, colour, 14, 8);
    a.oval(head - 0.02 * k, y + 0.104, -0.069, 0.013, 0.013, 0.008, dark);
    a.tube([head - 0.055 * k, y + 0.081, -0.018], [head - 0.092 * k, y + 0.065, -0.052], 0.021, gilt, 7, 0.003);
  }
}

function service(a: Atelier, pattern: number) {
  const ink = inks[pattern % inks.length];
  switch (pattern) {
    case 3:
      songbirds(a);
      break;
    case 4:
    case 0:
      for (const x of [-0.39, 0, 0.39]) {
        platter(a, x, ink);
        teaPair(a, x, -0.128, ink);
      }
      break;
    case 1:
      vessel(a, 0, 0.02, inks[0], false);
      for (const k of [-1, 1]) {
        teaPair(a, k * 0.372, -0.111, inks[0]);
        teaPair(a, k * 0.41, 0.129, inks[0]);
      }
      break;
    default:
      vessel(a, 0, 0.034, inks[0], true);
      for (const side of [-1, 1]) {
        platter(a, side * 0.379, ink);
        teaPair(a, side * 0.379, -0.119, ink);
      }
  }
}

// Small radius returns form one illuminated recess around the shelves.
function roundedReveal(a: Atelier, b: Bay, bottom: number, top: number, depth: number, skin: Skin) {
  const radius = 0.21, side = b.width / 2, front = -depth * 0.463;
  for (const k of [-1, 1]) {
    a.block(b, k * (side - 0.011), (bottom + top) / 2, front + 0.038, 0.058, top - bottom, 0.076, skin);
    for (const sign of [-1, 1]) {
      const end = sign === 1 ? top : bottom;
      const corner = locate(b, k * side, end, front);
      const arcPoint = (j: number, d: number) => {
        const angle = (j * Math.PI) / 12;
        return locate(b, k * (side + radius * (Math.cos(angle) - 1)),
          end + sign * radius * (Math.sin(angle) - 1), d);
      };
      for (let j = 0; j < 6; j++) {
        const p = arcPoint(j, front), q = arcPoint(j + 1, front);
        a.quad(corner, corner, p, q, skin);
        a.quad(p, q, arcPoint(j + 1, 0.21), arcPoint(j, 0.21), skin);
      }
    }
  }
}

export function porcelainBay(c: Joinery, b: Bay, depth: number, h: number, pattern: number) {
  const { a, y, put, st } = c;
  const bottom = y + 0.389, top = y + h - 0.16, pitch = (top - bottom) / 3;
  roundedReveal(a, b, bottom, top, depth, st.cabinetry);
  for (let j = 0; j < 3; j++) {
    const at = bottom + j * pitch;
    // A recessed warm back, two miniature spots per tier and a low riser.
    a.face(b, 0, at + pitch / 2, depth / 2 - 0.079, b.width + 0.042, pitch,
      paint(0xe3d9ce, Finish.displayBack, 0.61), [0, 0, 1, 1]);
    for (const k of [-1, 1]) {
      const pivot = k * (b.width * 0.5 - 0.027);
      const lens = locate(b, pivot - 0.051 * k, at + pitch - 0.254, -0.161);
      a.tube(locate(b, pivot + 0.05 * k, at + pitch - 0.197, -0.183), lens, 0.018, gilt, 9, 0.042);
      a.tube(lens, locate(b, pivot - 0.061 * k, at + pitch - 0.26, -0.159), 0.038, warm, 9);
    }
    if (j > 0) {
      a.block(b, 0, at - 0.024, 0, b.width + 0.04, 0.048, depth - 0.12, st.cabinetry);
      a.block(b, 0, at - 0.038, -depth * 0.5 + 0.059, b.width, 0.006, 0.004, gilt);
    }
    const edition = (pattern + j * 2) % 5;
    const rise = [0.106, 0.189, 0.077, 0.092, 0.12][edition];
    const w = Math.min(edition === 3 ? 0.81 : 1.22, b.width - 0.105);
    a.block(b, 0, at + rise / 2, -0.006, w, rise, 0.506, glaze);
    const scale = Math.min(1, (w - 0.025) / (edition === 3 ? 0.75 : 1.12));
    a.shade(b, 0, at + rise - 0.008, 0, w, 0.452, 0.185);
    put('L4 porcelain service ' + edition, (p) => service(p, edition), b, 0, at + rise, 0, scale, scale, scale);
  }
}

/** A homeware vignette instead of the generic campaign print. */
export function porcelainFeature(c: Joinery, b: Bay, depth: number, h: number, pattern: number) {
  const { a, y, put, st, mill, s } = c;
  const w = b.width - 0.105, bottom = y + 0.389, top = y + h - 0.16;
  const back = depth / 2 - 0.083;
  roundedReveal(a, b, bottom, top, depth, st.cabinetry);
  a.face(b, 0, (bottom + top) / 2, back, w, top - bottom,
    paint(0xe8dfca, Finish.displayBack, 0.58), [0, 0, 1, 1]);
  mill.print.suppliedSign(s.id, a, b, 0, top - 0.34, back - 0.004, Math.min(0.30, (w - 0.11) / 3));
  for (let j = 0; j < 2; j++) {
    const at = bottom + 0.24 + j * 0.76;
    a.block(b, 0, at - 0.051, 0, w, 0.102, depth - 0.115, st.top);
    a.block(b, 0, at + 0.57, -depth / 2 + 0.115, w - 0.17, 0.022, 0.043, warm);
    const edition = (pattern + j * 2) % 5;
    const scale = Math.min(0.91, (w - 0.085) / 1.12, (depth - 0.07) / 0.54);
    put('L4 porcelain service ' + edition, (p) => service(p, edition), b, 0, at, 0, scale, scale, scale);
  }
}

export function porcelainWindow({ a, put }: Joinery, { b, number }: Item, at: number) {
  // The paired pedestals stay behind the glass within the fitted plinth.
  const tall = number % 2 === 0;
  a.block(b, 0, at + 0.087, 0.138, b.width - 0.087, 0.174, 0.386, glaze);
  a.block(b, 0, at + 0.164, -0.056, b.width - 0.086, 0.006, 0.005, gilt);
  put('L4 window porcelain ' + tall, (p) => {
    vessel(p, 0, 0, inks[0], tall);
    for (const k of [-1, 1]) vessel(p, 0.382 * k, 0, inks[tall ? 1 : 2], !tall);
  }, b, 0, at + 0.174, 0.138);
  put('L4 window cups', (p) => {
    for (const k of [-1, 0, 1]) teaPair(p, k * 0.337, 0, inks[k + 1]);
  }, b, 0, at, -0.217);
  a.shade(b, 0, at + 0.166, 0.138, b.width - 0.09, 0.36, 0.45);
}
