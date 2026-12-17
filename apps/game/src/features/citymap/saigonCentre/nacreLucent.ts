import { axis, Finish, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const nacreLucentUnit='B1-16';
const oyster=paint(0xe4d7bf,Finish.enamel,.47);
const shell=paint(0xf2e8d9,Finish.honedTile,.59);
const tint=paint(0xd3b8a5,Finish.stone,.56);
const aubergine=paint(0x413644,Finish.enamel,.48);
const seed=paint(0x51665c,Finish.textile,.73);
const plum=paint(0x563c54,Finish.textile,.76);
const velour=paint(0x34474d,Finish.textile,.75);
const nickel=steel(0xa7a39c,.39);
const brass=steel(0xb59b72,.48);
const glow=light(0xffe7c8,.97);
const drift=veneer(0xb9a389);
const hues=[0xf5e7cd,0xe1b3ae,0xc39081,0x9faeb7];
const root=axis(0,0);

export function nacreLucentScheme(s:Scheme):Scheme {
  return {...s,fascia:aubergine,trim:brass,lining:shell,end:drift,floor:shell,cabinetry:aubergine,top:oyster,
    backing:tint, lamp:glow, fabric:plum,ceiling:oyster,logo:0xf2e8d9,style:1,swatch:[0xe4d7bf,0x706760,0xd1aca5,0x5f4563,0x51665c]};
}

function chain(a:Atelier,x:number,vertical:number,wide:number,fall:number,z:number,skin:number,irregular:boolean){
  const metal=skin===0?brass:nickel;
  const steps=irregular?21:19;
  const last=steps-1;
  for(let i=0;i<steps;i++){
    const t=i/last*Math.PI;
    const r=.0072+(irregular?((i*7)%5)*.0011:.0006*Math.sin(t));
    const u=x+(Math.cos(t))*wide;
    const y=vertical-Math.sin(t)*fall;
    const v=z+Math.cos(t)**2*.025-Math.sin(t)*.004;
    // Small irregular Keshi shapes, muted pink, graphite or cream freshwater luster.
    const pearl=paint(hues[(skin+(irregular&&i%8===0?1:0))%hues.length]!,Finish.enamel,.29,.22,.08);
    a.oval(u,y,v,r*(irregular?1.27:.96),r*(irregular?.82:1),r,pearl,9,6);
    if(i===0 || i===last) a.box(u,y+.011,v,.009,.012,.008,metal);
  }
}

function drops(a:Atelier,u:number,z:number,y:number,tone:number){
  const metal=tone===0?brass:nickel;
  const pearl=paint(hues[tone]!,Finish.enamel,.28,.22,.08);
  for(const k of [-1,1]){
    const x=u+k*.043;
    a.oval(x,y+.034,z,.006,.010,.005,metal,7,5);
    a.oval(x,y+.014,z-.003,.009,.015,.009,pearl,9,6);
  }
}

export function nacrePearlTray(a:Atelier,style:number){
  const liner=style%3===0?velour:style%3===1?plum:seed;
  const colour=style%4;
  a.box(0,.016,0,.583,.032,.394,oyster);
  a.box(0,.035,0,.554,.007,.366,liner);
  for(const k of [-1,1]){
    a.box(k*.282,.033,0,.014,.014,.368,brass);
    a.box(0,.033,k*.188,.556,.014,.014,brass);
  }
  const x=style%2===0?-.105:.092;
  if(style===3){
    // Deliberately keep the bracelet collection flat, opposite a taller pearl stand.
    for(const [j,tone] of [3,1,0].entries()){
      const u=x+(j-1)*.075;
      a.box(u,.069,.014,.060,.064,.164,liner);
      arc(a,root,u,.111,.019,.026,.040,.004,tone%2?nickel:brass,12,0,Math.PI*2);
      for(let k=0;k<9;k++){
        const t=k/9*Math.PI*2;
        a.oval(u+Math.cos(t)*.026,.111+Math.sin(t)*.038,.015,.008,.010,.008,
          paint(hues[tone]!,Finish.enamel,.29,.22),8,6);
      }
    }
  }else{
    form(a,root,x,.039,.020,[[0,.092,.059],[.049,.113,.068],[.117,.098,.060],
      [.175,.071,.046],[.202,.054,.038],[.219,.041,.032]],liner,12,.68);
    const irregular=style===1;
    chain(a,x,.174,.069,.092,-.049,colour,irregular);
    if(style!==2) chain(a,x,.189,.052,.053,-.041,(colour+1)%4,irregular);
    if(style===2){
      a.tube(locate(root,x,.089,-.063),locate(root,x,.067,-.066),.004,brass,7);
      a.oval(x,.057,-.068,.013,.017,.008,paint(hues[1]!,Finish.enamel,.28,.25),10,8);
    }
  }
  const secondary=x<0?.158:-.158;
  a.box(secondary,.066,-.020,.159,.052,.227,liner);
  drops(a,secondary,-.078,.092,(colour+1)%4);
  a.box(secondary,.100,.042,.077,.016,.076,shell);
  drops(a,secondary,.034,.108,colour);
  a.box(0,.041,-.145,.154,.007,.025,shell);
}

export function nacreLucentStock(c:Joinery,i:Item,y:number){
  const {b,depth:d,number}=i,count=Math.max(1,Math.floor((b.width-.169)/.74)),step=(b.width-.169)/count;
  for(let j=0;j<count;j++){
    const style=(number*2+j)%4;
    c.put('NACRE LUCENT pearl tray '+style,a=>nacrePearlTray(a,style),b,
      (j-(count-1)*.5)*step,y,0,Math.min(1,step/.65),1,Math.min(1,(d-.16)/.42));
  }
}

export function nacreLucentCasePlaque(c:Joinery,i:Item,h:number){
  const {a,y,mill}=c,{b,depth:d}=i;
  for(const sign of [-1,1]){
    const v=sign*(d*.5-.036);
    a.block(b,0,y+h*.455,v,.821,.288,.023,aubergine);
    mill.print.suppliedSign(nacreLucentUnit,a,b,0,y+h*.457,v+sign*.014,.248,sign>0);
    for(const k of [-1,1])
      a.face(b,k*b.width*.283,y+h*.445,v+sign*.013,b.width*.125,.013,brass);
  }
}

export function nacreLucentScreen(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,aubergine);
  for(const sign of [-1,1]){
    const v=sign*(d*.5+.009);
    const pane=w*.70, artH=Math.min(.475,(pane-.146)/3);
    a.face(b,0,y+1.24,v,pane,1.438,shell,undefined,sign>0);
    mill.print.suppliedSign(nacreLucentUnit,a,b,0,y+1.507,v+sign*.002,artH,sign>0);
    for(const k of [-1,1]){
      a.block(b,k*(w*.5-.061),y+1.06,v,.032,2.09,.021,glow);
      a.face(b,0,y+1.26+k*.664,v+sign*.001,pane-.112,.012,brass,undefined,sign>0);
    }
    // Pearl silhouettes are a shallow inlay on the registered spine, not a new cabinet.
    for(let j=-5;j<=5;j++){
      const u=sign*j*.093, rise=Math.abs(j)*.018;
      a.oval(...locate(b,u,y+.892+rise,v-sign*.002),.038+(.014*(5-Math.abs(j))/5),.028,.009,
        paint(hues[j<0?0:1]!,Finish.enamel,.29,.19),12,7);
    }
  }
}
