import { type Atelier, type V3, axis, Finish, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const trufavoUnit='B2-31';
const root=axis(0,0);
const ink=paint(0x332b27,Finish.enamel,.47);
const cream=paint(0xefdebe,Finish.honedTile,.55);
const plate=paint(0xf2dfc4,Finish.ceramic,.41);
const porcelain=paint(0xf7e9d2,Finish.ceramic,.37);
const olive=paint(0x535640,Finish.enamel,.49);
const pasta=paint(0xf2c987,Finish.ceramic,.47);
const sauce=paint(0xdcc197,Finish.ceramic,.57);
const salt=paint(0xffebc7,Finish.stone,.6);
const truffle=paint(0x463226,Finish.stone,.72);
const mushroom=paint(0x916943,Finish.stone,.65);
const herb=paint(0x57643f,Finish.fabric,.62);
const napkin=paint(0xbda48a,Finish.fabric,.77);
const metal=steel(0xb4a590,.49);
const iron=steel(0x343431,.53);
const copper=steel(0xb37951,.38);
const warm=light(0xffe1a5,1.81);
const water=glass(0xcde1d5,.09);
const amber=glass(0xbc963b,.32);
export const trufavoSeatWood=veneer(0x63412e);
export const trufavoSeatFabric=paint(0x642f35,Finish.fabric,.76);
export const trufavoBackTile=paint(0x77745c,Finish.ceramic,.49);
export const trufavoBackPlank=veneer(0x4e382b);

export function trufavoScheme(s:Scheme):Scheme{
  return {...s,fascia:ink,trim:copper,logo:0xf6e2bf,lining:cream,end:olive,ceiling:ink,
    floor:paint(0x81786a,Finish.honedTile,.65),top:trufavoSeatWood,cabinetry:trufavoBackPlank,
    backing:trufavoBackTile,lamp:warm,fabric:trufavoSeatFabric,swatch:[0x642f35,0x4e382b,0xeeceb0,0x77745c,0xb37951]};
}

function noodles(a:Atelier,x:number,z:number,order:number){
  // Low wide pasta plates, unlike the deep Thai broth bowls next door.
  a.round(x,.016,z,.143,.031,plate,20,.146);
  a.round(x,.036,z,.144,.012,porcelain,20,.149);
  a.round(x,.046,z,.102,.014,sauce,18,.112);
  if(order===0) {
    for(let j=0;j<12;j++) {
      const r=.022+(j%5)*.016,t=j*2.393;
      const cx=x+r*Math.cos(t),cz=z+r*Math.sin(t);
      const length=.026+.007*(j%2);
      a.tube([cx-.50*length*Math.cos(t),.061+j%2*.008,cz-.50*length*Math.sin(t)],
             [cx+.50*length*Math.cos(t),.062+j%2*.008,cz+.50*length*Math.sin(t)],
             .009,pasta,8,.009,false);
    }
  } else {
    for(let j=0;j<7;j++) {
      const base=.022+j*.009;
      function p(t:number,side:number):V3{
        const r=base+side*.0041+.007*Math.sin(t*2.3+j);
        return [x+r*Math.cos(t),.073+.007*Math.sin(t*1.7+j)+.002*j,z+r*Math.sin(t)];
      }
      for(let v=0;v<9;v++) {
        const t=(v+j*.31)*.544;
        a.quad(p(t,-1),p(t+.544,-1),p(t+.544,1),p(t,1),pasta);
      }
    }
  }
  for(let j=0;j<8;j++) {
    const t=j*2.033+order,r=.019+.009*(j%5);
    const px=x+Math.cos(t)*r,pz=z+Math.sin(t)*r;
    a.oval(px,.094+.003*(j%2),pz,.011+.002*(j%3),.004,.008,j%4===2?mushroom:truffle,7,4,t);
    if(j<4) a.oval(px+.017,.091,pz+.006,.009,.0023,.004,j%2?salt:herb,7,4);
  }
}

export function trufavoTableSet(a:Atelier,look:number) {
  for(const k of [-1,1]) {
    const x=k*(.288 + look%2*.021), z=k*.109;
    noodles(a,x,z,(look+(k>0?1:0))%2);
    a.box(x+k*.203,.013,z,.085,.024,.136,napkin,k*.21);
    for(const q of [-1,1]) {
      const u=x+k*.184+q*.018;
      a.box(u,.027,z-.015,.008,.006,.091,metal,.085*k);
      if(q<0) {
        a.box(u,.028,z+.043,.022,.006,.027,metal,.085*k);
        for(let j=0;j<3;j++) a.box(u+(j-1)*.006,.029,z+.062,.0038,.004,.014,metal,.085*k);
      } else {
        a.box(u,.028,z+.054,.013,.006,.047,metal,.085*k);
      }
    }
    a.round(x,.013,z-k*.229,.036,.022,porcelain,14);
    a.round(x,.055,z-k*.229,.031,.085,water,14,.034);
    a.round(x,.043,z-k*.229,.028,.050,water,14,.033);
  }
  // Sharing focaccia plate stays at the original table centre.
  a.round(0,.014,0,.089,.022,porcelain,17,.094);
  for(let j=0;j<4;j++) {
    const x=(j-1.5)*.034;
    a.box(x,.032,.012*(j%2),.044,.026,.078,paint(0xd6a56b,Finish.enamel,.59),(j-1.5)*.18);
    a.box(x,.045,.012*(j%2),.034,.004,.061,pasta,(j-1.5)*.18);
  }
}

function oil(a:Atelier,x:number,y:number,z:number,tone:number) {
  a.round(x,y+.055,z,.041,.109,amber,11);
  a.round(x,y+.124,z,.026,.04,amber,11,.017);
  a.round(x,y+.153,z,.019,.028,copper,10);
  a.box(x,y+.048,z-.042,.052,.039,.005,tone%2?plate:napkin);
  a.box(x,y+.048,z-.046,.033,.006,.003,ink);
}

export function trufavoMise(a:Atelier,variation:number) {
  a.box(-.17,.017,-.099,.501,.033,.423,trufavoSeatWood);
  a.round(-.17,.049,-.089,.12,.033,plate,14,.135);
  for(let j=0;j<7;j++) {
    const t=j*2.4;
    a.oval(-.17+.066*Math.cos(t),.067,-.089+.063*Math.sin(t),.022,.017,.013,j%3?mushroom:truffle,7,5,t);
  }
  for(const k of [-1,1]) oil(a,.23+k*.073,0,-.016,variation+k);
  if(variation%2===0){
    a.round(.182,.03,.174,.106,.055,porcelain,13,.121);
    a.round(.182,.062,.174,.102,.017,pasta,13,.113);
  }
}

export function trufavoHob(a:Atelier,variant:number) {
  a.box(0,.024,0,.675,.048,.632,iron);
  for(const side of [-1,1]) {
    const x=side*.163, z=side*.068;
    a.round(x,.057,z,.106,.024,iron,12);
    form(a,root,x,.069,z,[[0,.102,.102],[.019,.127,.127],[.046,.137,.137],[.051,.144,.144]],iron,16,.65);
    a.round(x,.122,z,.122,.014,variant%2?mushroom:sauce,16);
    a.tube([x,.101,z+.119],[x+.04,.135,z+.276],.017,copper,8);
    a.tube([x+.039,.135,z+.257],[x+.059,.155,z+.317],.019,ink,8);
    for(let j=0;j<6;j++)
      a.oval(x+(j%3-1)*.055,.134,z+(Math.floor(j/3)-.5)*.083,.024,.011,.017,j%2?mushroom:pasta,8,5,j);
  }
}

export function trufavoPendant(a:Atelier,b:Bay,h:number){
  form(a,b,0,h,0,[[0,.204,.204],[.036,.218,.218],[.069,.212,.212],[.195,.106,.106],[.246,.077,.077]],copper,18,.44);
  const [x,,z]=locate(b,0,h,0);
  a.round(x,h+.004,z,.184,.027,warm,17,.171);
  a.round(x,h+.063,z,.221,.008,ink,18);
}

export function trufavoBackbar(c:Joinery,i:Item) {
  const {a,y,mill,st}=c,{b,depth:d,number}=i,w=b.width;
  const v=-d*.47-.049;
  a.block(b,0,y+2.764,v+.018,w-.11,.818,.102,ink);
  // Matte menu artwork built for this fitted bar, not the generic campaign imagery.
  mill.print.suppliedSign(trufavoUnit,a,b,0,y+2.854,v-.035,.351);
  const words=number%2?['RIGATONI','TARTUFO','FORNO']:['TAGLIATELLE','CREMA','PASTA AL TARTUFO'];
  for(let j=0;j<3;j++)
    mill.print.sign(a,b,(j-1)*(w-.419)/3,y+2.556,v-.037,(w-.379)/3,.143,words[j],0xf7e3c4,3,.67);
  for(const k of [-1,1]) {
    a.block(b,k*(w*.5-.109),y+2.771,v-.037,.013,.748,.013,copper);
    a.block(b,0,y+2.764+k*.378,v-.037,w-.213,.013,.012,copper);
  }
  // Quiet tile band behind the existing sink and range, under the shell.
  const n=Math.max(2,Math.ceil(w/.174));
  for(let j=1;j<n;j++)
    a.block(b,(j/n-.5)*(w-.067),y+1.197,d/2-.071,.004,.473,.006,ink);
  a.block(b,0,y+1.053,d/2-.072,w-.096,.006,.005,ink);
  a.block(b,0,y+1.423,d/2-.072,w-.096,.006,.005,st.trim);
}

export function trufavoHost(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i;
  const v=-d/2+.005;
  a.block(b,0,y+.492,v,.835,.317,.028,ink);
  mill.print.suppliedSign(trufavoUnit,a,b,0,y+.494,v-.019,.252);
  a.block(b,-.338,y+1.036,-.132,.281,.049,.185,olive);
  a.block(b,-.338,y+1.065,-.132,.245,.009,.166,cream);
  a.block(b,-.338,y+1.072,-.132,.188,.007,.010,copper);
}
