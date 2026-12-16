import { type Atelier, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const coSaiThanhUnit = 'B1-13';
const plum = paint(0x392435, Finish.enamel, .44);
const parchment = paint(0xead8bc, Finish.honedTile, .53);
const polishedCream = paint(0xe7d7c3, Finish.stone, .49);
const cabinet = veneer(0x68463e);
const copper = steel(0xba936a, .37);
const silk = paint(0x725563, Finish.textile, .83);
const sun = light(0xffe2b3, 1.14);
const scents = [
  { title:'LỤA', colour:0xc58a83, pale:0xe6ac9a },
  { title:'MỘC', colour:0x8f6537, pale:0xc49b57 },
  { title:'HỔ PHÁCH', colour:0x773f56, pale:0xa46e82 },
] as const;

export function coSaiThanhScheme(s: Scheme): Scheme {
  return {
    ...s, fascia: plum, lining: parchment, floor: polishedCream, top: parchment,
    cabinetry: cabinet, backing: plum, trim: copper, lamp: sun, logo: 0xf7e1bb,
  };
}

/** Original flacons informed by silk folds and the local fragrances, not the
 * reference brand's figurative commercial mould. */
function flacon(a: Atelier, x: number, z: number, style: number, hero = false) {
  const h = hero ? .279 : [.123,.176,.146][style];
  const r = hero ? .112 : [.052,.057,.055][style];
  const ink = paint(scents[style].colour,Finish.enamel,.254,.16);
  const gloss = paint(scents[style].pale,Finish.enamel,.24,.20,.04);
  const q = axis(x,z,(style-1)*.088);
  form(a,q,0,0,0,[
    [0,r*.78,r*.64],[.010,r*.93,r*.72],[h*.20,r,r*.78],[h*.77,r*.94,r*.76],
    [h*.90,r*.76,r*.62],[h,r*.54,r*.48],
  ],ink,10,.51);
  a.block(q, -r*.51,h*.47,-r*.74,.005,h*.57,.011,gloss);
  a.block(q,0,h*.48,-r*.785,r*.72,h*.32,.006,parchment);
  a.block(q,0,h*.48,-r*.848,r*.48,.004,.003,copper);
  a.round(x,h+.010,z,r*.34,.021,copper,9);
  a.round(x,h+.036,z,r*.46,.034,plum,9,r*.41);
  a.round(x,h+.055,z,r*.465,.004,copper,9,r*.41);
}

function scentFlight(a: Atelier, style: number, hero: boolean) {
  if(hero) flacon(a,0,0,style,true);
  else for(let j=0;j<3;j++) flacon(a,(j-1)*.156,j===1?.033:-.016,(style+j)%3);
}
function blotters(a: Atelier,u: number,y:number,v:number) {
  const b=axis(u,v);
  a.block(b,0,y+.021,0,.14,.043,.118,silk);
  for(let j=0;j<3;j++)
    a.beam(locate(b,(j-1)*.027,y+.044,.017),locate(b,(j-1)*.035,y+.118,-.025),.004,.017,parchment);
}

/** Four sales fixtures are the perfume island's complete display circuit. */
export function coSaiThanhSales(c: Joinery, i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const h=.904, top=y+h+.061;
  a.block(b,0,y+h*.5,0,w-.062,h,d-.075,cabinet);
  a.block(b,0,y+.074,0,w-.086,.105,d-.033,copper);
  a.block(b,0,top-.033,0,w,.064,d,parchment);
  for(const side of [-1,1]) {
    a.block(b,0,y+h-.06,side*(d*.5-.034),w-.104,.018,.035,sun);
    const face=side*((d-.075)*.5-.003);
    a.block(b,0,y+.495,face,w*.70,.407,.020,plum);
    mill.print.suppliedSign(coSaiThanhUnit,a,b,0,y+.507,face+side*.014,Math.min(.289,w*.186),side>0);
    for(const u of [-w*.305,w*.305]) {
      a.block(b,u,y+.499,face+side*.012,.014,.33,.014,copper);
    }
  }
  const n=scents.length;
  for(let j=0;j<n;j++) {
    const style=(number+j)%n, u=(j-1)*w*.293;
    const hero=j===1;
    a.block(b,u,top+.026,-.182,w*.240,.051,.438,silk);
    a.block(b,u,top+.087,.183,w*.216,.173,.270,plum);
    a.block(b,u,top+.175,.182,w*.216,.009,.271,copper);
    a.block(b,u,top+.038,-.41,w*.174,.029,.018,plum);
    mill.print.sign(a,b,u,top+.039,-.421,w*.160,.021,scents[style].title,0xf2d5ad,1,.10);
    c.put(`CÔ SÀI THÀNH tester flight ${style}`,kit=>scentFlight(kit,style,false),b,u,top+.053,-.182,.91,1,.89);
    c.put(`CÔ SÀI THÀNH ${hero?'hero':'stock'} flacons ${style}`,kit=>scentFlight(kit,style,hero),b,u,top+.181,.181,.81,.90,.70);
  }
  c.put('CÔ SÀI THÀNH blotter tray',kit=>blotters(kit,0,0,0),b,-w*.421,top,-.10,1,1,1);
  const holder=-w*.293, signZ=.327, signY=top+.428;
  a.block(b,holder,top+.071,signZ,.42,.139,.097,parchment);
  a.block(b,holder,top+.252,signZ,.026,.248,.038,copper);
  a.block(b,holder,signY,signZ,.457,.16,.029,plum);
  for(const side of [-1,1])
    mill.print.suppliedSign(coSaiThanhUnit,a,b,holder,signY,signZ+side*.019,.13,side>0);
}

export function coSaiThanhScreen(c: Joinery, i: Item) {
  const {a,y,mill}=c,{b,depth:d}=i, w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,plum);
  for(const side of [-1,1]) {
    const v=side*(d*.5+.006);
    a.face(b,0,y+1.11,v,w-.18,1.92,parchment,undefined,side>0);
    a.block(b,0,y+1.61,v+side*.005,w*.735,.533,.012,plum);
    mill.print.suppliedSign(coSaiThanhUnit,a,b,0,y+1.61,v+side*.015,Math.min(.48,w*.265),side>0);
    // Original flat silk folds and a flacon silhouette, not a stretched
    // advertising image. The same compositions face the two approaches.
    const foldColors = [0xddc8a9,0xb68d98,0x916579,0xc49a8b];
    for(let j=0;j<4;j++) {
      const h=y+.29+j*.115;
      const profile=[[-w*.397,h+.26],[-w*.16,h+.05],[w*.055,h+.025],[w*.397,h+.186]];
      for(let k=0;k<3;k++) {
        const [u1,y1]=profile[k], [u2,y2]=profile[k+1];
        const v1=v+side*(.004+j*.0004);
        const f=[locate(b,u1,y1,v1),locate(b,u2,y2,v1),locate(b,u2,y2+.099,v1),locate(b,u1,y1+.099,v1)] as const;
        const skin=paint(foldColors[j],Finish.textile,.81);
        if(side<0)a.quad(f[0],f[1],f[2],f[3],skin);
        else a.quad(f[3],f[2],f[1],f[0],skin);
      }
    }
    const tone=paint(0x97556a,Finish.enamel,.53);
    a.face(b,-w*.175,y+.827,v+side*.009,.32,.39,tone,undefined,side>0);
    a.face(b,-w*.175,y+1.047,v+side*.009,.122,.085,plum,undefined,side>0);
    a.face(b,-w*.175,y+.827,v+side*.013,.187,.125,parchment,undefined,side>0);
    a.face(b,-w*.175,y+.827,v+side*.017,.098,.009,copper,undefined,side>0);
    mill.print.sign(a,b,w*.13,y+1.052,v+side*.011,w*.41,.081,'HƯƠNG THƠM',0x4e293b,1,.09,side>0);
    mill.print.sign(a,b,w*.13,y+.887,v+side*.011,w*.45,.069,'LỤA · MỘC · HỔ PHÁCH',0x654356,1,.12,side>0);
    for(const u of [-w*.445,w*.445])a.block(b,u,y+1.08,v,.023,1.94,.024,copper);
  }
}
