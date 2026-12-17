import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const crestvaneUnit='L1-33';
const cream=paint(0xe1dac8,Finish.honedTile,.55);
const chalk=paint(0xeee9dc,Finish.enamel,.56);
const navy=paint(0x20374c,Finish.enamel,.39,.18);
const dusk=paint(0x2e475b,Finish.enamel,.49);
const blueSteel=steel(0x788e98,.47);
const champagne=steel(0xb9a17d,.42);
const marine=paint(0x6a939a,Finish.marble,.56);
const blueIllum=light(0xd7e9e2,.75);
const driftwood=veneer(0xc3ab87);
const linen=paint(0xd5d5c6,Finish.fabric,.74);
const hue=[0xd2a362,0x90c4c6,0x9cb6c3,0xc39a8c];
const stamp=[0x9e6c31,0x337680,0x465d80,0x955b52];
const base=axis(0,0);

export function crestvaneScheme(s:Scheme):Scheme{
  return {...s,fascia:navy,trim:champagne,lining:chalk,cabinetry:cream,
    backing:dusk,end:driftwood,top:chalk,floor:cream,glazing:glass(0x8eafb7,.27),
    lamp:blueIllum,fabric:linen,ceiling:chalk,logo:0xdfd8c8,style:1,
    swatch:[0xe4dbc8,0x16405a,0x527981,0xa48458,0x9ab6b6]};
}

/** Seven facet cuts on a sea-polished tall glass prism, with a fan-shaped
 * stopper and etched sail lines. Shape and insignia are fictional. */
function bottle(a:Atelier,tone:number,edition:boolean){
  const s=edition?1.29:1, primary=glass(hue[tone]!,.285);
  const h=(tone%2===0?.219:.185)*s, r=(tone%2===0?.069:.057)*s;
  const edge=r*.711, shoulder=h*.81;
  form(a,base,0,0,0,[[0,r*.83,edge*.83],[.018*s,r,edge],[shoulder,r*.94,edge*.98],
    [shoulder+.018*s,r*.79,edge*.78],[h,r*.51,edge*.52]],primary,14,.51);
  form(a,base,0,.026*s,0,[[0,r*.761,edge*.78],[h*.58,r*.70,edge*.72],[h*.598,r*.69,edge*.72]],
    paint(hue[tone]!,Finish.enamel,.61,.058),14,.67);
  a.block(base,0,h*.401,-edge*.980,r*.92,h*.322,.004*s,dusk);
  for(const k of [-1,1]){
    a.beam(locate(base,k*r*.34,h*.341,-edge-.004),locate(base,0,h*.479,-edge-.004),
      .0045*s,.003*s,champagne);
    a.block(base,k*r*.641,h*.429,-edge*.865,.005*s,h*.552,.004*s,blueSteel);
  }
  a.block(base,0,h*.338,-edge-.005,r*.43,.005*s,.003*s,champagne);
  const crown=tone%2===0?champagne:blueSteel;
  a.round(0,h+.009*s,0,r*.407,.018*s,crown,12);
  form(a,base,0,h+.018*s,0,[[0,r*.362,edge*.33],[.014*s,r*.529,edge*.378],
    [.030*s,r*.656,edge*.43],[.037*s,r*.59,edge*.37]],crown,14,.45);
  for(const k of [-1,1])a.block(base,k*r*.19,h+.041*s,0,r*.301,.009*s,edge*.53,navy);
}

export function crestvaneCounter(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,number:n,depth:d}=i,w=b.width;
  const top=y+.963, half=d*.5;
  a.block(b,0,y+.071,0,w-.115,.142,d-.090,navy);
  a.block(b,0,y+.505,0,w-.063,.726,d-.067,st.cabinetry);
  a.block(b,0,y+.916,0,w-.028,.093,d-.026,marine);
  a.block(b,0,top-.016,0,w,.032,d,st.top);
  for(const k of [-1,1]){
    // Frosted vertical panels, not an outer projection or extra obstacle.
    const v=k*(half-.030);
    for(const x of [-1,1]) {
      a.block(b,x*w*.285,y+.497,v,w*.283,.553,.022,st.cabinetry);
      for(let q=0;q<5;q++)a.face(b,x*w*.285+(q-2)*w*.043,y+.492,v+k*.014,.013,.412,marine);
    }
    a.block(b,0,y+.455,v,w*.395,.353,.023,st.fascia);
    mill.print.suppliedSign(crestvaneUnit,a,b,0,y+.455,v+k*.017,.295,k>0);
    a.block(b,0,y+.787,v+k*.009,w-.172,.023,.018,st.trim);
  }
  const pitch=(w-.143)/4;
  for(let j=0;j<4;j++){
    const u=(j-1.5)*pitch, tone=(n+j*3)%4, k=(n+j)%2===0?1:-1;
    const trayWidth=pitch-.101;
    // Separate trial samples from the luminous presentation flacon on its dais.
    a.block(b,u,top+.023,-k*.237,trayWidth,.046,.527,navy);
    a.block(b,u,top+.050,-k*.237,trayWidth-.049,.008,.477,linen);
    const toneMark=paint(stamp[tone]!,Finish.enamel,.55);
    a.face(b,u,top+.086,-k*.483,trayWidth-.143,.022,toneMark);
    for(const sign of [-1,0,1]){
      const x=u+sign*pitch*.193,t=(tone+sign+4)%4;
      c.put('CRESTVANE trial '+t,kit=>bottle(kit,t,false),b,x,top+.054,-k*.197,.86,1,.91,k*sign*.105);
      a.beam(locate(b,x-.017,top+.056,-k*.338),locate(b,x+.017,top+.056,-k*.415),.009,.004,chalk);
    }
    const rise=j%2===0?.162:.214, v=k*.262;
    a.block(b,u,top+rise*.5,v,trayWidth-.073,rise,.331,marine);
    a.block(b,u,top+rise+.018,v,trayWidth-.113,.036,.309,st.top);
    a.face(b,u,top+rise-.037,v+k*.166,trayWidth-.116,.016,st.lamp);
    c.put('CRESTVANE reserve '+tone,kit=>bottle(kit,tone,true),b,u-pitch*.122,top+rise+.036,v,1,1,1,.075*k);
    if(j===1||j===3){
      a.block(b,u+pitch*.202,top+rise+.155,v,.182,.237,.164,toneMark);
      a.face(b,u+pitch*.202,top+rise+.175,v+k*.083,.125,.054,st.top);
      a.face(b,u+pitch*.202,top+rise+.209,v+k*.086,.107,.007,st.trim);
    }
  }
}
