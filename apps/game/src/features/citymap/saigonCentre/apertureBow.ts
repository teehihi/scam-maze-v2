import { type Atelier, type V3, Finish, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { mirror } from './displayKit';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const apertureBowUnit = 'L2-48';
const ink = paint(0x2d342f, Finish.enamel, .39);
const fluted = veneer(0x774e3a);
const walnut = veneer(0xa76c4b);
const chalk = paint(0xf1e5ce, Finish.honedTile, .63);
const sand = paint(0xe4ccb0, Finish.fabric, .77);
const umber = paint(0x987563, Finish.fabric, .73);
const rust = paint(0x9e593c, Finish.enamel, .48);
const bronze = steel(0xac8255, .44);
const chrome = steel(0xaba797, .32);
const gold = steel(0xbfa47d, .36);
const lamp = light(0xffebce,1.48);
const glazing = glass(0xc9e3df,.082);
const sunglass = glass(0x664b3a,.51);
const smoked = glass(0x58645c,.36);
const vision = glass(0xb4ccc4,.115);
const acetate = [
  paint(0x572b20,Finish.enamel,.32,.16),
  paint(0x242722,Finish.enamel,.32,.16),
  paint(0xb97149,Finish.enamel,.32,.17),
  paint(0x4f5254,Finish.enamel,.34,.17),
  paint(0x91634f,Finish.enamel,.31,.15),
];
const families = ['CARVED ACETATE','TITANIUM','SUN EDIT'] as const;

export function apertureBowScheme(s: Scheme): Scheme {
  return {...s,fascia:ink,trim:bronze,logo:0xf5e6c8,lining:chalk,end:fluted,floor:chalk,
    cabinetry:walnut,top:chalk,backing:sand,ceiling:chalk,lamp,glazing,fabric:umber,
    swatch:[0x572b20,0xb97149,0xbfa47d,0x465852,0x2f3931]};
}

const signed=(u:number,p:number)=>Math.sign(u)*Math.pow(Math.abs(u),p);

function eyewear(a: Atelier, x: number, style: number, tone: number, v0: number) {
  // Pillowed acetate, machined titanium and bolder sun silhouettes have
  // distinct real 3D rims, temples, a curved bridge and inset lenses.
  const titanium=style===1, shades=style===2;
  const material=titanium ? (tone%2 ? chrome : gold) : acetate[tone%acetate.length];
  const lens=shades ? (tone%2?smoked:sunglass) : vision;
  const tall=titanium?.023:shades?.029:.026;
  const mid=titanium?.039:shades?.045:.042, width=shades?.034:.031;
  const power=titanium?.93:shades?.76:.6, r=titanium?.00185:shades?.0039:.00355;
  const triplet=14, deck=.049, depth=-.068+v0;
  const y=deck+.027;
  for(const k of [-1,1]) {
    function at(n:number, inner=1, offset=0):V3 {
      const angle=n*Math.PI*2/triplet;
      const u=signed(Math.cos(angle),power), arc=signed(Math.sin(angle),power);
      const flare=shades?.0052*k*u:.002*k*u;
      return [x+k*mid+width*u*inner,y+(arc*tall+flare)*inner,depth+.006*arc+offset];
    }
    for(let n=0;n<triplet;n++) {
      a.tube(at(n),at(n+1),r,material,6);
      const c:V3=[x+k*mid,y,depth+.0015];
      a.quad(c,at(n+1,.95,.0023),at(n,.95,.0023),c,lens);
    }
    const end=x+k*(mid+width), hingeY=y+.011;
    a.box(end,hingeY,depth,.010,.008,.015,titanium?material:bronze);
    a.tube([end,hingeY,depth],[end+k*.007,hingeY-.005,depth+.067],r,material,6);
    a.tube([end+k*.007,hingeY-.005,depth+.067],[end+k*.004,y-.022,depth+.126],r,material,6);
    a.tube([end+k*.004,y-.022,depth+.126],[end-k*.017,deck+.006,depth+.149],r*1.13,titanium?acetate[1]:material,6);
    if(titanium) a.box(x+k*.018,y-.011,depth+.008,.007,.011,.006,gold);
  }
  const span=mid-width*.82;
  a.tube([x-span,y+.004,depth+.003],[x,y+.012,depth-.002],r*.83,material,7);
  a.tube([x,y+.012,depth-.002],[x+span,y+.004,depth+.003],r*.83,material,7);
  if(shades) a.tube([x-span,y+.015,depth+.001],[x+span,y+.015,depth+.001],r*.62,bronze,7);
}

export function apertureBowTray(a: Atelier, lineup: number, variation: number) {
  const surface=variation%2?sand:umber;
  a.box(0,.021,0,1.03,.042,.237,walnut);
  a.box(0,.046,0,1.003,.008,.218,surface);
  for(const k of [-1,1]) a.box(0,.054,k*.114,1.032,.014,.009,bronze);
  for(let j=0;j<5;j++) {
    const x=(j-2)*.201, style=(lineup+(j%4===3?1:0))%3;
    a.box(x,.055,.035,.159,.01,.129,surface);
    eyewear(a,x,style,variation+j,.002*(j%2));
    a.box(x,.056,-.093,.079,.012,.023,chalk);
    a.box(x,.063,-.094,.042,.002,.006,ink);
  }
}

function gemstoneMirror(a: Atelier, bay: Bay, u: number, y: number, v: number, k: number) {
  const b=rotated(bay,u,v,.425,k*.18+(k>0?Math.PI:0));
  a.block(b,0,y+.014,.02,.417,.027,.128,ink);
  const shape=[[-.139,.095],[.14,.095],[.188,.15],[.169,.412],[.115,.465],[-.119,.465],[-.178,.404],[-.19,.148]] as const;
  const c=locate(b,0,y+.281,-.019);
  for(let n=0;n<shape.length;n++) {
    const [x,h]=shape[n], [u,w]=shape[(n+1)%shape.length];
    const depth=-.054+h*.121, end=-.054+w*.121;
    const p=locate(b,x,y+h,depth), q=locate(b,u,y+w,end);
    a.quad(c,q,p,c,mirror);
    a.tube(p,q,.011,bronze,7);
  }
  a.tube(locate(b,0,y+.11,.009),locate(b,0,y+.017,.039),.017,bronze,8);
}

export function apertureBowCounter(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const deck=y+.953, rim=.014;
  a.block(b,0,y+.098,0,w-.095,.194,d-.064,ink);
  a.block(b,0,y+.469,0,w-.04,.74,d-.045,fluted);
  a.block(b,0,y+.872,0,w-.026,.08,d-.035,ink);
  a.block(b,0,deck-.034,0,w,.068,d,chalk);
  for(const k of [-1,1]) {
    const v=k*(d/2-.016);
    for(let j=0;j<9;j++) {
      const x=(j-4)*(w-.273)/9;
      a.block(b,x,y+.529,v,.013,.573,.024,walnut);
    }
    a.block(b,0,y+.505,v+k*.006,.918,.244,.027,ink);
    mill.print.suppliedSign(apertureBowUnit,a,b,0,y+.51,v+k*.027,.194,k>0);
    a.block(b,0,y+.394,v+k*.017,.865,.008,.01,rust);
    a.block(b,0,deck+.297,k*(d/2-.039),w-.952,.021,.021,bronze);
    a.block(b,0,deck+.274,k*(d/2-.068),w-.989,.012,.024,lamp);
    a.face(b,0,deck+.153,k*(d/2-.041),w-.953,.303,glazing,undefined,k>0);
  }
  const h=w/2-.466;
  for(const side of [-1,1]) {
    for(const k of [-1,1])
      a.block(b,side*h,deck+.15,k*(d/2-.041),rim,.303,.023,bronze);
    const sid=rotated(b,side*h,0,d-.071,side*Math.PI/2);
    a.face(sid,0,deck+.152,0,d-.077,.304,glazing);
  }
  a.rug(b,0,deck+.312,0,w-.953,d-.076,glazing);
  const mat=number%2?umber:sand;
  a.block(b,0,deck+.027,0,w-.972,.053,d-.182,mat);
  // Cases can be browsed from both sides. The mirror return is outside the
  // display glazing but remains inside the existing 3.14 × 1.54 counter.
  for(const k of [-1,1]) {
    const orientation=rotated(b,0,k*.349,w,k>0?Math.PI:0);
    for(const j of [-1,1]) {
      const lineup=(number+(j>0?1:0)+(k>0?1:0))%3, variant=(number+j+k+2)%4;
      const x=j*.523;
      c.put('APERTURE & BOW tray '+lineup+' '+variant, kit=>apertureBowTray(kit,lineup,variant),
        orientation,x,deck+.053,0,.985,1,1);
      a.block(orientation,x,deck+.081,-.17,.762,.055,.021,sand);
      mill.print.sign(a,orientation,x,deck+.081,-.182,.711,.048,families[lineup],0x694638,3,.56);
    }
    gemstoneMirror(a,b,k*(w/2-.229),deck,.088*k,k);
  }
  if(number===1) {
    const p=rotated(b,0,0,w);
    a.block(p,0,deck+.021,.008,.519,.042,.203,ink);
    a.block(p,0,deck+.108,.008,.486,.132,.027,ink);
    mill.print.suppliedSign(apertureBowUnit,a,p,0,deck+.108,-.009,.098);
  }
}
