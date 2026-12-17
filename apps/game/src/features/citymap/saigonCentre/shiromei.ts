import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const shiromeiUnit='L1-45';
const ivory=paint(0xf4ebdc,Finish.enamel,.48);
const alabaster=paint(0xe1d9cf,Finish.honedTile,.61);
const ash=veneer(0xc5a680);
const vermilion=paint(0xa92e26,Finish.enamel,.4,.10), laquer=paint(0x832a28,Finish.enamel,.47);
const ink=paint(0x322d2c,Finish.enamel,.42);
const nickel=steel(0xb2aca4,.45), warm=light(0xffe7d5,.81);
const cotton=paint(0xf4e9d9,Finish.carton,.68);
const tones=[0x832631,0xad4a4c,0x98694f,0xc88885,0x8a4e58,0xba6b52];
const foundations=[0xac775d,0xd3a286,0xc38c69,0xefb596];
const root=axis(0,0);

export function shiromeiScheme(s:Scheme):Scheme{
  return {...s,fascia:ivory,trim:vermilion,lining:alabaster,end:ash,floor:alabaster,cabinetry:ivory,
    top:ivory,backing:ash,lamp:warm,glazing:glass(0xbfc4c6,.24),fabric:cotton,ceiling:ivory,logo:0x8d352f,
    swatch:[0xb03c36,0xf3e7d2,0xbe876f,0xa56063,0xe4b693],style:1};
}
function lipstick(a:Atelier,tone:number){
  const tint=paint(tones[tone]!,Finish.enamel,.48,.09);
  form(a,root,0,0,0,[[0,.023,.022],[.008,.024,.023],[.094,.024,.023],[.103,.021,.019]],ink,12,.51);
  a.round(0,.107,0,.017,.017,nickel,14);
  form(a,root,0,.115,0,[[0,.014,.012],[.025,.013,.011],[.041,.006,.009,.008]],tint,12,.67);
  a.box(.038,.024,.016,.027,.048,.031,vermilion);
  a.box(.038,.046,.004,.023,.006,.028,nickel);
}
function colourPan(a:Atelier,tone:number){
  const tint=paint(tones[tone]!,Finish.enamel,.65);
  a.box(0,.011,0,.089,.022,.081,ink);
  a.box(0,.025,0,.075,.009,.067,ivory);
  a.round(0,.030,0,.026,.008,tint,19);
  a.box(0,.06,.045,.085,.065,.017,vermilion);
  a.face(root,0,.06,.036,.072,.049,paint(0xc9c7be,Finish.mirror,.24,.55));
}
function column(a:Atelier,tone:number){
  const fill=paint(foundations[tone]!,Finish.enamel,.58);
  form(a,root,0,0,0,[[0,.020,.022],[.018,.032,.033],[.123,.032,.033],[.146,.025,.027]],glass(0xe2c3b4,.25),14,.68);
  a.round(0,.0755,0,.025,.109,fill,16);
  a.round(0,.151,0,.021,.015,nickel,12);
  a.round(0,.169,0,.014,.019,laquer,12);
  a.box(0,.179,-.011,.024,.013,.039,laquer);
  a.box(0,.069,-.033,.031,.039,.004,cotton);
  a.box(0,.074,-.036,.020,.005,.002,ink);
}

export function shiromeiCounter(c:Joinery,i:Item){
  const {s,a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  const top=y+.963, half=d*.5;
  a.block(b,0,y+.061,0,w-.099,.122,d-.074,laquer);
  a.block(b,0,y+.481,0,w-.065,.718,d-.057,st.cabinetry);
  a.block(b,0,y+.861,0,w-.041,.043,d-.037,st.trim);
  a.block(b,0,y+.922,0,w,.082,d,st.top);
  // Keep the original two public-facing case plates and their sight-lines.
  for(const k of [-1,1]){
    const v=k*(half-.029);
    a.block(b,0,y+.473,v,w*.47,.416,.023,st.fascia);
    a.face(b,0,y+.278,v+k*.015,w*.427,.011,st.trim);
    a.face(b,0,y+.673,v+k*.015,w*.427,.011,st.trim);
    mill.print.suppliedSign(shiromeiUnit,a,b,0,y+.484,v+k*.018,.344,k>0);
    for(const side of [-1,1]){
      const u=side*w*.350;
      a.block(b,u,y+.479,v,w*.211,.388,.028,ash);
      a.face(b,u,y+.555,v+k*.016,w*.144,.013,nickel);
    }
  }
  const count=Math.floor((w-.154)/.81), span=(w-.154)/count;
  const mirrorColumn=1+s.variant%(count-2);
  for(let j=0;j<count;j++){
    const u=(j-(count-1)*.5)*span;
    a.block(b,u,top+.018,0,span-.055,.036,1.077,ash);
    a.block(b,u,top+.046,0,span-.091,.020,1.039,ivory);
    if(j===mirrorColumn){
      // Same central trial mirror allocation as the original casework, with compact foot.
      a.block(b,u,top+.080,.105,.478,.048,.275,vermilion);
      a.block(b,u,top+.278,.171,.032,.351,.043,nickel);
      for(const k of [-1,1]){
        const v=.171+k*.031;
        a.block(b,u,top+.497,v,.418,.345,.029,laquer);
        a.face(b,u,top+.496,v+k*.016,.361,.291,paint(0xc1c9c7,Finish.mirror,.21,.67),undefined,k>0);
        for(const side of [-1,1])
          a.block(b,u+side*.184,top+.496,v+k*.017,.021,.294,.014,warm);
      }
      a.block(b,u-.098,top+.061,-.277,.237,.009,.188,cotton);
      a.beam(locate(b,u-.084,top+.069,-.266),locate(b,u+.119,top+.069,-.347),.013,.011,nickel);
      continue;
    }
    const n=j<mirrorColumn?j:j-1;
    const pad=span-.133;
    a.block(b,u,top+.087,-.225,pad,.062,.375,st.backing);
    a.block(b,u,top+.148,.188,pad,.184,.382,n%2===0?alabaster:ivory);
    a.face(b,u,top+.194,-.004,pad-.056,.023,vermilion);
    a.face(b,u,top+.209,.381,pad-.050,.012,nickel);
    const kind=['pigment','foundation','compact','pigment'][n];
    const quantity=kind==='foundation'?4:5;
    for(let t=0;t<quantity;t++){
      const x=u+(t-(quantity-1)*.5)*pad*.176;
      const tone=(n+t)%6;
      if(kind==='foundation') {
        c.put('SHIROMEI foundation '+t,kit=>column(kit,t),b,x,top+.240,.178,1,1,1,0);
        a.round(...locate(b,x,top+.126,-.224),.040,.016,paint(foundations[t]!,Finish.enamel,.62),14);
      } else if(kind==='compact'){
        c.put('SHIROMEI compact '+tone,kit=>colourPan(kit,tone),b,x,top+.118,-.198,1,1,1,0);
        c.put('SHIROMEI compact '+((tone+3)%6),kit=>colourPan(kit,(tone+3)%6),b,x,top+.24,.159,1,1,1,0);
      }else{
        c.put('SHIROMEI lipstick '+tone,kit=>lipstick(kit,tone),b,x,top+.240,.175,1,1,1,0);
        a.block(b,x,top+.123,-.224,.068,.009,.051,paint(tones[tone]!,Finish.enamel,.65));
      }
    }
  }
}
