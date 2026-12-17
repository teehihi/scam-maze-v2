import { Atelier, Finish, axis, glass, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const evorianUnit='B1-14';
const ink=paint(0x232b36,Finish.enamel,.50,.04);
const indigo=paint(0x33475c,Finish.enamel,.51,.10);
const elm=veneer(0xa67552);
const wax=paint(0xf1e5d5,Finish.marble,.61);
const beige=paint(0xd2bf9d,Finish.honedTile,.70);
const gold=steel(0xc2a383,.50);
const nickel=steel(0x8f8e83,.52);
const glassEdge=glass(0xb4c1c6,.18);
const lamp=light(0xffeacc,1.10);
const pal=[0x985b3b,0x344359,0x7c383c,0xcbb291,0x50453c,0x7a5445];
const stitch=[0xd0a580,0xa2a5a9,0xbe7c62,0xa2947b,0x918174,0xc49977];
const leather=(c:number)=>paint(c,Finish.fabric,.56,.07);
const root=axis(0,0);

export function evorianScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:ink,trim:gold,lining:wax,end:elm,backing:indigo,cabinetry:elm,
    floor:beige,top:wax,lamp,glazing:glassEdge,logo:0xffe9d2,style:1,
    fabric:leather(0xc2a080),swatch:pal,
  };
}

function fineStitches(a:Atelier,x:number,y:number,z:number,r:number,tone:number){
  for(let j=-4;j<=4;j++)
    a.block(root,x+j*r*.187,y+Math.abs(j)*.0009,z,.011,.0026,.0034,stitch[tone]);
}

/** Original soft panel bodies, wrapped corner seams and narrow folded hardware;
 * do not reuse the existing Efora or any supplier's distinctive actual design. */
export function evorianBag(a:Atelier,style:number,tone:number){
  const body=leather(pal[tone]),edge=leather(stitch[tone]),inner=leather(pal[(tone+2)%pal.length]);
  const compact=style===1, r=compact?.139:style===2?.138:.163,
    h=compact?.138:style===2?.209:.194,z=(compact?.071:.076);
  form(a,root,0,0,0,[[0,r*.83,z*.86],[.018,r*.978,z*.995],[h*.44,r,z],[h*.797,r*.922,z*.89],
    [h*.939,r*.851,z*.80],[h,r*.766,z*.762]],body,17,compact?.38:.49);
  a.block(root,0,h*.78,-z*.884,r*1.62,h*.268,.014,inner);
  a.block(root,0,h*.924,-z*.858,r*1.431,.010,.016,edge);
  a.block(root,0,h*.689,-z*.977,r*1.51,.006,.009,inner);
  fineStitches(a,0,h*.696,-z*1.02,r,tone);
  for(const k of [-1,1]){
    a.beam([k*r*.781,.018,-z*.794],[k*r*.899,h*.726,-z*.711],.010,.009,edge);
    a.block(root,k*r*.566,h*.61,-z*.931,.024,.043,.011,inner);
    a.block(root,k*r*.566,h*.598,-z*1.02,.019,.019,.007,gold);
  }
  // Step clasp, edge-painted top handle or a soft shoulder strap across its body.
  a.block(root,0,h*.686,-z*.965,compact?.051:.046,.034,.011,gold);
  a.block(root,0,h*.685,-z*1.043,.025,.014,.006,body);
  if(compact){
    for(let j=0;j<9;j++){
      const p=j*Math.PI/9,q=(j+1)*Math.PI/9;
      a.tube([r*.997*Math.cos(p),h*.82+.155*Math.sin(p),-.011+Math.sin(p)*.012],
        [r*.997*Math.cos(q),h*.82+.155*Math.sin(q),-.011+Math.sin(q)*.012],.008,body,8,.007);
    }
  }else{
    for(const side of [-1,1]) {
      const pos=side*z*.495;
      for(let j=0;j<10;j++){
        const p=j*Math.PI/10,q=(j+1)*Math.PI/10;
        const hand=style===2?.099:.082;
        a.tube([r*.577*Math.cos(p),h*.867+hand*Math.sin(p),pos],
          [r*.577*Math.cos(q),h*.867+hand*Math.sin(q),pos],.009,inner,8,.009);
      }
    }
  }
  for(const k of [-1,1])a.block(root,k*r*.551,.010,z*.494,.022,.009,.016,gold);
}

function wallet(a:Atelier,tone:number){
  const face=leather(pal[tone]);
  form(a,root,0,0,0,[[0,.101,.057],[.006,.113,.059],[.034,.112,.059],[.040,.101,.056]],
    face,16,.35);
  a.block(root,0,.040,-.009,.193,.010,.103,leather(pal[(tone+2)%pal.length]));
  fineStitches(a,0,.038,-.0605,.110,tone);
  a.block(root,.046,.044,-.012,.053,.009,.019,gold);
}

export function evorianCabinet(c:Joinery, i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const shelf=1.255;
  // Unchanged original cabinet envelope and three shelf datums.
  a.block(b,0,y+.119,0,w-.070,.193,d-.061,st.cabinetry);
  a.block(b,0,y+shelf/2,0,w-.080,shelf,.061,st.backing);
  for(const k of [-1,1])a.block(b,k*(w*.5-.028),y+shelf*.5,0,.055,shelf,d,st.cabinetry);
  for(let j=0;j<3;j++){
    const h=y+.24+j*(shelf-.24)/3;
    a.block(b,0,h-.017,0,w,.033,d,st.top);
    for(const k of [-1,1]){
      const p=rotated(b,0,k*d*.255,w,k>0?Math.PI:0);
      a.block(p,0,h-.033,-d*.216,w-.103,.012,.017,st.trim);
      for(let q=0;q<7;q++){
        const u=(q-3)*(w-.23)/7,tone=(n*2+j+q+(k===1?1:0))%pal.length;
        a.block(p,u,h+.012,0,w*.116,.023,d*.374,j===0?ink:wax);
        if (j===0) {
          const next=(tone+2)%pal.length;
          c.put('EVORIAN LEATHER wallet '+tone,kit=>wallet(kit,tone),p,u-.117,h+.0235,-.026,.90,.94,.91,-.112);
          c.put('EVORIAN LEATHER wallet '+next,kit=>wallet(kit,next),p,u+.126,h+.0235,.022,1.01,.95,.91,.14);
        } else {
          const look=(j+q+n+(k>0?1:0))%3;
          c.put('EVORIAN LEATHER sewn bag '+look+' '+tone,kit=>evorianBag(kit,look,tone),p,u,
            h+.0235,.011,1.02,.95,.96,(q%2?1:-1)*.123);
        }
      }
    }
  }
  a.block(b,0,y+shelf,0,w,.055,d,st.cabinetry);
  for(const k of [-1,1]){
    const v=k*(d*.5-.017);
    a.block(b,0,y+1.171,v,1.064,.214,.021,st.fascia);
    mill.print.suppliedSign(evorianUnit,a,b,0,y+1.173,v+k*.013,.187,k>0);
    for(const j of [-1,1])
      a.block(b,j*w*.361,y+1.164,v,w*.188,.015,.022,j===k?nickel:gold);
  }
}

export function evorianScreen(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w-.016,2.14,d-.023,st.cabinetry);
  for(const k of [-1,1]){
    const v=k*(d*.5-.024);
    a.block(b,0,y+1.185,v,w-.085,1.616,.020,indigo);
    mill.print.suppliedSign(evorianUnit,a,b,0,y+1.697,v+k*.013,.346,k>0);
    mill.print.sign(a,b,0,y+1.395,v+k*.014,1.468,.093,'TÚI DA · PHỤ KIỆN',0xffe3c6,1,.50,k>0);
    for(const j of [-1,1]){
      a.block(b,j*(w*.5-.079),y+1.074,v+k*.010,.028,1.993,.021,st.trim);
      a.block(b,0,y+1.184+j*.762,v+k*.012,w-.139,.013,.013,st.trim);
    }
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.219,grain=(j+(k>0?2:0))%pal.length;
      a.block(b,u,y+1.031,v+k*.014,w*.162,.464,.014,leather(pal[grain]));
      a.block(b,u,y+.787,v+k*.014,w*.149,.019,.012,gold);
      for(let q=-3;q<=3;q++){
        a.block(b,u+q*w*.020,y+1.205,v+k*.022,.015,.007,.004,stitch[grain]);
      }
      const p=locate(b,u,y+.931,v+k*.011);
      a.tube([p[0],p[1]-.042,p[2]],[p[0],p[1]+.04,p[2]],.012,nickel,8);
    }
  }
}
