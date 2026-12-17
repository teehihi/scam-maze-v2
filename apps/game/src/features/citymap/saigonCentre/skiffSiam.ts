import { Atelier, axis, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form, leaf } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const skiffUnit='B2-37';
const root=axis(0,0);
const plum=paint(0x442239,Finish.enamel,.61);
const timber=veneer(0x875336),side=veneer(0x9a6747);
const clay=paint(0xa86945,Finish.stone,.67);
const ochre=steel(0xc99361,.52);
const lamp=light(0xffd598,1.49);
const paper=paint(0xdeb174,Finish.textile,.61,.04,.76);
const ash=paint(0xd3aa7f,Finish.stone,.73);
const cream=paint(0xede2d0,Finish.ceramic,.36);
const wine=paint(0x642a37,Finish.ceramic,.41);
const green=paint(0x264d44,Finish.ceramic,.36);
const stem=paint(0xcead7c,Finish.enamel,.59);
const darkBroths=[paint(0x532b22,Finish.ceramic,.44),paint(0x8c3b21,Finish.ceramic,.40),paint(0x593127,Finish.ceramic,.47)];

export const skiffSeatWood=timber;
export const skiffSeatFabric=paint(0x762d3b,Finish.textile,.77);
export const skiffBackPlank=paint(0x74442c,Finish.slats,.72);
export const skiffBackTile=paint(0xa97b58,Finish.ceramic,.54);

export function skiffScheme(st:Scheme):Scheme{
  return {...st,fascia:plum,trim:ochre,cabinetry:timber,top:side,backing:skiffBackPlank,
    lining:paint(0xdbc0a3,Finish.stone,.68),end:clay,floor:paint(0xbca184,Finish.granite,.66),lamp,
    ceiling:ash,fabric:skiffSeatFabric,logo:0xffe2bd,style:3};
}

function noodles(a:Atelier,x:number,z:number,n:number) {
  const bowl=n%2?wine:green,r=.089+(n%3)*.007;
  a.round(x,.014,z,r*.51,.019,bowl,14);
  // The open inner ceramic wall meets the dark, lower broth surface.
  form(a,root,x,0,z,[[.018,r*.48,r*.48],[.036,r*.61,r*.61],[.075,r*.97,r*.97],
    [.079,r,r],[.082,r*.915,r*.915],[.071,r*.85,r*.85],[.044,r*.61,r*.61]],bowl,16,1,false);
  a.round(x,.071,z,r*.854,.002,darkBroths[n%3],16);
  for(let j=0;j<4;j++){
    const at=(k:number)=>[x+(k-1.5)*.029+.009*Math.sin(k*.8+j),.076+.002*(j%2),z-.041+j*.023] as [number,number,number];
    for(let k=0;k<3;k++)a.tube(at(k),at(k+1),.0038,cream,6);
  }
  for(let j=0;j<3;j++){
    a.oval(x+.033-j*.019,.087,z+.026+j*.004,.016,.012,.011,j===1?0xb18459:0x9b5738,7,4);
    leaf(a,root,x-.025+j*.016,.074,z-.021,.033,.009,.006,.016,j*1.31,0x64894a);
  }
  a.oval(x-.031,.081,z+.027,.012,.006,.018,0xd44e31,7,4,.25);
}

function skewerTray(a:Atelier,x:number,z:number,n:number) {
  form(a,root,x,0,z,[[0,.101,.042],[.016,.126,.074],[.027,.122,.069]],cream,12,.44);
  for(let j=0;j<2;j++){
    const v=z+(j-.5)*.058;
    a.tube([x-.10,.037,v],[x+.108,.040,v+.019],.004,stem,6,.003);
    for(let k=0;k<4;k++){
      const u=x-.064+k*.043;
      a.oval(u,.053,v+.004*k,.020,.020,.021,n%2?0xa25937:0x965238,8,5,.27);
      a.box(u,.069,v+.004*k,.015,.004,.009,0x633923);
    }
  }
}
export function skiffTableSet(a:Atelier,n:number) {
  // Small vessels encourage multiple tastes; none can spill past the old
  // tabletop. Place tools and the grilled side in the clear centre.
  a.box(0,.005,0,1.057,.01,.62,paint(0x805139,Finish.textile,.83));
  for(let j=0;j<4;j++){
    const x=(j<2?-1:1)*(.319+(j%2)*.026),z=(j%2?1:-1)*.148;
    noodles(a,x,z,n+j);
    const side=x>0?1:-1;
    for(const k of [-1,1])a.tube([x+side*.127+k*.010,.017,z-.099],[x+side*.128+k*.010,.014,z+.097],.0045,stem,6);
  }
  skewerTray(a,0,-.047,n);
  a.round(0,.029,.169,.057,.039,green,12,.048);
  a.round(0,.052,.169,.043,.008,darkBroths[n%3],12);
  for(const k of [-1,1])leaf(a,root,k*.012,.057,.175,.034,.008,.008,.015,k*.56,0x81a350);
}

export function skiffLantern(a:Atelier,b:Bay,y:number) {
  form(a,b,0,y,0,[[0,.113,.113],[.027,.174,.174],[.149,.182,.182],[.221,.103,.103]],paper,14);
  a.round(...locate(b,0,y+.218,0),.104,.035,ochre,14,.059);
  a.round(...locate(b,0,y+.015,0),.131,.019,ochre,14);
  a.round(...locate(b,0,y-.006,0),.123,.023,lamp,14);
  for(let j=0;j<10;j++){
    const t=j*Math.PI/5,x=Math.cos(t),z=Math.sin(t);
    a.tube(locate(b,x*.169,y+.033,z*.169),locate(b,x*.178,y+.136,z*.178),.005,ochre,6);
    a.tube(locate(b,x*.178,y+.136,z*.178),locate(b,x*.109,y+.21,z*.109),.005,ochre,6);
  }
}
export function skiffBackbar(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const v=-d*.47,h=y+2.774;
  a.block(b,0,h,v,w-.091,.924,.131,st.fascia);
  const title=['MÌ THUYỀN','TOM YUM','XIÊN NƯỚNG'][n%3];
  const logoH=Math.min(.425,w*.198);
  mill.print.suppliedSign(skiffUnit,a,b,0,h+.137,v-.069,logoH);
  mill.print.sign(a,b,0,h-.197,v-.073,Math.min(2,w*.52),.161,title,0xf4debc,3,.33);
  for(const k of [-1,1]){
    const u=k*w*.327;
    a.face(b,u,h,v-.075,w*.169,.662,clay);
    for(let j=0;j<3;j++){
      const x=u+(j-1)*w*.045,h0=h+.025*(-1)**j;
      a.beam(locate(b,x-w*.021,h0-.126,v-.078),locate(b,x,h0+.118,v-.078),.023,.012,ochre);
      a.beam(locate(b,x,h0+.118,v-.078),locate(b,x+w*.021,h0-.126,v-.078),.023,.012,ochre);
    }
    a.block(b,k*w*.411,h,v-.059,.028,.768,.019,lamp);
  }
}
export function skiffHost(c:Joinery,i:Item) {
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width,v=-(d-.025)/2,h=Math.min(.218,(w-.105)/3);
  a.block(b,0,y+.511,v+.005,h*3+.058,h+.029,.024,st.fascia);
  mill.print.suppliedSign(skiffUnit,a,b,0,y+.511,v-.009,h);
  const u=-w*.338,width=Math.min(.224,w*.223);
  a.block(b,u,y+1.075,-.148,width,.118,.026,st.fascia);
  mill.print.suppliedSign(skiffUnit,a,b,u,y+1.075,-.164,(width-.016)/3);
}
