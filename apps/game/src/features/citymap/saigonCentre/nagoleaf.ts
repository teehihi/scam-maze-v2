import { axis, Finish, light, paint, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const nagoleafUnit='B2-09';
const root=axis(0,0);
const ink=paint(0x18302c,Finish.enamel,.53), sage=paint(0xa5ac83,Finish.enamel,.54);
const linen=paint(0xe4d3af,Finish.honedTile,.63), stone=paint(0x817a66,Finish.enamel,.58);
const wood=veneer(0xab7c51), paleWood=veneer(0xccaa77);
const brew=paint(0x678c39,Finish.enamel,.36);
const greens=[ink,sage,stone], glow=light(0xffe9c4,1.12);

export function nagoleafScheme(s:Scheme):Scheme{
  return {...s,fascia:ink,trim:wood,lining:linen,end:wood,cabinetry:wood,top:linen,
    backing:ink,lamp:glow,style:3,logo:0xffedc6};
}

export function nagoleafMark(print:Mill['print'],a:Atelier,b:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(nagoleafUnit,a,b,u,y,z,size,inside))
    print.sign(a,b,u,y,z,Math.min(w,3*size),size,'NAGOLEAF MATCHA BAR',0xffedc6,3,.36,inside);
}

export function nagoleafTray(a:Atelier,variant:number){
  a.block(root,0,.010,0,.546,.020,.368,ink);
  a.block(root,0,.021,0,.516,.007,.338,paleWood);
  for(const k of [-1,1])a.block(root,k*.265,.025,0,.012,.016,.341,wood);
  if(variant===0){
    for(const side of [-1,1]){
      const u=side*.116,z=side*.035,skin=side<0?sage:stone;
      form(a,root,u,.026,z,[[0,.034,.034],[.015,.047,.044],[.049,.065,.062],
        [.073,.069,.066],[.073,.062,.060],[.054,.048,.047]],skin,17,.91);
      a.round(u,.058,z,.053,.004,brew,17,.050);
      for(let i=0;i<8;i++){
        const x=u+Math.cos(i*2.42)*(.009+i*.004),q=z+Math.sin(i*2.42)*.037;
        a.oval(x,.062,q,.004,.0018,.003,i%3===0?linen:sage,8,4);
      }
    }
    // A resting chasen and smooth scoop fit the same tray envelope.
    a.box(.002,.053,-.123,.020,.020,.091,paleWood);
    for(let k=0;k<7;k++)
      a.tube([0,.056,-.104],[Math.cos(k*1.90)*.031,.073,-.058+Math.sin(k*1.90)*.014],.0023,paleWood,6,.0023,false);
  } else if(variant===1){
    for(let j=0;j<4;j++){
      const u=(j-1.5)*.101,z=j%2?.045:-.037,skin=greens[j%greens.length];
      form(a,root,u,.024,z,[[0,.039,.039],[.012,.043,.043],[.107,.043,.043],[.113,.041,.041]],skin,16,.82);
      a.round(u,.142,z,.044,.012,j%2?ink:sage,16);
      a.block(root,u,.085,z-.043,.049,.046,.005,linen);
      for(let k=0;k<3;k++)a.block(root,u,.073+k*.009,z-.047,.031-k*.004,.002,.002,ink);
    }
  } else {
    for(let j=0;j<3;j++){
      const u=(j-1)*.139,z=j%2?.032:-.041,skin=greens[j];
      form(a,root,u,.024,z,[[0,.033,.029],[.012,.042,.035],[.113,.047,.043],
        [.145,.048,.045]],linen,16,.72);
      form(a,root,u,.076,z,[[0,.043,.039],[.044,.047,.043]],skin,16,.72);
      a.round(u,.175,z,.048,.009,ink,16,.045);
      a.block(root,u,.179,z-.019,.030,.006,.016,sage);
    }
  }
}

export function nagoleafScreen(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,wood);
  for(const k of [-1,1]){
    const z=k*(d*.5-.01);
    a.block(b,0,y+1.13,z,w-.12,1.87,.014,ink);
    a.block(b,0,y+1.745,z+k*.012,w-.19,.403,.015,ink);
    nagoleafMark(mill.print,a,b,0,y+1.745,z+k*.023,w-.21,.377,k>0);
    mill.print.sign(a,b,0,y+1.40,z+k*.019,w-.20,.133,'MATCHA TƯƠI  ·  TRÀ RANG',0xffedc6,3,.36,k>0);
    a.block(b,0,y+1.11,z+k*.014,w-.17,.016,.03,glow);
    for(let j=0;j<5;j++){
      const u=(j-2)*(w-.20)*.18;
      a.block(b,u,y+.84,z+k*.016,(w-.20)*.152,.284,.021,greens[j%3]);
      a.block(b,u,y+.84,z+k*.030,(w-.20)*.094,.148,.006,linen);
      a.block(b,u,y+.814,z+k*.034,(w-.20)*.051,.014,.005,ink);
    }
  }
}
