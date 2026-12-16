import { axis, Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { folded, garmentsOnRail } from './clothing';
import { windowModel } from './collection';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';

type ModernistaUnit = 'B1-06' | 'B1-07' | 'B1-09';

const bone = paint(0xf4ecda, Finish.honedTile, .59);
const chalk = paint(0xeee9e4, Finish.stone, .70);
const graphite = paint(0x282628, Finish.enamel, .54);
const duskyPink = paint(0xb88eab, Finish.stone, .69);
const mulberry = paint(0x332839, Finish.enamel, .54);
const darkIndigo = paint(0x252d42, Finish.enamel, .49);
const paleOak = veneer(0xd7b995);
const honeyOak = veneer(0xc2956b);
const blackened = steel(0x3b3938, .52);
const paleMetal = steel(0xb4a5a0, .52);

const designs = {
  'B1-06': { name:'RECHÉRIE', ink:graphite, backing:bone, cabinet:paleOak, floor:chalk, metal:blackened, lamp:light(0xffebce, 1.25),
    stock:[0xf3e6d0,0xded6c8,0xb4a097,0x504749,0x37313a,0xe7daca,0x282632] },
  'B1-07': { name:'PETAL WARDROBE', ink:mulberry, backing:duskyPink, cabinet:bone, floor:chalk, metal:blackened, lamp:light(0xffe3d1,1.20),
    stock:[0xbb98cf,0x874ea1,0xe799af,0xd9675c,0xf2b341,0xeac0bb,0x8c8752] },
  'B1-09': { name:'OVELA DENIM', ink:darkIndigo, backing:bone, cabinet:honeyOak, floor:paleOak, metal:paleMetal, lamp:light(0xffebd2,1.19),
    stock:[0x24364c,0x354e68,0x4e6b83,0x627e97,0x8aabbd,0xdad2c1,0xf2e2c9] },
} as const;
export function isModernistaUnit(id: string): id is ModernistaUnit {
  return Object.hasOwn(designs, id);
}
export function modernistaScheme(s: Scheme, id: ModernistaUnit): Scheme {
  const d = designs[id];
  return {
    ...s, fascia:d.ink, lining:chalk, end:d.backing, backing:d.backing,
    cabinetry:d.cabinet, top:bone, floor:d.floor, ceiling:chalk, trim:d.metal, lamp:d.lamp,
    logo:0xffecd8, fabric:d.ink, swatch:[...d.stock],
  };
}

function swatch(id: ModernistaUnit, shift: number) {
  const p = designs[id].stock, begin = shift % p.length;
  return [...p.slice(begin), ...p.slice(0,begin)];
}

export function modernistaStock(c: Joinery, id: ModernistaUnit, b: Bay, u: number, y: number, v: number, width: number, edition: number) {
  const variant = edition % 7;
  c.put(`MODERNISTA ${id} ${id === 'B1-09' ? 'indigo jean stacks' : id === 'B1-07' ? 'folded floral palettes' : 'pressed separates'} ${variant}`,
    a => folded(a,variant,id !== 'B1-09',swatch(id,variant)), b,u,y,v,width,.94,.91);
}

const flowerTints = [0xffffc2,0xffebcd,0xfbe1e5,0x532c69,0xaf474a] as const;

// Dress model hangs from y=0; a textile silhouette and its handplaced print
// use geometry only. No shared poster or other tenant's atlas is involved.
function petalDresses(a: Atelier, edition: number) {
  const p = designs['B1-07'].stock;
  for (let j=0; j<4; j++) {
    const x=(j-1.5)*.219, hue=p[(edition+j)%p.length], yaw=-1.19-j*.07;
    const b=axis(x,0,yaw);
    const cloth=paint(hue,Finish.textile,.83);
    const stem=paint(flowerTints[(edition+j)%flowerTints.length],Finish.textile,.83);
    const h=0.79+((j+edition)%3)*.11;
    a.tube(locate(b,0,.021,0),locate(b,0,-.071,0),.009,paleMetal,7);
    for(const side of [-1,1])
      a.beam(locate(b,0,-.053,0),locate(b,.148*side,-.127,0),.020,.019,paleOak);
    form(a,b,0,0,0,[[-h,.217,.063],[-h+.11,.198,.057],[-.385,.119,.043],[-.198,.149,.053],[-.116,.111,.041]],cloth,11,.64);
    // Alternate light floral sprigs and fitted solids, not uniform faux lace.
    if(j%3!==1)for(let k=0;k<5;k++){
      const y=-.46-k*.068, u=(((k*7+j)%5)-2)*.039;
      a.tube(locate(b,u-.009,y-.018,-.064),locate(b,u+.010,y+.018,-.064),.005,stem,4);
      a.face(b,u+.016,y+.009,-.066,.026,.019,stem);
      a.face(b,u-.014,y-.013,-.066,.022,.018,stem);
    }
  }
}

export function modernistaRail(c: Joinery, id: ModernistaUnit, b: Bay, y: number, v: number, w: number, edition: number) {
  c.a.tube(locate(b,-w/2,y,v),locate(b,w/2,y,v),.017,designs[id].metal,8);
  const n=Math.max(1,Math.round(w/1.14)), span=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*span, variation=(edition+j)%7;
    if(id==='B1-07'){
      c.put(`MODERNISTA ${id} hanging printed dresses ${variation}`, a=>petalDresses(a,variation),b,u,y,v,span,1,.91);
    }else if(id==='B1-09'){
      const jeans=variation%3!==1;
      const palette=jeans ? swatch(id,variation%4) : [0xf2e2c9,0xdad2c1,0xddd1b4,0xd0c1a2,0xeaddbf,0xc2a782,0xf5e8d6];
      c.put(`MODERNISTA ${id} ${jeans?'tailored denim':'cream layering'} ${variation}`,
        a=>garmentsOnRail(a,jeans?0:2,true,palette),b,u,y,v,span,1,.91);
    }else{
      c.put(`MODERNISTA ${id} tailored ivory and ink ${variation}`,
        a=>garmentsOnRail(a,1+variation%3,true,swatch(id,variation)),b,u,y,v,span*.90,1,.91);
    }
  }
}

export function recherieModel(a: Atelier, edition: number) {
  const body=edition%2 ? 0xe9ddcf : 0x383138;
  windowModel(a,edition%2?3:4,{body,trousers:edition%2?0x302936:0xdbccba});
}

/** The former unrelated campaign bay keeps its original wall footprint. */
export function modernistaFeature(c: Joinery, id: ModernistaUnit, b: Bay, d: number, h: number, edition: number) {
  const {a,y,mill}=c, config=designs[id];
  const w=b.width-.079, back=d*.5-.089, upper=y+h-.265;
  a.block(b,0,(upper+y+.385)*.5,back,w,upper-y-.385,.077,config.backing);
  a.block(b,0,upper-.232,back-.022,w-.056,.387,.04,config.ink);
  mill.print.suppliedSign(id,a,b,0,upper-.232,back-.046,Math.min(.272,(w-.18)/3));
  a.block(b,0,y+.625,0,w-.102,.055,d-.118,config.cabinet);
  modernistaStock(c,id,b,0,y+.653,0,Math.min(w-.13,1.13),edition);
  modernistaRail(c,id,b,y+1.689,-d*.07,Math.min(w-.14,.94),edition+2);
}

export function modernistaCheckout(c: Joinery, id: ModernistaUnit, {b,depth}: Item) {
  const {a,y,mill}=c, face=-(depth-.025)*.5;
  const h=Math.min(.225,(b.width-.22)/3), config=designs[id];
  a.block(b,0,y+.49,face-.005,h*3+.075,h+.055,.025,config.ink);
  mill.print.suppliedSign(id,a,b,0,y+.49,face-.021,h);
  const width=Math.min(.51,b.width*.26-.05), u=-b.width*.37;
  a.block(b,u,y+1.095,-.16,width,.174,.025,config.ink);
  mill.print.suppliedSign(id,a,b,u,y+1.095,-.178,(width-.032)/3);
}

/** Thin checked inset starts beyond the lease line and is flush to the tiles. */
export function recherieCheck(a: Atelier,s: Space,y: number) {
  const cell=.28, cols=12, rows=9, b=s.front, z=Math.min(s.depth*.38,3.0);
  const halfX=cols*cell*.5, halfZ=rows*cell*.5;
  a.rug(b,0,y+.016,z,2*halfX+.10,2*halfZ+.10,bone);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)if((i+j)%2===0)
    a.rug(b,(i+.5)*cell-halfX,y+.0172,z+(j+.5)*cell-halfZ,cell,cell,graphite);
}
