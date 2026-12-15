import { axis, Finish, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { carryOn } from './clothing';
import type { Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const rivageUnit = 'L1-18';
const oak = veneer(0xd7c9b0);
const white = paint(0xefebe3, Finish.enamel, .56);
const bronze = steel(0x716b56, .44);
const lamp = light(0xffe7c9, 1.06);
const cloth = [0x2b3035, 0x46504a, 0x344453, 0x5c483b].map(n => paint(n, Finish.fabric, .79));
const shell = [0x383c40, 0x5e6266, 0xa5a5a2, 0x57645e].map(n => paint(n, Finish.enamel, .39, .31));

export function rivageScheme(s:Scheme):Scheme {
  return {...s, floor:oak, lining:white, cabinetry:white, top:white, backing:white, lamp, ceiling:white};
}

function travel(c:Joinery,b:Bay,u:number,y:number,v:number,i:number,scale:number) {
  const variant=i%8, color=variant%4;
  c.put('L1 Rivage travel '+variant,a=>{
    if(variant%2===0) {
      carryOn(a,axis(0,0),0,shell[color],.668);
      return;
    }
    const textile=cloth[color], piping=steel(0x22282b,.53);
    a.box(0,.069,0,.298,.138,.175,textile);
    a.oval(0,.259,0,.173,.246,.117,textile,12,9);
    a.oval(0,.184,-.079,.135,.131,.068,textile,10,7);
    a.box(0,.255,-.137,.201,.009,.009,piping);
    a.box(.091,.246,-.141,.028,.027,.006,piping);
    a.box(0,.514,.018,.083,.019,.035,textile);
    for(const k of [-1,1]) {
      a.box(k*.035,.485,.018,.019,.057,.03,textile);
      a.oval(k*.101,.245,.105,.033,.230,.027,textile,8,6);
    }
  },b,u,y,v,scale,scale,scale,variant%2?.13:-.22);
}

export function rivageWall(c:Joinery,i:Item) {
  const {a,y}=c,{b,depth,number}=i,w=b.width;
  const h=Math.min(2.84,c.soffit-y-.34);
  a.block(b,0,y+h*.5,depth*.49-.030,w,h,.057,white);
  a.block(b,0,y+.122,0,w,.244,depth,white);
  const n=Math.max(2,Math.round(w/1.07)), interval=w/n;
  for(let k=0;k<=n;k++)
    a.block(b,(k-n*.5)*interval,y+h*.5,-depth*.36,.021,h,.044,bronze);
  for(let j=0;j<4;j++){
    const ht=y+.27+j*(h-.49)/4;
    a.block(b,0,ht-.025,.014,w-.034,.041,depth*.87,white);
    a.block(b,0,ht-.056,-depth*.356,w-.057,.015,.021,lamp);
    for(let k=0;k<n;k++){
      const u=(k-(n-1)*.5)*interval, idx=(number*2+k*3+j)%8;
      travel(c,b,u,ht,0,idx,j===3?.63:.74);
      if((j+k)%2===0) a.block(b,u+.23,ht+.041,-depth*.33,.102,.08,.014,bronze);
    }
  }
}

export function rivagePilot(c:Joinery,i:Item) {
  const {a,y}=c,{b,depth,number}=i,w=b.width;
  a.block(b,0,y+.34,0,w-.038,.68,depth-.034,white);
  a.block(b,0,y+.69,0,w,.054,depth,white);
  a.block(b,0,y+.06,-depth*.487,w-.078,.048,.021,bronze);
  const n=Math.max(1,Math.round(w/.63)),step=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*step;
    travel(c,b,u,y+.72,0,(number+j)%8,Math.min(.92,step/.53));
  }
}

/** Scale to the real .5075 m gap so handles cannot pass through the top. */
export function rivageCabinetStock(c:Joinery,b:Bay,y:number,width:number,depth:number,seed:number,row:number){
  const bays=Math.max(1,Math.round(width/.55)), step=width/bays;
  for(let j=0;j<bays;j++)
    travel(c,b,(j-(bays-1)*.5)*step,y,0,(seed+row*3+j)%8,Math.min(.67,step/.50,depth/.32));
}
