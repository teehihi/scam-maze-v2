import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { basin, coffeeMachine } from './b2Dining';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const paulierUnit='L2-04';
const chalk=paint(0x1b2430,Finish.enamel,.57);
const offwhite=paint(0xf4ead7,Finish.fleck,.57);
const plaster=paint(0xe7d9c6,Finish.stone,.61);
const navy=paint(0x243849,Finish.enamel,.55);
const walnut=veneer(0x805632);
const amber=veneer(0xa77749);
const blue=paint(0x314e69,Finish.textile,.88);
const brass=steel(0xae8e5b,.46);
const steelFeet=steel(0x42362f,.53);
const lamp=light(0xffdfb1,1.32);
const glassPane=glass(0xe0e3d8,.10);
const china=paint(0xf2eee4,Finish.ceramic,.38,.08);
const baked=paint(0xc2823c,Finish.fabric,.72);
const flake=paint(0xeaac56,Finish.fabric,.79);
const crust=paint(0x9c572e,Finish.wood,.80);
const flour=paint(0xe6bd89,Finish.fabric,.80);
const chocolate=paint(0x673c36,Finish.enamel,.48);
const raspberry=paint(0xa85363,Finish.enamel,.49);
const cream=paint(0xefd3a5,Finish.ceramic,.62);

export function paulierScheme(s:Scheme):Scheme {
  return {...s,fascia:chalk,logo:0xffedc4,trim:brass,lining:plaster,end:navy,
    floor:offwhite,cabinetry:walnut,top:offwhite,backing:navy,lamp,ceiling:plaster,
    fabric:blue,swatch:[0x314e69,0xa77749,0xf4ead7,0xc2823c,0x673c36]};
}

/** Relief under the existing chalk-colored cap. No change to opening or window frames. */
export function paulierFace(a:Atelier,s:Space,mill:Mill,y:number,lh:number,cap:number){
  const b=s.front,w=s.width, at=y+lh+cap*.51;
  for(const side of [-1,1]){
    const x=side*w*.333;
    a.block(b,x,at,-.044,w*.244,cap*.51,.022,navy);
    for(const sign of [-1,1])
      a.block(b,x,at+sign*cap*.19,-.059,w*.216,.017,.020,brass);
  }
  const h=Math.min(.745,cap*.785,w*.18);
  a.block(b,0,at,-.044,h*3+.124,h+.054,.041,navy);
  mill.print.suppliedSign(s.id,a,b,0,at,-.066,h);
}

/** Small bistro globes over tables and pass, still above the visitor clearance. */
export function paulierCeiling(a:Atelier,s:Space,y:number,soffit:number){
  const {front:b,width:w,depth:d}=s;
  for(const side of [-1,1])for(const k of [0,1]){
    const u=side*w*.294,z=d*(.302+k*.263),h=Math.max(y+2.52,soffit-.66);
    const [x,,v]=locate(b,u,h,z);
    a.round(x,soffit-.067,v,.066,.102,brass,11);
    a.tube(locate(b,u,h+.13,z),locate(b,u,soffit-.1,z),.019,brass,7);
    a.oval(x,h,v,.144,.169,.144,offwhite,16,7);
    a.round(x,h-.090,v,.111,.04,lamp,14);
    a.round(x,h+.146,v,.083,.033,brass,14);
  }
  a.block(b,0,soffit-.186,d*.767,w*.58,.044,.194,navy);
  a.block(b,0,soffit-.211,d*.767,w*.557,.017,.118,lamp);
}

function croissant(a:Atelier,b:Bay,u:number,y:number,z:number){
  for(let j=-4;j<=4;j++){
    const p=j*.225, radius=.083*(1-.11*Math.abs(j));
    const x=u+Math.sin(p)*.101, v=z+Math.cos(p)*.071-.057;
    a.oval(...locate(b,x,y+.034+radius*.115,v),radius*.61,.027+radius*.21,radius*.81,j%2?flake:baked,10,6);
    if(Math.abs(j)<4)a.tube(locate(b,x-.008,y+.061,v-.024),locate(b,x+.007,y+.075,v+.023),.005,j%2?crust:flake,5);
  }
}

function eclair(a:Atelier,b:Bay,u:number,y:number,z:number,kind:number){
  form(a,b,u,y,z,[[0,.07,.025],[.018,.105,.038],[.048,.108,.036],[.063,.096,.027]],baked,12,.56);
  form(a,b,u,y+.056,z,[[0,.097,.028],[.009,.103,.033],[.017,.090,.026]],kind===1?raspberry:chocolate,12,.55);
  for(let j=-2;j<=2;j++)a.tube(locate(b,u+j*.029,y+.072,z-.018),locate(b,u+j*.023+.005,y+.076,z+.018),.003,cream,5);
}

function bread(a:Atelier,b:Bay,u:number,y:number,z:number,angle:number,len=1.0){
  const [x,,v]=locate(b,u,0,z), t=axis(x,v,angle);
  const n=.171*len;
  a.oval(...locate(t,0,y+.041,0),n,.041,.058,crust,16,7);
  a.oval(...locate(t,0,y+.058,0),n-.012,.040,.054,baked,16,7);
  for(let j=-1;j<=1;j++)a.tube(locate(t,j*n*.5-.015,y+.092,-.026),locate(t,j*n*.5+.014,y+.096,.026),.006,flour,6);
}

function pastries(a:Atelier,b:Bay,w:number,d:number,y:number){
  const span=Math.min(3.67,w*.6), center=-w*.166, edge=-d*.5+.071, back=d*.5-.085;
  const z=(edge+back)*.5, cap=.502;
  a.block(b,center,y+.024,z,span,.046,back-edge,amber);
  a.block(b,center,y+cap*.5,edge,span,cap,.017,glassPane);
  a.block(b,center,y+cap,z,span,.014,back-edge,glassPane);
  a.block(b,center,y+cap,edge,span,.021,.024,brass);
  a.block(b,center,y+cap-.025,edge+.047,span-.042,.020,.028,lamp);
  for(const side of [-1,1]){
    const x=center+side*(span*.5-.011);
    a.block(b,x,y+cap*.52,z,.015,cap,back-edge,glassPane);
    a.block(b,x,y+cap*.52,edge,.022,cap,.023,brass);
  }
  a.block(b,center,y+.233,.155,span-.071,.021,.263,walnut);
  for(let j=0;j<10;j++){
    const x=center+span*((j+.5)/10-.5);
    a.block(b,x,y+.058,-.148,.267,.023,.238,china);
    if(j<5)croissant(a,b,x,y+.074,-.143);
    else eclair(a,b,x,y+.073,-.143,j%2);
    if(j%2===0){
      a.block(b,x,y+.249,.15,.252,.014,.169,china);
      bread(a,b,x,y+.260,.15, Math.atan2(-b.dz,b.dx),.62);
    }else {
      a.round(...locate(b,x,y+.249,.146),.100,.019,china,12,.088);
      a.round(...locate(b,x,y+.275,.146),.075,.037,baked,12,.069);
      a.round(...locate(b,x,y+.304,.146),.067,.019,cream,12,.066);
      a.oval(...locate(b,x,y+.321,.132),.028,.024,.025,raspberry,9,5);
    }
  }
}

function saleCounter(c:Joinery,i:Item){
  const {a,y,mill,s}=c,{b,depth:d}=i,w=b.width,top=y+.991,face=-d*.50;
  a.block(b,0,y+.082,0,w-.112,.132,d-.096,steelFeet);
  a.block(b,0,y+.525,0,w-.047,.852,d-.036,navy);
  a.block(b,0,top-.035,0,w,.070,d,offwhite);
  const n=Math.round(w/.63), pitch=w/n;
  for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*pitch;
    a.block(b,x,y+.546,face+.034,pitch-.03,.605,.046,walnut);
    a.block(b,x,y+.546,face+.002,pitch-.073,.533,.019,navy);
  }
  pastries(a,b,w,d,top);
  terminal(a,b,w*.321,top,.013);
  const u=w*.321;
  a.block(b,u,y+.540,face+.005,.935,.344,.025,chalk);
  mill.print.suppliedSign(s.id,a,b,u,y+.540,face-.010,.302);
  for(let j=0;j<3;j++){
    const x=w*.134+j*.324;
    a.block(b,x,top+.083,.016,.208,.166,.225,j%2?navy:offwhite);
    a.block(b,x,top+.17,.016,.212,.028,.229,walnut);
  }
}

function backbar(c:Joinery,i:Item){
  const {a,y,mill,s}=c,{b,depth:d,number:n}=i,w=b.width, at=y+.944;
  a.block(b,0,y+.498,0,w-.042,.836,d-.039,walnut);
  a.block(b,0,at-.035,0,w,.069,d,offwhite);
  a.block(b,0,y+1.963,d*.5-.069,w-.018,2,.092,plaster);
  const columns=Math.round(w/.518);
  for(let j=0;j<columns;j++){
    const x=(j+.5-columns*.5)*w/columns;
    a.block(b,x,y+.535,-d*.5+.014,w/columns-.022,.737,.041,j%3?walnut:amber);
    a.block(b,x+.074,y+.713,-d*.5+.002,.112,.019,.024,brass);
  }
  const p=w*.206;
  if(n===0)c.put('PAULIER espresso',a=>coffeeMachine(a,true),b,-p,at,-.035,.83,.91,.82);
  else c.put('PAULIER prep basin',basin,b,-p,at,-.037,.78,.9,.75);
  for(let j=0;j<3;j++){
    const h=y+1.286+j*.423, span=w*.465;
    a.block(b,p,h,.145,span,.048,.455,walnut);
    a.block(b,p,h-.031,-.078,span-.041,.018,.036,lamp);
    a.block(b,p,h+.038,-.069,span-.11,.019,.018,brass);
    for(let k=-1;k<=1;k++){
      const x=p+k*span*.281;
      if(n===0)bread(a,b,x,h+.028,.132,Math.atan2(-b.dz,b.dx)+k*.09, j%2?.69:1.12);
      else a.round(...locate(b,x,h+.072,.145),.096,.091,j%2?china:cream,13,.075);
    }
  }
  if(n===1){
    a.block(b,-p,y+2.127,d*.5-.122,w*.384,.591,.034,chalk);
    mill.print.suppliedSign(s.id,a,b,-p,y+2.127,d*.5-.141,Math.min(.514,(w*.384-.05)/3));
  }
}

function chair(a:Atelier,b:Bay,u:number,y:number,z:number,side:number){
  for(const k of [-1,1])for(const j of [-1,1])
    a.beam(locate(b,u+k*.185,y+.017,z+j*.179),locate(b,u+k*.169,y+.411,z+j*.146),.028,.03,walnut);
  form(a,b,u,y+.46,z,[[-.062,.198,.158],[-.021,.222,.181],[0,.211,.170]],blue,14,.49);
  a.block(b,u,y+.635,z+side*.173,.402,.379,.047,blue);
  a.block(b,u,y+.819,z+side*.171,.410,.045,.052,walnut);
  for(let j=-2;j<=2;j++)a.block(b,u+j*.067,y+.647,z+side*.145,.009,.287,.008,navy);
}

function dining(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d,number:n}=i,top=y+.778;
  a.round(...locate(b,0,y+.021,0),.246,.042,steelFeet,12,.229);
  a.round(...locate(b,0,y+.394,0),.062,.714,steelFeet,10,.054);
  form(a,b,0,top,0,[[-.087,.578,.332],[-.059,.613,.370],[-.026,.623,.389],[0,.613,.380]],offwhite,20,.49);
  for(const side of [-1,1])chair(a,b,0,y,side*Math.min(d*.329,.652),side);
  a.round(...locate(b,-.204,top+.013,.056),.131,.026,china,15,.119);
  if(n%2===0)croissant(a,b,-.204,top+.029,.058);
  else eclair(a,b,-.204,top+.029,.058,1);
  a.round(...locate(b,.234,top+.010,.006),.083,.021,china,14,.07);
  form(a,b,.234,top+.020,.006,[[0,.041,.041],[.015,.045,.045],[.075,.055,.055],[.081,.052,.052],
    [.079,.045,.045],[.058,.038,.038]],china,15,1,false);
  a.round(...locate(b,.234,top+.093,.006),.043,.008,chocolate,14,.039);
  a.tube(locate(b,.281,top+.089,.006),locate(b,.307,top+.071,.006),.008,china,8);
  a.tube(locate(b,.307,top+.071,.006),locate(b,.279,top+.046,.006),.008,china,8);
}

export function paulierItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==paulierUnit)return false;
  switch(i.kind){
    case 'kitchen':backbar(c,i);return true;
    case 'counter':saleCounter(c,i);return true;
    case 'table':dining(c,i);return true;
    default:return false;
  }
}
