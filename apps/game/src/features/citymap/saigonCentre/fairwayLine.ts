import { axis, Finish, light, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const fairwayUnit='L2-44';
const b=axis(0,0);
const green=paint(0x344e3f,Finish.enamel,.55), ivory=paint(0xf1e7cf,Finish.enamel,.51);
const walnut=veneer(0xa98258), alloy=steel(0xab9868,.44), glow=light(0xffead3,1.17);
const palette=[0xe9dfc9,0x426053,0xa6a69a,0x725d6c,0xe1c9ad,0x324853];
const yarn=palette.map(x=>paint(x,Finish.textile,.79));
const edging=[yarn[5],yarn[0],yarn[1],yarn[0],yarn[3],yarn[2]];

export function fairwayScheme(s:Scheme):Scheme{
  return {...s,fascia:ivory,trim:alloy,lining:ivory,end:walnut,cabinetry:walnut,top:ivory,
    backing:green,lamp:glow,style:3,logo:0x354e3d};
}
export function fairwayMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(fairwayUnit,a,host,u,y,z,size,inside))
    print.sign(a,host,u,y,z,3*size,size,'FAIRWAY LINE',0x375440,3,.25,inside);
}
export function fairwayHanging(a:Atelier,edition:number){
  const tone=edition%yarn.length, fabric=yarn[tone], trim=edging[tone];
  if(edition%3===1){
    // Pleated skirt on the same hanger, tapered waistband and separate hem tape.
    form(a,b,0,0,0,[[-.69,.239,.085],[-.67,.255,.091],[-.47,.201,.080],[-.266,.15,.066],
      [-.22,.149,.064]],fabric,16,.57);
    for(const k of [-1,1])for(let j=-2;j<=2;j++){
      const x=j*.072;
      a.beam([x*.71,-.267,k*.063],[x,-.661,k*.09],.006,.006,trim);
    }
    form(a,b,0,0,0,[[-.251,.149,.067],[-.228,.153,.069],[-.215,.146,.064]],trim,16,.57);
    a.beam([-.159,-.218,0],[.159,-.218,0],.015,.014,alloy);
  }else{
    const vest=edition%3===2;
    form(a,b,0,0,0,[[-.665,.177,.044],[-.637,.183,.055],[-.447,.162,.052],[-.324,.177,.062],
      [-.193,.169,.052],[-.15,.087,.039]],fabric,16,.55);
    for(const side of [-1,1]){
      const neck:V3=[side*.023,-.165,-.032], out:V3=[side*.089,-.171,-.046], tail:V3=[side*.046,-.267,-.065];
      a.quad(neck,out,tail,neck,trim);
      a.quad(neck,tail,out,neck,trim);
      if(!vest){
        a.tube([side*.16,-.207,0],[side*.245,-.318,-.008],.047,fabric,11,.035,false);
        a.tube([side*.236,-.309,-.008],[side*.246,-.325,-.008],.034,trim,10,.033,false);
      }else a.beam([side*.157,-.213,-.016],[side*.127,-.385,-.051],.010,.010,trim);
    }
    if(vest)for(let j=0;j<4;j++)a.block(b,0,-.516+j*.057,-.054,.267,.008,.005,trim);
    else for(let j=0;j<3;j++)a.oval(0,-.218-j*.046,-.069,.006,.006,.004,alloy,7,4);
    form(a,b,0,0,0,[[-.663,.177,.048],[-.644,.183,.054]],trim,15,.62);
  }
  a.tube([0,-.183,0],[0,-.058,0],.006,alloy,7);
  a.tube([0,-.058,0],[.026,-.018,0],.005,alloy,7);
  a.tube([.026,-.018,0],[.017,.012,0],.005,alloy,7);
  a.tube([.017,.012,0],[-.018,.018,0],.005,alloy,7);
}
export function fairwayRailStock(c:Joinery,host:Bay,y:number,z:number,w:number,seed:number){
  const count=Math.max(3,Math.floor(w/.265)),step=w/count;
  for(let i=0;i<count;i++){
    const k=(seed+i)%6, end=i===0||i===count-1;
    c.put('FAIRWAY LINE course look '+k,kit=>fairwayHanging(kit,k),host,
      (i-(count-1)*.5)*step+(i===0?.083:i===count-1?-.083:0),y,z,1,1,1,end?.67:1.32);
  }
}
export function fairwayFoldStock(c:Joinery,host:Bay,x:number,y:number,z:number,width:number,seed:number){
  const tone=seed%6;
  c.put('FAIRWAY LINE folded course knit '+tone,a=>{
    for(const [i,u] of [-.244,0,.244].entries()){
      const j=(tone+i)%6;
      for(let n=0;n<3;n++){
        const h=n*.035;
        form(a,b,u,h,0,[[0,.09,.106],[.011,.106,.116],[.026,.102,.114],[.034,.093,.102]],yarn[(j+n)%6],12,.51);
      }
      a.block(b,u,.105,.025,.11,.011,.014,edging[j]);
      a.block(b,u,.105,-.006,.013,.012,.055,edging[j]);
    }
  },host,x,y,z,width,1,1);
}

/** Change the tenant's print only; both faces and divider footprint are preserved. */
export function fairwayBackdrop(c:Joinery,host:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const offset=inside ? .002 : -.002;
  c.a.face(host,u,y,z,w,h,green,undefined,inside);
  c.a.face(host,u,y+h*.13,z+offset,w*.86,h*.39,ivory,undefined,inside);
  fairwayMark(c.mill.print,c.a,host,u,y+h*.13,z+2*offset,w*.83,h*.245,inside);
  for(const k of [-1,1])
    c.a.face(host,u,y+k*h*.366,z+offset,w*.78,.012,alloy,undefined,inside);
  c.mill.print.sign(c.a,host,u,y-h*.185,z+offset,w*.74,Math.min(.116,h*.13),
    'GOLF CLUB COLLECTION',0xf1e7cf,3,.39,inside);
}
