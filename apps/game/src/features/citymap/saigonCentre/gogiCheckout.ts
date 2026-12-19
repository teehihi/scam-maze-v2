import { CatmullRomCurve3, Vector3 } from 'three';
import { Finish, light, locate, paint, type Atelier, type RectUV, type Skin } from './atelier';
import { rotated } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import { gogiCard } from './gogiArt';
import { tillPrint } from './gogiCheckoutPrint';

const shell = paint(0x454950, Finish.enamel, .6);
const rubber = paint(0x17191e, Finish.enamel, .79);
const bezel = paint(0x242830, Finish.enamel, .4);
const moulding = paint(0x373a40, Finish.enamel, .725);
const alloy = paint(0x85898d, Finish.brushedBand, .47, .52);
const paper = paint(0xf8f4e8, Finish.enamel, .92);
const screen = paint(0xffffff, Finish.gogiTicket, .32, .01, 1.08);
const print = paint(0xffffff, Finish.gogiTicket, .78, 0, .14);

// A pitched face shared by the displays and card reader.
// Positive pitch tips the top away from the guest. Dimensions are metres.
function panel(a: Atelier, b: Bay, y: number, v: number, pitch: number) {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const at = (x: number, h: number, z: number) => locate(b, x, y + h * c - z * s, v + z * c + h * s);
  function face(x: number, h: number, z: number, w: number, height: number, skin: Skin, uv?: RectUV) {
    const l = x + w / 2, r = x - w / 2, lo = h - height / 2, hi = h + height / 2;
    a.quad(at(l, lo, z), at(r, lo, z), at(r, hi, z), at(l, hi, z), skin, uv);
  }
  // Moulded corners with a narrow bevel around both faces of the casing.
  function casework(w: number, h: number, depth: number, radius: number, z: number, skin: Skin) {
    const edge = Math.min(.003, depth * .25);
    const ring = (d: number, inset: number) => Array.from({ length: 16 }, (_, i) => {
      const corner = Math.floor(i / 4), t = (corner + (i % 4) / 3) * Math.PI / 2;
      const x = (corner === 1 || corner === 2 ? -1 : 1) * (w / 2 - radius);
      const y = (corner >= 2 ? -1 : 1) * (h / 2 - radius);
      return at(x + Math.cos(t) * (radius - inset), y + Math.sin(t) * (radius - inset), d);
    });
    const f = z - depth / 2, k = z + depth / 2;
    const rings = [ring(f, edge), ring(f + edge, 0), ring(k - edge, 0), ring(k, edge)];
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16;
      for (let m = 1; m < rings.length; m++) {
        const lo = rings[m - 1], hi = rings[m];
        a.quad(lo[i], lo[j], hi[j], hi[i], skin);
      }
    }
    // Span opposing sides of the two convex end rings.
    for (const side of [0, 3]) {
      const r = rings[side];
      for (let i = 0; i < 7; i++) {
        if (side === 0) a.quad(r[i], r[15-i], r[14-i], r[i+1], skin);
        else a.quad(r[i], r[i+1], r[14-i], r[15-i], skin);
      }
    }
  }
  return { at, face, casework };
}

function cable(a: Atelier, b: Bay, y: number, path: [number, number, number][]) {
  const curve = new CatmullRomCurve3(path.map(([x, h, v]) => new Vector3(...locate(b, x, y + h, v))));
  const points = curve.getPoints(4 * (path.length - 1)).map(p => p.toArray());
  for (let i = 1; i < points.length; i++) a.tube(points[i-1], points[i], .0026, rubber, 6, .0026, false);
}

function display(a: Atelier, b: Bay, y: number, guest: boolean) {
  const scale = guest ? .72 : 1, side = guest ? 1 : -1;
  const centre = guest ? .157 : .249;
  const v = side * .054 * scale;
  const p = panel(a, b, y + centre, 0, guest ? .235 : -.29);
  const w = guest ? .268 : .382, h = guest ? .167 : .238;
  // A low cast shoe, a swept support and an actual pivot behind the screen.
  a.shade(b, 0, y - .008, 0, .337 * scale, .251 * scale, .57);
  form(a, b, 0, y, 0, [
    [0, .112*scale, .076*scale], [.006, .114*scale, .078*scale],
    [.012, .113*scale, .077*scale], [.018, .102*scale, .067*scale],
  ], moulding, 24, .21);
  form(a, b, 0, y, 0, [
    [.017, .049*scale, .038*scale], [.033, .041*scale, .03*scale],
    [centre - .039, .035*scale, .017*scale, 0, v], [centre, .034*scale, .015*scale, 0, v],
  ], alloy, 16, .31);
  const hinge = (x: number) => locate(b, x * scale, y + centre - .015, v);
  a.tube(hinge(-.057), hinge(.057), .024 * scale, shell, 16);
  for (const k of [-1, 1]) a.tube(hinge(k*.056), hinge(k*.061), .017 * scale, alloy, 14);
  p.casework(w, h, .028 * scale, .014 * scale, 0, bezel);
  p.casework(.251*scale, .127*scale, .024*scale, .019*scale, side*.025*scale, shell);
  p.face(0, .002, -side*.015*scale, side*(w-.022), h-.027, screen, guest ? tillPrint.guest : tillPrint.staff);
  // Recessed heat slots, two fasteners and a cable exit on the operator unit.
  if (!guest) {
    for (let i = -15; i <= 15; i++) p.face(i*.0067, .042, -.0376, .0029, .019, rubber);
    for (const k of [-1, 1]) {
      a.tube(p.at(k*.109, -.043, -.037), p.at(k*.109, -.043, -.038), .003, alloy, 8);
      p.face(k*.141, -.084, -.0146, .038, .002, shell);
    }
    p.face(.088, -.034, -.0378, .019, .01, rubber);
    a.tube(locate(b,.024,y+.135,-.054), locate(b,.024,y+.131,-.043), .007, rubber, 10);
    cable(a, b, y, [[.088,.206,-.026],[.088,.201,-.042],[.078,.182,-.06],
      [.052,.16,-.068],[.03,.143,-.06],[.024,.134,-.052]]);
  }
  p.face(-w*.415, .009-h/2, -side*.0155*scale, .005, .002, light(0x6eecc4, 1.1));
}

function printer(a: Atelier, b: Bay, y: number) {
  a.shade(b, 0, y - .008, 0, .241, .269, .6);
  form(a, b, 0, y, 0, [
    [0,.072,.084],[.009,.076,.09],[.103,.076,.09],[.127,.07,.084],[.13,.066,.08],
  ], shell, 24, .19);
  form(a, b, 0, y, -.022, [
    [.13,.068,.06],[.133,.069,.061],[.143,.061,.052],
  ], moulding, 24, .23);
  a.block(b, 0, y+.131, .047, .102, .004, .014, rubber);
  a.block(b, 0, y+.134, .054, .092, .002, .002, alloy);
  for (let i = 0; i < 9; i++) a.face(b, -.04+i*.01, y+.039, -.0905, .004, .031, rubber);
  a.face(b, .037, y+.087, -.0906, .026, .009, rubber);
  a.face(b, .043, y+.087, -.091, .005, .003, light(0x6bdaab, 1.6));
  // Feed the 80 mm roll through the tear bar and curl the free end back.
  const [l, bottom, r, top] = tillPrint.receipt;
  const paperAt = (x: number, t: number) =>
    locate(b, x, y + .132 + .082 * Math.sin(t), .046 - .082 * (1 - Math.cos(t)));
  for (let i = 0; i < 10; i++) {
    const t = i / 10, end = (i + 1) / 10;
    a.quad(paperAt(.039,t), paperAt(-.039,t), paperAt(-.039,end), paperAt(.039,end), print,
      [l, bottom+(top-bottom)*t, r, bottom+(top-bottom)*end]);
  }
}

function cardReader(a: Atelier, b: Bay, y: number) {
  a.shade(b, 0, y - .008, 0, .157, .224, .48);
  form(a, b, 0, y, 0, [[0,.047,.078],[.009,.05,.08],[.035,.041,.055],[.087,.032,.03,0,.031]],
    rubber, 16, .31);
  const p = panel(a, b, y + .081, 0, .99);
  p.casework(.098, .183, .038, .013, 0, shell);
  p.casework(.092, .177, .008, .011, -.02, bezel);
  p.face(0, .045, -.025, .076, .055, screen, tillPrint.reader);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) {
    const x = (1-i)*.025, h = .005 - .0165*j;
    p.face(x, h, -.026, .021, .0135, print, tillPrint.key(i,j));
    a.quad(p.at(x+.0105,h-.00675,-.026), p.at(x-.0105,h-.00675,-.026),
      p.at(x-.0105,h-.0075,-.024), p.at(x+.0105,h-.0075,-.024), rubber);
  }
  p.face(0, -.08, -.0246, .061, .003, rubber);
}

function menus(a: Atelier, b: Bay, y: number) {
  // Two closed binders and the open spread on top of the stack.
  a.shade(b, .362, y - .008, -.174, .399, .245, .46);
  const cover = paint(0x60332e, Finish.textile, .8);
  for (let i = 0; i < 3; i++) {
    const book = rotated(b, .343 + .013*i, -.174, .292, [.049,-.041,.018][i]);
    const base = y + i*.011;
    a.block(book, 0, base+.001, 0, .292, .002, .17, cover);
    a.block(book, 0, base+.0055, 0, .287, .007, .165, paper);
    a.block(book, 0, base+.01, 0, .292, .002, .17, cover);
    if (i === 2) {
      const [l, bottom, r, top] = tillPrint.menu;
      const edge = (x: number, z: number) => locate(book, x, base+.012+.004*Math.sin(Math.abs(x)*22), z);
      for (let k = 0; k < 12; k++) {
        const x = .143 - .286*k/12, end = .143 - .286*(k+1)/12;
        a.quad(edge(x,-.082), edge(end,-.082), edge(end,.082), edge(x,.082), print,
          [l+(r-l)*k/12,bottom,l+(r-l)*(k+1)/12,top]);
      }
    }
  }
  const holder = rotated(b, .923, -.19, .196, .19);
  a.shade(holder, 0, y - .008, 0, .281, .148, .46);
  form(a, holder, 0, y, 0, [[0,.113,.054],[.011,.113,.054],[.018,.108,.049]], bezel, 16, .19);
  a.block(holder, 0, y+.162, 0, .19, .288, .007, alloy);
  gogiCard(a, holder, 0, y+.162, -.004, .183, .281);
  a.block(holder, 0, y+.022, 0, .202, .008, .024, shell);
}

export function gogiCheckout(a: Atelier, b: Bay, y: number) {
  // Keep the original six footprints. Local +v faces the operator.
  display(a, rotated(b, -.65, -.036, .4), y, false);
  display(a, rotated(b, -.138, -.112, .29, -.24), y, true);
  printer(a, rotated(b, -1.01, -.074, .18), y);
  cardReader(a, rotated(b, -.431, .141, .12, -.15), y);
  menus(a, b, y);
  // Peripheral leads return to a single recessed grommet behind the stand.
  a.round(...locate(b,-.693,y+.001,.146), .029, .002, rubber, 20);
  cable(a,b,y,[[-1.01,.027,.014],[-1.004,.009,.05],[-.975,.004,.084],[-.904,.004,.109],
    [-.797,.004,.115],[-.727,.009,.13],[-.693,.002,.146]]);
  cable(a,b,y,[[-.162,.009,-.044],[-.186,.004,-.02],[-.25,.004,.017],[-.366,.004,.023],
    [-.523,.004,.034],[-.582,.004,.071],[-.625,.004,.117],[-.684,.002,.144]]);
  cable(a,b,y,[[-.419,.122,.22],[-.429,.104,.241],[-.45,.054,.248],[-.501,.012,.239],[-.546,.004,.211],
    [-.635,.004,.192],[-.703,.002,.15]]);
}
