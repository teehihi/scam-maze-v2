import { axis, Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { folded, garmentsOnRail } from './clothing';
import { windowModel } from './collection';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';

type ModernistaUnit = 'B1-06' | 'B1-07' | 'B1-08' | 'B1-09' | 'B1-10';
type CapsuleUnit = 'B1-08' | 'B1-10';
export function isCapsuleUnit(id: string): id is CapsuleUnit { return id==='B1-08'||id==='B1-10'; }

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
const tobacco = paint(0x493027, Finish.enamel, .56);
const walnut = veneer(0x8a593d);
const terracotta = paint(0xb77d5d, Finish.stone, .66);
const oatmeal = paint(0xe6cdb0, Finish.honedTile, .61);
const cobalt = paint(0x1b3074, Finish.enamel, .48);
const porcelain = paint(0xf0ecda, Finish.stone, .63);
const luminousOak = veneer(0xccab77);
const pinstripe = paint(0xb08368, Finish.textile, .82);


const designs = {
  'B1-06': { name:'RECHÉRIE', ink:graphite, backing:bone, cabinet:paleOak, floor:chalk, metal:blackened, lamp:light(0xffebce, 1.25),
    stock:[0xf3e6d0,0xded6c8,0xb4a097,0x504749,0x37313a,0xe7daca,0x282632] },
  'B1-07': { name:'PETAL WARDROBE', ink:mulberry, backing:duskyPink, cabinet:bone, floor:chalk, metal:blackened, lamp:light(0xffe3d1,1.20),
    stock:[0xbb98cf,0x874ea1,0xe799af,0xd9675c,0xf2b341,0xeac0bb,0x8c8752] },
  'B1-08': { name:'JOVENARA', ink:tobacco, backing:oatmeal, cabinet:walnut, floor:oatmeal, metal:steel(0x615044,.52), lamp:light(0xffdfbd,1.20),
    stock:[0xcfaa80,0xad7359,0x7d5546,0xd7b69c,0xe5d3b6,0x9b8974,0x59463b] },
  'B1-09': { name:'OVELA DENIM', ink:darkIndigo, backing:bone, cabinet:honeyOak, floor:paleOak, metal:paleMetal, lamp:light(0xffebd2,1.19),
    stock:[0x24364c,0x354e68,0x4e6b83,0x627e97,0x8aabbd,0xdad2c1,0xf2e2c9] },
  'B1-10': { name:'HOI VAN', ink:cobalt, backing:porcelain, cabinet:luminousOak, floor:luminousOak, metal:steel(0x323034,.48), lamp:light(0xffeddb,1.18),
    stock:[0xf1e0c3,0xd9d6bc,0xb9acc9,0xe5bcb4,0xbbcbc5,0xe4c4ac,0xf1e8d9] },
} as const;
export function isModernistaUnit(id: string): id is ModernistaUnit {
  return Object.hasOwn(designs, id);
}
export function modernistaScheme(s: Scheme, id: ModernistaUnit): Scheme {
  const d = designs[id];
  return {
    ...s, fascia:d.ink, lining:id==='B1-08'?oatmeal:chalk, end:d.backing, backing:d.backing,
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
  const family = id==='B1-08'?'folded workwear capsule':id==='B1-10'?'pastel draped stock':id==='B1-09'?'indigo jean stacks':id==='B1-07'?'folded floral palettes':'pressed separates';
  c.put(`MODERNISTA ${id} ${family} ${variant}`,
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

/** Compact hanging groups, deliberately not generic shared apparel.
 * Tailoring reads through the opening; the thin dressed rail stays in the original fixture. */
function capsuleHang(a: Atelier, id: CapsuleUnit, edition: number) {
  const p=designs[id].stock, office=id==='B1-08';
  for(let j=0;j<4;j++){
    const b=axis((j-1.5)*.216,0,-1.14-(j%2)*.12), alternate=(j+edition)%3;
    const cloth=paint(p[(edition+j*2)%p.length],Finish.textile,.81);
    a.tube(locate(b,0,.018,0),locate(b,0,-.105,0),.009,blackened,7);
    for(const side of [-1,1])a.beam(locate(b,0,-.065,0),locate(b,.148*side,-.121,0),.018,.019,office?walnut:luminousOak);
    if(office && alternate===1){
      // Straight-leg culotte in two independently cut panels, no skirt cone.
      form(a,b,0,0,0,[[-.345,.137,.046],[-.155,.128,.04]],cloth,10,.51);
      for(const side of [-1,1])
        form(a,b,side*.074,0,0,[[-.875,.064,.029,side*.008],[-.45,.065,.039],[-.323,.069,.044]],cloth,10,.46);
    }else if(office){
      form(a,b,0,0,0,[[-.651,.140,.054],[-.430,.114,.059],[-.208,.141,.062],[-.122,.138,.046]],cloth,12,.48);
      for(const side of [-1,1]){
        form(a,b,side*.151,0,0,[[-.557,.034,.027,side*.024],[-.328,.044,.038,side*.017],[-.160,.034,.039]],cloth,9,.72);
        if(alternate===0)for(const track of [1,2,3])
          a.tube(locate(b,side*track*.027,-.619,-.052),locate(b,side*track*.024,-.31,-.061),.002,pinstripe,4);
      }
      a.beam(locate(b,-.073,-.160,-.043),locate(b,-.014,-.349,-.064),.016,.008,cloth);
      a.beam(locate(b,.073,-.160,-.043),locate(b,.014,-.349,-.064),.016,.008,cloth);
    }else{
      // Bias-cut hem; the offset rings create an asymmetrical but hemmed dress.
      const hem=-.79-.10*alternate, shift=(j%2?1:-1)*.035;
      form(a,b,0,0,0,[[hem,.178,.064,shift],[hem+.089,.187,.067,shift*.8],[-.533,.137,.051,-shift*.3],[-.361,.103,.044],[-.217,.146,.049,shift*.4],[-.131,.112,.043]],cloth,14,.69);
      for(const side of [-1,1])a.beam(locate(b,side*.081,-.126,-.035),locate(b,side*.133,-.227,-.041),.023,.010,cloth);
    }
  }
}

export function modernistaRail(c: Joinery, id: ModernistaUnit, b: Bay, y: number, v: number, w: number, edition: number) {
  c.a.tube(locate(b,-w/2,y,v),locate(b,w/2,y,v),.017,designs[id].metal,8);
  const n=Math.max(1,Math.round(w/1.14)), span=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*span, variation=(edition+j)%7;
    if(isCapsuleUnit(id)){
      c.put(`MODERNISTA ${id} ${id==='B1-08'?'pinstripe jackets and straight trousers':'pastel draped dresses'} ${variation}`,
        a=>capsuleHang(a,id,variation),b,u,y,v,span*.90,1,.87);
    }else if(id==='B1-07'){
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

/** Interior-only rail tracks and a cobalt feature inset. They stay flush on
 * existing overhead/floor surfaces and never alter the navmesh. */
export function capsuleFinishes(a:Atelier,s:Space,y:number,soffit:number){
  if(!isCapsuleUnit(s.id))return;
  const {front:b,depth,width:w}=s, office=s.id==='B1-08', ink=designs[s.id].metal;
  for(const side of [-1,1]){
    const u=side*w*.29;
    a.block(b,u,soffit-.106,depth*.55,.036,.037,depth*.68,ink);
    for(let j=0;j<4;j++)
      a.block(b,u,soffit-.155,depth*(.26+j*.19),.086,.066,.10,ink);
  }
  if(office){
    a.rug(b,0,y+.014,depth*.54,w*.59,depth*.59,terracotta);
    a.rug(b,0,y+.015,depth*.54,w*.574,depth*.574,oatmeal);
  }else {
    a.rug(b,0,y+.014,depth*.62,w*.53,depth*.41,cobalt);
    a.rug(b,0,y+.015,depth*.62,w*.515,depth*.394,porcelain);
  }
}

/** The former unrelated campaign bay keeps its original wall footprint. */
export function modernistaFeature(c: Joinery, id: ModernistaUnit, b: Bay, d: number, h: number, edition: number) {
  const {a,y,mill}=c, config=designs[id];
  const w=b.width-.079, back=d*.5-.089, upper=y+h-.265;
  // The sides of the retained backer become modular walnut fins or inset cobalt reveals.
  if(isCapsuleUnit(id)) for(const side of [-1,1]){
    const reveal=id==='B1-08'?config.cabinet:config.ink;
    a.block(b,side*(w*.5-.033),y+1.347,back-.055,.035,1.909,.043,reveal);
  }
  const insert=id==='B1-10'?cobalt:config.backing;
  a.block(b,0,(upper+y+.385)*.5,back,w,upper-y-.385,.077,insert);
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
