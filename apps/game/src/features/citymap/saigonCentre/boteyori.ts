import { type Atelier, type V3, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const boteyoriUnit='L5-08';
const root=axis(0,0);
const blackSteel=steel(0x3e3831,.52);
const back=paint(0x332d27,Finish.enamel,.47);
const gold=steel(0xb29464,.46);
const amber=light(0xffd99e,1.49);
const ivory=paint(0xeadebd,Finish.honedTile,.62);
const paper=paint(0xf1d4a3,Finish.fabric,.63,.02,.51);
const plate=paint(0x372c24,Finish.ceramic,.42);
const dough=paint(0xc88541,Finish.ceramic,.52);
const edge=paint(0x926337,Finish.stone,.65);
const sauce=paint(0x744321,Finish.enamel,.37);
const mayonnaise=paint(0xffe7b2,Finish.ceramic,.43);
const cabbage=paint(0xdac99a,Finish.fabric,.61);
const shavings=[0xb4825b,0xd5a67d,0xe6c39b].map(n=>paint(n,Finish.fabric,.7));
const scallion=paint(0x6d7548,Finish.enamel,.49);
const ginger=paint(0xa74433,Finish.enamel,.55);
export const boteyoriWood=veneer(0xc19360);
export const boteyoriCloth=paint(0x87533c,Finish.textile,.74);
export const boteyoriEnamel=paint(0x784e37,Finish.enamel,.55);

export function boteyoriScheme(s:Scheme):Scheme {
  return {...s,fascia:back,lining:ivory,end:ivory,trim:gold,logo:0xf7e2bd,
    floor:paint(0x85796a,Finish.honedTile,.64),cabinetry:boteyoriWood,top:boteyoriWood,backing:ivory,
    ceiling:boteyoriEnamel,lamp:amber,fabric:boteyoriCloth,swatch:[0xc19360,0x87533c,0xeadebd,0x332d27,0xb29464]};
}

function okonomiyaki(a:Atelier,x:number,y:number,z:number,variant:number,scale=1){
  const r=.091*scale;
  const hotTop=y+.034*scale;
  a.round(x,y+.015*scale,z,r,.03*scale,dough,18,r*1.059);
  a.round(x,hotTop-.003,z,r*1.008,.012*scale,sauce,20,r*1.011);
  for(let j=0;j<15;j++) {
    const t=j*2.399963,dist=r*(.85+(j%4)*.047);
    a.oval(x+dist*Math.cos(t),y+(.018+(j%3)*.006)*scale,z+dist*Math.sin(t),
      .014*scale,.0084*scale,.0094*scale,j%3?edge:cabbage,7,4,t);
  }
  for(let j=-3;j<=3;j++){
    const offset=j*.0184*scale, span=Math.sqrt(r*r*.871-offset*offset);
    function point(k:number):V3 {
      const q=(k/5-.5)*2;
      return [x+q*span,hotTop+.007*scale,z+offset+.0064*scale*(k%2?-1:1)];
    }
    for(let k=0;k<5;k++) a.tube(point(k),point(k+1),.0027*scale,mayonnaise,6,.0026*scale,false);
  }
  // Thin curled bonito on top; red pickled ginger appears only on one edition.
  for(let j=0;j<9;j++){
    const angle=j*2.414,dist=r*(.24+.07*(j%7)),u=x+Math.cos(angle)*dist,v=z+Math.sin(angle)*dist;
    const side=.015*scale; const rise=hotTop+.013*scale+(j%3)*.002;
    a.quad([u-side,rise,v],[u+side,rise-.004,v+.003],
      [u+side*.43,rise+.007,v+.007],[u-side*.55,rise+.004,v+.012],shavings[j%3]);
    a.oval(u+.005,rise-.002,v-.009,.0035*scale,.0022*scale,.006*scale,
      variant===1&&j%3===1?ginger:scallion,7,4,angle);
  }
}

export function boteyoriPlate(a:Atelier,variant:number){
  // Low cast-iron serving tray, sauce, spatula and toppings remain inside
  // the existing 0.24 m order mesh clearance.
  form(a,root,0,0,0,[[0,.12,.102],[.015,.141,.119],[.021,.133,.114]],plate,14,.42);
  okonomiyaki(a,-.014,.02,-.007,variant,1.05);
  a.box(.128,.022,.031,.041,.007,.068,blackSteel,.17);
  a.tube([.128,.026,.065],[.153,.037,.132],.007,gold,8);
  a.tube([.151,.036,.126],[.169,.041,.165],.009,boteyoriWood,8);
}

export function boteyoriMeal(c:Pick<Joinery,'put'>,b:Bay,u:number,y:number,v:number,yaw:number,edition:number){
  c.put('BOTEYORI Osaka plate '+edition,a=>boteyoriPlate(a,edition),b,u,y,v,1,1,1,yaw);
}

export function boteyoriFlatTop(a:Atelier,edition:number){
  a.box(0,.059,0,.881,.118,.718,blackSteel);
  a.box(0,.122,0,.856,.015,.691,plate);
  a.box(0,.142,.32,.847,.055,.032,blackSteel);
  a.box(0,.144,-.291,.855,.018,.039,gold);
  for(const k of [-1,1]) {
    a.box(k*.408,.139,.005,.043,.017,.638,blackSteel);
    for(const t of [-1,1]) okonomiyaki(a,k*.183,.129,t*.137,edition+(t>0?1:0),t>0?1.21:1.03);
  }
  a.box(.336,.142,.176,.074,.009,.126,blackSteel,.11);
  a.tube([.333,.151,.117],[.341,.171,-.041],.009,gold,8);
  a.tube([.341,.171,-.005],[.35,.177,-.088],.012,boteyoriWood,8);
}

export function boteyoriPrep(a:Atelier,n:number){
  a.box(0,.022,-.034,.847,.043,.419,boteyoriWood);
  for(let j=-1;j<=1;j++){
    const x=j*.224;
    a.round(x,.06,-.038,.082,.046,plate,15,.096);
    a.round(x,.086,-.038,.079,.025,(j+n)%2?cabbage:scallion,13);
    for(let k=0;k<6;k++){
      const p=k*2.414;
      a.oval(x+.054*Math.sin(p),.105,-.038+.049*Math.cos(p),.016,.006,.01,j===0?ginger:cabbage,7,4,p);
    }
  }
}

export function boteyoriCard(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,h:number,mill:Mill){
  a.face(b,u,y,v,w,h,back);
  a.face(b,u,y-h*.025,v-.002,w*.926,h*.895,ivory);
  const signH=Math.min(w*.278,h*.312);
  mill.print.suppliedSign(boteyoriUnit,a,b,u,y+h*.228,v-.005,signH);
  if(h>.6){
    a.face(b,u,y+h*.084,v-.006,w*.655,.009,gold);
    mill.print.sign(a,b,u,y-h*.056,v-.008,w*.835,h*.091,'OSAKA TEPPAN',0x433228,3,.59);
    mill.print.sign(a,b,u,y-h*.217,v-.008,w*.83,h*.071,'OKONOMIYAKI',0x513c31,3,.56);
  }
  if(h>1) {
    a.face(b,u,y-h*.298,v-.007,w*.56,.008,gold);
    mill.print.sign(a,b,u,y-h*.384,v-.009,w*.82,h*.053,'TAKOYAKI  ·  YAKISOBA',0x513c31,3,.55);
  }
}

export function boteyoriBackbar(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  // The original splashback stays in place; a shallow mark above existing
  // shelves/hoods is distinct from passing a whole new bulkhead through the route.
  const v=d*.5-.125;
  a.block(b,0,y+2.592,v,Math.min(2.23,w-.2),.319,.032,back);
  mill.print.suppliedSign(boteyoriUnit,a,b,-.347,y+2.592,v-.02,.251);
  mill.print.sign(a,b,.589,y+2.592,v-.022,.865,.091,n%2?'PREP':'TEPPAN',0xf7e2bd,3,.49);
  a.block(b,0,y+2.434,v-.021,Math.min(2.17,w-.228),.012,.013,gold);
}

export function boteyoriTableTop(a:Atelier,b:Bay,y:number){
  a.block(b,0,y+.010,0,.454,.018,.252,plate);
  a.block(b,0,y+.019,0,.415,.013,.221,blackSteel);
  for(const k of [-1,1]) a.block(b,k*.212,y+.021,0,.013,.013,.225,gold);
}

export function boteyoriPendant(a:Atelier,b:Bay,y:number,edition:number){
  const drop=1.029+.056*(edition%3), h=y-drop;
  const [x,,z]=locate(b,0,h,0);
  a.block(b,0,y-drop*.5,0,.014,drop,.014,blackSteel);
  form(a,b,0,h,0,[[0,.169,.169],[.04,.206,.206],[.112,.218,.218],[.211,.163,.163],[.259,.065,.065]],paper,17,.38);
  a.round(x,h+.032,z,.156,.026,amber,16,.141);
  a.round(x,h+.076,z,.218,.009,gold,17);
}
