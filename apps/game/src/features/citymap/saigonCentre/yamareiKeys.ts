import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const yamareiUnit='L3-16';
const base=axis(0,0);
const cherry=veneer(0xb98b68), sapwood=veneer(0xd0ab86), deep=veneer(0x694c3f);
const ebony=paint(0x29272c,Finish.enamel,.43), charcoal=paint(0x424149,Finish.enamel,.53);
const aubergine=paint(0x3f3449,Finish.enamel,.54);
const stone=paint(0xede0cf,Finish.honedTile,.62), ivory=paint(0xf2eadd,Finish.enamel,.44);
const felt=paint(0x666069,Finish.textile,.85), smoked=paint(0x57444a,Finish.textile,.78);
const brass=steel(0xac9274,.50), nickel=steel(0xa5a39f,.54);
const beam=light(0xffead7,1.46);
const plane=paint(0x9a9d9e,Finish.enamel,.48);
const display=paint(0x48545b,Finish.enamel,.44);
const fixedBack=paint(0xd6bca4,Finish.enamel,.58);
export function yamareiScheme(s:Scheme):Scheme {
  return {...s,fascia:aubergine,logo:0xffead3,trim:brass,lining:stone,end:cherry,floor:stone,
    cabinetry:cherry,top:ivory,backing:fixedBack,fabric:felt,lamp:beam,ceiling:ivory};
}

const instrumentForms=[
  {keys:21,width:.71,depth:.304,console:false},
  {keys:35,width:1.02,depth:.35,console:false},
  {keys:52,width:1.285,depth:.418,console:true},
] as const;
const semitoneAfter=[true,true,false,true,true,true,false];
/** Static display instruments: actual staggered dark/ivory key geometry,
 * not a repeating piano texture or a gameplay input. Furniture dimensions
 * remain independent of these supported stock models. */
export function yamareiInstrument(a:Atelier,type:number,lighter=false) {
  const {keys,width:w,depth:d,console}=instrumentForms[type%3];
  const carcass=lighter?charcoal:ebony,side=console?cherry:lighter?plane:charcoal;
  const low=console?.067:.040,front=-d*.5;
  a.block(base,0,low*.5,0,w,low,d,carcass);
  a.block(base,0,low+.012,front+.091,w-.048,.024,.184,ebony);
  for(const k of [-1,1]){
    a.block(base,k*(w/2-.019),low+.014,0,.037,.038,d-.015,side);
    a.block(base,k*(w/2-.066),.007,d*.299,.055,.014,.049,smoked);
    a.block(base,k*(w/2-.066),.007,-d*.319,.055,.014,.048,smoked);
  }
  const start=-w/2+.043, pitch=(w-.086)/keys;
  for(let i=0;i<keys;i++){
    const u=start+(i+.5)*pitch,keyZ=front+.102;
    a.block(base,u,low+.024,keyZ,pitch-.0013,.016,.161,ivory);
    a.block(base,u,low+.015,keyZ-.081,pitch-.002,.010,.008,stone);
    if(i!==keys-1&&semitoneAfter[(i+(console?5:0))%7]){
      a.block(base,u+pitch*.5,low+.038,front+.141,pitch*.623,.021,.092,charcoal);
      a.block(base,u+pitch*.5,low+.049,front+.143,pitch*.49,.004,.082,ebony);
    }
  }
  // A sunken strip behind the keys leaves key-to-panel height separation.
  const back=front+.212+(d-.23)*.47;
  a.block(base,0,low+.021,back,w-.080,.041,d-.207,carcass);
  if(console) {
    a.block(base,0,low+.062,d*.316,w-.076,.045,d*.315,deep);
    a.block(base,0,low+.088,d*.37,w-.105,.014,d*.221,cherry);
    a.block(base,0,low+.073,d*.149,w-.146,.018,.023,brass);
  } else {
    a.block(base,0,low+.043,back,.162,.009,.054,display);
    for(let j=0;j<5;j++)
      a.block(base,(j-2)*.028,low+.049,back-.003,.014,.003,.004,plane);
    for(const k of [-1,1]){
      a.block(base,k*w*.309,low+.043,back,w*.196,.011,.067,felt);
      for(let j=0;j<5;j++)a.block(base,k*w*.309,low+.049,back+(j-2)*.010,w*.167,.003,.004,charcoal);
    }
    for(let j=0;j<3;j++){
      const x=-w*.161+j*.038;
      a.round(x,low+.047,back,.010,.010,nickel,9);
    }
  }
}
function instrument(c:Joinery,b:Bay,u:number,y:number,v:number,type:number,pale:boolean,scale=1,yaw=0){
  c.put('YAMAREI instrument '+type+' '+pale,a=>yamareiInstrument(a,type,pale),b,u,y,v,scale,scale,scale,yaw);
}

function musicCard(c:Joinery,b:Bay,u:number,y:number,v:number,large=false){
  const {a}=c, w=large?.375:.266,h=large?.241:.173;
  a.block(b,u,y+.017,v,w+.035,.035,.13,deep);
  // Thin folded display card and unlettered staff; never presented as an interactive chart.
  a.block(b,u,y+h*.52+.037,v+.041,w,h,.018,ivory);
  a.block(b,u,y+h*.49+.04,v+.030,w*.009,h*.831,.011,stone);
  for(const k of [-1,1])for(let j=0;j<5;j++)
    a.block(b,u+k*w*.235,y+h*.49+(j-2)*.014+.039,v+.030,w*.37,.002,.004,smoked);
  for(const k of [-1,1])for(let j=0;j<3;j++)
    a.block(b,u+k*w*.24+(j-1)*w*.084,y+h*.47+(j%2)*.027+.032,v+.029,.008,.006,.004,aubergine);
}

function enclosure(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const z=d*.5,end=Math.min(y+2.824,c.soffit-.29),height=end-y;
  a.block(b,0,y+height/2,z-.049,w-.022,height,.094,cherry);
  a.block(b,0,y+.199,0,w-.033,.397,d-.027,deep);
  a.block(b,0,end-.116,0,w-.027,.229,d-.035,aubergine);
  a.block(b,0,end-.236,-z+.062,w-.122,.015,.029,beam);
  if(number<2)mill.print.suppliedSign(yamareiUnit,a,b,0,end-.114,-z+.012,.197);
  else mill.print.sign(a,b,0,end-.109,-z+.012,w-.293,.110,number%2?'STUDIO KEYS':'DIGITAL PIANOS',0xf1dfcb,3,.43);
  const modules=w>4?2:1,pitch=(w-.086)/modules;
  for(let j=0;j<modules;j++){
    const u=(j-(modules-1)*.5)*pitch;
    a.block(b,u,y+1.432,z-.109,pitch-.071,1.991,.033,number%2?sapwood:charcoal);
    for(let k=0;k<7;k++)
      a.block(b,u+(k-3)*pitch*.117,y+1.437,z-.129,.027,1.918,.024,number%2?cherry:deep);
    a.block(b,u-pitch*.487,y+1.425,.018,.037,2.065,d-.093,deep);
    for(let row=0;row<2;row++){
      const h=y+.651+row*.749;
      a.block(b,u,h-.031,-.023,pitch-.104,.061,d-.147,ivory);
      a.block(b,u,h-.071,-z+.067,pitch-.16,.014,.027,beam);
      if(row===0){
        instrument(c,b,u-pitch*.151,h+.001,-.024,(number+j)%3,false,.96,j%2?-.08:.08);
        musicCard(c,b,u+pitch*.27,h+.002,.011,number<2);
      }else{
        for(const k of [-1,1])
          instrument(c,b,u+k*pitch*.227,h+.001,-.031,0,k>0,.91,k*.12);
      }
    }
  }
}

function displayBay(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const crown=y+.727,front=-d*.5+.013;
  a.block(b,0,y+.343,0,w-.039,.688,d-.038,aubergine);
  a.block(b,0,crown-.018,0,w-.023,.048,d-.023,cherry);
  a.block(b,0,y+.375,front,w-.232,.341,.031,deep);
  mill.print.suppliedSign(yamareiUnit,a,b,0,y+.375,front-.017,.226);
  a.block(b,0,crown+.023,.006,w*.713,.046,Math.min(.504,d-.163),ivory);
  instrument(c,b,0,crown+.048,-.012,number===6?2:number===7?1:2,number===7,1.05,number===7?.11:-.064);
  if(number!==9){musicCard(c,b,w*.335,crown+.009,.063,number===6);return;}
  for(const k of [-1,1]){
    const u=k*w*.319;
    a.block(b,u,crown+.058,.093,.363,.116,.362,deep);
    a.block(b,u,crown+.118,.093,.357,.024,.356,ivory);
    instrument(c,b,u,crown+.132,-.003,0,k>0,.521,k*.15);
  }
}

function till(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  const nose=-d*.5+.009;
  a.block(b,0,y+.472,0,w-.035,.941,d-.025,deep);
  a.block(b,0,y+.955,0,w-.024,.067,d-.015,ivory);
  a.block(b,0,y+.520,nose,w-.219,.334,.028,aubergine);
  mill.print.suppliedSign(yamareiUnit,a,b,0,y+.52,nose-.016,.234);
  terminal(a,b,w*.164,y+.991,.018);
  musicCard(c,b,-w*.306,y+.99,-.028,true);
}

export function yamareiItem(c:Joinery,i:Item){
  if(c.s.id!==yamareiUnit)return false;
  if(i.kind==='wall')enclosure(c,i);
  else if(i.kind==='plinth')displayBay(c,i);
  else if(i.kind==='cash')till(c,i);
  else return false;
  return true;
}
