import { Finish, light, locate, paint, steel, type Atelier, type Skin, type V3 } from '../atelier';
import type { Bay } from '../geometry';
import { GROUND } from '../plan';
import { turn } from './turned';

const escutcheon=steel(0xada594,.306),gold=steel(0xc9a06d,.261);
const bright=steel(0xd1cec7,.24),dark=steel(0x514c46,.35);
const gap=paint(0x272324,Finish.enamel,.547);
const plate=paint(0x292a2a,Finish.enamel,.147,.31);
const white=light(0xfff2e1,1.61),blue=light(0xe1edff,2.04);
const liner=paint(0xe2d2ba,Finish.honedLimestone,.341);

function roundel(a:Atelier,b:Bay,x:number,y:number,z:number,material:Skin){
  const v=locate(b,x,y,z);
  const front=([u,h,r]:V3):V3=>[b.dx*u+b.dz*h,r,b.dz*u-b.dx*h];
  turn(a,v,[[.032,.004],[.034,.011],[.038,.012],[.043,.01],[.049,.006],[.049,0]],bright,32,front);
  turn(a,v,[[.028,.011],[.031,.012],[.034,.012],[.035,.01]],material,28,front);
  turn(a,v,[[0,.014],[.017,.0145],[.027,.013],[.029,.01]],escutcheon,24,front);
}

/** L1 landside components only. The moving leaves, cutout, call logic,
 * position readout and accessible threshold retain their original transforms. */
export function liftLobby(a:Atelier,b:Bay) {
  const {y,soffit}=GROUND;
  const h=soffit-y;
  const pin=(x:number,dy:number,z:number)=>{
    const t=(dz:number)=>locate(b,x,y+dy,z-dz);
    a.tube(t(0),t(.003),.006,bright,10);
    a.tube(t(.003),t(.0035),.0028,gap,6);
  };
  for(const s of [-1,1]){
    const u=s*1.508;
    for(let k=0;k<4;k++){
      const mid=.18+(k+.5)*(h-.22)/4;
      a.block(b,u,y+mid,-.013,.776,(h-.22)/4-.005,.008,liner);
    }
    a.block(b,s*1.155,y+1.325,-.059,.026,2.647,.112,dark);
    a.block(b,s*1.145,y+1.34,-.12,.017,2.68,.036,gold);
    a.block(b,s*1.026,y+1.324,-.14,.014,2.642,.009,bright);
    a.block(b,s*1.107,y+1.332,-.142,.01,2.661,.009,dark);
    a.block(b,s*1.075,y+.192,-.145,.119,.014,.012,bright);
    a.block(b,s*1.564,y+.18,-.086,.816,.013,.008,gold);
    a.block(b,s*1.943,y+h/2,-.063,.012,h,.049,gold);
    a.block(b,s*2.045,y+h/2,-.062,.021,h,.062,escutcheon);
    for(const dy of [.245,1.96,2.511])pin(s*1.072,dy,-.141);
    // Edge of the position display and the pilasters above the head.
    a.block(b,s*.334,y+2.965,-.088,.016,.302,.022,bright);
    a.block(b,0,y+2.964+s*.148,-.088,.661,.006,.024,gold);
    a.block(b,s*1.086,y+(h+2.77)/2,-.024,.024,h-2.77,.018,escutcheon);
    a.block(b,s*1.548,y+h-.044,-.053,.762,.042,.093,white);
    // Three strips of undercut guide track, flush to the concrete.
    for(let i=0;i<3;i++){
      const z=-.051-i*.026;
      a.block(b,s*.501,y+.002,z,.992,.004,.009,dark);
      a.block(b,s*.501,y+.003,z-.006,.992,.005,.004,bright);
    }
  }
  a.block(b,0,y+2.718,-.126,2.283,.022,.015,gold);
  a.block(b,0,y+2.641,-.122,2.069,.008,.014,gap);
  a.block(b,0,y+h-.094,-.081,3.823,.042,.151,escutcheon);
  a.block(b,0,y+h-.091,-.158,3.762,.012,.004,gold);
  a.block(b,0,y+h-.118,-.091,3.527,.01,.06,white);
  // Milled call plate, annular illumination, raised chevrons and tactile dots.
  const x=1.493;
  a.block(b,x,y+1.144,-.092,.269,.742,.012,escutcheon);
  a.block(b,x,y+1.149,-.103,.246,.713,.012,plate);
  for(const s of [-1,1]){
    const dy=1.15+.108*s;
    const luminous=s>0?blue:white;
    roundel(a,b,x,y+dy,-.11,luminous);
    for(const side of [-1,1]){
      a.beam(locate(b,x,y+dy+.009*s,-.126),locate(b,x+side*.012,y+dy-.006*s,-.126),.003,.003,gap);
      pin(x+.095*s,1.149+side*.323,-.111);
    }
    for(let m=0;m<3;m++){
      const t=(d:number)=>locate(b,x+.071+.011*(m%2),y+dy+.005*s-.013*Math.floor(m/2),d);
      a.tube(t(-.11),t(-.114),.003,bright,8);
    }
  }
  for(let k=-3;k<=3;k++)a.block(b,x+k*.013,y+1.412,-.111,.004,.034,.004,gap);
  // A slim rim around the existing index. Leave all lettering exposed.
  for(const s of [-1,1]){
    a.block(b,-1.504+s*.337,y+1.637,-.063,.011,1.677,.008,gold);
    a.block(b,-1.504,y+1.637+s*.836,-.063,.677,.009,.008,bright);
  }
}
