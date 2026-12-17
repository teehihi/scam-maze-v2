import { Atelier, axis, Finish, light, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';
import type { Scheme } from './shopStyles';

export const marlowUnit = 'L2-45';
const marlowName = 'MARLOW JUNCTION';
const timber = veneer(0xd9b28a);
const plaster = paint(0xf5eadd, Finish.enamel, .66);
const rust = steel(0xb77554, .4);
const ink = 0x2f2530;
const pigments = [0x863f56, 0x492f3d, 0xd5b4a3, 0x715046, 0x473740, 0x91563d, 0xbf9178, 0x656e58];
const edgeTones = [0x623848, 0x33232d, 0x997f74, 0x584032, 0x342a34, 0x633a2c, 0x936b57, 0x464f3e];

export function marlowScheme(base: Scheme): Scheme {
  return { ...base, fascia: timber, logo: ink, backing: timber, cabinetry: timber, top: plaster,
    trim: rust, floor: paint(0xdac6ad, Finish.stone, .56), lamp: light(0xffe6c8, 1.33), swatch: pigments };
}

/** Original bag study: unfolded messenger, folded-ribbon purse, square
 * architectural top handle and suede saddle. No stock shape or hardware
 * from the reference bags is reproduced verbatim. */
export function marlowBag(a: Atelier, variant: number) {
  const shape = variant % 4, wide = [.154, .139, .137, .149][shape],
    deep = [.054, .062, .055, .067][shape], bodyH = [.173, .154, .177, .166][shape];
  const xBias = shape === 2 ? -.009 : 0;
  const body = paint(pigments[variant], shape === 3 ? Finish.fabric : Finish.enamel,
    shape === 3 ? .79 : .52);
  const edge = paint(edgeTones[variant], Finish.enamel, .65);
  const hardware = steel(variant % 3 === 1 ? 0x97745a : 0xc5a478, .37);
  const b = axis(0, 0);
  form(a, b, 0, 0, 0, [[0, wide * .81, deep * .83], [.012, wide * .94, deep * .94],
    [bodyH * .39, wide, deep], [bodyH * .77, wide * .95, deep * .90], [bodyH * .95, wide * .84, deep * .79, xBias],
    [bodyH, wide * .80, deep * .73, xBias]], body, 16, shape === 3 ? .74 : .39);
  const seam = (left: boolean, t: number): V3 => {
    const side = left ? -1 : 1;
    return [side * wide * (.77 + .09 * Math.sin(t * Math.PI)), bodyH * t,
      -deep * (.827 + .052 * Math.sin(Math.PI * t))];
  };
  for (const side of [false, true])
    for (let k = 0; k < 4; k++)
      a.beam(seam(side, .13 + k * .18), seam(side, .13 + (k + 1) * .18), .0026, .0022, edge);
  a.block(b, xBias, bodyH - .002, 0, wide * 1.51, .006, .007, edge);
  for (const k of [-1, 1]) {
    const anchor = wide * .59;
    a.block(b, k * anchor + xBias, bodyH - .015, -deep * .69, .019, .024, .01, hardware);
    a.block(b, k * anchor + xBias, bodyH - .019, deep * .69, .017, .027, .012, edge);
  }

  if (shape === 1) {
    // A fabric-like oversized fold held by a narrow knot. Distinct from
    // the embroidered textile totes and upright hard-shell luggage.
    const z = -deep * .90;
    for (const k of [-1, 1]) {
      form(a, b, k * .067, bodyH * .28, z, [[0,.025,.006,k*.011],
        [.016,.053,.016,k*.006], [.046,.067,.021], [.083,.060,.018,-k*.005],
        [.100,.029,.006,-k*.013]], body, 12, .72);
      a.beam([k*.018,bodyH*.59,z-.023],[k*.097,bodyH*.77,z-.019],.0028,.0031,edge);
      a.beam([k*.018,bodyH*.56,z-.024],[k*.087,bodyH*.43,z-.017],.0028,.0028,edge);
    }
    a.block(b, 0, bodyH * .59, z - .023, .027, .039, .024, edge);
  } else {
    // Slim secure inset, slightly raised on the face.
    form(a,b,xBias,bodyH*.52,-deep*.91,[[0,.012,.003],[.003,.017,.005],
      [.021,.017,.005],[.024,.013,.003]], hardware,12,.45);
  }

  for (const k of [-1, 1]) {
    const z = k * deep * .655;
    const hp = (i: number): V3 => {
      const n = i / 10, x = (2 * n - 1) * wide * .60 + xBias;
      const rise = (shape === 2 ? .105 : shape === 1 ? .076 : .089) * Math.pow(Math.sin(Math.PI * n), shape === 2 ? .54 : .88);
      return [x, bodyH - .001 + rise, z + k * .008 * Math.sin(Math.PI * n)];
    };
    for (let j = 0; j < 10; j++) a.beam(hp(j), hp(j+1), .011, shape === 3 ? .008 : .009, edge);
  }
}

export function marlowShelf(c: Joinery, b: Bay, y: number, width: number, depth: number, cabinet: number, level: number, side: number) {
  const count = 5, pitch = width / count;
  for (let j = 0; j < count; j++) {
    const variant = (cabinet * 3 + level * 2 + j + (side > 0 ? 4 : 0)) % 8;
    const x = (j - 2) * pitch;
    c.put('L2 MARLOW fitted handbag ' + variant, a => marlowBag(a, variant), b,
      x, y, 0, Math.min(1.24, pitch * 2.6), Math.min(1.04, pitch * 2.2), Math.min(1, depth * 4.5));
  }
}

/** Both LOD representations use the existing divider at its same place.
 * Do not add a fascia to this original island. */
export function marlowScreenMarks(a: Atelier, item: Item, y: number, print: PrintRoom) {
  const { b, depth } = item;
  const h = Math.min(.59, (b.width - .36) / 3);
  for (const k of [-1, 1]) {
    const v = k * (depth * .5 + .004);
    a.face(b, 0, y + 1.406, v, b.width - .22, 1.20, plaster, undefined, k > 0);
    if (!print.suppliedSign(marlowUnit, a, b, 0, y + 1.57, v + k * .003, h, k > 0))
      print.sign(a, b, 0, y + 1.57, v + k * .003, h * 3, h * .55, marlowName, ink, 3, .14, k > 0);
    print.sign(a, b, 0, y + 1.01, v + k * .003, 1.26, .128, 'TÚI DA · TÚI ĐEO', ink, 3, .14, k > 0);
  }
}
