import { Atelier, black, Finish, light, locate, paint, steel, veneer, type Skin, type V3 } from './atelier';
import { type Joinery, terminal } from './casework';
import { rotated, type Item } from './fit';
import { arc } from './forms';
import { counter, handMirror, ice, ink, lightBox, milk, mirror, satin, spot, stone } from './displayKit';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { PrintRoom } from './printRoom';

const oak = veneer(0xc18d52),
  pale = veneer(0xe5be88),
  graphite = steel(0x393137, 0.29);
const sand = paint(0xebdeca, Finish.fabric, 0.81),
  red = paint(0x953d24, Finish.enamel, 0.22);
const palette = [ink, red, graphite, satin, paint(0xb6a791, Finish.enamel, 0.32), 0x293a49];
const lens = [0x2c3a43, 0x784530, 0x314e53, 0xc8c1b6, 0xa4b4be, 0x53505d];

/** A tray is one shared mesh. Superellipses give three cuts of acetate,
 * with metal bridges and folded or open temples. The near stock can be
 * inspected across the glass at less than a metre. */
export function frameTray(a: Atelier, style: number) {
  const colors = [0xe2d9c8, 0x46352f, 0xb6a490, 0xe9e6df];
  a.box(0, 0.013, 0, 1.035, 0.026, 0.21, paint(colors[style], Finish.fabric, 0.74));
  for (const edge of [-1, 1]) a.box(0, 0.028, edge * 0.102, 1.036, 0.01, 0.006, satin);
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.204,
      index = (style * 3 + j) % 6;
    const f = palette[index],
      glass = paint(lens[index], Finish.enamel, 0.126, 0.34);
    const curve = (style + j) % 3,
      pow = curve === 0 ? 0.58 : curve === 1 ? 0.95 : 0.72;
    const signed = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), pow);
    a.box(x, 0.064, -0.064, 0.029, 0.004, 0.006, f);
    for (const k of [-1, 1]) {
      const at = (i: number, r: number, z: number): V3 => {
        const phi = (i * Math.PI) / 5;
        const u = signed(Math.cos(phi)),
          v = signed(Math.sin(phi));
        return [
          x + k * (0.041 + r * (0.031 * u + 0.003 * v)),
          0.054 + r * ((curve === 1 ? 0.026 : 0.023) * v + (curve === 2 ? 0.005 * u : 0)),
          z,
        ];
      };
      for (let i = 0; i < 10; i++)
        a.quad(at(i, 1, -0.067), at(i + 1, 1, -0.067), at(i + 1, 0.85, -0.068), at(i, 0.85, -0.068), f);
      for (let i = 0; i < 5; i++)
        a.quad(
          at(i, 0.91, -0.066),
          at(i + 1, 0.91, -0.066),
          at(9 - i, 0.91, -0.066),
          at(10 - i, 0.91, -0.066),
          glass,
        );
      const side = x + k * 0.073;
      a.quad([side, 0.067, -0.066], [side, 0.063, -0.066], [side, 0.054, 0.055], [side, 0.059, 0.059], f);
      a.quad(
        [side, 0.054, 0.055],
        [side, 0.059, 0.059],
        [side - k * 0.011, 0.032, 0.081],
        [side - k * 0.011, 0.029, 0.08],
        f,
      );
    }
  }
}

function trays(c: Joinery, b: Bay, u: number, y: number, v: number, i: number, scale = 1, turn = 0) {
  const index = i % 4;
  c.put('MẮT • optical tray ' + index, (a) => frameTray(a, index), b, u, y, v, scale, 1, 1, turn);
}

/** Paired luminous spectacle loops. The bridge and temple ends are
 * separate metalwork so the blade also reads in profile. */
function emblem(a: Atelier, b: Bay, u: number, y: number, v: number, w: number, material: Skin) {
  for (const k of [-1, 1]) {
    arc(a, b, u + k * w * 0.225, y, v, w * 0.188, w * 0.157, w * 0.022, material, 18, 0, Math.PI * 2);
    a.block(b, u + k * w * 0.447, y + 0.054 * w, v, w * 0.092, w * 0.045, w * 0.044, material);
  }
  arc(a, b, u, y + 0.042 * w, v, 0.053 * w, 0.034 * w, 0.022 * w, material, 6);
}

/** This side of B1-27 faces the cross aisle from lift A. Its partition
 * and collision remain on the original lease line. Millwork fits within
 * the skirting allowance, clear of the return to DỆT. */
function opticReturn(a: Atelier, s: Space, y: number, head: number, print: PrintRoom, close: boolean) {
  const length = s.depth - 0.016;
  const end = rotated(s.front, s.width / 2, s.depth / 2, length, Math.PI / 2);
  a.block(end, 0, y + head + 0.41, -0.012, length, 0.82, 0.06, ink);
  a.block(end, 0, y + head - 0.008, -0.029, length, 0.031, 0.05, milk);
  if(!print.suppliedSign(s.id,a,end,0,y+head+.396,-.051,.58))
    print.sign(a, end, 0, y + head + 0.396, -0.05, 1.941, 0.447, 'M Ắ T', 0xfff4df, 3, 1.55);
  if (!close) return;
  const centre = -length * 0.5 + 2.723;
  a.block(end, centre, y + head * 0.5, -0.019, 5.27, head, 0.032, pale);
  for (let i = 0; i < 48; i++) {
    const x = centre + (i - 23.5) * 0.108;
    if (Math.abs(x - centre) > 0.947 || Math.abs(x - centre) < 0.77)
      a.block(end, x, y + head * 0.5, -0.046, 0.035, head, 0.022, i % 8 === 3 ? satin : oak);
  }
  for (const k of [-1, 1]) {
    const x=centre+k*1.628;
    if(k<0 && print.hasSuppliedSign(s.id)){
      a.block(end,x,y+1.594,-.082,1.283,1.973,.081,ink);
      a.face(end,x,y+1.594,-.124,1.215,1.906,pale);
      print.suppliedSign(s.id,a,end,x,y+1.594,-.128,.39);
    }else lightBox(a,end,x,y+1.594,-.082,1.283,1.973,k===1?'NẮNG':'MẮT',ink);
  }
  a.block(end, centre, y + 1.588, -0.073, 1.619, 1.256, 0.033, ink);
  if(!print.suppliedSign(s.id,a,end,centre,y+1.614,-.101,.472)){
    emblem(a, end, centre, y + 1.766, -0.115, 1.157, ice);
    print.sign(a, end, centre, y + 1.301, -0.095, 1.072, 0.262, 'M Ắ T', 0xfff4df, 3, 1.38);
  }
  a.block(end, centre, y + 0.119, -0.059, 5.288, 0.212, 0.078, graphite);
  a.block(end, centre, y + 0.251, -0.058, 5.28, 0.035, 0.046, satin);
}

export function opticFront(a: Atelier, s: Space, y: number, top: number, print: PrintRoom, close: boolean) {
  const { front: b, width: w, entry } = s;
  const h = top - y,
    head = h - 0.82;
  opticReturn(a, s, y, head, print, close);
  // A dark folded fascia and narrow vertical end fins return around the
  // glass. A blade turned towards arriving passengers marks the corner.
  a.block(b, 0, y + head + 0.41, 0.069, w, 0.82, 0.34, ink);
  a.block(b, 0, y + head - 0.016, 0.094, w, 0.042, 0.4, milk);
  if(!print.suppliedSign(s.id,a,b,0,y+head+.394,-.112,.69)){
    print.sign(a, b, -0.54, y + head + 0.394, -0.109, 2.37, 0.6, 'M Ắ T', 0xfff4df, 3, 1.64);
    emblem(a, b, 0.976, y + head + 0.386, -0.135, 1.165, milk);
  }
  for (const k of [-1, 1]) {
    const x = k * (w / 2 - 0.306);
    a.block(b, x, y + head * 0.5, 0.089, 0.615, head, 0.35, graphite);
    a.block(b, k * (entry / 2 + 0.046), y + head / 2, 0.066, 0.084, head, 0.244, graphite);
    a.block(b, k * (entry / 2 + 0.046), y + head / 2, -0.063, 0.021, head, 0.027, milk);
    if (!close) continue;
    for (let j = -3; j <= 3; j++)
      a.block(b, x + j * 0.083, y + head / 2, -0.112, 0.038, head, 0.085, j % 3 === 0 ? satin : oak);
    for (let j = 0; j < 4; j++)
      a.block(b, k * (w / 4 + 0.97), y + head + 0.129 + j * 0.183, -0.106, w / 2 - 2.35, 0.016, 0.017, graphite);
    for (let j = 0; j < 4; j++)
      spot(a, b, k * (entry / 2 + 0.55 + 0.918 * j), y + head - 0.05, 0.356, 0.128, graphite);
  }
  const blade = rotated(b, w / 2 - 0.31, -0.384, 0.714, Math.PI / 2);
  a.block(blade, 0, y + 2.68, 0, 0.716, 0.615, 0.11, ink);
  for (const k of [-1, 1]){
    if(!print.suppliedSign(s.id,a,blade,0,y+2.68,k*.078,.216,k>0))
      emblem(a, blade, 0, y + 2.68, k * 0.078, 0.588, ice);
  }
  if (close) {
    a.rug(b, 0, y + 0.019, 0.113, entry, 0.249, graphite);
    for (const k of [-1, 1]) a.rug(b, 0, y + 0.02, 0.113 + k * 0.089, entry, 0.012, satin);
    const ring = rotated(b, 0, 4.6, 1);
    // Staggered luminous rings below the track grid in the central aisle.
    for (let i = 0; i < 2; i++) {
      const radius = i === 0 ? 0.86 : 1.316,
        H = top - 0.74 - i * 0.224;
      for (let j = 0; j < 28; j++) {
        const p = (n: number, h: number) =>
          locate(ring, Math.cos((n * Math.PI) / 14) * radius, h, Math.sin((n * Math.PI) / 14) * radius);
        a.beam(p(j, H), p(j + 1, H), 0.067, 0.082, graphite);
        a.beam(p(j, H - 0.048), p(j + 1, H - 0.048), 0.054, 0.027, milk);
        if (j % 7 === 0) a.tube(p(j, H), p(j, top - 0.09), 0.009, black, 4);
      }
    }
  }
  return head;
}
function opticalWall(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, depth: d, number: n } = i;
  const w = b.width,
    step = w / 3;
  a.block(b, 0, y + 0.331, 0, w, 0.6, d - 0.04, oak);
  a.block(b, 0, y + 0.105, -d * 0.485, w, 0.087, 0.019, graphite);
  a.block(b, 0, y + 0.662, 0, w, 0.071, d, stone);
  a.block(b, 0, y + 1.7, 0.235, w, 2.15, 0.14, paint(0xffe2ba, Finish.enamel, 0.58, 0, 0.39));
  a.block(b, 0, y + 2.865, 0, w, 0.387, d, ink);
  a.block(b, 0, y + 2.654, -0.14, w - 0.055, 0.033, 0.277, milk);
  a.block(b, 0, y + 3.061, 0.163, w, 0.052, 0.18, light(0xffc276, 1.9));
  for (let j = 0; j <= 3; j++) {
    const u = (j - 1.5) * step;
    a.block(b, u, y + 1.657, 0.048, 0.031, 2.015, 0.396, graphite);
    a.block(b, u, y + 1.67, -0.155, 0.014, 1.937, 0.021, satin);
    if (j === 3) continue;
    const x = u + step / 2;
    a.block(b, x, y + 0.58, -d * 0.491, 0.324, 0.019, 0.029, satin);
    const display = n === 1 || n === 3 || n === 5;
    if (j === 1 && display) {
      lightBox(a, b, x, y + 1.682, -0.05, step - 0.065, 1.916, n === 1 ? 'LỤA' : n === 3 ? 'NẮNG' : 'ĐÊM', ink);
      continue;
    }
    if ((n === 6 || n === 4) && j === 1) {
      a.block(b, x, y + 1.657, 0.015, step - 0.112, 1.856, 0.04, mirror);
      for (const k of [-1, 1]) a.face(b, x + k * (step / 2 - 0.117), y + 1.657, -0.008, 0.035, 1.716, ice);
      continue;
    }
    const rows = n === 1 ? 5 : 6;
    for (let row = 0; row < rows; row++) {
      const ht = y + 0.812 + row * (1.74 / rows);
      a.block(b, x, ht - 0.025, -0.044, step - 0.053, 0.047, 0.381, n % 2 ? pale : stone);
      a.block(b, x, ht - 0.052, -0.166, step - 0.09, 0.012, 0.088, ice);
      trays(c, b, x, ht, -0.06, j + row + n, (step - 0.166) / 1.035);
    }
  }
  if (n !== 1 || !print.suppliedSign(c.s.id, a, b, 0, y + 2.853, -d * 0.5 - 0.006, 0.235)) {
    const text = n === 1 ? c.s.displayName ?? c.s.name : n === 3 || n === 5 ? 'S O L A R' : 'O P T I C A L';
    print.sign(a, b, 0, y + 2.853, -d * 0.5 - 0.005, w * 0.6, 0.231, text, 0xfff1dc, 0, 1.35);
  }
  if (n === 1) {
    const cap = c.soffit - y - 3.14;
    for (let j = -9; j <= 9; j++) a.block(b, j * 0.23, c.soffit - cap * 0.5, 0.197, 0.116, cap, 0.133, oak);
  }
}

function streetDisplay(c: Joinery, i: Item) {
  const { a, y } = c,
    { b, depth: d, number: n } = i;
  const side = n === 7 ? -1 : 1,
    w = b.width;
  a.block(b, 0, y + 0.384, 0, w, 0.686, d, oak);
  a.block(b, 0, y + 0.108, 0, w + 0.008, 0.106, d, graphite);
  a.block(b, 0, y + 0.708, 0, w, 0.074, d + 0.012, stone);
  const artU = side * 0.794, artY = y + 1.784, artV = 0.124, artW = 1.39, artH = 2.073;
  lightBox(a, b, artU, artY, artV, artW, artH, n === 7 ? 'MẮT' : 'LỤA', ink, n === 7 ? 'ĐÊM' : 'NẮNG');
  if (n === 7) {
    // The shared optics portrait has the retired tenant name printed into its lower strip.
    // Cover only that headline on this face; keep the artwork, reverse and lightbox frame.
    const insetH = artH - 0.069;
    const titleY = artY + (0.5 - 285 / 340) * insetH;
    a.face(b, artU, titleY, artV - 0.044, artW - 0.071, insetH * 46 / 340, ink);
    if (!c.mill.print.suppliedSign(c.s.id, a, b, artU, titleY, artV - 0.046, 0.24))
      c.mill.print.sign(a, b, artU, titleY, artV - 0.046, artW - 0.17, 0.18, c.s.displayName ?? c.s.name, 0xfff4df, 3, 1.24);
  }
  for (let j = 0; j < 4; j++) {
    const x = side * -0.73,
      ht = y + 0.778 + j * 0.286;
    a.block(b, x, ht, 0, 1.345, 0.048, 0.478, pale);
    a.block(b, x, ht - 0.029, -0.184, 1.329, 0.013, 0.036, milk);
    trays(c, b, x, ht + 0.025, -0.08, n + j, 1.13);
    trays(c, b, x, ht + 0.025, 0.13, n + j + 1, 1.13, Math.PI);
    for (const k of [-1, 1]) a.block(b, x + k * 0.615, ht + 0.138, 0, 0.022, 0.276, 0.023, satin);
  }
  const x = side * -0.73;
  a.block(b, x, y + 1.989, 0, 1.374, 0.461, 0.179, ink);
  if(c.mill.print.hasSuppliedSign(c.s.id)){
    c.mill.print.suppliedSign(c.s.id,a,b,x,y+1.989,-.102,.37);
    c.mill.print.suppliedSign(c.s.id,a,b,x,y+1.989,.097,.37,true);
  } else {
    emblem(a, b, x, y + 1.989, -0.123, 0.782, milk);
    c.mill.print.sign(a, b, x, y + 1.989, 0.097, 1.154, 0.301, 'M Ắ T', 0xffecd3, 3, 1.24, true);
  }
}

export function optics(c: Joinery, i: Item) {
  const {
      a,
      y,
      mill: { print },
    } = c,
    { b, kind, number: n, depth: d } = i;
  if (kind === 'wall') return opticalWall(c, i);
  if (kind === 'plinth') return streetDisplay(c, i);
  if (kind === 'cash') {
    counter(a, b, y, d, ink, stone, satin, 1.015, 0);
    terminal(a, b, 0.31, y + 1.015, 0);
    if(!print.suppliedSign(c.s.id,a,b,0,y+.613,-d*.5-.006,.298))
      print.sign(a, b, 0, y + 0.613, -d / 2 - 0.003, 1.165, 0.269, 'M Ắ T', 0xfff2dc, 3);
    a.block(b, -0.615, y + 1.158, -0.168, 0.237, 0.286, 0.022, ink);
    a.block(b, -0.615, y + 1.033, -0.168, 0.268, 0.035, 0.142, satin);
    return;
  }
  const open = n === 9 || n === 13 || n === 15;
  const ht = open ? 0.877 : 0.742;
  counter(a, b, y, d, open ? pale : oak, open ? stone : sand, graphite, ht, open ? 0 : 0.349);
  const nw = n === 9 || n === 13 ? 1 : -1;
  for (const k of [-1, 1]) {
    const side = rotated(b, 0, 0, b.width, k === 1 ? Math.PI : 0);
    for (const u of [-1, 1]) {
      if (open && u * k === nw && k === -1) {
        handMirror(a, side, u * 0.737, y + ht, -0.153, 0.161, graphite);
        a.block(side, u * 0.341, y + ht + 0.119, -0.151, 0.154, 0.238, 0.028, ink);
        if(!print.suppliedSign(c.s.id,a,side,u*.341,y+ht+.126,-.169,.043))
          print.sign(a, side, u * 0.341, y + ht + 0.126, -0.167, 0.136, 0.068, 'MẮT', 0xfff5ed, 3);
        continue;
      }
      const off = (n + u + 1) % 3;
      trays(c, side, u * 0.576, y + ht, -0.359, n + u + k);
      a.block(side, u * 0.576, y + ht + 0.039, -0.126, 1.051, 0.078, 0.237, off === 0 ? ink : pale);
      trays(c, side, u * 0.576, y + ht + 0.078, -0.126, n + u + k + 2);
    }
    if (n === 10 || n === 14)
      if(!print.suppliedSign(c.s.id,a,side,0,y+.476,-d*.5-.006,.232))
        print.sign(a, side, 0, y + 0.476, -d / 2 - 0.002, 1.185, 0.197, 'M Ắ T', 0x392728, 3, 0.036);
  }
  if (open) {
    a.block(b, 0, y + ht + 0.062, 0, b.width - 0.136, 0.116, 0.054, graphite);
    a.block(b, 0, y + ht + 0.131, 0, b.width - 0.149, 0.017, 0.039, milk);
  }
}
