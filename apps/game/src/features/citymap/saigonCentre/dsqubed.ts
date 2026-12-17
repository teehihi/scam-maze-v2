import { Atelier, axis, Finish, light, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { windowModel } from './collection';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Deck } from './plan';
import type { Scheme } from './shopStyles';

export const dsqubedUnit = 'L2-35';

/** Branch-inspired finishes. This room reuses its existing counters and aisles. */
const oak = paint(0xcfa874, Finish.counterOak, .59);
const wall = paint(0xb3a699, Finish.stone, .71);
const slate = paint(0x101822, Finish.stone, .64);
const nickel = steel(0xb8b4ac, .42);
const darkSteel = steel(0x232325, .55);
const paper = paint(0xe6d7b6, Finish.enamel, .68);
const beam = light(0xffe8c8, 1.16);
const denim = [0x192536, 0x344b64, 0x6287a4, 0xacc1cb, 0x30323b].map(rgb => paint(rgb, Finish.textile, .83));
const thread = paint(0xb89366, Finish.textile, .84);
const label = paint(0x986749, Finish.textile, .67);

export function dsqubedScheme(s: Scheme): Scheme {
  return {
    ...s,
    floor: paint(0xb9b6ad, Finish.honedTile, .58),
    lining: wall,
    end: wall,
    backing: wall,
    cabinetry: oak,
    top: oak,
    trim: darkSteel,
    ceiling: paint(0xd7c7b4, Finish.stone, .73),
    lamp: beam,
  };
}

function folds(a: Atelier, b: Bay, u: number, y: number, v: number, wash: number, layers: number) {
  const fabric = denim[wash % denim.length];
  for (let i = 0; i < layers; i++) {
    const offset = i % 2 ? .008 : -.009;
    const h = y + i * .039;
    form(a, b, u + offset, h, v, [[0,.131,.172],[.012,.143,.178],[.03,.143,.177],[.039,.128,.165]], fabric, 10, .48);
    a.block(b, u + offset - .076, h + .029, v - .169, .073, .006, .021, thread);
    if (i === layers - 1) {
      a.block(b, u + offset + .064, h + .041, v + .052, .065, .008, .048, label);
      a.block(b, u + offset - .085, h + .041, v - .003, .005, .004, .169, thread);
    }
  }
}

/** Shop hangers show full denim legs, stepped washes and seam details,
 * not identical flat rectangles. Geometry is local to the rail center. */
function hangingDenim(a: Atelier, wash: number, length: number) {
  const b = axis(0, 0);
  const cloth = denim[wash % denim.length];
  a.tube([-.119,-.089,0],[.119,-.089,0],.011,nickel,8);
  a.tube([0,-.079,0],[0,-.012,0],.006,nickel,7);
  a.tube([0,-.012,0],[.031,.005,0],.006,nickel,7);
  for (const k of [-1, 1]) a.block(b,k*.094,-.112,0,.029,.064,.019,nickel);
  form(a,b,0,0,0,[[-.365,.152,.050],[-.285,.173,.056],[-.154,.157,.047]],cloth,14,.68);
  for (const k of [-1, 1]) {
    const x = k * .079;
    form(a,b,x,0,0,[[-length,.069,.039,k*.022],[-length+.035,.073,.042,k*.019],[-.55,.069,.045,k*.010],[-.337,.082,.049]],cloth,12,.63);
    a.block(b,x + k * .044,-.571,-.040,.005,.302,.008,thread);
  }
  a.block(b,0,-.17,-.041,.303,.032,.017,cloth);
  a.block(b,.085,-.184,-.053,.064,.039,.009,label);
}

export function dsqubedDenimWall(c: Joinery, i: Item) {
  const { a, y, mill } = c;
  const { b, depth: d, number } = i;
  const back = d / 2 - .057;
  const span = b.width;
  const feature = number < 2;
  // Avoid false painted panels on the glass; these are room-facing walls only.
  a.block(b, 0, y + 1.42, back, span - .04, 2.79, .075, wall);
  for (const k of [-1, 1]) {
    a.block(b, k * (span / 2 - .063), y + 1.16, d * .19, .038, 2.26, .047, nickel);
    a.block(b, k * (span / 2 - .070), y + .059, -.032, .057, .034, d - .07, nickel);
  }

  if (feature) {
    const signH = .48;
    a.block(b, 0, y + 2.43, back - .047, span - .17, .82, .077, slate);
    mill.print.suppliedSign(dsqubedUnit, a, b, 0, y + 2.48, back - .087, signH);
    if (number === 0) {
      mill.print.sign(a, b, 0, y + 2.15, back - .089, 1.22, .10, 'D E N I M   S T U D I O',0xd8c6b0,3,.39);
    } else {
      mill.print.sign(a,b,0,y+2.15,back-.089,1.37,.10,'I N D I G O   F I T S',0xd8c6b0,3,.39);
    }
  }

  const railY = y + (feature ? 1.86 : 1.77);
  const railV = d * .027;
  a.tube(locate(b,-span*.5+.068,railY,railV),locate(b,span*.5-.068,railY,railV),.018,nickel,9);
  const count = Math.max(2, Math.round(span / .47));
  const pitch = (span - .26) / count;
  for (let j = 0; j < count; j++) {
    // Size grades and organized washes, with enough space to see the silhouettes.
    const wash = (number * 3 + Math.floor(j / 2)) % denim.length;
    const size = (j + number) % 3;
    c.put(`DSQUBED2 jeans ${wash}/${size}`, kit => hangingDenim(kit,wash,.83 + size * .047),
      b, (j - (count - 1) / 2) * pitch, railY, railV, .91, 1, 1,
      j % 3 === 1 ? -.29 : .08);
  }
  const shelfY = y + .507;
  a.block(b,0,shelfY-.044,0,span-.081,.088,d-.086,oak);
  for (const k of [-1,1]) a.block(b,k*(span*.47-.02),y+.26,0,.115,.439,d-.105,oak);
  const stacks = Math.max(2, Math.round(span / .68));
  for (let j = 0; j < stacks; j++) {
    folds(a,b,span*.83*((j+.5)/stacks-.5),shelfY,0,number+j,2+(j+number)%4);
  }
}

export function dsqubedPlinth(c: Joinery, i: Item) {
  const { b, depth: d } = i;
  const { a, y } = c;
  const w = b.width;
  // A pale timber bridge creates a shadow line and lets the stone visually continue.
  for (const k of [-1, 1]) {
    const u=k*(w*.5-.175);
    a.block(b,u,y+.359,0,.35,.718,d-.025,oak);
    a.block(b,u,y+.02,0,.29,.04,d-.089,slate);
  }
  a.block(b,0,y+.754,0,w,.115,d,oak);
  a.block(b,0,y+.392,d*.38,w-.353,.047,.079,nickel);
  const h = y+.8115;
  for (let j=0;j<5;j++) {
    const u=(j-2)*w*.163;
    folds(a,rotated(b,u,j%2 ? -.13 : .14,.35,j%2 ? .18 : -.10),0,h,0,j,2+j%3);
  }
  a.block(b,0,h+.006,d*.32,.314,.012,.134,slate);
  a.rug(b,0,h+.013,d*.32,.269,.104,paper);
}

export function dsqubedRunway(c: Joinery, i: Item) {
  const { a, y } = c, { b, depth: d, number } = i;
  const w = b.width;
  a.block(b,0,y+.087,0,w-.063,.163,d-.064,slate);
  a.block(b,0,y+.176,0,w,.020,d,oak);
  const looks = number % 2 ? [4,0] : [0,2];
  for (let j=0;j<looks.length;j++) {
    const look=looks[j];
    c.put(`DSQUBED2 showroom ${look}`, kit => windowModel(kit,look),b,
      (j-.5)*w*.45,y+.186,.04,1,1,1,j%2 ? -.20 : .18);
  }
}

export function dsqubedTracks(a: Atelier, d: Deck, b: Bay, depth: number) {
  const h=d.soffit-.127, w=b.width;
  for(const k of [-1,1]) {
    const u=k*(w*.5-.74);
    a.block(b,u,h,depth*.52,.071,.059,depth-.89,darkSteel);
    for(let j=0;j<7;j++) {
      const z=.89+j*(depth-1.64)/6;
      const from=locate(b,u,h-.019,z);
      const aim=locate(b,u+k*.070,h-.191,z+.012);
      a.tube(from,aim,.045,darkSteel,12);
      a.tube(aim,locate(b,u+k*.076,h-.205,z+.013),.036,beam,12);
    }
  }
  for(const z of [1.34,depth-1.28]) {
    a.block(b,0,h,z,w-2.10,.059,.068,darkSteel);
    for(let j=0;j<8;j++) {
      const x=(j-3.5)*(w-2.38)/8;
      const from=locate(b,x,h-.019,z);
      const aim=locate(b,x,h-.183,z+.073);
      a.tube(from,aim,.045,darkSteel,12);
      a.tube(aim,locate(b,x,h-.198,z+.08),.036,beam,12);
    }
  }
}
