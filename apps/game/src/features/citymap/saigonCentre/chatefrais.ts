import { Atelier, Finish, axis, glass, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const chatefraisUnit='B2-32';
const plum=paint(0x65303e,Finish.enamel,.39);
const burgundy=paint(0x842539,Finish.enamel,.45);
const maple=veneer(0xb47d52);
const marble=paint(0xf4e6d0,Finish.marble,.51);
const creamTile=paint(0xf0dac4,Finish.ceramic,.38);
const pearl=paint(0xf6ede0,Finish.ceramic,.40);
const rose=paint(0xd3979c,Finish.carton,.64);
const carton=paint(0xe8d5b9,Finish.carton,.73);
const brass=steel(0xc19b71,.45);
const lining=paint(0x614037,Finish.enamel,.72);
const bronze=steel(0x807264,.50);
const aqua=glass(0xd8e9ec,.19);
const lightBar=light(0xffe5d2,1.25);
const sponge=paint(0xe4b46c,Finish.fleck,.72);
const icing=paint(0xf9eddc,Finish.ceramic,.54);
const jam=paint(0x9f2349,Finish.enamel,.50);
const berry=paint(0xc63a4e,Finish.enamel,.57);
const seedDot=paint(0xf3c28d,Finish.enamel,.62);
const blueberry=paint(0x3d456c,Finish.enamel,.52);
const ganache=paint(0x805140,Finish.ceramic,.44);
const zest=paint(0x4d8148,Finish.enamel,.59);
const root=axis(0,0);

export function chatefraisScheme(st:Scheme):Scheme{
  return {
    ...st,fascia:plum,cabinetry:maple,top:marble,trim:brass,backing:burgundy,
    lining:creamTile,end:creamTile,lamp:lightBar,glazing:aqua,
    fabric:paint(0x874c5b,Finish.textile,.72),floor:paint(0xbf9f83,Finish.honedTile,.68),
    ceiling:paint(0xe7d3ba,Finish.stone,.74),logo:0xffeed9,style:1,
  };
}

function berryFloret(a:Atelier,x:number,y:number,z:number,cherry=false){
  if(cherry){
    a.oval(x,y+.017,z,.018,.017,.017,berry,9,5);
    a.beam([x,y+.029,z],[x+.010,y+.058,z-.012],.004,.003,zest);
    return;
  }
  form(a,root,x,y,z,[[0,.004,.005],[.012,.016,.014],[.026,.023,.019],[.035,.020,.016]],
    berry,10,.89);
  for(const k of [-1,1]) {
    a.oval(x+k*.012,y+.022,z-.015,.002,.003,.002,seedDot,7,3);
    a.oval(x+k*.011,y+.033,z-.014,.002,.002,.002,seedDot,7,3);
  }
  a.oval(x,y+.037,z,.014,.003,.010,zest,7,4);
}

function layerSlice(a:Atelier,x:number,y:number,z:number,variation:number){
  const tone=variation%2,side=z+.043,tip=z-.103,w=.105;
  const corners=[[x-w*.5,side],[x+w*.5,side],[x+.014,tip]] as [number,number][];
  for(let j=0;j<5;j++){
    const m=[sponge,icing,jam,sponge,icing][j],lo=y+j*.019;
    a.plane(corners,lo+.020,m);
    for(let k=0;k<3;k++){
      const p=corners[k],q=corners[(k+1)%3];
      a.quad([p[0],lo,p[1]],[q[0],lo,q[1]],[q[0],lo+.020,q[1]],[p[0],lo+.020,p[1]],m);
    }
  }
  if(tone===0)berryFloret(a,x-.007,y+.097,z-.007,false);
  else {
    for(const k of [-1,1])a.oval(x+k*.020,y+.109,z-.007,.013,.011,.012,blueberry,9,5);
    a.oval(x-.009,y+.115,z+.013,.018,.004,.011,icing,8,4);
  }
}

function shortcake(a:Atelier,x:number,y:number,z:number,style:number,s=1){
  const radius=.110*s;
  const crumb=style===2?ganache:sponge;
  const glaze=style===1?icing:style===2?ganache:icing;
  for(let j=0;j<2;j++){
    a.round(x,y+s*(.018+j*.043),z,radius,.036*s,crumb,18,radius);
    a.round(x,y+s*(.040+j*.043),z,radius*.996,.014*s,j?glaze:jam,18,radius*.995);
  }
  a.round(x,y+.095*s,z,radius*.991,.022*s,glaze,18,radius*.977);
  const n=style===2?5:7;
  for(let j=0;j<n;j++){
    const t=j*Math.PI*2/n;
    const u=x+Math.cos(t)*radius*.73,v=z+Math.sin(t)*radius*.73;
    a.oval(u,y+.112*s,v,.021*s,.019*s,.021*s,icing,8,4);
    if(style===2) a.oval(u,y+.130*s,v,.015*s,.011*s,.013*s,blueberry,8,5);
    else berryFloret(a,u,y+.125*s,v,style===1);
  }
  a.oval(x,y+.115*s,z,.04*s,.012*s,.022*s,jam,9,5);
}

function sweetsBox(a:Atelier,x:number,y:number,z:number,kind:number){
  const l=kind%2?carton:rose;
  a.block(root,x,y+.053,z,.258,.106,.203,l);
  a.block(root,x,y+.113,z,.27,.026,.218,l);
  a.block(root,x,y+.127,z,.046,.007,.216,plum);
  a.block(root,x,y+.058,z-.11,.045,.102,.009,plum);
  a.block(root,x+.058,y+.054,z-.11,.075,.031,.006,pearl);
  a.block(root,x+.058,y+.054,z-.114,.03,.005,.003,brass);
  a.oval(x-.020,y+.134,z,.033,.014,.013,plum,8,4);
  a.oval(x+.022,y+.134,z,.035,.014,.013,plum,8,4);
}

export function chatefraisTray(a:Atelier,style:number){
  a.block(root,0,.012,0,.68,.024,.418,pearl);
  if(style<2){
    for(let k=-1;k<=1;k++)layerSlice(a,k*.185,.024,.026,k+style+1);
  }else if(style<5){
    shortcake(a,-.132,.024,.005,style-2,1.08);
    shortcake(a,.162,.024,-.014,style-2,.78);
  }else{
    sweetsBox(a,-.163,.024,.029,style);
    sweetsBox(a,.163,.024,-.008,style+1);
  }
}

export function chatefraisService(a:Atelier,variant:number){
  a.round(-.173,.013,.039,.117,.026,pearl,17,.105);
  layerSlice(a,-.173,.026,.067,variant);
  a.round(.138,.014,-.028,.084,.028,rose,16,.081);
  form(a,root,.138,.029,-.028,[[0,.036,.036],[.014,.041,.039],[.063,.048,.047],[.076,.047,.046],
    [.072,.044,.042],[.025,.035,.035]],pearl,14,1,false);
  a.round(.138,.088,-.028,.042,.008,ganache,12,.043);
  a.tube([.176,.088,-.028],[.198,.074,-.028],.009,pearl,7);
  a.tube([.198,.074,-.028],[.178,.048,-.028],.008,pearl,7);
}

export function chatefraisBackbar(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+.942;
  a.block(b,0,y+.469,0,w-.035,.893,d-.068,st.cabinetry);
  a.block(b,0,top-.026,0,w-.019,.052,d-.021,st.top);
  a.block(b,0,y+.081,0,w-.052,.144,d-.041,lining);
  a.block(b,0,y+1.916,d*.5-.044,w-.022,1.948,.081,creamTile);
  a.block(b,0,y+2.809,0,w-.017,.263,d-.058,st.fascia);
  a.block(b,0,y+2.661,-d*.324,w-.082,.028,.043,st.lamp);
  for(let j=0;j<Math.round(w/.357);j++){
    const u=(j-(Math.round(w/.357)-1)*.5)*.357;
    a.block(b,u,y+.479,-d*.441,.024,.689,.020,brass);
  }
  const u0=-w*.242;
  if(n===0){
    // The existing pastry prep bay still has a compact oven; the image and
    // gift ranges no longer read as the generic hot-food background.
    a.block(b,u0,top+.420,.115,w*.365,.84,.51,lining);
    for(const k of [-1,1]){
      const h=top+.438+k*.190;
      a.block(b,u0,h,-.151,w*.326,.291,.039,bronze);
      a.block(b,u0-.058,h,-.175,w*.264,.229,.015,plum);
      a.block(b,u0-.050,h+.081,-.187,w*.214,.028,.021,brass);
      a.block(b,u0+w*.138,h+.045,-.182,.059,.054,.018,burgundy);
    }
  }else{
    a.block(b,u0,top+.038,.066,w*.373,.076,.553,plum);
    c.put('CHÂTEFRAIS gift sleeve prep',kit=>chatefraisTray(kit,5),b,u0,top+.076,.058,1.03,.93,1);
  }
  const ux=w*.227;
  const span=w*.445;
  for(let j=0;j<3;j++){
    const h=y+1.137+j*.401;
    a.block(b,ux,h,.111,span,.050,.501,st.cabinetry);
    a.block(b,ux,h-.021,-.129,span-.040,.020,.021,st.trim);
    for(const k of [-1,1]){
      c.put('CHÂTEFRAIS layered backbar '+n+' '+j,kit=>chatefraisTray(kit,n===0?j+2:5+j%2),
        b,ux+k*span*.236,h+.025,.096,.75,.82,.82,k*.05);
    }
  }
  a.block(b,u0,y+2.293,.192,w*.377,.681,.047,plum);
  mill.print.suppliedSign(chatefraisUnit,a,b,u0,y+2.414,.165,Math.min(.43,(w*.377-.086)/3));
  mill.print.sign(a,b,u0,y+2.141,.164,w*.337,.112,n===0?'BÁNH KEM TƯƠI':'HỘP QUÀ',0xffe5d3,1,.60);
  for(let j=0;j<3;j++)a.block(b,u0+(j-1)*w*.073,y+2.043,.162,w*.051,.012,.007,brass);
}
