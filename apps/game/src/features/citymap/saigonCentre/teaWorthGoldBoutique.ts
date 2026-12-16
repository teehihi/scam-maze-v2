import { Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const teaBoutiqueUnit='B2-21';
const green=paint(0x123d2b,Finish.enamel,.52,.045);
const walnut=veneer(0x855632);
const amber=veneer(0xc0955a);
const gilt=steel(0xb59854,.49);
const cream=paint(0xe8d6a7,Finish.stone,.58);
const ivory=paint(0xf4ebd5,Finish.ceramic,.29,.051);
const clay=paint(0x97514a,Finish.enamel,.43,.08);
const jade=paint(0x3d6b60,Finish.enamel,.43,.09);
const inkBlue=paint(0x375169,Finish.enamel,.47,.06);
const lamp=light(0xffe7bd,1.24);
const vitrine=glass(0xd9e4d3,.119);
const tins=[gilt,ivory,jade,clay,inkBlue,amber] as const;

export function teaBoutiqueScheme(s:Scheme):Scheme{
  return {...s,fascia:green,logo:0xffe6a8,lining:cream,backing:green,floor:cream,end:walnut,
    cabinetry:walnut,top:cream,trim:gilt,glazing:vitrine,lamp,fabric:green,swatch:[0xc0955a,0xe8d6a7,0x3d6b60,0x97514a,0x375169]};
}

function canister(a:Atelier,b:Bay,u:number,y:number,v:number,k:number,small=false){
  const r=small?.070:.087, h=small?.173:.226;
  const shell=tins[k%tins.length];
  form(a,b,u,y,v,[[0,r*.93,r*.93],[.016,r,r],[h-.025,r,r],[h-.01,r*.954,r*.954]],shell,16,.76);
  a.round(...locate(b,u,y+h-.003,v),r+.002,.021,gilt,16,r*.98);
  a.round(...locate(b,u,y+.022,v),r+.001,.013,gilt,16,r+.001);
  a.face(b,u,y+h*.556,v-r-.002,r*1.32,h*.413,cream);
  a.face(b,u,y+h*.62,v-r-.004,r*.79,.011,green);
  a.face(b,u,y+h*.49,v-r-.004,r*.65,.008,jade);
}

// Bone china merchandised on the counter, not a table setting.
function sampleSet(a:Atelier,b:Bay,u:number,y:number,v:number){
  a.round(...locate(b,u,y+.014,v),.127,.028,cream,16,.112);
  a.oval(...locate(b,u,y+.119,v),.099,.098,.091,ivory,18,7);
  a.round(...locate(b,u,y+.211,v),.060,.016,gilt,15,.067);
  a.round(...locate(b,u,y+.229,v),.059,.022,ivory,15,.067);
  a.oval(...locate(b,u,y+.251,v),.018,.016,.016,gilt,9,5);
  a.tube(locate(b,u-.081,y+.114,v),locate(b,u-.151,y+.148,v),.034,ivory,9,.024);
  a.tube(locate(b,u-.151,y+.148,v),locate(b,u-.183,y+.181,v),.025,ivory,8,.015);
  const at=(q:number)=>locate(b,u+.093+Math.sin(q)*.059,y+.132+Math.cos(q)*.059,v);
  for(let j=0;j<8;j++)a.tube(at(j*Math.PI/8),at((j+1)*Math.PI/8),.013,ivory,7);
  for(const side of [-1,1]){
    const x=u+side*.27;
    a.round(...locate(b,x,y+.011,v+.054),.076,.022,ivory,14,.057);
    form(a,b,x,y+.024,v+.052,[[0,.036,.036],[.011,.045,.045],[.076,.055,.055],[.083,.053,.053],
      [.082,.047,.047],[.055,.039,.039]],ivory,15,1,false);
    a.round(...locate(b,x,y+.108,v+.052),.053,.007,gilt,15,.051);
    a.tube(locate(b,x+.047,y+.092,v+.052),locate(b,x+.070,y+.079,v+.052),.008,ivory,8);
    a.tube(locate(b,x+.070,y+.079,v+.052),locate(b,x+.048,y+.051,v+.052),.008,ivory,8);
  }
}

function pack(a:Atelier,b:Bay,u:number,y:number,v:number,k:number){
  a.block(b,u,y+.039,v,.285,.078,.236,k%2?green:cream);
  a.block(b,u,y+.079,v,.286,.019,.238,k%2?cream:green);
  a.block(b,u+.045,y+.095,v,.053,.009,.219,gilt);
}

function teaDisplay(a:Atelier,b:Bay,w:number,d:number,y:number){
  // Freestanding low display remains wholly on the existing top.
  const span=Math.min(3.32,w*.61), u=-w*.12, v=-d*.026, rise=.472;
  a.block(b,u,y+.028,v,span,.052,d*.72,amber);
  a.block(b,u,y+.119,d*.184,span-.054,.137,d*.242,walnut);
  const gap=span/10;
  for(let j=0;j<10;j++){
    const x=u+((j+.5)-5)*gap;
    canister(a,b,x,y+.055,-d*.229,[0,1,0,2,0,3,0,4,0,5][j],j%4===1);
    if(j!==1 && j!==8)canister(a,b,x-.038,y+.188,d*.176,[1,2,0,3,1,4,0,2,5,0][j],j%3===2);
  }
  for(const side of [-1,1]){
    const x=u+side*(span*.5-.011);
    a.block(b,x,y+rise*.53,v,.016,rise,d*.725,vitrine);
    a.block(b,x,y+rise*.53,-d*.378,.021,rise,.024,gilt);
  }
  a.block(b,u,y+rise*.53,-d*.378,span,rise,.014,vitrine);
  a.block(b,u,y+rise+.031,v,span,.014,d*.725,vitrine);
  a.block(b,u,y+rise+.017,-d*.378,span,.019,.023,gilt);
  a.block(b,u,y+rise-.012,-d*.317,span-.071,.016,.026,lamp);
  for(let j=0;j<3;j++)pack(a,b,w*.276+j*.34,y,-d*.04,j);
}

function teaDivider(c:Joinery,i:Item) {
  const {a,mill,y}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,green);
  // Re-line both sides of the existing opaque screen; never add a new wall.
  for(const side of [-1,1]){
    const z=side*(d*.5+.003), reverse=side>0;
    a.face(b,0,y+1.233,z,Math.min(1.622,w-.193),1.371,cream,undefined,reverse);
    a.face(b,0,y+1.513,z+side*.002,1.434,.466,green,undefined,reverse);
    mill.print.suppliedSign(teaBoutiqueUnit,a,b,0,y+1.513,z+side*.004,.434,reverse);
    for(let j=-2;j<=2;j++){
      const x=j*.214;
      const base=1.009, height=.214+(j%2===0?.054:0);
      const v=z+side*.003;
      a.face(b,x,y+base,v,.158,height,tins[j+2],undefined,reverse);
      a.face(b,x,y+base+.093,v+side*.001,.169,.024,gilt,undefined,reverse);
      a.face(b,x,y+base-.029,v+side*.001,.108,.063,j===1?cream:ivory,undefined,reverse);
    }
    a.face(b,0,y+.768,z+side*.002,1.31,.012,gilt,undefined,reverse);
  }
}

/** Render only the existing island counters and two-sided divider. */
export function teaBoutiqueItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==teaBoutiqueUnit)return false;
  if(i.kind==='screen'){teaDivider(c,i);return true;}
  if(i.kind!=='counter')return false;
  const {a,mill,y}=c,{b,depth:d,number:n}=i,w=b.width,yTop=y+.975,z=-d*.5;
  a.block(b,0,y+.089,0,w-.096,.150,d-.088,gilt);
  a.block(b,0,y+.505,0,w-.033,.808,d-.041,walnut);
  a.block(b,0,yTop-.041,0,w,.082,d,cream);
  const count=6,pitch=w/count;
  for(let j=0;j<count;j++){
    const x=(j+.5-count*.5)*pitch;
    a.block(b,x,y+.532,z+.043,pitch-.049,.620,.046,gilt);
    a.block(b,x,y+.532,z+.024,pitch-.078,.588,.042,n===0?green:amber);
  }
  const u=n===0?-w*.12:w*.089,h=.303;
  a.block(b,u,y+.526,z+.007,h*3+.093,h+.065,.028,green);
  mill.print.suppliedSign(teaBoutiqueUnit,a,b,u,y+.526,z-.009,h);
  if(n===0) teaDisplay(a,b,w,d,yTop);
  else {
    terminal(a,b,-w*.296,yTop,.008);
    const x=w*.127;
    a.block(b,x,yTop+.017,0,1.015,.034,d*.665,amber);
    sampleSet(a,b,x,yTop+.038,.056);
    for(let j=0;j<3;j++){
      const at=w*.354+(j%2)*.254,zPack=(Math.floor(j/2)-.5)*.28;
      pack(a,b,at,yTop,zPack,j);
      if(j===1)pack(a,b,at,yTop+.10,zPack,2);
    }
  }
  return true;
}
