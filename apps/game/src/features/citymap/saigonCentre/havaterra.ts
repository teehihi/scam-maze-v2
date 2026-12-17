import { type Atelier, Finish, light, locate, paint, steel, veneer } from './atelier';
import { terminal, type Joinery } from './casework';
import { type Item } from './fit';
import type { Scheme } from './shopStyles';

export const havaterraUnit = 'L3-29';
const sand = paint(0xf4e8cb, Finish.stone, .64);
const white = paint(0xf2efe2, Finish.enamel, .51);
const teak = veneer(0xc28a59), coral = paint(0xc85141, Finish.enamel, .47);
const teal = paint(0x205c61, Finish.enamel, .51), dark = paint(0x253e41, Finish.enamel, .59);
const metal = steel(0x8c7462, .47), foam = paint(0x3a2923, Finish.enamel, .72);
const opal = light(0xffecd2, 1.63), textile = paint(0xc76050, Finish.fabric, .82);

export function havaterraScheme(s: Scheme): Scheme {
  return { ...s, fascia: sand, logo: 0x235052, trim: teal, lining: white, end: sand,
    floor: sand, cabinetry: teal, top: sand, backing: white, lamp: opal, ceiling: white,
    fabric: textile, swatch: [0xdf7458, 0xf2cb67, 0x429097, 0x3a506b, 0xe3c7a3] };
}

const palette = [0xe66d55, 0xf0ba4d, 0x74aa9e, 0x42838e, 0x273e5b, 0xe4bb9e, 0xab4f3d, 0x559970];
const title = ['CLASSIC', 'LOW TIDE', 'COASTAL'] as const;
const contour = [[0, -.147], [.035, -.135], [.046, -.104], [.041, -.060], [.044, -.008],
  [.056, .049], [.054, .105], [.040, .135], [.008, .146], [-.032, .136], [-.048, .112],
  [-.048, .069], [-.042, .015], [-.034, -.037], [-.038, -.087], [-.032, -.128]] as const;
type Vertex = [number, number, number];

// The toe post is shared between two raised straps. The exposed heel, rim
// and tread make it clearly a rubber flip-flop, not a low-cut sneaker.
export function havaterraSandal(a: Atelier, tone: number, upright: boolean, hand: number) {
  const color = palette[tone % palette.length], rim = paint(color, Finish.enamel, .57);
  const strap = paint(palette[(tone + (tone % 2 ? 1 : 4)) % palette.length], Finish.enamel, .41);
  const base = tone % 3 ? dark : foam;
  function at(x: number, y: number, z: number): Vertex {
    return upright ? [x * hand, z + .147, -y] : [x * hand, y, z];
  }
  const ring = hand > 0 ? contour : [...contour].reverse();
  for (let j = 0; j < ring.length; j++) {
    const [x, z] = ring[j], [u, v] = ring[(j + 1) % ring.length];
    a.quad(at(x, 0, z), at(x, .007, z), at(u, .007, v), at(u, 0, v), base);
    a.quad(at(x, .007, z), at(x * .975, .023, z * .986), at(u * .975, .023, v * .986), at(u, .007, v), rim);
    const topA = at(x * .975, .023, z * .986), topB = at(u * .975, .023, v * .986);
    a.quad(at(0, .023, 0), topB, topA, at(0, .023, 0), rim);
    a.quad(at(0, 0, 0), at(x, 0, z), at(u, 0, v), at(0, 0, 0), base);
  }
  a.tube(at(.01, .019, .073), at(.01, .07, .073), .012, strap, 7, .011);
  a.tube(at(.01, .07, .073), at(-.027, .061, .033), .010, strap, 7, .011);
  a.tube(at(-.027, .061, .033), at(-.043, .026, -.018), .011, strap, 7, .013);
  a.tube(at(.01, .07, .073), at(.041, .056, .044), .01, strap, 7, .011);
  a.tube(at(.041, .056, .044), at(.047, .025, -.005), .011, strap, 7, .013);
}

function sandal(c: Joinery, b: Item['b'], u: number, h: number, v: number, tone: number, upright: boolean, hand: number, scale: number, yaw = 0) {
  const ordinal = tone % palette.length;
  c.put(`HAVATERRA sandal ${ordinal} ${upright ? 'upright' : 'flat'} ${hand}`,
    (model) => havaterraSandal(model, ordinal, upright, hand), b, u, h, v, scale, scale, scale, yaw);
}

function wall(c: Joinery, i: Item) {
  const { a, y } = c, { b, depth: d, number } = i, w = b.width;
  const main = number < 2, backing = main || number % 2 ? teal : coral, n = Math.max(3, Math.min(4, Math.floor((w - .32) / .66)));
  const front = -d * .5 + .022, pitch = (w - .225) / n;
  const ink = number % 2 === 0 ? sand : white, high = 2.68;
  a.block(b, 0, y + 1.375, d * .5 - .047, w - .024, 2.75, .08, teal);
  a.block(b, 0, y + 1.34, d * .5 - .099, w - .146, 2.31, .04, backing);
  a.block(b, 0, y + .172, 0, w - .034, .344, d - .041, teal);
  a.block(b, 0, y + .357, 0, w - .033, .026, d - .039, teak);
  a.block(b, 0, y + high, 0, w - .033, .234, d - .035, ink);
  a.block(b, 0, y + 2.549, front + .073, w - .141, .014, .028, opal);
  if (main) c.mill.print.suppliedSign(havaterraUnit, a, b, 0, y + high, front - .013, .188);
  else c.mill.print.sign(a, b, 0, y + high, front - .013, w - .28, .114, title[number % 3], 0x315858, 3, .54);

  for (let tier = 0; tier < 4; tier++) {
    const h = y + .522 + tier * .478;
    const stock = tier === 0;
    // Warm timber trays are narrow inset rails, with vertical pairs
    // pegged by their exposed backs above. Leave a visible gap per row.
    a.block(b, 0, h - .025, .045, w - .209, .048, d - .161, teak);
    a.block(b, 0, h - .034, front + .055, w - .205, .024, .019, metal);
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * pitch;
      const tone = (tier * 2 + Math.floor(j / 2) * 2 + number) % palette.length;
      const v = stock ? -.065 : d * .5 - .145;
      for (const k of [-1, 1]) {
        const u = x + k * .062;
        if (!stock)
          a.tube(locate(b, u, h + .202, d * .5 - .119), locate(b, u, h + .202, v - .025), .007, metal, 5);
        sandal(c, b, u, h + .004, v, tone, !stock, k, stock ? 1 : 1.07, stock ? .12 : 0);
      }
    }
  }
  for (const k of [-1, 1]) a.block(b, k * (w * .5 - .046), y + 1.402, 0, .072, 2.77, d - .041, teal);
}

function podium(c: Joinery, i: Item) {
  const { a, y } = c, { b, depth: d, number } = i, w = b.width;
  const h = number % 2 ? .68 : .58;
  const side = number % 2 ? coral : teal;
  a.block(b, 0, y + h * .5, 0, w - .033, h, d - .023, side);
  a.block(b, 0, y + h + .026, 0, w, .052, d, sand);
  a.block(b, 0, y + h + .118, .07, w - .103, .132, d - .301, teak);
  for (const k of [-1, 1]) c.mill.print.suppliedSign(havaterraUnit, a, b, 0, y + h * .53, k * (d / 2 + .001), Math.min(.154, w / 3 - .023), k > 0);
  const rows = [[.19, h + .184, false], [-.18, h + .053, true]] as const;
  for (const [z, top, flat] of rows)
    for (let n = 0; n < 3; n++) {
      const u = (n - 1) * (w - .13) / 3, tone = (number + n * 2 + (flat ? 1 : 0)) % palette.length;
      for (const k of [-1, 1]) sandal(c, b, u + k * .052, y + top, z, tone, !flat, k, .9, flat ? -.11 : 0);
    }
}

function till(c: Joinery, i: Item) {
  const { a, y } = c, { b, depth: d } = i, w = b.width;
  a.block(b, 0, y + .451, 0, w - .039, .902, d - .038, teal);
  a.block(b, 0, y + .944, 0, w, .084, d, sand);
  a.block(b, 0, y + .21, -d / 2 + .012, w - .068, .026, .021, coral);
  const h = .226;
  a.block(b, 0, y + .532, -d / 2 + .008, 3 * h + .032, h + .029, .027, sand);
  c.mill.print.suppliedSign(havaterraUnit, a, b, 0, y + .532, -d / 2 - .009, h);
  terminal(a, b, w * .16, y + .986, 0);
}

export function havaterraItem(c: Joinery, i: Item) {
  if (c.s.id !== havaterraUnit) return false;
  const { a, y } = c, { b, depth: d } = i, w = b.width;
  switch (i.kind) {
    case 'wall': wall(c, i); return true;
    case 'plinth': podium(c, i); return true;
    case 'cash': till(c, i); return true;
    case 'seat':
      a.block(b, 0, y + .229, 0, w - .038, .458, d - .036, teal);
      a.block(b, 0, y + .491, 0, w, .066, d, textile);
      a.block(b, 0, y + .452, 0, w - .02, .019, d - .015, teak);
      return true;
    default: return false;
  }
}
