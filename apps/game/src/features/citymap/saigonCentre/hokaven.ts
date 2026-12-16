import { axis, Finish, light, locate, paint, steel, type Atelier } from './atelier';
import { terminal,type Joinery } from './casework';
import { rotated,type Item } from './fit';
import { makeShoe } from './footwear';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const hokavenUnit='L3-33';
const blue=paint(0x224b79,Finish.enamel,.51);
const trackBlue=paint(0x245a92,Finish.enamel,.56);
const navy=paint(0x14263b,Finish.enamel,.49);
const ivory=paint(0xecebe3,Finish.stone,.59);
const coolWhite=paint(0xf1f2e9,Finish.enamel,.56);
const perforation=paint(0xa7b6c2,Finish.enamel,.68);
const blueDot=paint(0x7294af,Finish.enamel,.60);
const rail=steel(0x718ca0,.54);
const lime=paint(0xb8d351,Finish.enamel,.51);
const lamp=light(0xe9f3ff,1.46);
const rubber=paint(0x394752,Finish.fabric,.79);
const grip=paint(0x1a303d,Finish.enamel,.68);
const blueGlow=light(0xbfdcfc,1.33);
const root=axis(0,0);

export function hokavenScheme(s:Scheme):Scheme{
  return {...s,fascia:navy,logo:0xf1f4db,trim:rail,lining:ivory,end:trackBlue,
    floor:ivory,cabinetry:navy,top:coolWhite,backing:blue,lamp,ceiling:coolWhite,
    fabric:blue,swatch:[0x224b79,0xb8d351,0xecebe3,0x718ca0,0x1a303d]};
}

const designs=[
  {title:'ROAD CUSHION',stock:[0xeaece6,0x6facde,0x24496c],lace:0x234465,sole:0xedecdc,ankle:.003,stack:.027},
  {title:'DAILY TRAINER',stock:[0x528cb7,0xb9d6da,0xe4cba5],lace:0xb8d351,sole:0xdfe8e9,ankle:.008,stack:.019},
  {title:'TRAIL GRIP',stock:[0x6d8194,0x829758,0xa28774],lace:0xeea179,sole:0xcac3a9,ankle:.017,stack:.027},
] as const;

function runner(a:Atelier,style:number,edition:number){
  const k=designs[style];
  const tone=k.stock[edition%k.stock.length];
  // Separate thick foam rocker and rubber ground-contact pads. Toe spring
  // rises away from the peg, while the rear heel remains seated on its pad.
  for(let j=0;j<11;j++){
    const x=-.139+j*.026, w=.032+.019*Math.sin(Math.PI*(j+.45)/11), rise=j<2?.010*(2-j):0;
    a.block(root,x,k.stack*.49+rise,0,.029,k.stack,w*2,paint(k.sole,Finish.enamel,.57));
    if(style===2 && j>1){
      for(const sign of [-1,1])
        a.block(root,x,.007,sign*w*.54,.018,.013,.020,grip);
    }else if(j>1){
      a.block(root,x,.005,0,.021,.010,w*1.78,rubber);
    }
  }
  const staged=axis(0,0);
  // Footwear mesh uses the stock sole datum; the visible platform sits
  // alongside its lower profile rather than duplicating that mesh.
  makeShoe(a,style,{upper:tone,tape:k.lace,sole:k.sole,ankle:k.ankle});
  a.block(staged,.091,.034,0,.037,.020,.087,paint(k.sole,Finish.enamel,.65));
}

function shoe(c:Joinery,b:Item['b'],u:number,y:number,v:number,style:number,edition:number,yaw:number,scale=1){
  c.put(`HOKAVEN ${designs[style].title} ${edition%3}`,a=>runner(a,style,edition),b,u,y,v,scale,scale,scale,yaw);
}

function pegWall(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const z=d*.5, cols=5, gap=(w-.272)/cols, front=-z+.056;
  const zone=number===0?0:number===1?2:number%3;
  const blueWall=number===0||number===1||number===4, backdrop=blueWall?trackBlue:coolWhite;
  a.block(b,0,y+1.438,z-.057,w-.019,2.876,.105,navy);
  a.block(b,0,y+1.424,z-.119,w-.118,2.564,.033,backdrop);
  a.block(b,0,y+.162,0,w-.035,.29,d-.049,navy);
  a.block(b,0,y+.316,0,w-.030,.039,d-.030,ivory);
  a.block(b,0,y+2.742,0,w-.027,.252,d-.035,navy);
  a.block(b,0,y+2.601,front+.017,w-.118,.015,.032,lamp);
  if(number<2)mill.print.suppliedSign(hokavenUnit,a,b,0,y+2.748,front-.047,.218);
  else mill.print.sign(a,b,0,y+2.742,front-.047,1.87,.138,designs[zone].title,0xe9f1f1,3,.29);
  const dot=blueWall?blueDot:perforation;

  for(let row=0;row<4;row++){
    const h=y+.524+row*.487;
    for(let j=0;j<cols;j++){
      const x=(j-(cols-1)*.5)*gap;
      for(const side of [-1,1])for(const rise of [-.089,.058,.205]){
        a.face(b,x+side*gap*.35,h+rise,z-.138,.022,.022,dot);
      }
      const style=(zone+(row===3 && j===2?1:0))%3, edit=(number+row+j*j)%3;
      const gapV=d*.255;
      a.block(b,x,h-.018,-d*.045,Math.min(.379,gap-.103),.036,d*.757,ivory);
      a.beam(locate(b,x-gap*.171,h-.034,-gapV),locate(b,x-gap*.171,h-.034,z-.134),.014,.014,rail);
      a.beam(locate(b,x+gap*.171,h-.034,-gapV),locate(b,x+gap*.171,h-.034,z-.134),.014,.014,rail);
      shoe(c,b,x,h,-d*.083,style,edit,-.31+(j%3)*.27,.97+(j%2)*.07);
    }
  }
  for(const side of [-1,1])
    a.block(b,side*(w*.5-.041),y+1.44,0,.067,2.806,d-.035,navy);
}

function windowPodium(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width, road=number===6;
  const base=road?.312:.344,tone=road?trackBlue:navy;
  a.block(b,0,y+base*.5,0,w-.034,base,d-.045,navy);
  a.block(b,0,y+base+.021,0,w,.042,d,ivory);
  a.block(b,0,y+.067,-d*.5+.017,w-.107,.023,.019,blueGlow);
  mill.print.suppliedSign(hokavenUnit,a,b,0,y+.153,-d*.5+.006,.151);
  const top=y+base+.042,h=road?.568:.654;
  for(const side of [-1,1]){
    const u=side*w*.218, step=side===1?.099:0;
    a.block(b,u,top+(h+step)*.5+.027,.048,.112,h+step,.144,rail);
    a.block(b,u,top+h+step+.041,.048,.371,.048,.479,tone);
    a.block(b,u,top+h+step+.065,.048,.323,.025,.438,ivory);
    a.block(b,u,top+h+step+.069,-.19,.124,.017,.012,lime);
    shoe(c,b,u,top+h+step+.080,.035,road?0:2,side===1?1:0,side*.311,1.32);
  }
}

function fittingCheckout(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+1.009,edge=-d*.5;
  a.block(b,0,y+.486,0,w-.052,.866,d-.036,navy);
  a.block(b,0,y+.081,0,w-.042,.101,d-.022,rail);
  a.block(b,0,top-.04,0,w,.08,d,ivory);
  a.block(b,0,y+.530,edge+.005,w*.801,.417,.021,blue);
  mill.print.suppliedSign(hokavenUnit,a,b,0,y+.53,edge-.008,Math.min(.324,(w*.8-.074)/3));
  a.block(b,0,y+.829,edge+.018,w-.102,.020,.027,lime);
  terminal(a,b,-w*.209,top,-.047);
  // Passive fitting gauge on the actual counter; no floor or interaction change.
  const u=w*.246;
  a.block(b,u,top+.028,.022,.497,.051,.379,navy);
  a.block(b,u,top+.058,.022,.464,.018,.344,trackBlue);
  for(let j=-3;j<=3;j++){
    const z=.023+j*.037;
    a.block(b,u-.185,top+.071,z,.044,.009,.006,ivory);
    a.block(b,u+.185,top+.071,z,.044,.009,.006,ivory);
  }
  const fl=rotated(b,u,.024,.23);
  form(a,fl,0,top+.066,0,[[0,.054,.141],[.007,.054,.141]],rubber,13,.81);
  mill.print.sign(a,b,u,top+.088,-.199,.406,.052,'FIT CHECK',0xebede9,3,.18);
}

export function hokavenItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==hokavenUnit)return false;
  switch(i.kind){
    case 'wall':pegWall(c,i);return true;
    case 'mannequin':windowPodium(c,i);return true;
    case 'cash':fittingCheckout(c,i);return true;
    default:return false;
  }
}
