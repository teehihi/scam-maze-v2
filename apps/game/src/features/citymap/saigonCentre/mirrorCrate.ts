import { type Atelier, axis, Finish, light, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const mirrorCrateUnit='B1-32';
const chalk=paint(0xede9e6,Finish.honedTile,.52);
const white=paint(0xf1efed,Finish.enamel,.51);
const cloud=paint(0xe8e5ec,Finish.stone,.64);
const charcoal=paint(0x333039,Finish.enamel,.46);
const blush=paint(0xcc9fae,Finish.enamel,.48);
const lilac=paint(0xab96b6,Finish.enamel,.49);
const nickel=steel(0xb7aebd,.43);
const led=light(0xfff1f7,1.30);
const graphic=paint(0xc6b5d2,Finish.honedTile,.58);
const labels=['TRANG ĐIỂM','PHẤN NƯỚC','CHĂM SÓC DA','MẶT NẠ'] as const;
const modelTones=[0xc78199,0xa97591,0xd1a9bf,0xd5aba3,0xa5839f,0xe3c6c6];
type Category=0|1|2|3;

export function mirrorCrateScheme(s: Scheme): Scheme {
  return {...s,fascia:charcoal,lining:cloud,end:cloud,floor:chalk,ceiling:cloud,top:white,
    backing:cloud,cabinetry:white,trim:nickel,lamp:led,logo:0xf6eafb,swatch:[0xe5dcea,0xdcafb8,0x9d88a5,0xf1e7e6,0xd3c6da]};
}

function makeup(a:Atelier,style:number) {
  const q=axis(0,0);
  for(let j=0;j<5;j++) {
    const x=(j-2)*.145;
    const colour=paint(modelTones[(style+j)%modelTones.length],Finish.enamel,.51);
    const h=.153+j%3*.027;
    a.round(x,h*.4,.022,.033,h*.8,charcoal,10);
    a.round(x,h*.81,.022,.033,.022,nickel,10);
    a.round(x,h-.013,.022,.025,.039,colour,10,.021);
    a.block(q,x,.028,-.017,.04,.033,.005,blush);
  }
}
function cushions(a:Atelier,style:number) {
  for(let j=0;j<3;j++) {
    const u=(j-1)*.22, z=.008;
    const cover=paint(modelTones[(style+j+2)%modelTones.length],Finish.enamel,.48);
    a.round(u,.033,z,.080,.066,charcoal,18);
    a.round(u,.068,z,.081,.013,cover,18);
    a.round(u,.075,z,.046,.003,j%2?blush:white,14);
    a.round(u,.042,z-.078,.017,.015,nickel,10);
  }
}
function skincare(a:Atelier,style:number) {
  const q=axis(0,0);
  for(let j=0;j<4;j++) {
    const x=(j-1.5)*.175, coat=paint(modelTones[(style+j+1)%modelTones.length],Finish.enamel,.49);
    const h=.128+j*.032;
    form(a,q,x,0,.024,[[0,.044,.036],[.012,.051,.039],[h-.015,.049,.039],[h,.037,.032]],coat,10,.60);
    a.round(x,h+.019,.024,.032,.039,j%2?lilac:white,10);
    a.block(q,x,h*.54,-.016,.062,.054,.008,white);
    a.block(q,x,h*.53,-.021,.042,.009,.003,blush);
  }
}
function masks(a:Atelier,style:number) {
  const q=axis(0,0);
  a.block(q,0,.042,.040,.635,.084,.151,blush);
  for(let j=0;j<3;j++) {
    const x=(j-1)*.207, colour=paint(modelTones[(style+j)%modelTones.length],Finish.carton,.68);
    const sleeve=axis(x,.046,(j-1)*.08);
    a.block(sleeve,0,.142,0,.158,.152,.022,colour);
    a.block(sleeve,0,.147,-.013,.108,.084,.008,white);
    a.block(sleeve,0,.148,-.018,.071,.013,.003,blush);
    a.block(sleeve,0,.174,-.018,.064,.009,.003,lilac);
  }
}
/** Back-stock cartons occupy the second slot on selected wall shelves;
 * deliberately varied heights and fewer silhouettes than the open tester side. */
function closedStock(a:Atelier,kind:Category,tone:number) {
  const q=axis(0,0);
  for(let j=0;j<3;j++){
    const x=(j-1)*.192, v=.031+(j===1?.028:0);
    const colour=paint(modelTones[(tone+j+kind)%modelTones.length],Finish.carton,.71);
    const height=kind===1 ? .095-(j%2)*.014 : [.183,.277,.221][(j+tone)%3]+(kind===2?.062:0);
    const width=kind===1?.157:.124+(j%2)*.019;
    a.block(q,x,height*.5,v,width,height,.106,colour);
    a.block(q,x,height*.56,v-.055,width*.75,height*.51,.004,white);
    a.block(q,x,height*.62,v-.059,width*.53,.012,.003,lilac);
    a.block(q,x,height*.49,v-.059,width*.41,.008,.003,blush);
    if(kind===1)a.block(q,x,height+.024,v,width*.86,.047,.099,j%2?graphic:colour);
  }
}
const displays=[makeup,cushions,skincare,masks] as const;
function stock(c:Joinery,b:Bay,u:number,y:number,v:number,span:number,kind:Category,style:number,depthScale=1) {
  const tone=style%modelTones.length;
  c.put(`MIRROR CRATE ${labels[kind]} ${tone}`,a=>displays[kind](a,tone),b,u,y,v,Math.min(span,1),1,depthScale);
}

function header(c:Joinery,b:Bay,w:number,height:number,v:number,kind:Category,branded:boolean) {
  const {a,mill}=c;
  a.block(b,0,height,v,w-.12,.290,.042,branded?charcoal:graphic);
  if(branded) mill.print.suppliedSign(mirrorCrateUnit,a,b,0,height,v-.025,Math.min(.229,(w-.18)/3));
  else mill.print.sign(a,b,0,height,v-.025,w-.22,.102,labels[kind],0x4a344c,3,.13);
}

/** Store-only casework replaces the portrait tiles within the old wall kits. */
export function mirrorCrateWall(c:Joinery,i:Item) {
  const {a,y:sY,soffit,s}=c,{b,depth:d,number}=i,w=b.width;
  const h=Math.min(3.014,soffit-sY-.55),n=Math.max(1,Math.round(w/1.58)), pitch=w/n;
  const back=d*.5-.057;
  a.block(b,0,sY+h*.5,d*.5-.034,w,h,.067,cloud);
  a.block(b,0,sY+.194,.027,w,.35,d-.055,white);
  a.block(b,0,sY+.367,.004,w,.044,d-.016,white);
  a.block(b,0,sY+h-.061,.012,w,.122,d-.024,charcoal);
  a.block(b,0,sY+h-.139,-d*.32,w-.073,.03,.053,led);
  for(let col=0;col<n;col++) {
    const x=(col-(n-1)*.5)*pitch, bay=rotated(b,x,0,pitch-.08);
    const kind=(number+col)%4 as Category;
    const branded=(number+col+s.variant)%5===1;
    const shade=number===0||number===4 ? blush : lilac;
    a.block(b,x-pitch*.5+.016,sY+h*.5,0,.032,h,d-.045,white);
    a.block(b,x,sY+h*.48,back-.037,pitch-.08,h-.39,.021,shade);
    const hdr=sY+h-.414;
    header(c,bay,pitch-.08,hdr,back-.067,kind,branded);
    if(branded) c.mill.print.sign(a,bay,0,hdr-.270,back-.091,pitch-.19,.094,labels[kind],0x503a54,3,.11);
    const slotCount=kind===3?2:3;
    for(let k=0;k<slotCount;k++) {
      const yy=sY+.607+k*.525;
      a.block(bay,0,yy-.026,0,pitch-.126,.052,d-.105,white);
      a.block(bay,0,yy-.058,-d*.34,pitch-.177,.018,.026,led);
      a.block(bay,0,yy+.003, .047,pitch-.254,.012,d*.55,kind===1?graphic:chalk);
      const span=(pitch-.17)*.745, gap=pitch*.246, order=(number+col+k)%2?1:-1;
      stock(c,bay,-order*gap,yy+.009,-.018,span,kind,number+col+k);
      if ((number+col+k)%3===0 && kind!==3) {
        stock(c,bay,order*gap,yy+.009,.029,span,kind,number+col+k+2,.94);
      } else {
        const tone=(number+2*col+k)%modelTones.length;
        c.put(`MIRROR CRATE ${labels[kind]} cartons ${tone}`,kit=>closedStock(kit,kind,tone),
          bay,order*gap,yy+.009,.022,span,1,.91);
      }
    }
  }
  a.block(b,w*.5-.016,sY+h*.5,0,.032,h,d-.045,white);
}

export function mirrorCrateIsland(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  const height=.904, top=y+height+.061;
  a.block(b,0,y+height*.5,0,w-.062,height,d-.075,white);
  a.block(b,0,y+.069,0,w-.086,.105,d-.033,charcoal);
  a.block(b,0,top-.031,0,w,.063,d,chalk);
  for(const side of [-1,1]){
    const face=side*((d-.075)*.5+.007);
    a.block(b,0,y+.54,face,w*.78,.324,.019,blush);
    mill.print.suppliedSign(mirrorCrateUnit,a,b,0,y+.54,face+side*.013,Math.min(.238,w*.16),side>0);
    for(const u of [-w*.246,w*.246]){
      const bay=rotated(b,u,side*.254,w*.46,side>0?Math.PI:0);
      a.block(bay,0,top+.027,0,w*.44,.047,.329,graphic);
      const kind=(side<0?(u<0?0:1):(u<0?2:3)) as Category;
      stock(c,bay,0,top+.052,0,w*.423,kind,kind,.82);
      mill.print.sign(a,bay,0,top+.034,-.168,w*.405,.024,labels[kind],0x513b54,3,.16);
    }
  }
}

export function mirrorCrateCheckout(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  const face=-(d-.025)*.5;
  a.block(b,0,y+.505,face-.003,w*.80,.395,.023,charcoal);
  mill.print.suppliedSign(mirrorCrateUnit,a,b,0,y+.505,face-.021,Math.min(.289,w*.17));
  const u=-w*.366,v=-.161;
  a.block(b,u,y+1.091,v,.423,.163,.027,graphic);
  mill.print.suppliedSign(mirrorCrateUnit,a,b,u,y+1.091,v-.018,.122);
}
