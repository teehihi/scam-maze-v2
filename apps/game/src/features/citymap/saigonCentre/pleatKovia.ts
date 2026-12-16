import { type Atelier, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const pleatKoviaUnit = 'L2-16';
const root = axis(0, 0);
const aubergine = paint(0x382c41, Finish.enamel, .49);
const iris = paint(0x705e76, Finish.enamel, .46);
const travertine = paint(0xe9dbc8, Finish.honedTile, .66);
const oyster = paint(0xf2e6d7, Finish.stone, .58);
const apricot = paint(0xd7977d, Finish.enamel, .49);
const walnut = veneer(0xb07c5b);
const champagne = steel(0xb79b74, .43);
const warm = light(0xffead8, 1.66);
const clay = paint(0xe1d5c5, Finish.ceramic, .49);
const wardrobe = [0x7e647d, 0xaa655e, 0x394661, 0xd4ad90, 0x53577b, 0xd8c6ae, 0x82ac9e];
const cloth = (shade: number) => paint(wardrobe[shade % wardrobe.length], Finish.textile, .68);

export function pleatKoviaScheme(s: Scheme): Scheme {
  return { ...s, fascia: aubergine, logo: 0xf7e6cf, trim: champagne, lining: oyster, end: iris,
    floor: travertine, cabinetry: aubergine, top: oyster, backing: oyster, lamp: warm, ceiling: oyster,
    fabric: cloth(0), swatch: wardrobe };
}

type Row = readonly [y: number, halfWidth: number, halfDepth: number, fold: number];
type Vertex = [number, number, number];
const skirts: readonly (readonly Row[])[] = [
  [[0,.248,.121,.017],[.071,.242,.121,.016],[.29,.212,.113,.014],[.547,.161,.101,.011],[.692,.119,.089,.008]],
  [[0,.208,.107,.013],[.074,.211,.112,.015],[.245,.196,.1,.014],[.408,.148,.098,.011],[.452,.126,.071,.006]],
  [[0,.285,.136,.019],[.057,.276,.138,.019],[.229,.244,.119,.015],[.452,.185,.101,.013],[.535,.122,.087,.008]],
];
const topRows: readonly Row[] = [[0,.122,.085,.007],[.17,.151,.083,.01],[.29,.195,.066,.009],[.342,.134,.052,.006]];

// Fold peaks and valleys are geometric, not painted stripes. The sharp
// silhouette reaches a dense hem and tapers to the joined high waist.
function accordion(a: Atelier, rows: readonly Row[], y: number, shade: number) {
  const n = 44, skin = cloth(shade);
  function at(r: Row, i: number): Vertex {
    const [h, x, z, ripple] = r, t = i * Math.PI * 2 / n;
    const f = i % 2 ? -ripple * .37 : ripple;
    return [Math.cos(t) * (x + f), y + h, Math.sin(t) * (z + f * .85)];
  }
  for (let v = 1; v < rows.length; v++)
    for (let i = 0; i < n; i++)
      a.quad(at(rows[v-1],i),at(rows[v],i),at(rows[v],i+1),at(rows[v-1],i+1),skin);
}

export function pleatKoviaGarment(a: Atelier, look: number, shade: number, window: boolean) {
  const rows = skirts[look];
  const waist = rows[rows.length - 1][0];
  const base = window ? (look === 0 ? .274 : .408) : .063;
  const torsoBase = base + waist;
  const top = torsoBase + .342;
  accordion(a, rows, base, shade);
  if (look !== 2 || window) accordion(a, topRows, torsoBase, shade);
  const [, bandW, bandD] = rows[rows.length - 1];
  form(a, root, 0, torsoBase - .008, 0, [[0,bandW + .003,bandD + .003],[.023,bandW + .003,bandD + .003]], cloth(shade), 22, .57);
  // Join neckline front-to-back without leaving moulded shoulders floating.
  if (look !== 2 || window)
    a.block(root, 0, top - .003, .003, .232, .014, .091, cloth(shade));
  if (window) {
    a.round(0, .021, 0, .142, .041, champagne, 19);
    a.tube([0,.037,.009],[0,torsoBase-.01,.009],.021,champagne,9);
    form(a, root, 0, top - .028, 0,
      [[0,.137,.056],[.055,.143,.061],[.081,.101,.054],[.108,.044,.042],[.144,.047,.044]], clay, 17, .42);
  } else {
    const rail = 1.162;
    if (look === 2) {
      a.block(root, 0, torsoBase + .049, .016, .278, .026, .032, walnut);
      for (const k of [-1, 1])
        a.block(root, k * .089, torsoBase + .028, .012, .021, .068, .035, champagne);
    } else {
      for (const k of [-1, 1])
        a.tube([k*.147,top-.049,.016],[0,top+.039,.015],.009,walnut,7);
    }
    a.tube([0,look===2 ? torsoBase+.05 : top+.039,.016],[0,rail-.028,.016],.008,champagne,7);
    a.tube([0,rail-.034,.016],[0,rail-.007,.035],.008,champagne,7);
  }
}

function place(c: Joinery, b: Bay, u: number, y: number, v: number, look: number, shade: number, window: boolean, scale: number, turn = 0) {
  const colour = shade % wardrobe.length;
  c.put('PLEAT KOVIA ' + look + ' ' + colour + ' ' + window, a => pleatKoviaGarment(a, look, colour, window),
    b, u, y, v, scale, scale, scale, turn);
}

function folded(a: Atelier, b: Bay, u: number, y: number, v: number, shade: number, scale: number) {
  for (let j = 0; j < 2; j++) {
    const color = cloth(shade + j);
    const h = y + .04 * j;
    a.block(b, u, h + .017, v, .294 * scale, .034, .247 * scale, color);
    for (let k = -5; k <= 5; k++)
      a.block(b, u + k * .024 * scale, h + .014, v - .126 * scale, .012 * scale, .024, .009, color);
  }
}

function shelf(a: Atelier, b: Bay, u: number, y: number, w: number, d: number) {
  a.block(b, u, y - .025, .008, w, .049, d - .067, oyster);
  a.block(b, u, y - .017, -d / 2 + .049, w, .011, .012, champagne);
}

function wall(c: Joinery, i: Item) {
  const { a, y, mill } = c, { b, depth: d, number } = i, w = b.width;
  const v = -d / 2 + .019, bay = (w - .105) / 2;
  a.block(b, 0, y + 1.355, d / 2 - .044, w - .023, 2.71, .082, oyster);
  a.block(b, 0, y + .138, 0, w - .028, .276, d - .025, aubergine);
  a.block(b, 0, y + 2.589, 0, w - .026, .218, d - .026, iris);
  a.block(b, 0, y + 2.47, v + .019, w - .13, .014, .028, warm);
  if (number < 2) mill.print.suppliedSign(pleatKoviaUnit, a, b, 0, y + 2.581, v - .012, .179);
  else mill.print.sign(a, b, 0, y + 2.58, v - .012, w - .41, .11, number % 2 ? 'PLI DROIT' : 'PLI SOUPLE', 0xffe7d3, 3, .48);
  for (const k of [-1, 0, 1])
    a.block(b, k * bay, y + 1.375, .023, .034, 2.251, d - .11, champagne);

  for (const k of [-1, 1]) {
    const u = k * bay * .5;
    if (number % 2 === 0 && k > 0) {
      const back = d / 2 - .097;
      a.block(b, u, y + 1.615, back, bay - .168, 1.31, .027, aubergine);
      for (let n = 0; n < 17; n++) {
        const x = u + (n - 8) * (bay - .367) / 17;
        a.block(b, x, y + 1.58, back - .02 - .019 * (n % 2), (bay - .368) / 17, .896, .028, cloth((n < 6 ? 0 : n < 11 ? 3 : 6) + (number % 3)));
      }
      mill.print.sign(a, b, u, y + 2.132, back - .024, bay - .28, .094, 'MICROPLI', 0xffebd9, 3, .45);
      for (const level of [.53,.814]) {
        shelf(a,b,u,y+level,bay-.092,d);
        for (const side of [-1,1]) folded(a,b,u+side*bay*.21,y+level,-.037,number+(side>0?3:0),.92);
      }
    } else {
      const h = y + 2.238;
      a.tube(locate(b,u-bay*.451,h,.024),locate(b,u+bay*.451,h,.024),.018,champagne,9);
      for (let n=0;n<3;n++) {
        const x = u + (n-1) * bay * .282;
        place(c,b,x,h-1.162,.012,(n+number+k+1)%3,n+number+(k>0?2:0),false,1,(n-1)*.075);
      }
      shelf(a,b,u,y+.745,bay-.082,d);
      for (const side of [-1,1]) folded(a,b,u+side*bay*.208,y+.745,-.041,number+(side>0?1:3),.85);
    }
  }
}

function window(c: Joinery, i: Item) {
  const {a,y,mill}=c, {b,depth:d,number}=i, w=b.width;
  const side = number % 2 ? 1 : -1;
  a.block(b, 0, y + .127, 0, w - .045, .252, d - .038, aubergine);
  a.block(b, 0, y + .268, 0, w - .02, .03, d - .028, travertine);
  a.block(b, 0, y + .053, -d *.475, w - .068, .011, .012, champagne);
  mill.print.suppliedSign(pleatKoviaUnit, a, b, 0, y + .141, -d * .49, .147);
  place(c,b,side*.35,y+.283,.061,number%2?1:0,number%2?1:4,true,1.08,-side*.07);
  a.block(b, -side*.412, y+.459, .038, .409, .353, .316, side>0 ? apricot : iris);
  a.block(b, -side*.412, y+.646, .038, .437, .022, .337, oyster);
  folded(a,b,-side*.414,y+.657,.033,number%2?3:0,.94);
}

function rail(c: Joinery, i: Item) {
  const { a, y, mill } = c, { b, depth: d, number } = i, w = b.width;
  a.block(b, 0, y+.043, 0, w-.024,.084,d-.032,aubergine);
  for (const k of [-1,1]) a.block(b,k*(w/2-.049),y+.893,.053,.041,1.679,.044,champagne);
  a.tube(locate(b,-w/2+.035,y+1.732,.052),locate(b,w/2-.035,y+1.732,.052),.019,champagne,10);
  for (let j=0;j<4;j++) place(c,b,(j-1.5)*(w-.43)/4,y+.57,.04,(j+number)%3,j+number,false,1,(j-1.5)*.064);
  a.block(b,0,y+.321,-d*.19,w*.462,.185,.028,iris);
  mill.print.suppliedSign(pleatKoviaUnit,a,b,0,y+.319,-d*.19-.019,.113);
}

function podium(c: Joinery, i: Item) {
  const {a,y,mill}=c, {b,depth:d,number}=i, w=b.width;
  a.block(b,0,y+.335,0,w-.044,.668,d-.033,iris);
  a.block(b,0,y+.698,0,w-.02,.057,d-.022,oyster);
  a.block(b,0,y+.531,-d*.475,w-.087,.018,.017,champagne);
  mill.print.suppliedSign(pleatKoviaUnit,a,b,0,y+.312,-d*.497,.153);
  place(c,b,w*.225,y+.727,.071,2,1,true,.66,.35);
  for (let j=0;j<3;j++) folded(a,b,(j-1.5)*(w-.32)/4,y+.727,-.083,j+number,.9);
}

export function pleatKoviaTill(c: Joinery, i: Item) {
  const { a, y, mill } = c, { b, depth: d } = i, v = -d/2 + .004;
  a.block(b,0,y+.485,v+.009,.935,.292,.029,iris);
  mill.print.suppliedSign(pleatKoviaUnit,a,b,0,y+.488,v-.008,.257);
  a.block(b,-.42,y+1.035,-.12,.329,.055,.218,walnut);
  folded(a,b,-.42,y+1.064,-.12,0,.87);
}

export function pleatKoviaItem(c: Joinery, i: Item) {
  if (c.s.id !== pleatKoviaUnit) return false;
  switch(i.kind) {
    case 'wall': wall(c,i); return true;
    case 'mannequin': window(c,i); return true;
    case 'rail': rail(c,i); return true;
    case 'plinth': podium(c,i); return true;
    default: return false;
  }
}
