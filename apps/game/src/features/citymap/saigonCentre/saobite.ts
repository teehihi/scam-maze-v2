import { Atelier, Finish, axis, paint, type Skin } from './atelier';

export const saobiteUnit = 'B2-25';
export const saobiteName = 'SAOBITE';
export const saobiteYellow = paint(0xe8b24f, Finish.enamel, 0.48);
export const saobiteGold = paint(0xb07737, Finish.enamel, 0.42);
export const saobiteInk = 0x492c25;

const vanilla = paint(0xffebc1, Finish.enamel, .55);
const sponge = paint(0xc88645, Finish.enamel, .69);
const toasted = paint(0xa96433, Finish.enamel, .67);
const cacao = paint(0x694036, Finish.enamel, .59);
const icing = [
  paint(0xf4b888,Finish.enamel,.48),paint(0xee8d87,Finish.enamel,.48),
  paint(0xeac76b,Finish.enamel,.50),paint(0xaaba86,Finish.enamel,.50),
];
const card = [
  paint(0xf0be6a,Finish.carton,.6),paint(0xf2a09a,Finish.carton,.62),
  paint(0x82a0ab,Finish.carton,.65),paint(0xb7c487,Finish.carton,.60),
];
const ivoryCard = paint(0xffe9c9,Finish.carton,.59);

// An original little 4-point “crumb spark” on the boxes; not the reference store's commercial packaging.
function crumbSpark(a: Atelier, x: number, y: number, z: number, r: number, skin: Skin) {
  a.quad([x,y-r,z],[x-r*.35,y-r*.32,z],[x,y+r,z],[x+r*.30,y+r*.27,z],skin);
  a.quad([x-r,y,z],[x-r*.27,y+r*.29,z],[x+r,y,z],[x+r*.26,y-r*.26,z],skin);
}

function carton(a: Atelier, x: number, y: number, z: number, tint: number, tall: boolean) {
  const w = tall?.176:.204, h = tall?.126:.093, d = .143;
  const paper = card[tint%4];
  a.box(x,y+h*.5,z,w,h,d,paper);
  a.box(x,y+h-.004,z,w+.007,.017,d+.008,paper);
  a.box(x,y+h*.53,z-d*.5-.002,w*.75,h*.51,.005,ivoryCard);
  crumbSpark(a,x-w*.16,y+h*.53,z-d*.5-.006,.019,paper);
  for (let j=0;j<2;j++) a.box(x+w*.12,y+h*(.47+.16*j),z-d*.5-.007,w*.25,.006,.004,cacao);
  a.box(x,y+h+.006,z,w*.23,.004,d,ivoryCard);
}
function petit(a: Atelier, x: number, z: number, tint: number, square: boolean) {
  const r = .060 + .004*(tint%2);
  const cream = icing[tint%4];
  if (square) {
    a.box(x,.013,z,.143,.026,.127,ivoryCard);
    a.box(x,.054,z,.114,.059,.097,sponge);
    a.box(x,.059,z,.115,.013,.098,vanilla);
    a.box(x,.087,z,.117,.017,.101,cream);
    a.round(x-.021,.10,z-.014,.016,.016,cream,8,.008);
  } else {
    a.round(x,.014,z,.075,.022,ivoryCard,12);
    a.round(x,.048,z,r*.91,.058,sponge,12,r);
    a.round(x,.074,z,r*.95,.013,vanilla,12);
    a.round(x,.09,z,r*.93,.023,cream,12,r*.9);
    a.round(x,.108,z,.013,.012,cacao,7,.009);
  }
}
function biscuits(a: Atelier, x: number, z: number, tint: number) {
  const paper = card[tint%4];
  a.box(x,.014,z,.177,.028,.156,paper);
  a.box(x,.037,z+.063,.173,.05,.021,paper);
  a.box(x,.035,z-.063,.173,.045,.022,ivoryCard);
  for (let j=0;j<3;j++) {
    const u=x+(j-1)*.041;
    a.round(u,.065+j*.007,z+.007,.031,.019,j%2?toasted:sponge,10);
    for (let k=0;k<3;k++) a.round(u+(k-1)*.014,.077+j*.007,z+(k===1?.014:-.004),.003,.004,cacao,6);
  }
  crumbSpark(a,x-.048,.039,z-.077,.012,paper);
}

/** Original cakes, cookie gift trays and cartons confined to the existing glass shelf envelopes. */
export function saobiteTray(a: Atelier, pick: number) {
  const tier = Math.floor(pick/4);
  const tint = pick%4;
  const b = axis(0,0);
  a.block(b,0,.005,0,.67,.01,.377,ivoryCard);
  for(let j=0;j<3;j++) {
    const x=(j-1)*.216, z=(j%2 ? -.013 : .019);
    if (tier===0) {
      petit(a,x,z-.074,j+tint,Boolean((j+tint)%2));
      petit(a,x,z+.080,j+tint+2,!((j+tint)%2));
    } else if(tier===1) {
      biscuits(a,x,z-.064,tint+j);
      carton(a,x,.017,z+.091,tint+j+1,false);
    } else {
      carton(a,x,.012,z-.066,tint+j,Boolean(j%2));
      carton(a,x,.012,z+.087,tint+j+2,!j);
    }
  }
}
