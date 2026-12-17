import { Atelier, Finish, axis, glass, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const kivaferUnit='L3-20';
const carbon=paint(0x242628,Finish.enamel,.56,.08);
const dark=paint(0x171a1e,Finish.enamel,.64,.12);
const pine=paint(0x20382e,Finish.enamel,.44,.08);
const ribbed=paint(0x414142,Finish.slats,.53,.12);
const red=paint(0x8e3431,Finish.enamel,.49,.15);
const heat=paint(0xcf5043,Finish.enamel,.45,.14);
const grey=paint(0x696865,Finish.fleck,.76);
const stone=paint(0xc2b9a9,Finish.honedTile,.71);
const productSteel=steel(0xadaeac,.44);
const anodized=steel(0x666864,.53);
const glassLid=glass(0xc6d0cf,.25);
const lamp=light(0xffe7cc,1.15);
const inkboard=paint(0x41484b,Finish.carton,.75);
const craft=paint(0xbaa17b,Finish.carton,.72);
const ash=veneer(0x99785a);
const root=axis(0,0);

export function kivaferScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:pine,trim:productSteel,backing:grey,floor:stone,cabinetry:carbon,
    top:ash,lining:stone,end:grey,lamp,logo:0xffe3cf,style:3,
    swatch:[0x242628,0x696865,0xca584d,0xadaeac,0xb59a75],
  };
}

function grip(a:Atelier,x:number,y:number,z:number,loose:boolean){
  a.block(root,x,y+.017,z,.070,.034,.085,productSteel);
  a.block(root,x,y+.031,z-.083,.063,.050,.145,carbon);
  a.block(root,x,y+.027,z-.151,.056,.042,.034,heat);
  a.block(root,x,y+.031,z-.133,.038,.013,.021,loose?grey:red);
}

/** Graphite cookware, complete hollow sides with rolled metal rims.
 * Outer colored grip accents are original, with no trademarked heat-dot pattern. */
function pan(a:Atelier,x:number,y:number,z:number,r:number,h:number,handled:boolean,shortSide=false){
  const outerR=.9*r;
  form(a,root,x,y,z,[[0,outerR,outerR],[h*.18,outerR,outerR],[h*.85,r,r],[h,r,r],
      [h*1.014,r*.975,r*.975],[h*.93,r*.941,r*.941],[h*.24,outerR*.91,outerR*.91],[h*.19,0,0]],
    carbon,22,1,false);
  a.round(x,y+h*.080,z,outerR*.955,h*.16,anodized,20,outerR*.955);
  a.tube([x,y+h*.97,z],[x,y+h*1.02,z],r,productSteel,22,r*.987,false);
  if(handled) grip(a,x,y+h*.67,z-r+.009,false);
  if(shortSide) for(const k of [-1,1]){
    a.block(root,x+k*r*1.10,y+h*.695,z,.055,.038,.063,heat);
    a.block(root,x+k*r*1.19,y+h*.695,z,.044,.029,.050,dark);
  }
}

function lid(a:Atelier,x:number,y:number,z:number,r:number){
  a.round(x,y+.008,z,r,.016,productSteel,22,r*.985);
  a.round(x,y+.013,z,r*.938,.014,glassLid,22,r*.809);
  a.round(x,y+.023,z,.025,.013,carbon,11);
  a.round(x,y+.039,z,.038,.025,heat,12,.034);
}

function boxed(a:Atelier,x:number,y:number,z:number,tone:number){
  a.block(root,x,y+.094,z,.255,.188,.206,tone?inkboard:craft);
  a.block(root,x,y+.100,z-.105,.216,.139,.009,tone?craft:inkboard);
  a.block(root,x-.076,y+.165,z-.111,.062,.021,.004,heat);
  a.block(root,x+.039,y+.047,z-.111,.091,.011,.004,productSteel);
  a.tube([x+.027,y+.11,z-.111],[x+.027,y+.11,z-.115],.042,tone?inkboard:grey,14,.042);
  a.block(root,x+.028,y+.075,z-.116,.018,.050,.006,carbon);
}

function basket(a:Atelier,x:number,y:number,z:number,s:number){
  form(a,root,x,y,z,[[0,.125*s,.112*s],[.015*s,.136*s,.121*s],
      [.103*s,.147*s,.129*s],[.116*s,.151*s,.132*s],[.119*s,.141*s,.124*s],
      [.108*s,.137*s,.120*s],[.029*s,.123*s,.112*s],[.023*s,0,0]],
    dark,18,.53,false);
  a.block(root,x,y+.028*s,z,.196*s,.018*s,.172*s,anodized);
  for(let j=-2;j<=2;j++){
    a.block(root,x+j*.031*s,y+.037*s,z,.010*s,.004*s,.129*s,dark);
    a.block(root,x,y+.0375*s,z+j*.026*s,.179*s,.007*s,.006*s,productSteel);
  }
  a.block(root,x,y+.067*s,z-.131*s,.071*s,.046*s,.033*s,carbon);
  a.block(root,x,y+.064*s,z-.175*s,.056*s,.032*s,.080*s,heat);
}

function fryer(a:Atelier,x:number,y:number,z:number,tone:number,displayOpen:boolean){
  const screen=tone?red:dark;
  form(a,root,x,y,z,[[0,.157,.133],[.021,.179,.151],[.189,.182,.151],[.268,.179,.148],
      [.302,.163,.136],[.321,.140,.114]],carbon,21,.54);
  if(displayOpen){
    // Static product display with a visible empty receiver and detached
    // basket on the same riser, not an interactive hot appliance.
    a.block(root,x,y+.100,z-.140,.277,.171,.040,dark);
    a.block(root,x,y+.043,z-.164,.275,.035,.043,productSteel);
    a.block(root,x,y+.173,z-.164,.275,.027,.027,red);
    for(const k of [-1,1])a.block(root,x+k*.119,y+.101,z-.159,.027,.113,.034,anodized);
  }else{
    a.block(root,x,y+.099,z-.145,.249,.134,.026,screen);
    a.block(root,x,y+.095,z-.170,.081,.041,.040,productSteel);
    a.block(root,x,y+.064,z-.194,.059,.093,.055,heat);
  }
  a.block(root,x,y+.237,z-.151,.196,.061,.016,dark);
  for(let j=-1;j<=1;j++){
    a.block(root,x+j*.042,y+.241,z-.161,.026,.010,.004,glassLid);
    a.block(root,x+j*.042,y+.223,z-.161,.012,.004,.003,heat);
  }
  a.tube([x,y+.288,z-.136],[x,y+.288,z-.158],.028,productSteel,13,.028);
  for(let j=-3;j<=3;j++)a.block(root,x+j*.031,y+.321,z+.051,.013,.003,.077,anodized);
}

export function kivaferRange(a:Atelier,style:number,tone:number){
  if(style===0){
    const radius=tone===0?.153:tone===1?.145:.174;
    pan(a,-.123,0,.053,radius,.065,false);
    pan(a,-.123,.029,.053,radius*.83,.061,false);
    pan(a,-.123,.057,.053,radius*.64,.054,false);
    pan(a,.191,0,.056,.121,.124,false,true);
    lid(a,.191,.124,.056,.122);
    grip(a,.064,0,-.110,true);
  }else if(style===1){
    fryer(a,-.147,0,.073,tone,tone===1);
    basket(a,.195,0,.054,.94);
  }else{
    basket(a,-.126,0,.049,1.02);
    boxed(a,.206,0,.053,tone%2);
    if(tone===2)grip(a,.119,0,-.130,true);
  }
}

export function kivaferCabinet(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,depth:d,number:n}=i,w=b.width,top=y+1.12;
  a.block(b,0,y+.099,0,w-.111,.171,d-.085,dark);
  a.block(b,0,y+.621,0,w-.103,.901,.056,st.cabinetry);
  for(const k of [-1,1]){
    const u=k*(w*.5-.052);
    a.block(b,u,y+.607,0,.072,.944,d-.053,st.cabinetry);
    a.block(b,u,y+.617,d*.449*k,.046,.901,.026,st.trim);
    a.block(b,u-k*.028,y+.417,d*.461*k,.052,.139,.033,heat);
  }
  for(const h of [.231,.591,1.120]){
    a.block(b,0,y+h-.021,0,w-(h>1?.019:.115),.042,d-(h>1?.018:.079),h>1?st.top:ribbed);
    for(const k of [-1,1])a.block(b,0,y+h-.039,d*.451*k,w-.089,.020,.028,st.trim);
  }
  for(const k of [-1,1]){
    const face=k*(d*.5-.019);
    a.block(b,0,y+.421,face,.869,.251,.022,st.fascia);
    mill.print.suppliedSign(kivaferUnit,a,b,0,y+.423,face+k*.014,.209,k>0);
    for(const q of [-1,1])a.block(b,q*w*.362,y+.480,face,w*.196,.027,.012,q===k?heat:red);
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.285, v=k*(j===1?.314:.349);
      // Wide short drawer stacks & baskets are the top row, not wall units.
      a.block(b,u,top+.015,v,w*.245,.03,.575,j===1?grey:dark);
      const family=j===1?n:(n+j+1)%3;
      const familyTone=(j+n+(k===1?1:0))%3;
      c.put('KIVAFER top cookware '+family+' '+familyTone,kit=>kivaferRange(kit,family,familyTone),
        b,u,top+.030,v,1,.96, .82,k>0?Math.PI:0);
    }
    // Lower shelves are stack relief and compact boxed accessories, not porcelain.
    for(let j=0;j<2;j++){
      const zone=j===0?.231:.591;
      const variant=(j+n+(k===1?1:0))%3;
      for(const q of [-1,1]){
        const family=j===0?2:0;
        c.put('KIVAFER shelf cookware '+family+' '+variant,kit=>kivaferRange(kit,family,variant),
          b,q*w*.225,y+zone,k*.369,.86,.91,.78,k>0?Math.PI:0);
      }
    }
  }
}
