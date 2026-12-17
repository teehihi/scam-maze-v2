import { Atelier, axis, Finish, light, locate, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const kivaraUnit = 'L2-46';
export const kivaraName = 'MAISON KIVARA';
const ash = veneer(0xd8b48f);
const chalk = paint(0xf1ece2, Finish.stone, .62);
const alloy = steel(0xc4c8c5, .43);
const seam = [0x969187, 0xaa786a, 0x9b8b6d, 0xbba185, 0x9d805f, 0x77878a];
const fabrics = [0xe2d4bb, 0x294051, 0xb9c4b5, 0xa38e76, 0x454851, 0xbb8075];

export function kivaraScheme(base: Scheme): Scheme {
  return { ...base, fascia: chalk, logo: 0x293033, trim: alloy, cabinetry: ash, top: chalk,
    backing: chalk, lamp: light(0xffedde, 1.34), swatch: fabrics };
}

/** A flat stitch diagram flowing from two wedge-shaped petals. This is an
 * original ginkgo abstract, deliberately not an animal silhouette. */
function petalStitch(a: Atelier, b: Bay, u: number, y: number, v: number, shade: number, flat = false) {
  const yarn = paint(shade, Finish.textile, .79);
  const at = (x: number, n: number) => flat
    ? locate(b, u + x, y, v + n)
    : locate(b, u + x, y + n, v);
  for (const k of [-1, 1]) {
    const p = at(k * .015, .019), q = at(k * .003, .002), r = at(k * .003, .022);
    if (k > 0) { a.quad(q,p,r,r,yarn); a.quad(r,r,p,q,yarn); }
    else { a.quad(q,r,p,p,yarn); a.quad(p,p,r,q,yarn); }
  }
  a.beam(at(0,.007),at(.002,-.012),.003,.002,yarn);
}

/** The local origin is the retained suspension bar. Distinct body profiles
 * for the original folded collar polo and two cardigans; each has an
 * actual hook, sleeves, cuffs and ribbed edge rather than a flat sprite. */
export function kivaraHanging(a: Atelier, look: number) {
  const isPolo = look % 3 === 0, collar = look % 3 === 2;
  const shade = fabrics[look],
    fabric = paint(shade, Finish.textile, isPolo ? .82 : .89),
    edge = paint(seam[look], Finish.textile, .88);
  const b = axis(0, 0), hem = isPolo ? -.699 : -.754;
  const shoulder = isPolo ? .148 : .162;
  form(a,b,0,0,0,[[hem,.163,.042],[hem+.028,.177,.057],[-.515,.174,.056],
    [-.335,.179,.063],[-.204,shoulder,.056],[-.154,.073,.039],[-.143,.069,.035]],
    fabric,16,.56);
  for (const k of [-1, 1]) {
    const root: V3 = [k*.137,-.204,0], elbow: V3 = [k*(isPolo?.244:.223),isPolo?-.345:-.403,-.013];
    const cuff: V3 = [k*(isPolo?.248:.206),isPolo?-.377:-.665,-.021];
    a.tube(root,elbow,isPolo?.055:.061,fabric,10,isPolo?.045:.048);
    a.tube(elbow,cuff,isPolo?.045:.048,fabric,10,isPolo?.041:.027);
    a.tube([cuff[0],cuff[1]+.013,cuff[2]],[cuff[0],cuff[1]-.009,cuff[2]],isPolo?.040:.029,edge,10);
    const p = (u:number, y:number, v:number) => locate(b,k*u,y,v);
    if (isPolo || collar) {
      const q = [p(0,-.192,-.046),p(.046,-.149,-.034),p(.081,-.165,-.040),p(.039,-.224,-.057)] as const;
      a.quad(...q,edge);
      a.quad(q[3],q[2],q[1],q[0],edge);
    } else {
      a.beam(p(.046,-.149,-.041),p(.021,-.305,-.065),.012,.008,edge);
      a.beam(p(.021,-.305,-.065),p(.008,hem+.035,-.063),.010,.004,edge);
    }
  }
  form(a,b,0,0,0,[[hem,.164,.044],[hem+.018,.174,.049]],edge,16,.59);
  for (let j=0;j<(isPolo?3:6);j++) a.oval(0, -.269-j*.071, -.064, .009, .009, .004, alloy,7,3);
  petalStitch(a,b,.095,-.292,-.066,look%2 ? 0xd6b58a : 0xaa7654);
  const hook:readonly V3[] = [[0,-.155,0],[0,-.071,0],[.020,-.032,0],[.020,.008,0],
    [0,.028,0],[-.022,.007,0],[-.021,-.015,0]];
  for(let j=1;j<hook.length;j++) a.tube(hook[j-1],hook[j],.0045,alloy,6);
  for (const k of [-1,1]) a.tube([0,-.12,0],[k*.137,-.188,0],.006,ash,6);
}

export function kivaraRailStock(c: Joinery, b: Bay, y: number, v: number, width: number, style: number) {
  const n = Math.max(4, Math.round(width / .24));
  const step = width / n;
  for (let j = 0; j < n; j++) {
    const edition = (style + j*5) % fabrics.length;
    const hero = j === 0 || j === n - 1;
    const edge = j === 0 ? 1 : -1;
    // At each existing rail end a tighter angle presents the chest patch
    // without overhanging the uprights or disturbing the central aisle.
    c.put('L2 KIVARA hanger ' + edition, a => kivaraHanging(a, edition), b,
      (j - (n - 1)/2)*step + (hero ? edge*.105 : 0), y, v, 1, 1, 1,
      hero ? edge*.72 : Math.PI*.46);
  }
}

export function kivaraFolded(a: Atelier, look: number) {
  const b = axis(0,0);
  for (const [col, x] of [-.281, 0, .281].entries()) {
    const n = 2 + (look + col) % 3;
    for (let j=0;j<n;j++) {
      const tone = (look + col*2 + j) % fabrics.length;
      const textile = paint(fabrics[tone], Finish.textile, .85);
      const y = j*.039, p = locate(b,x,y,0);
      form(a,b,x,y,0,[[0,.114,.122],[.011,.125,.139],[.029,.124,.14],[.039,.115,.123]],
        textile,12,.50);
      if (j === n-1) {
        form(a,b,x,y+.038,.053,[[0,.049,.034],[.012,.044,.028],[.018,.034,.021]],
          paint(seam[tone],Finish.textile,.83),12,.72);
        const line = paint(seam[tone], Finish.textile, .85);
        a.beam([p[0]+.011,y+.041,.026],[p[0]+.011,y+.041,-.063],.003,.002,line);
        petalStitch(a,b,x-.041,y+.041,.004,0xab7652,true);
      }
    }
  }
}

export function kivaraFoldStock(c: Joinery, b: Bay, x: number, y: number, v: number, width: number, seed: number) {
  const look = seed % fabrics.length;
  c.put('L2 KIVARA folded knit ' + look, a => kivaraFolded(a, look), b, x, y, v, width, 1, 1);
}
