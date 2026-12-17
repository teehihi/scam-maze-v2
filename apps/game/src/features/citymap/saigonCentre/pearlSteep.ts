import { Atelier, Finish, axis, glass, locate, paint, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Bay } from './geometry';

export const pearlSteepUnit = 'B2-39';
export const pearlSteepName = 'PEARL STEEP';
export const pearlSteepWood = veneer(0xb58764);
export const pearlSteepCream = paint(0xf2e4cb, Finish.enamel, .61);
export const pearlSteepBerry = paint(0x783b47, Finish.enamel, .53);
const ice = paint(0xefd0a5, Finish.enamel, .44);
const tapioca = paint(0x3c2520, Finish.enamel, .68);
const liquid = [0xd9b687, 0xb68458, 0xdac78c];
const tint = glass(0xf0ebe0, .16);
const root = axis(0, 0);

function cup(a: Atelier, x: number, z: number, flavor: number, straw: boolean) {
  const color = paint(liquid[flavor], Finish.enamel, .37);
  a.round(x, .017, z, .056, .035, pearlSteepCream, 12);
  a.round(x, .119, z, .070, .197, tint, 16, .056);
  a.round(x, .133, z, .064, .126, color, 16, .056);
  a.round(x, .056, z, .057, .047, flavor === 2 ? 0xc2a56d : 0x986947, 14, .051);
  if (flavor < 2)
    for (let k=0;k<7;k++) {
      const angle = 2*Math.PI*k/7;
      a.oval(x+Math.cos(angle)*.050,.052+.018*(k%2),z+Math.sin(angle)*.050,.013,.012,.013,tapioca,7,4);
    }
  else
    for (let k=-1;k<=1;k++) a.box(x+k*.022,.189,z+(k%2)*.015,.024,.022,.025,ice);
  a.round(x,.211,z,.072,.015,pearlSteepCream,16);
  a.box(x,.128,z-.066,.054,.044,.008,pearlSteepBerry);
  a.round(x,.127,z-.072,.009,.013,pearlSteepCream,9);
  if (straw)
    a.tube(locate(root,x-.016,.205,z+.009),locate(root,x-.039,.283,z+.024),.008,pearlSteepBerry,8);
}

/** Cups, lids and pearls are original models, inside the existing case width/depth. */
export function pearlSteepTray(a: Atelier, flavor: number) {
  a.box(0,.008,0,.64,.016,.362,pearlSteepCream);
  for(let j=0;j<3;j++) cup(a,(j-1)*.188,j%2?.049:-.029,(flavor+j)%3,j!==1);
}

export function pearlSteepBrewer(a: Atelier) {
  const steel = paint(0x585759,Finish.steel,.37,.68);
  a.box(0,.015,0,.62,.03,.33,steel);
  for (const [j,x] of [-.168,.168].entries()) {
    a.round(x,.127,.009,.114,.24,steel,14);
    a.round(x,.278,.009,.116,.07,pearlSteepBerry,14);
    a.round(x,.334,.009,.059,.049,pearlSteepCream,14,.044);
    a.box(x,.124,-.113,.054,.085,.017,pearlSteepCream);
    a.box(x,.079,-.134,.035,.025,.055,pearlSteepBerry);
    a.round(x,.043,-.129,.013,.016,steel,8);
    a.box(x,.17,-.111,.036,.024,.011,liquid[j]);
  }
}

const teas = [
  ['TRÀ SỮA OOLONG', 'Ủ TRÀ THEO MẺ'],
  ['TRÂN CHÂU ĐEN', 'TRÀ ĐEN SỮA'],
  ['TRÀ VẢI', 'TRÀ XANH LẠNH'],
] as const;

export function pearlSteepMenu(c: Joinery, b: Bay, depth: number) {
  const {a,y,mill:{print}} = c, w = b.width;
  const span=(w-.134)/teas.length, v=-depth*.5-.065;
  for (const [j,[title,note]] of teas.entries()) {
    const u=(j-(teas.length-1)*.5)*span, h=y+2.71;
    // One replacement face per pre-existing menu board with unchanged body bounds.
    a.block(b,u,h,v,span-.026,.614,.143,pearlSteepBerry);
    a.face(b,u,h,v-.081,span-.067,.55,pearlSteepCream);
    a.face(b,u,h-.186,v-.085,span-.10,.029,pearlSteepBerry);
    print.sign(a,b,u-span*.081,h+.087,v-.091,span*.77,.20,title,0x572936,3,.48);
    print.sign(a,b,u-span*.081,h-.099,v-.092,span*.70,.103,note,0x572936,1,.38);
    const bead = locate(b,u+span*.386,h+.035,v-.101);
    for(let k=0;k<3;k++) a.oval(bead[0]+b.dx*k*.039,bead[1]-.044*k,bead[2]+b.dz*k*.039,.021,.024,.012,pearlSteepBerry,9,6);
  }
}
