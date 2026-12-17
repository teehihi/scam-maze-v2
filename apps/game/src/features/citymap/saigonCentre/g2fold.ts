import { Atelier, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { folded } from './clothing';
import { windowModel } from './collection';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const g2foldUnit='B1-36';
const ash=veneer(0xd3c3aa), slate=paint(0x384750,Finish.enamel,.57);
const teal=paint(0x286768,Finish.enamel,.64), slateWood=veneer(0x677374);
const fog=paint(0xeee8dc,Finish.stone,.64);
const edge=steel(0x686f70,.52), silver=steel(0xabb1ad,.48);
const white=light(0xf2f5ed,1.3);
const fabric=(rgb:number)=>paint(rgb,Finish.textile,.83);
const workMen=[0x455461,0xcdd5d7,0x243944,0xb3a896,0x7f8d8c,0xe2ded4,0x5a6a72];
const workWomen=[0xc9baad,0x5f7d7b,0x464755,0xdedbd2,0xa7b3ac,0x51606d,0x82918b];
const root=axis(0,0);

export function g2foldScheme(st:Scheme):Scheme {
  return {...st,fascia:fog,trim:edge,cabinetry:ash,top:fog,backing:ash,lining:fog,end:slateWood,
    floor:ash,lamp:white,fabric:fabric(0x778280),ceiling:fog,swatch:workMen,logo:0x263f49,style:3};
}
function assortment(i:Item) {
  return i.kind==='wall' ? (i.number<2||i.number===4||i.number===5 ? 0 : 1)
    : i.kind==='mannequin' ? Number(i.number===9) : Number(i.number>=19);
}

/** Pressed businesswear uses a restrained shape, pocket and collar hierarchy,
 * rather than the dramatic silhouettes and editorial accessories of other shops. */
export function g2foldHanger(a:Atelier,branch:number,edition:number) {
  const colors=branch?workWomen:workMen;
  const isSkirt=branch===1 && edition===2;
  const shirt=edition%3===1;
  const tone=fabric(shirt?(branch?0xe4e2d5:0xd5dfe2):colors[(edition*2+branch)%colors.length]);
  if(isSkirt){
    form(a,root,0,0,0,[[0,.177,.085],[.089,.171,.090],[.381,.149,.076],[.578,.094,.057]],
      tone,14,.51);
    a.block(root,0,.556,-.045,.191,.054,.027,fabric(0x4d5b60));
    a.beam([0,.224,-.091],[0,.432,-.073],.009,.007,slate);
    a.block(root,0,.66,0,.319,.022,.028,silver);
    for(const k of [-1,1])a.block(root,k*.092,.624,0,.035,.057,.05,edge);
    a.tube([0,.67,0],[0,.763,.011],.009,silver,6);
    return;
  }
  const collar=fabric(shirt?0xe9ece8:0x596a6b);
  form(a,root,0,0,0,[[0,branch ? .151 : .183,.073],[.161,.164,.078],[.336,branch ? .139 : .182,.088],
    [.561,branch ? .180 : .221,.088],[.655,.173,.078],[.693,.107,.059]],tone,14,.44);
  for(const k of [-1,1]){
    form(a,root,k*(branch ? .164 : .197),0,0,[[.07,.049,.051,k*.079,.009],[.233,.055,.061,k*.055,.003],
      [.462,.068,.076,k*.034,.018],[.607,.063,.071,0,.007]],tone,12,.53);
    a.quad([0,.679,-.061],[k*.088,.693,-.067],[k*.103,.559,-.089],[k*.043,.522,-.096],collar);
    a.beam([k*.065,.295,-.089],[k*.125,.295,-.087],.015,.011,shirt?silver:collar);
    a.tube([k*.16,.647,0],[0,.743,.014],.009,silver,7);
  }
  a.tube([0,.727,.01],[0,.788,.02],.009,silver,7);
  if(shirt&&!branch){
    a.quad([-.022,.596,-.089],[.022,.596,-.089],[.027,.272,-.092],[-.018,.265,-.092],teal);
    a.quad([-.028,.596,-.091],[.024,.597,-.091],[.014,.628,-.091],[-.014,.628,-.091],slate);
  }else{
    a.beam([0,.302,-.089],[0,.605,-.084],.012,.009,collar);
    for(let j=0;j<4;j++)a.oval(.011,.236+j*.078,-.093,.010,.011,.004,silver,7,4);
  }
}

function stack(c:Joinery,b:Bay,u:number,h:number,v:number,scale:number,branch:number,n:number) {
  const code=n%4;
  c.put('G2FOLD pressed stacks '+branch+'/'+code,
    a=>folded(a,code,true,branch?workWomen:workMen),b,u,h,v,scale,.88,.83);
}
function shelf(a:Atelier,b:Bay,u:number,y:number,w:number,d:number,st:Scheme) {
  a.block(b,u,y-.021,-.008,w-.058,.042,d-.101,st.top);
  a.block(b,u,y-.035,-d*.372,w-.083,.019,.031,st.trim);
  a.block(b,u,y-.051,-d*.334,w-.109,.013,.024,st.lamp);
}
function card(c:Joinery,b:Bay,u:number,y:number,v:number,w:number,branch:number) {
  const {a,mill}=c;
  a.block(b,u,y,v,w,.742,.037,fog);
  a.block(b,u,y-.244,v-.022,w*.839,.039,.011,teal);
  for(let k=0;k<3;k++){
    a.block(b,u-(k-1)*w*.205,y-.316,v-.021,w*.18,.018,.01,k===1?teal:slate);
  }
  mill.print.suppliedSign(g2foldUnit,a,b,u,y+.097,v-.022,Math.min(.222,w*.286));
  mill.print.sign(a,b,u,y-.151,v-.026,w*.81,.132,branch?'CÔNG SỞ NỮ':'CÔNG SỞ NAM',0x294a55,3,.27);
}
export function g2foldWall(c:Joinery,i:Item) {
  const {a,y,st}=c,{b,depth:d,number:n}=i,w=b.width;
  const branch=assortment(i), cells=Math.max(2,Math.round(w/2.08)),step=(w-.046)/cells;
  a.block(b,0,y+1.365,d*.31,w,2.73,.091,st.backing);
  a.block(b,0,y+.165,0,w,.294,d-.041,st.cabinetry);
  a.block(b,0,y+2.67,0,w,.221,d-.048,slate);
  a.block(b,0,y+2.543,-d*.365,w-.082,.018,.037,st.lamp);
  for(let j=0;j<=cells;j++)a.block(b,(j-cells*.5)*step,y+1.47,0,.045,2.34,d-.046,st.trim);
  for(let j=0;j<cells;j++){
    const u=(j-(cells-1)*.5)*step;
    if((n===0||n===7)&&j===0) {
      card(c,b,u,y+1.883,d*.316-.039,step-.132,branch);
      for(const q of [0,1]){
        const h=y+.658+q*.467;
        shelf(a,b,u,h,step,d,st); stack(c,b,u,h,-.038,.91,branch,n+j+q);
      }
    }else if((n+j)%3===1){
      for(let k=0;k<4;k++){
        const h=y+.625+k*.475;
        shelf(a,b,u,h,step,d,st);
        for(const q of [-1,1])stack(c,b,u+q*step*.239,h,-.036,Math.min(.81,step*.393),branch,k+j+n+q+1);
      }
    }else{
      const h=y+2.323;
      a.tube(locate(b,u-step*.466,h,.017),locate(b,u+step*.466,h,.017),.018,silver,8);
      for(let k=0;k<3;k++){
        const code=(k+n+j)%3;
        c.put('G2FOLD wall workwear '+branch+'/'+code,kit=>g2foldHanger(kit,branch,code),
          b,u+(k-1)*step*.314,h-.784,.015,Math.min(.93,step*.457),1,.93,(k-1)*.043);
      }
      for(const q of [0,1]){
        const yy=y+.659+q*.59;
        shelf(a,b,u,yy,step,d,st);stack(c,b,u,yy,-.056,.88,branch,n+j+q);
      }
    }
  }
}
export function g2foldRail(c:Joinery,i:Item) {
  const {a,y,st}=c,{b,depth:d,number:n}=i,w=b.width,branch=assortment(i);
  const span=w-.18, h=y+1.643;
  a.block(b,0,y+.089,0,w-.034,.169,d-.058,st.cabinetry);
  for(const k of [-1,1]){
    a.block(b,k*span*.5,y+.845,0,.045,1.534,.056,edge);
    a.block(b,k*span*.5,y+.166,0,.074,.031,d-.151,slate);
  }
  a.tube(locate(b,-span*.5,h,0),locate(b,span*.5,h,0),.021,silver,9);
  for(let j=0;j<5;j++){
    const code=(n+j)%3;
    c.put('G2FOLD centre workwear '+branch+'/'+code,kit=>g2foldHanger(kit,branch,code),
      b,((j+.5)/5-.5)*span,h-.787,0,.621,.99,.94,(j-2)*.037);
  }
}
export function g2foldPlinth(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,branch=assortment(i),top=y+.787;
  a.block(b,0,y+.083,0,w-.087,.149,d-.085,slate);
  a.block(b,0,y+.442,0,w-.061,.646,d-.041,st.cabinetry);
  a.block(b,0,top-.024,0,w,.049,d,st.top);
  a.block(b,0,y+.414,-d*.5+.022,w*.69,.257,.02,st.fascia);
  if(n===11||n===20) mill.print.suppliedSign(g2foldUnit,a,b,0,y+.421,-d*.5+.009,.187);
  else mill.print.sign(a,b,0,y+.421,-d*.5+.01,w*.615,.129,branch?'NỮ  ·  SƠ MI & CHÂN VÁY':'NAM  ·  SƠ MI & VEST',0x294a55,3,.23);
  const u=w*.251;
  for(const k of [-1,1]){
    a.block(b,k*u,top+.029,.011,w*.424,.059,d*.66,k<0?teal:st.cabinetry);
    stack(c,b,k*u,top+.06,-.014,.91,branch,n+(k>0?1:0));
  }
}
export function g2foldWindow(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width,branch=assortment(i);
  a.block(b,0,y+.121,0,w-.054,.226,d-.063,st.cabinetry);
  a.block(b,0,y+.241,0,w,.024,d,st.top);
  a.block(b,0,y+.117,-d*.5+.025,w*.694,.178,.022,st.fascia);
  mill.print.suppliedSign(g2foldUnit,a,b,0,y+.116,-d*.5+.012,.142);
  for(let j=0;j<3;j++){
    const code=j*2+branch, palette=branch?workWomen:workMen;
    c.put('G2FOLD window office '+code,kit=>windowModel(kit,code,{body:palette[(j*2+branch)%7],trousers:palette[(j+2)%7]}),
      b,(j-1)*w*.274,y+.252,.009,.87,.87,.87,(j-1)*.072);
  }
}
export function g2foldTill(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,v=-(d-.025)/2;
  a.block(b,0,y+.491,v+.008,.811,.243,.028,fog);
  mill.print.suppliedSign(g2foldUnit,a,b,0,y+.491,v-.009,.226);
  a.block(b,-w*.37,y+1.096,-.16,.478,.168,.025,fog);
  mill.print.suppliedSign(g2foldUnit,a,b,-w*.37,y+1.096,-.176,.143);
}
