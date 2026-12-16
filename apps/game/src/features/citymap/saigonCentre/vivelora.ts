import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { terminal,type Joinery } from './casework';
import { rotated,type Item } from './fit';
import { arc,form } from './forms';
import type { Scheme } from './shopStyles';

export const viveloraUnit='L2-43';
const cream=paint(0xf1e7d4,Finish.stone,.57);
const bone=paint(0xf4ebdc,Finish.enamel,.54);
const pumice=paint(0xc0a48e,Finish.stone,.61);
const plum=paint(0x532c43,Finish.enamel,.48);
const claret=paint(0x70465b,Finish.enamel,.52);
const rose=paint(0xb98994,Finish.textile,.87);
const linen=paint(0xe5c9af,Finish.textile,.83);
const ash=veneer(0xc19b79);
const stem=steel(0xaa8b73,.58);
const warm=light(0xffe3c7,1.31);
const charcoal=paint(0x3e3234,Finish.enamel,.52);

export function viveloraScheme(s:Scheme):Scheme{
  return {...s,fascia:plum,logo:0xffefd6,trim:stem,lining:cream,backing:pumice,end:claret,
    cabinetry:ash,top:cream,floor:cream,ceiling:bone,lamp:warm,fabric:linen,
    swatch:[0x70465b,0xb98994,0xc19b79,0xe5c9af,0x3e3234]};
}

const toeX=[-.147,-.137,-.113,-.081,-.043,-.008,.030,.069,.103,.132,.143];
const baseWidth=[.012,.034,.048,.052,.046,.039,.033,.037,.038,.027,.009];
const squareWidth=[.034,.046,.052,.052,.047,.040,.035,.037,.038,.028,.009];
const fabric=[
  [0xb58487,0x58384a,0xdbc6a8],
  [0x25232a,0xaf8c77,0xc4a6aa],
  [0xab9c8b,0x7e475c,0xd8bc9b],
] as const;

function flat(a:Atelier,style:number,edition:number){
  const square=style===1, maryJane=style===2;
  const cloth=paint(fabric[style][edition%3],Finish.textile,.81);
  const rim=edition===1?charcoal:plum;
  const weave=paint([0xe5c9af,0x97818c,0xeed7bc][edition%3],Finish.textile,.85);
  const sole=paint(edition===1?0x473737:0xa0876f,Finish.enamel,.63);
  const lining=paint(0xd1aa99,Finish.textile,.80);
  const stack=square?.013:.011;
  const at=(j:number,k:number,side:number):V3=>{
    const x=toeX[j]+(square&&j===0?.006:0), w=(square?squareWidth:baseWidth)[j];
    const rise=j<2?(2-j)*.0025:0;
    const collar=j<=4?[.016,.029,.037,.042,.043][j]:[.036,.027,.030,.046,.055,.046][j-5];
    const y=[0,.005,stack,collar,collar-.005,.016,stack+.002][k]+rise;
    const scale=[.81,.98,1.021,.888,.754,.742,.71][k];
    return [x,y,side*w*scale];
  };
  for(let j=1;j<toeX.length;j++){
    const open=j>=5;
    for(const side of [-1,1]){
      for(let h=0;h<(open?6:3);h++){
        const skin=h<2?sole:h===2?cloth:h===3?rim:lining;
        const pts=[at(j-1,h,side),at(j,h,side),at(j,h+1,side),at(j-1,h+1,side)] as const;
        if(side>0)a.quad(...pts,skin);
        else a.quad(pts[3],pts[2],pts[1],pts[0],skin);
      }
    }
    const h=open?6:3;
    a.quad(at(j-1,h,1),at(j,h,1),at(j,h,-1),at(j-1,h,-1),open?lining:cloth);
    a.quad(at(j-1,0,-1),at(j,0,-1),at(j,0,1),at(j-1,0,1),sole);
    if(j===5){
      a.quad(at(4,3,-1),at(4,3,1),at(4,6,1),at(4,6,-1),rim);
    }
  }
  for(const j of [0,toeX.length-1]){
    const side=j===0?1:-1;
    for(let h=0;h<3;h++)
      a.quad(at(j,h,-side),at(j,h,side),at(j,h+1,side),at(j,h+1,-side),h<2?sole:cloth);
  }
  for(const side of [-1,1]){
    for(let j=6;j<toeX.length;j++)
      a.tube(at(j-1,3,side),at(j,3,side),.0024,rim,5);
  }
  // Small diagonal threads follow the closed vamp surface; the top cutout
  // stays open rather than painting black fill on an opaque box.
  for(let j=1;j<=3;j++){
    const [x,h,z]=at(j,3,1),[x2,h2,z2]=at(j+1,3,1);
    for(let k=-2;k<=2;k++)a.tube([x,h+.002,k*z*.34],[x2,h2+.002,(k+.24)*z2*.34],.0016,weave,4);
  }
  if(maryJane){
    const root=axis(0,0);
    a.beam([-.010,.033,-.043],[-.004,.047,0],.013,.003,rim);
    a.beam([-.004,.047,0],[.002,.035,.043],.013,.003,rim);
    a.block(root,.001,.042,.036,.018,.008,.013,stem);
  }
}

function pair(c:Joinery,b:Item['b'],u:number,y:number,v:number,t:number,k:number,scale=1,ang=.11){
  for(const side of [-1,1]){
    c.put(`VIVELORA ${t===0?'almond ballet':t===1?'square toe':'knit strap'} ${k%3}`,a=>flat(a,t,k),
      b,u+side*.043,y,v+side*.065,scale,scale,scale,ang+side*.078);
  }
}

function shoeWall(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const z=d*.5, middle=z-.111, n=Math.max(2,Math.round(w/1.703)), span=(w-.115)/n;
  a.block(b,0,y+1.411,z-.056,w-.025,2.821,.106,ash);
  a.block(b,0,y+.191,0,w-.035,.352,d-.031,claret);
  a.block(b,0,y+.381,0,w-.026,.032,d-.025,cream);
  const markY=y+2.651;
  a.block(b,0,markY,.001,w-.026,.296,d-.040,plum);
  a.block(b,0,markY-.154,-z+.044,w-.104,.011,.027,warm);
  if(number<2)mill.print.suppliedSign(viveloraUnit,a,b,0,markY,-z+.016,.228);
  else mill.print.sign(a,b,0,markY,-z+.017,1.58,.131,number===2?'KNIT FIT':'FLEXIBLE FLATS',0xf2d7c3,1,.23);
  for(let j=0;j<n;j++){
    const x=(j-(n-1)*.5)*span, focal=(j+number)%3===0;
    a.block(b,x,y+1.497,middle,span-.045,2.122,.042,focal?claret:bone);
    if(focal){
      const turn=rotated(b,x,middle-.025,span);
      arc(a,turn,0,y+1.741,0,span*.365,.62,.018,ash,18,0,Math.PI);
    }
    const count=Math.min(4,Math.floor(span/.425));
    for(let row=0;row<4;row++){
      const h=y+.533+row*.495;
      a.block(b,x,h-.019,-.024,span-.11,.038,d-.129,cream);
      a.block(b,x,h-.042,-z+.057,span-.15,.014,.033,warm);
      for(let k=0;k<count;k++){
        const u=x+(k-(count-1)*.5)*(span-.16)/count;
        const style=(number+row+k)%3, edition=(row+j*2+k*k)%3;
        pair(c,b,u,h,-d*.071,style,edition,.94+k%2*.044,-.215+k*.081);
      }
    }
  }
  for(let j=0;j<=n;j++){
    const x=(j-n*.5)*span;
    a.block(b,x,y+1.423,0,.031,2.068,d-.062,ash);
  }
}

function windowPlinth(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const top=y+.506,bold=number%2===0;
  a.block(b,0,y+.095,0,w-.091,.161,d-.082,plum);
  form(a,b,0,y,0,[[.15,w*.5-.038,d*.5-.036],[.499,w*.5-.028,d*.5-.022]],bold?linen:claret,20,.23);
  a.block(b,0,top,0,w,.033,d,cream);
  mill.print.suppliedSign(viveloraUnit,a,b,0,y+.322,-d*.5+.014,.196);
  for(const side of [-1,1]){
    const u=side*w*.232, rise=side===1?.214:.107;
    a.block(b,u,top+rise*.5+.017,.071,.431,rise,.382,side===1?plum:ash);
    a.block(b,u,top+rise+.019,.071,.409,.038,.355,cream);
    pair(c,b,u,top+rise+.040,.071,side===1?1:0,bold?2:0,1.18,side*.22);
  }
}

function fittingSeat(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d}=i,w=b.width;
  for(const k of [-1,1])for(const j of [-1,1]){
    const u=k*(w*.5-.123),v=j*(d*.5-.139);
    a.beam(locate(b,u,y+.028,v),locate(b,u*.95,y+.342,v*.94),.043,.049,ash);
  }
  a.block(b,0,y+.314,0,w-.077,.104,d-.063,ash);
  form(a,b,0,y,0,[[.354,w*.5-.039,d*.5-.035],[.374,w*.5-.011,d*.5-.012],
    [.434,w*.5-.008,d*.5-.009],[.462,w*.5-.033,d*.5-.028]],rose,24,.26);
  for(let j=-3;j<=3;j++)
    a.face(b,j*w*.128,y+.402,-d*.5+.014,.008,.049,plum);
  // A slight fabric-edged cushion separatrix is inside the old seat perimeter.
  a.block(b,0,y+.461,0,.018,.009,d*.819,rose);
}

function till(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+1.009,v=-d*.5;
  a.block(b,0,y+.087,0,w-.102,.132,d-.087,plum);
  a.block(b,0,y+.498,0,w-.055,.844,d-.048,ash);
  a.block(b,0,top-.042,0,w,.083,d,cream);
  a.block(b,0,y+.540,v+.006,w*.774,.390,.024,claret);
  mill.print.suppliedSign(viveloraUnit,a,b,0,y+.54,v-.010,Math.min(.298,(w*.774-.09)/3));
  terminal(a,b,-w*.167,top,-.018);
  for(const j of [0,1]){
    const x=w*.274+j*.223;
    a.block(b,x,top+.045,.026,.212,.086,.197,j===1?plum:bone);
    a.block(b,x,top+.092,.026,.215,.024,.201,j===1?bone:plum);
    a.block(b,x,top+.105,.026,.038,.004,.136,stem);
  }
}

export function viveloraItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==viveloraUnit)return false;
  switch(i.kind){
    case 'wall':shoeWall(c,i);return true;
    case 'plinth':windowPlinth(c,i);return true;
    case 'seat':fittingSeat(c,i);return true;
    case 'cash':till(c,i);return true;
    default:return false;
  }
}
