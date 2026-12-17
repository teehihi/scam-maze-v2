import { type Atelier, axis, Finish, light, nickel, paint, porcelain, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import { styleByCnjName } from './programme';
import type { Scheme } from './shopStyles';

// Read the programme's label when fixtures are built, after dependent modules initialise.
export const stylo = { unit: 'B1-11', get name() { return styleByCnjName; } } as const;
const gold = steel(0xaa7e4e, .43);
const charcoal = paint(0x29272b, Finish.enamel, .47);
const oyster = paint(0xf0e2cd, Finish.stone, .43);
const velvet = paint(0x33333d, Finish.fabric, .78);
const pale = light(0xffedda, 1.26);
const root = axis(0, 0);

export function styloScheme(s: Scheme): Scheme {
  return {
    ...s, fascia: charcoal, trim: gold, cabinetry: oyster, top: porcelain,
    logo: 0xffefd9, style: 1, lamp: pale, backing: charcoal, fabric: velvet,
  };
}

/** Original silver and warm-metal displays, not branded or copied jewelry. */
export function styloTray(a: Atelier, detail: number) {
  a.box(0,.016,0,.60,.032,.37,oyster);
  a.box(0,.034,0,.575,.006,.348,velvet);
  for (const k of [-1,1]) a.box(k*.285,.04,0,.012,.012,.35,gold);
  const chain = detail === 1 ? gold : nickel;
  const x = detail === 2 ? .095 : -.08;
  form(a,root,x,.037,.061,[
    [0,.097,.062],[.035,.126,.062],[.108,.112,.057],[.175,.058,.047],[.224,.035,.036],
  ],velvet,12,.78);
  arc(a,root,x,.197,-.010,.085,.109,.004,chain,10,Math.PI,Math.PI);
  a.oval(x,.085,-.024,.015,.023,.007,chain,8,4);
  a.oval(x,.086,-.032,.009,.012,.004,0xabc9ca,8,4);
  const other = detail === 2 ? -.18 : .172;
  a.box(other,.056,-.01,.157,.038,.19,porcelain);
  for (const [j, offset] of [-.046, .035].entries()) {
    const rx = other + offset;
    arc(a,root,rx,.094,-.041,.028,.027,.005,j===0?nickel:chain,12,0,Math.PI*2);
    a.oval(rx,.121,-.042,.013,.009,.009,j ? 0xdfbb91 : 0xc5e5dd,8,4);
  }
  a.box(0,.042,-.149,.16,.009,.025,oyster);
}

export function styloStock(c: Joinery, i: Item, boxBase: number) {
  const { b, depth } = i;
  // Stay within each original glass case, not just inside the lease footprint.
  const count = Math.max(1,Math.floor((b.width-.18)/.70));
  const step = (b.width-.18)/count;
  for (let j = 0; j < count; j++) {
    const variant = (i.number+j)%3;
    c.put('B1-11 jewelry tray '+variant,a=>styloTray(a,variant),b,((j+.5)/count-.5)*(b.width-.18),
      boxBase+.003,0,Math.min(1,step/.68),1,Math.min(1,(depth-.13)/.40));
  }
}

export function styloCasePlaque(c: Joinery, i: Item, h: number) {
  const { a, y, mill } = c;
  const { b, depth } = i;
  const front = -depth*.5 + .014;
  const badge = Math.min(1.59,b.width*.63);
  a.block(b,0,y+h*.44,front+.018,badge,.24,.028,charcoal);
  mill.print.sign(a,b,0,y+h*.443,front-.002,badge-.14,.159,stylo.name,0xffefd9,1,.42);
  if (b.width < 2) return;
  for (const k of [-1,1]) {
    for (let j = 0; j < 3; j++) {
      arc(a,b,k*b.width*.337,y+h*.63,front+.004,.246+j*.068,.11+j*.05,.0045,gold,10,Math.PI,Math.PI);
    }
  }
}
