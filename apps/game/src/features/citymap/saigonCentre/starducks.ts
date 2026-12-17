import { type Atelier, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const starducksUnit = 'L2-32';
const ink = paint(0x17221e, Finish.enamel, .46);
const green = paint(0x264e3d, Finish.ceramic, .36);
const timber = veneer(0x765038);
const oak = veneer(0xa46f46);
const warm = light(0xffe4bd, 1.24);
const cream = 0xffefd3;

export function starducksScheme(s: Scheme): Scheme {
  return {
    ...s, fascia: ink, trim: steel(0x51483d, .5), ceiling: timber, cabinetry: timber,
    lining: veneer(0x856448), end: green, floor: paint(0xb6ac9b, Finish.granite, .57),
    top: oak, backing: green, lamp: warm, logo: cream, style: 3,
  };
}

/** Inside the existing open café: no change to the opening or pedestrian route. */
export function starducksFront(a: Atelier, d: Deck, s: Space, mill: Mill, fine: boolean) {
  const b = s.front;
  const cy = d.soffit - .52;
  a.block(b, 0, d.soffit - .084, .83, s.width - .08, .166, 1.62, timber);
  a.block(b, 0, cy, .49, 4.48, .82, .115, ink);
  mill.print.starducks(a,b,0,cy,.428,.72);
  if (!fine) return;
  for (let j = -4; j <= 4; j++) {
    a.block(b,j * (s.width - 1.2)/9,d.soffit-.176,1.05,.15,.035,.15,warm);
  }
  for (const k of [-1, 1]) {
    a.tube(locate(b,k*1.90,cy+.41,.49),locate(b,k*1.90,d.soffit-.16,.49),.013,ink,6);
  }
}

/** Coffee categories, not an official Starbucks menu or prices. */
export function starducksMenu(a: Atelier, b: Bay, y: number, depth: number, mill: Mill) {
  const sections = [
    ['ESPRESSO BAR', 'Espresso', 'Cappuccino', 'Latte'],
    ['CÀ PHÊ LẠNH', 'Cold brew', 'Americano đá', 'Latte đá'],
    ['BÁNH & TRÀ', 'Croissant', 'Bánh sô-cô-la', 'Trà đen'],
  ];
  for (const [j, [title, ...items]] of sections.entries()) {
    const x = (j - 1) * 1.51, v = -depth * .47;
    const cy = y + 2.78;
    a.block(b,x,cy,v,1.43,.96,.124,ink);
    a.face(b,x,cy,v-.065,1.36,.88,green);
    mill.print.sign(a,b,x,cy+.28,v-.071,1.24,.13,title,cream,3,.65);
    for (const [k, item] of items.entries()) {
      mill.print.sign(a,b,x,cy+.069-k*.17,v-.071,1.20,.105,item,cream,0,.38);
    }
  }
}
