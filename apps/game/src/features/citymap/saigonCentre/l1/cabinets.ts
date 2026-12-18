import { Finish, glass, light, locate, paint, steel, veneer, type Skin } from '../atelier';
import type { Joinery } from '../casework';
import type { Bay } from '../geometry';
import { jewelLine } from './bijoux';
import { houseFragrance, perfumeShelf } from './parfums';

const brass=steel(0xb3915c,.302), gold=steel(0xd6b27c,.194), chrome=steel(0xaeb4b5,.271);
const dark=veneer(0x463127), shadow=paint(0x302924,Finish.enamel,.518);
const silk=paint(0xdbceb5,Finish.fabric,.743), parchment=paint(0xf0e5cf,Finish.fabric,.69);
const navy=paint(0x343c47,Finish.fabric,.727);
const jade=paint(0x2b4337,Finish.fabric,.723), ivory=paint(0xe9dec9,Finish.marble,.309);
const topaz=glass(0xb6c7c4,.36), diffuser=light(0xffebcd,1.42);

function specification(id:string):[Skin,Skin,Skin] {
  switch(id){
    case 'L1-04':return [gold,dark,parchment];
    case 'L1-05':return [brass,veneer(0x96683f),parchment];
    case 'L1-06':return [gold,paint(0x462226,Finish.enamel,.38),silk];
    case 'L1-10':return [brass,paint(0x492125,Finish.enamel,.368),silk];
    case 'L1-14':return [chrome,shadow,parchment];
    case 'L1-16':return [brass,dark,jade];
    case 'L1-22':return [gold,jade,parchment];
    default:return [chrome,navy,silk];
  }
}

export function displayWall(c:Joinery) {
  const {s}=c;
  return houseFragrance(s.id)||s.id==='L1-04'||s.id==='L1-10'||s.id==='L1-22'||s.id==='L1-30';
}

/** The drawer and shelf hardware is inset in the old 660 / 710 mm cases.
 * Campaign bays still use their existing drawings and supplied lettering. */
export function displayLining(c:Joinery,b:Bay,d:number,h:number){
  const {a,y,s}=c,w=b.width,top=h-.171,low=.389,back=d/2-.078,front=-d*.5;
  const [trim,frame,lining]=specification(s.id);
  const colour=s.id==='L1-14'?ivory:frame;
  const mid=y+(top+low)/2;
  a.block(b,0,mid,back,w+.012,top-low,.017,frame);
  a.block(b,0,mid,back-.014,w-.068,top-low-.051,.013,lining);
  for(const sign of [-1,1]){
    const u=sign*(w*.5-.023);
    a.block(b,u,mid,back-.021,.009,top-low,.016,trim);
    a.block(b,u,mid,back-.033,.008,top-low-.028,.006,diffuser);
    const side=sign*(w/2+.04);
    a.block(b,side,y+h*.5,front+.009,.045,h-.034,.011,frame);
    a.block(b,side,y+h*.5,front+.0015,.007,h-.079,.004,trim);
    for(const shift of [-1,1])a.block(b,side+shift*.021,y+h*.5,front+.002,.003,h-.062,.003,trim);
    const drawer=sign*w*.25;
    a.block(b,drawer,y+.205,front+.034,w*.5-.006,.281,.029,colour);
    a.block(b,drawer,y+.207,front+.017,w*.5-.042,.237,.006,frame);
    const handle=(x:number,v:number)=>locate(b,drawer+x,y+.262,front+v);
    for(const k of [-1,1])a.tube(handle(.082*k,.015),handle(.082*k,.006),.0058,trim,10);
    a.tube(handle(-.096,.006),handle(.096,.006),.0058,trim,12);
    a.block(b,drawer,y+.33,front+.014,w*.5-.044,.002,.003,trim);
  }
  a.block(b,0,y+.042,front+.046,w,.051,.014,shadow);
  a.block(b,0,y+.07,front+.029,w,.008,.012,trim);
  a.block(b,0,y+h-.064,front+.007,w,.094,.012,frame);
  a.block(b,0,y+h-.109,front+.001,w,.005,.004,trim);
  a.block(b,0,y+h-.027,front+.001,w,.004,.004,trim);
}

export function shelfFittings(c:Joinery,b:Bay,d:number,y:number,key:number,level:number){
  const {a,s}=c,w=b.width;
  const [trim,frame]=specification(s.id);
  const edge=-d*.382;
  if(houseFragrance(s.id))perfumeShelf(c,b,y,d,level);
  else{
    a.block(b,0,y-.021,edge,w,.039,.013,topaz);
    a.block(b,0,y-.04,edge-.005,w,.006,.006,trim);
    a.block(b,0,y-.005,edge-.005,w,.003,.007,trim);
  }
  if(level>0)for(const sign of [-1,1]){
    const u=sign*(w*.5-.031);
    a.block(b,u,y-.046,.011,.034,.015,d*.721,trim);
    a.block(b,u,y-.061,d*.316,.035,.072,.049,trim);
    a.tube(locate(b,u,y-.076,d*.292),locate(b,u,y-.076,d*.284),.0054,shadow,10);
  }
  if(s.use==='jewels'){
    const v=.093;
    a.block(b,0,y+.016,v,w-.043,.03,.195,frame);
    a.block(b,0,y+.027,v-.098,w-.052,.004,.004,trim);
    a.block(b,0,y+.036,v,w-.045,.009,.185,s.id==='L1-22'?silk:navy);
    jewelLine(c,b,y+.041,v,w-.091,key+level);
  }
  if(s.use==='watch'){
    // A recessed, raised second step for the upright watch cushion.
    a.block(b,0,y+.013,.032,w-.027,.026,.304,frame);
    a.block(b,0,y+.025,.032,w-.027,.005,.303,trim);
    a.block(b,0,y+.035,.032,w-.036,.017,.294,s.id==='L1-04'?navy:silk);
  }
}
