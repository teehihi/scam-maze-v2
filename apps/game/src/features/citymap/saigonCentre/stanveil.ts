import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const stanveilUnit='L3-51';
const root=axis(0,0);
const teal=paint(0x304e53,Finish.enamel,.58), dark=paint(0x24363b,Finish.enamel,.61);
const pale=paint(0xe8ddc8,Finish.stone,.68), clay=paint(0xb9795d,Finish.enamel,.55);
const wood=veneer(0xc7ae90), nickel=steel(0xb7b9ad,.49), glow=light(0xffead2,1.20);
const colors=[0xb5725d,0x6b8885,0xc6b089,0x696f80,0xa0a394,0xdfcdaf];
const enamel=colors.map(n=>paint(n,Finish.enamel,.51,.30));
const rubber=paint(0x394346,Finish.enamel,.81);
const strap=paint(0x898d72,Finish.textile,.79);

export function stanveilScheme(s:Scheme):Scheme{
  return {...s,fascia:teal,logo:0xf3e6cf,trim:nickel,lining:pale,end:clay,
    cabinetry:wood,backing:teal,top:pale,lamp:glow,swatch:colors};
}

/** Original drinking vessels: a flattened oval commuter cup, a web-loop
 * carry bottle, and a ribbed flask with an independent recessed lid. */
export function stanveilVessel(a:Atelier,type:number,tone:number){
  const m=enamel[tone%enamel.length];
  if(type===0){
    form(a,root,0,0,0,[[0,.077,.063],[.026,.099,.071],[.075,.116,.077],
      [.201,.114,.076],[.239,.103,.068]],m,16,.71);
    form(a,root,0,0,0,[[.007,.085,.068],[.022,.095,.071]],rubber,16,.71);
    form(a,root,0,0,0,[[.221,.104,.070],[.237,.106,.072],[.249,.098,.066]],nickel,16,.71);
    form(a,root,0,0,0,[[.248,.092,.062],[.265,.076,.054]],teal,16,.73);
    // A short offset sip latch, not a straw or a large molded handled cup.
    a.block(root,.024,.269,-.008,.078,.014,.029,rubber);
    a.block(root,.043,.278,-.018,.032,.010,.030,clay);
  } else if(type===1){
    form(a,root,0,0,0,[[0,.072,.064],[.031,.087,.075],[.081,.085,.076],
      [.247,.089,.074],[.352,.071,.067],[.392,.047,.048],[.419,.047,.047]],m,16,.67);
    form(a,root,0,0,0,[[.374,.055,.053],[.391,.052,.051]],nickel,16,.78);
    form(a,root,0,0,0,[[.414,.050,.049],[.425,.050,.049],[.455,.043,.044]],teal,14,.76);
    for(const k of [-1,1])a.block(root,k*.033,.451,0,.018,.026,.02,rubber);
    // Two close offset straps give the top a separate fabric carry loop.
    arc(a,root,0,.454,0,.041,.058,.007,strap,10,0,Math.PI);
    arc(a,root,0,.454,.008,.041,.057,.006,strap,10,0,Math.PI);
    a.block(root,0,.208,-.075,.113,.048,.011,pale);
  } else {
    form(a,root,0,0,0,[[0,.076,.064],[.029,.084,.067],[.09,.085,.069],
      [.247,.083,.070],[.299,.071,.062],[.321,.058,.056]],m,16,.59);
    const rib=enamel[(tone+2)%enamel.length];
    for(const h of [.087,.107,.126,.146]){
      form(a,root,0,0,0,[[h,.085,.070],[h+.007,.087,.071],[h+.013,.085,.070]],rib,14,.59);
    }
    form(a,root,0,0,0,[[.298,.071,.062],[.316,.071,.062],[.343,.064,.057]],rubber,16,.56);
    form(a,root,0,0,0,[[.326,.052,.043],[.352,.050,.041]],nickel,16,.68);
    a.block(root,0,.354,.011,.047,.008,.057,teal);
  }
}
function travelPack(a:Atelier,tone:number){
  const accent=enamel[tone%enamel.length];
  form(a,root,0,0,0,[[0,.099,.091],[.023,.111,.099],[.291,.108,.094],[.313,.095,.084]],pale,12,.34);
  a.block(root,0,.165,-.096,.175,.194,.012,accent);
  a.block(root,0,.157,-.103,.078,.115,.010,teal);
  a.block(root,0,.218,-.104,.058,.028,.010,nickel);
  a.block(root,0,.069,-.105,.137,.016,.009,clay);
}
function stanveilCabinet(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,top=y+1.104;
  a.block(b,0,y+.103,0,w-.10,.178,d-.088,dark);
  a.block(b,0,y+.529,0,w-.096,.769,.073,teal);
  for(const side of [-1,1]){
    a.block(b,side*(w*.5-.055),y+.615,0,.064,.907,d-.052,wood);
    const inner=rotated(b,0,side*d*.243,w,side>0?Math.PI:0);
    for(let row=0;row<2;row++){
      const h=y+.241+row*.38;
      a.block(inner,0,h-.022,0,w-.153,.044,d*.453,pale);
      a.block(inner,0,h-.018,-d*.222,w-.18,.024,.033,wood);
      for(let k=0;k<6;k++){
        const u=(k-2.5)*(w-.227)/6,color=(number*2+k+row+(side>0?2:0))%colors.length;
        if(row===1&&(k===1||k===4)){
          const type=(k+number)%3;
          // Tall carry bottle can sit on the upper shelf only at reduced height.
          const scale=type===1?.72:.96;
          c.put('STANVEIL shelf vessel '+type+' '+color,p=>stanveilVessel(p,type,color),inner,u,h,-.016,scale,scale,scale,0);
        } else c.put('STANVEIL travel pack '+color,p=>travelPack(p,color),inner,u,h,-.009,1,1,1,(k%3-1)*.086);
      }
    }
    a.block(inner,0,top-.052,-d*.222,w-.165,.017,.039,glow);
    const face=rotated(b,0,side*(d*.5-.027),w,side>0?Math.PI:0);
    a.block(face,0,y+.153,-.004,1.067,.274,.023,number%2===0?teal:dark);
    mill.print.suppliedSign(stanveilUnit,a,face,0,y+.154,-.019,.245);
  }
  a.block(b,0,top-.024,0,w-.028,.048,d-.04,pale);
  for(const side of [-1,1])for(let group=0;group<3;group++){
    const u=(group-1)*w*.28,v=side*.333,plate=.033+group*.025;
    const type=(group+number)%3;
    a.block(b,u,top+plate*.5,v,.707,plate,.481,group===1?teal:wood);
    for(const j of [-1,1]){
      const tone=(group+number+(side>0?2:0)+(j>0?3:0))%colors.length;
      c.put('STANVEIL display vessel '+type+' '+tone,p=>stanveilVessel(p,type,tone),b,
        u+j*.134,top+plate,v,1,1,1,(side>0?Math.PI:0)+j*.205);
    }
  }
}

export function stanveilItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==stanveilUnit||i.kind!=='cabinet')return false;
  stanveilCabinet(c,i);
  return true;
}
