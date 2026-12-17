import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { carryOn } from './clothing';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const rimoraUnit = 'L1-09', lusshUnit = 'L2-38';
export type TravelBathUnit = typeof rimoraUnit | typeof lusshUnit;
export function isTravelBathUnit(id: string): id is TravelBathUnit {
  return id === rimoraUnit || id === lusshUnit;
}

const chalk = paint(0xe3dfd4, Finish.stone, .71);
const pearl = paint(0xd1cdc4, Finish.honedTile, .50);
const alloy = paint(0xaeb7bd, Finish.brushedBand, .42, .62);
const satin = steel(0x8c949a, .43);
const dark = paint(0x282a29, Finish.enamel, .57);
const timber = veneer(0xa3724d);
const ochre = paint(0xd1a578, Finish.counterOak, .57);
const slate = paint(0x3e413e, Finish.stone, .71);
const paper = paint(0xeee8d6, Finish.carton, .72);
const sun = light(0xffebce, 1.20), day = light(0xf5f1e7, 1.22);

export function travelBathScheme(s: Scheme, id: TravelBathUnit): Scheme {
  // Only the local finishes change. Preserve fascia, front glass and the lease geometry.
  return id === rimoraUnit
    ? { ...s, lining: chalk, end: pearl, floor: pearl, backing: chalk, cabinetry: pearl, top: alloy, ceiling: chalk, lamp: day }
    : { ...s, lining: chalk, end: slate, floor: slate, backing: timber, cabinetry: timber, top: ochre, ceiling: chalk, lamp: sun };
}

export function travelBathCheckout(c: Joinery, item: Item, id: TravelBathUnit) {
  const { a, y, mill } = c, { b, depth } = item;
  const front = -depth * .5, h = Math.min(.29, (b.width - .18) / 3);
  a.block(b, 0, y + .53, front + .011, h * 3 + .065, h + .047, .010,
    id === rimoraUnit ? satin : dark);
  mill.print.suppliedSign(id, a, b, 0, y + .53, front + .001, h);
}

const shells = [
  [0xa8b4bd, 0xcbd2d4], [0x53585b, 0x777e83], [0xb5a28c, 0xd5bfa2], [0x6d7983, 0x929da7],
] as const;
function alloyCase(a: Atelier, model: number, angle: number, offset = 0) {
  const b = axis(offset, 0, angle), shell = shells[model % shells.length];
  const body = paint(shell[0], Finish.brushedBand, .4, .58);
  const rib = paint(shell[1], Finish.brushedBand, .36, .62);
  carryOn(a, b, 0, body, model % 2 ? .618 : .583);
  // Overlay slender brighter ridges on the visible shell, not a new mesh silhouette.
  for (let j = -3; j <= 3; j++) a.block(b, j * .044, .288, -.132, .009, .38, .010, rib);
  for (const sign of [-1, 1]) {
    a.block(b, sign * .157, .282, -.118, .024, .384, .016, satin);
    a.block(b, sign * .125, .111, -.135, .053, .041, .012, rib);
    a.block(b, sign * .125, .468, -.135, .053, .042, .012, rib);
  }
  a.block(b, .078, .374, -.141, .072, .025, .010, dark);
}

export function rimoraStock(c: Joinery, b: Bay, x: number, y: number, v: number, sx: number, model: number) {
  const m = model % 4, pair = m !== 2;
  c.put('RIMORA alloy shelf ' + m, a => {
    alloyCase(a, m, -.06, pair ? -.234 : 0);
    if (pair) alloyCase(a, m + 1, .065, .234);
  }, b, x, y, v, sx, .69, .94);
}

function rimoraFeature(c: Joinery, b: Bay, d: number, h: number, edition: number) {
  const { a, y, mill } = c;
  const w = b.width - .082, back = d * .5 - .118, top = y + h - .255;
  a.block(b, 0, (top + y + .4) / 2, back, w, top - y - .4, .065, chalk);
  for (const k of [-1, 1]) {
    a.block(b, k * w * .465, (top + y + .42) / 2, back - .044, .027, top - y - .49, .022, satin);
    a.block(b, k * w * .444, (top + y + .42) / 2, back - .053, .014, top - y - .55, .018, day);
  }
  const logoH = Math.min(.314, (w - .23) / 3);
  mill.print.suppliedSign(rimoraUnit, a, b, 0, top - .316, back - .039, logoH);
  const plinth = y + .735;
  a.block(b, 0, y + .551, -.016, w * .76, .367, d - .165, pearl);
  a.block(b, 0, plinth - .016, -.016, w * .76, .032, d - .165, alloy);
  const model = edition % 4;
  c.put('RIMORA alloy hero ' + model, kit => alloyCase(kit, model, -.11), b, -w * .166, plinth, -.057, 1.21, 1.50, 1.06);
  c.put('RIMORA alloy short ' + model, kit => alloyCase(kit, model + 1, .14), b, w * .19, plinth, .037, .92, .95, .91);
  mill.print.sign(a, b, 0, y + .537, -d * .5 + .064, w * .43, .071, 'HÀNH LÝ NHÔM', 0x393c3f, 3, .10);
}

const soapTones = [
  [0xc2667f, 0xdf94a0, 0xead1ba], [0xd6a274, 0xe6ba63, 0xefddbb], [0x748867, 0x9aa875, 0xd7ccae],
  [0x886f9c, 0xb988a1, 0xe6c6ce], [0x658c8d, 0x89b1a5, 0xdddfba],
] as const;

/** Three silhouettes kept on separate labelled rows: cut soap, bath spheres and sealed sample pots. */
function bathStock(a: Atelier, edition: number, kind: number) {
  const tones = soapTones[edition % soapTones.length];
  const clay = paint(tones[0], Finish.fleck, .79), top = paint(tones[1], Finish.fleck, .77);
  const cream = paint(tones[2], Finish.fleck, .79);
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * .251, z = j === 1 ? -.026 : .02;
    if (kind === 0) {
      const b = axis(x, z, (j - 1) * .073);
      const h = j === 1 ? .163 : .12;
      form(a, b, 0, 0, 0, [[0,.097,.075],[.012,.108,.084],[h*.56,.105,.080]], clay, 12, .34);
      form(a, b, 0, 0, 0, [[h*.56,.105,.080],[h*.78,.108,.084],[h,.091,.073]], j === 1 ? cream : top, 12, .34);
    } else if (kind === 1) {
      const radius = j === 1 ? .089 : .074;
      const y = .026 + radius;
      a.round(x, .013, z, radius * 1.11, .026, dark, 10);
      a.oval(x, y, z, radius, radius, radius, j === 1 ? top : clay, 12, 8);
      const dots = j === 1 ? clay : cream;
      for (let k = -1; k <= 1; k++) {
        const xx = k * radius * .46;
        a.oval(x + xx, y + radius * .50, z - radius * (k ? .733 : .821),
          .016, .014, .009, dots, 7, 4);
      }
    } else {
      const h = j === 1 ? .174 : .128;
      const b = axis(x, z);
      form(a, b, 0, 0, 0, [[0,.058,.058],[.018,.067,.067],[h-.031,.077,.077]], dark, 12);
      a.round(x, h-.014, z, .081, .029, dark, 14);
      a.face(b, 0, h*.50, -.0765, .071, .041, paper);
      a.face(b, 0, h*.50, -.079, .043, .009, top);
    }
  }
}

export function lusshStock(c: Joinery, b: Bay, x: number, y: number, v: number, sx: number, edition: number, kind: number) {
  const tag = edition % soapTones.length, group = kind % 3;
  c.put(`LUSSH bath goods ${tag}/${group}`, a => bathStock(a, tag, group), b, x, y, v, sx, 1, 1);
}

function lusshFeature(c: Joinery, b: Bay, d: number, h: number, edition: number) {
  const { a, y, mill } = c;
  const w = b.width - .092, top = y + h - .243, back = d * .5 - .112;
  a.block(b, 0, (top + y + .392) / 2, back, w, top - y - .392, .059, slate);
  const logoH = Math.min(.323, (w - .17) / 3);
  mill.print.suppliedSign(lusshUnit, a, b, 0, top - .308, back - .034, logoH);
  const categories = ['XÀ PHÒNG', 'BOM TẮM', 'CHĂM SÓC DA'];
  for (let j = 0; j < categories.length; j++) {
    const yy = y + .615 + j * .52;
    a.block(b, 0, yy - .027, .002, w - .07, .054, d - .128, ochre);
    a.block(b, 0, yy - .061, -d * .306, w - .115, .017, .021, sun);
    lusshStock(c, b, -w * .205, yy, -.025, w * .51, edition + j, j);
    lusshStock(c, b, w * .205, yy, -.025, w * .51, edition + j + 1, j);
    a.block(b, 0, yy + .29, back - .036, w * .72, .142, .014, dark);
    mill.print.sign(a, b, 0, yy + .29, back - .044, w * .65, .089, categories[j], 0xfff5e0, 3, .21);
  }
}

export function travelBathFeature(c: Joinery, b: Bay, d: number, h: number, edition: number, id: TravelBathUnit) {
  return id === rimoraUnit ? rimoraFeature(c, b, d, h, edition) : lusshFeature(c, b, d, h, edition);
}

export function lusshDisplay(c: Joinery, i: Item) {
  const { a, y, mill } = c, { b, depth: d } = i, w = b.width;
  a.block(b, 0, y + .446, 0, w - .052, .861, d - .058, timber);
  a.block(b, 0, y + .073, 0, w - .088, .103, d - .088, dark);
  a.block(b, 0, y + .916, 0, w, .053, d, ochre);
  const group = i.number % 3;
  for (const side of [-1, 1]) {
    const row = rotated(b, 0, side * d * .221, w, side > 0 ? Math.PI : 0);
    for (const j of [-1, 1]) {
      const u = j * w * .237;
      a.block(row, u, y + .953, 0, w * .428, .021, d * .325, dark);
      lusshStock(c, row, u, y + .964, 0, w * .44, i.number + j + side + 2, group);
    }
  }
  if (i.kind === 'plinth') {
    mill.print.suppliedSign(lusshUnit, a, b, 0, y + .568, -(d - .058) / 2 - .002, Math.min(.226, (w - .17) / 3));
  }
}
