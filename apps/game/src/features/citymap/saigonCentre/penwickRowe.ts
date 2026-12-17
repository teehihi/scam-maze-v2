import { axis, brass, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const penwickRoweUnit='L1-40';
const ash=veneer(0x78452f), green=paint(0x20483e,Finish.enamel,.53,.16);
const teal=paint(0x305e53,Finish.enamel,.52,.13), ridge=paint(0x4a6d61,Finish.enamel,.54);
const damask=paint(0x723b3d,Finish.textile,.73);
const vellum=paint(0xe4cead,Finish.carton,.7), ink=paint(0x20382f,Finish.enamel,.58);
const sandstone=paint(0xbfb29d,Finish.stone,.63);
const yellow=steel(0xae9062,.48);
const mellow=light(0xffe2b9,.92);
const rim=[0xcaa16d,0xcf8294,0xa6bb86,0xc8d7cf];
const ribbon=[0x82444b,0x453944,0x496342,0x456366];
const vial=axis(0,0);

export function penwickRoweScheme(s:Scheme):Scheme {
  return {...s,fascia:green,trim:yellow,lining:teal,backing:damask,end:ash,floor:sandstone,cabinetry:green,top:ash,lamp:mellow,fabric:damask,
    ceiling:sandstone,logo:0xf5dfba,style:1,glazing:glass(0x739e92,.23),swatch:[0x386058,0x602f3c,0xd6b18e,0xa99069,0x758e79]};
}

/** Tea-room scent bottles. The bulb, shoulders and folded-collar dispensing cap
 * share no mold with the neighboring angular TOREN NOIR line or a real bottle. */
function reservoir(a:Atelier,tone:number,edition:boolean){
  const amount=edition?1.18:1, r=(tone%2===0?.065:.054)*amount;
  const h=(tone%2===0?.173:.198)*amount;
  const tint=glass(rim[tone]!, .28), sash=paint(ribbon[tone]!,Finish.textile,.72);
  form(a,vial,0,0,0,[[0,r*.72,r*.59],[h*.06,r*.91,r*.69],[h*.29,r,r*.76],
    [h*.61,r*.96,r*.68],[h*.79,r*.82,r*.56],[h*.91,r*.56,r*.49],[h,r*.33,r*.33]],
    tint,14,.83);
  form(a,vial,0,h*.08,0,[[0,r*.63,r*.46],[h*.52,r*.735,r*.50],[h*.54,r*.72,r*.49]],
     paint(rim[tone]!,Finish.enamel,.65,.10),12,.80);
  a.oval(0,h*.40,-r*.696,r*.51,h*.23,.008,vellum,14,9);
  a.box(0,h*.41,-r*.813,r*.62,h*.075,.003,ink);
  a.box(0,h*.33,-r*.792,r*.47,h*.027,.003,brass);
  a.round(0,h+.010*amount,0,r*.348,.022*amount,yellow,12);
  form(a,vial,0,h+.020*amount,0,[[0,r*.34,r*.325],[.011*amount,r*.49,r*.385],
    [.031*amount,r*.462,r*.394],[.046*amount,r*.242,r*.258]],ink,12,.59);
  for(const k of [-1,1])
    a.oval(k*r*.34,h+.007*amount,-r*.258,r*.31,.009*amount,.014*amount,sash,8,6);
  if(edition)
    a.oval(0,h+.051*amount,0,r*.22,.012*amount,.016*amount,brass,12,8);
}

export function penwickCounter(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,number:n,depth:d}=i,w=b.width,top=y+.965;
  // Retain the two-sided counter profile and place all stock over its own top pad.
  a.block(b,0,y+.059,0,w-.088,.118,d-.072,ink);
  a.block(b,0,y+.491,0,w-.054,.773,d-.065,st.cabinetry);
  a.block(b,0,y+.924,0,w,.082,d,st.top);
  const step=(w-.145)/4;
  for(const k of [-1,1]){
    const v=k*(d*.5-.026);
    a.block(b,0,y+.785,v,w-.142,.028,.028,yellow);
    for(let j=0;j<3;j++){
      const u=(j-1)*(w-.12)/3, width=(w-.12)/3-.065;
      a.block(b,u,y+.446,v,width,.523,.029,j===1?green:teal);
      a.face(b,u,y+.267,v+k*.016,width-.099,.012,yellow);
      a.face(b,u,y+.621,v+k*.016,width-.099,.012,yellow);
      if(j!==1) for(const q of [-1,1])
        a.face(b,u+q*(width*.50-.041),y+.444,v+k*.017,.012,.365,ridge);
    }
    mill.print.suppliedSign(penwickRoweUnit,a,b,0,y+.452,v+k*.018,Math.min(.275,(w/3-.22)/3),k>0);
  }
  for(let j=0;j<4;j++){
    const u=(j-1.5)*step, k=(n+j)%2===0?1:-1, v=k*.156;
    const tone=(n+j)%4,rise=j%2?.095:.061;
    a.block(b,u,top+.015,0,step-.047,.03,.823,ink);
    a.block(b,u,top+.035,0,step-.072,.01,.791,damask);
    a.block(b,u,top+.04+rise*.5,v,step-.191,rise,.327,vellum);
    a.face(b,u,top+.06+rise*.40,v+k*.165,step-.259,.011,yellow);
    for(const sign of [-1,1]){
      const t=(tone+sign+4)%4,hero=j===1;
      c.put('PENWICK & ROWE '+(hero?'edition':'tester')+' '+t,
        kit=>reservoir(kit,t,hero),b,u+sign*step*.176,top+.04+rise,v,1,1,1,sign*.119);
    }
    // Paper scent index stands braced against its low wood saddle, with two flat blotters.
    const indexV=-k*.183;
    a.block(b,u,top+.066,indexV,step-.194,.053,.181,st.top);
    a.block(b,u,top+.111,indexV-k*.069,step-.215,.105,.017,vellum);
    for(const line of [0,.018,.033])
      a.face(b,u,top+.128-line,indexV-k*.079,(step-.239)*.64,.003,ridge);
    for(const sign of [-1,1])
      a.beam(locate(b,u+sign*.041,top+.044,-k*.333),locate(b,u+sign*.107,top+.044,-k*.289),.009,.005,vellum);
  }
}
export function penwickPanel(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.112,0,w-.014,2.224,d-.040,green);
  for(const k of [-1,1]){
    const v=k*(d*.5-.022);
    a.block(b,0,y+1.185,v,w-.111,1.955,.019,teal);
    a.face(b,0,y+1.368,v+k*.011,w-.394,1.425,green);
    a.face(b,0,y+1.783,v+k*.012,w-.534,.476,ink);
    mill.print.suppliedSign(penwickRoweUnit,a,b,0,y+1.785,v+k*.016,.374,k>0);
    for(const sign of [-1,1]){
      a.block(b,sign*(w*.5-.066),y+1.123,v,.033,2.181,.023,yellow);
      a.face(b,sign*(w*.5-.127),y+1.185,v+k*.014,.012,1.88,yellow);
      a.face(b,0,y+1.169+sign*.929,v+k*.014,w-.23,.012,yellow);
    }
    const name=['THÉ NOIR','ROSE & LIN','CÈDRE DOUX'] as const;
    for(let j=0;j<3;j++){
      const u=k*(j-1)*w*.260;
      a.face(b,u,y+1.025,v+k*.013,w*.219,.432,vellum);
      a.face(b,u,y+1.171,v+k*.016,w*.161,.012,ridge);
      a.face(b,u,y+.901,v+k*.016,w*.167,.010,ridge);
      mill.print.sign(a,b,u,y+1.014,v+k*.017,w*.182,.092,name[j]!,0x253b31,1,.19,k>0);
    }
  }
}
