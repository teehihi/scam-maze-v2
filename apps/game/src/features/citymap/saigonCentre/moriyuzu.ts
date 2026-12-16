import { Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { basin, coffeeMachine } from './b2Dining';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const moriyuzuUnit='L3-01';
const sage=paint(0x77876a,Finish.enamel,.58);
const ivory=paint(0xece3ce,Finish.stone,.65);
const board=paint(0xf9f2da,Finish.enamel,.59);
const oak=veneer(0xc5a474);
const amberOak=veneer(0xa9855a);
const porcelain=paint(0xf3f1e8,Finish.enamel,.38,.06);
const glazedSage=paint(0x53735e,Finish.enamel,.47,.055);
const rail=steel(0x50463c,.54);
const lamp=light(0xffebc6,1.27);
const yuzu=paint(0xffc841,Finish.enamel,.51);
const icing=paint(0xf5e9cd,Finish.enamel,.71);
const almond=paint(0xc88b58,Finish.wood,.83);
const matcha=paint(0x81994e,Finish.fabric,.77);
const leaf=paint(0x577245,Finish.enamel,.64);

export function moriyuzuScheme(s:Scheme):Scheme {
  return {...s,fascia:amberOak,logo:0x263425,trim:oak,lining:ivory,backing:sage,end:oak,
    floor:ivory,cabinetry:oak,top:board,ceiling:ivory,fabric:sage,lamp,swatch:[0x77876a,0xc5a474,0xf3f1e8,0xffc841]};
}

/** The original cap and opening remain. Fascia slats are shallow cladding, not a new wall. */
export function moriyuzuFascia(a:Atelier,s:Space,mill:Mill,y:number,lh:number,cap:number){
  const b=s.front, centre=y+lh+cap*.51, height=Math.min(.79,cap*.73);
  const n=Math.round((s.width-.13)/.116);
  for(let j=0;j<n;j++)
    a.block(b,((j+.5)/n-.5)*(s.width-.12),centre,-.038,.064,cap-.178,.018,j%5===0?amberOak:oak);
  a.block(b,0,centre,-.055,height*3+.102,height+.051,.025,board);
  mill.print.suppliedSign(s.id,a,b,0,centre,-.071,height);
}

/** Bamboo-like pendant frames and warm task angles remain over the lease. */
export function moriyuzuCanopy(a:Atelier,s:Space,y:number,soffit:number){
  if(s.id!==moriyuzuUnit)return;
  const {front:b,depth,width}=s;
  for(const u of [-width*.286,width*.286]){
    const v=depth*.36, h=Math.max(y+2.48,soffit-.68);
    a.block(b,u,(h+soffit)*.5,v,.024,soffit-h,.024,rail);
    a.block(b,u,h,v,.48,.054,.33,ivory);
    a.block(b,u,h-.035,v,.45,.017,.302,lamp);
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++)
        a.block(b,u+j*.084,h-.097,v+side*.165,.017,.186,.026,oak);
      a.block(b,u+side*.23,h-.097,v,.024,.186,.334,oak);
      a.block(b,u,h-.194,v+side*.161,.482,.023,.026,oak);
    }
  }
  for(const u of [-width*.32,0,width*.32]){
    const v=depth*.684;
    a.block(b,u,soffit-.075,v,.21,.039,.095,rail);
    a.block(b,u,soffit-.18,v,.091,.189,.071,rail);
    a.block(b,u,soffit-.275,v,.071,.017,.052,lamp);
  }
}

function dessert(a:Atelier,b:Bay,u:number,y:number,v:number,k:number){
  const p=(h:number)=>locate(b,u,y+h,v);
  const dish=k===2?glazedSage:porcelain;
  a.round(...p(.012),.137,.024,dish,15,.102);
  a.round(...p(.027),.141,.012,dish,17,.132);
  if(k===1){
    // Layer cake on the plate; use shallow separated sheets and an icing hem.
    for(let j=0;j<4;j++)a.block(b,u,y+.042+j*.021,v,.138-j*.005,.023,.108-j*.005,j%2?icing:matcha);
    a.block(b,u,y+.127,v,.124,.018,.093,icing);
    for(const side of [-1,1])a.oval(...locate(b,u+side*.021,y+.143,v),.02,.017,.019,yuzu,9,5);
  }else if(k===2){
    form(a,b,u,y+.028,v,[[0,.054,.054],[.034,.065,.065],[.043,.087,.087],[.053,.09,.09]],porcelain,15,.86);
    a.round(...p(.073),.066,.062,yuzu,13,.048);
    a.oval(...locate(b,u+.019,y+.106,v-.021),.028,.01,.011,leaf,8,5);
  }else{
    a.round(...p(.055),.082,.049,almond,14,.073);
    a.round(...p(.079),.082,.015,yuzu,15,.080);
    a.oval(...locate(b,u-.019,y+.095,v),.026,.016,.019,icing,8,5);
    a.oval(...locate(b,u+.027,y+.095,v-.01),.022,.009,.01,leaf,8,5);
  }
}

function cup(a:Atelier,b:Bay,u:number,y:number,v:number,k:number){
  const shell=k%2?glazedSage:porcelain;
  a.round(...locate(b,u,y+.008,v),.080,.016,porcelain,13,.061);
  form(a,b,u,y+.016,v,[[0,.036,.036],[.014,.043,.043],[.063,.051,.051],[.071,.049,.049],[.070,.042,.042],[.055,.038,.038]],shell,15,1,false);
  a.round(...locate(b,u,y+.074,v),.039,.006,matcha,15);
  a.tube(locate(b,u+.042,y+.076,v),locate(b,u+.069,y+.066,v),.006,shell,7);
  a.tube(locate(b,u+.069,y+.066,v),locate(b,u+.069,y+.047,v),.006,shell,7);
  a.tube(locate(b,u+.069,y+.047,v),locate(b,u+.043,y+.04,v),.006,shell,7);
}

function bar(c:Joinery,i:Item){
  const {a,y,s,mill}=c, {b,depth:d}=i, w=b.width, edge=-d*.5, top=y+1.014;
  a.block(b,0,y+.081,0,w-.13,.130,d-.09,rail);
  a.block(b,0,y+.524,0,w-.04,.843,d-.022,sage);
  a.block(b,0,top-.045,0,w,.09,d,board);
  const slats=Math.round((w-.11)/.128);
  for(let j=0;j<slats;j++)
    a.block(b,((j+.5)/slats-.5)*(w-.10),y+.54,edge+.021,.051,.73,.034,j%4===0?amberOak:oak);
  const cashier=-w*.312;
  terminal(a,b,cashier,top,0);
  // Flush brand plaque on the original service-counter face.
  a.block(b,cashier,y+.577,edge+.007,.906,.313,.026,board);
  mill.print.suppliedSign(s.id,a,b,cashier,y+.577,edge-.009,.283);

  const span=Math.min(3.26,w*.46), x=w*.121, front=edge+.076, back=d*.5-.084;
  const middle=(front+back)*.5, base=top+.016, pane=.515;
  const clear=glass(0xe1e7d9,.13);
  a.block(b,x,base,middle,span+.03,.032,back-front,oak);
  a.block(b,x,base+pane,front,span,.031,.039,oak);
  a.block(b,x,base+pane,back,span,.031,.036,oak);
  a.block(b,x,base+.247,front,span,.478,.013,clear);
  a.block(b,x,base+.519,middle,span,.014,back-front,clear);
  a.block(b,x,base+.487,front+.05,span-.072,.019,.032,lamp);
  for(const k of [-1,1]){
    const u=x+k*(span*.5-.015);
    a.block(b,u,base+.254,middle,.012,.481,back-front,clear);
    a.block(b,u,base+.255,front,.026,.516,.025,rail);
  }
  a.block(b,x,base+.242,.113,span-.061,.021,.238,oak);
  for(let k=0;k<6;k++){
    const u=x+span*((k+.5)/6-.5), style=k%3;
    dessert(a,b,u,base+.032,-.144,style);
    if(k%3!==1)dessert(a,b,u,base+.254,.109,(style+1)%3);
  }
}

function backbar(c:Joinery,i:Item){
  const {a,y,s,mill}=c,{b,depth:d,number:n}=i,w=b.width, top=y+.953, depth=d*.5;
  a.block(b,0,y+.491,0,w-.036,.875,d-.033,oak);
  a.block(b,0,top-.036,0,w,.072,d,board);
  a.block(b,0,y+1.923,depth-.061,w-.012,1.934,.086,sage);
  const cells=Math.round(w/.68);
  for(let j=0;j<cells;j++){
    const u=((j+.5)/cells-.5)*w;
    a.block(b,u,y+.515,-depth+.022,w/cells-.017,.779,.046,j%3===0?amberOak:oak);
    a.block(b,u+.094,y+.784,-depth+.010,.129,.018,.020,rail);
  }
  if(n===0)c.put('Moriyuzu espresso station',a=>coffeeMachine(a,false),b,-w*.222,top,-.04,.86,.92,.82);
  else c.put('Moriyuzu rinse sink',basin,b,-w*.2,top,-.025,.78,.93,.77);
  const shelving=w*.458, centre=w*.221;
  for(const yOffset of [1.225,1.592,1.985]){
    const h=y+yOffset;
    a.block(b,centre,h,.175,shelving,.043,.41,oak);
    a.block(b,centre,h-.033,-.023,shelving-.064,.015,.035,lamp);
    for(let j=0;j<4;j++){
      const u=centre+((j+.5)/4-.5)*shelving;
      if(yOffset===1.225)cup(a,b,u,h+.022,.15,n+j);
      else if(yOffset===1.592)a.round(...locate(b,u,h+.036,.155),.128,.028,j%2?glazedSage:porcelain,13,.110);
      else {
        a.round(...locate(b,u,h+.111,.157),.076,.177,j%2?glazedSage:porcelain,12,.071);
        a.round(...locate(b,u,h+.214,.157),.075,.03,amberOak,12,.072);
      }
    }
  }
  if(n!==0){
    const u=-w*.213;
    a.block(b,u,y+2.121,depth-.109,w*.387,.603,.039,board);
    mill.print.suppliedSign(s.id,a,b,u,y+2.121,depth-.132,Math.min(.433,(w*.387-.08)/3));
  }else{
    for(let j=-3;j<=3;j++)a.block(b,-w*.215+j*.153,y+2.121,depth-.111,.071,.614,.039,oak);
  }
}

function table(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d,number:n}=i, top=y+.779;
  a.block(b,0,y+.035,0,.59,.052,.42,rail);
  a.block(b,0,y+.376,0,.087,.65,.087,rail);
  form(a,b,0,top,0,[[-.055,.607,.361],[-.023,.643,.389],[0,.633,.38]],oak,16,.32);
  for(const side of [-1,1]){
    const chair=side*Math.min(d*.329,.652), railY=y+.251;
    for(const k of [-1,1])for(const t of [-1,1])
      a.beam(locate(b,k*.195,y+.022,chair+t*.169),locate(b,k*.157,railY+.172,chair+t*.134),.034,.034,oak);
    form(a,b,0,y+.456,chair,[[-.052,.223,.169],[-.011,.24,.177],[0,.231,.172]],sage,12,.46);
    a.block(b,0,y+.642,chair+side*.158,.427,.329,.033,oak);
    a.block(b,0,y+.650,chair+side*.176,.375,.221,.018,sage);
  }
  dessert(a,b,.19,top,-.051,n%3);
  cup(a,b,-.25,top,-.044,n);
}

export function moriyuzuItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==moriyuzuUnit)return false;
  switch(i.kind){
    case 'counter':bar(c,i);return true;
    case 'kitchen':backbar(c,i);return true;
    case 'table':table(c,i);return true;
    default:return false;
  }
}
