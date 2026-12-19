import { axis, Finish, light, locate, paint, steel, type Atelier, type Skin, type V3 } from '../atelier';
import type { Bay } from '../geometry';
import { turn } from './turned';
import { cottonOxford } from './oxfordCloth';

const bronze=steel(0xb09460,.264);
const walnut=paint(0x754732,Finish.wood,.491);
const pearl=paint(0xf3ead4,Finish.ceramic,.254);
const edge=paint(0x34312f,Finish.enamel,.44);
const cloth=paint(0xf6efdc,Finish.textile,.72);
const milk=light(0xffe8bf,1.643);
const origin=axis(0,0);

function seam(a:Atelier,line:V3[],radius:number,skin:Skin){
  for(let i=1;i<line.length;i++)a.tube(line[i-1],line[i],radius,skin,10);
}

/** The approved GENT forms, palette and silhouette stay in place. This
 * removable set hangs from the existing brass hook and follows the yoke. */
export function oxfordDetails(a:Atelier,colour:number,n:number){
  cottonOxford(a, colour, n);
  const body=paint(colour,Finish.textile,.736);
  const stripe=n%2===0?cloth:body;
  seam(a,[[0,.018,0],[-.012,.021,0],[-.021,.015,0],[-.026,0,0],[-.023,-.011,0]],.0044,bronze);
  for(const sign of [-1,1]){
    const shoulder:V3[]=[[0,-.138,0],[sign*.067,-.159,0],[sign*.166,-.213,0]];
    seam(a,shoulder,.0115,walnut);
    // The yoke rises by up to 1.9 mm through a flat collar on these
    // five colourways. Set the whole fold 3.5 mm forward, including its return.
    const fold=(u:number,y:number,z:number):V3=>[sign*u,y,z-.0035];
    const top=fold(.059,-.153,-.035),corner=fold(.092,-.189,-.061);
    const tip=fold(.056,-.246,-.083),button=fold(.006,-.196,-.071);
    const throat=fold(.004,-.157,-.049);
    const underside=fold(.056,-.249,-.079);
    a.quad(top,corner,tip,button,stripe);
    a.quad(top,button,throat,fold(.032,-.15,-.046),stripe);
    a.quad(corner,fold(.091,-.192,-.058),underside,tip,body);
    a.quad(tip,underside,fold(.006,-.196,-.067),button,body);
    seam(a,[corner,tip,button],.00095,n%2?body:cloth);
    // The sleeve ends inside a single turned cuff. Two overlapping
    // cylinders used to show through one another when viewed along the rail.
    const wrist=(t:number):V3=>[sign*(.241-.012*t),-.557+.043*t,.009-.001*t];
    a.tube(wrist(1),wrist(0),.0421,stripe,28,.0413);
    a.tube(wrist(.135),wrist(.105),.042,cloth,28,.042,false);
    a.oval(sign*.235,-.535,-.033,.0042,.004,.0019,pearl,12,6);
  }
  // Collar stand wraps around the existing brass hook.
  const ring=(k:number,upper:boolean):V3=>{
    const angle=Math.PI*(k/16-.5);
    return [(upper?.068:.076)*Math.cos(angle),upper?-.151:-.181,(upper?.049:.054)*Math.sin(angle)];
  };
  for(let k=0;k<32;k++){
    a.quad(ring(k,false),ring(k,true),ring(k+1,true),ring(k+1,false),stripe);
    a.tube(ring(k,true),ring(k+1,true),.00115,stripe,7);
  }
  a.block(origin,0,-.17,.022,.042,.02,.0017,cloth);
  for(let i=0;i<3;i++)a.block(origin,-.007,-.167-i*.003,.023,.017,.0009,.001,edge);
}

export function foldedOxford(a:Atelier,colour:number,n:number){
  const body=paint(colour,Finish.textile,.69);
  for(const sign of [-1,1]){
    const a0:V3=[sign*.022,.101,-.048],a1:V3=[sign*.058,.102,.011];
    const end:V3=[sign*.048,.097,.047],back:V3=[sign*.013,.107,.029];
    a.quad(a0,a1,end,back,n%2?body:cloth);
    seam(a,[a1,end,back],.0014,cloth);
    a.block(origin,sign*.092,.085,-.032,.021,.017,.093,body);
  }
  for(let i=0;i<3;i++)a.oval(0,.107,-.028+i*.021,.004,.0019,.004,pearl,12,5);
  a.block(origin,.068,.096,-.041,.026,.009,.042,cloth);
  for(let j=0;j<7;j++)a.block(origin,.06+j*.0024,.101,-.047,.001,.001,.019,edge);
}

function bowl(a:Atelier,x:number,y:number,z:number){
  const at:V3=[x,y,z];
  turn(a,at,[[0,-.04],[.041,-.04],[.055,-.03],[.117,-.028],[.134,-.017],
    [.136,0],[0,0]],bronze,28);
  turn(a,at,[[.0065,-.397],[.0065,-.044],[.022,-.04],[.022,-.036]],edge,20);
  turn(a,at,[[.059,-.487],[.074,-.464],[.077,-.437],[.043,-.42],
    [.031,-.389],[.029,-.381],[.016,-.375]],bronze,28);
  turn(a,at,[[.009,-.616],[.069,-.609],[.136,-.579],[.176,-.543],
    [.196,-.496],[.193,-.481],[.181,-.477],[0,-.471]],milk,40);
  turn(a,at,[[.194,-.519],[.205,-.506],[.207,-.493],[.202,-.489],
    [.202,-.471],[.194,-.465],[.186,-.465]],bronze,40);
  turn(a,at,[[0,-.668],[.013,-.661],[.018,-.648],[.016,-.634],[.032,-.633],
    [.043,-.619],[.043,-.614],[.016,-.606]],bronze,24);
  for(let j=0;j<4;j++){
    const t=j*Math.PI/2,s=Math.sin(t),c=Math.cos(t);
    const point=(r:number,h:number):V3=>[x+s*r,y+h,z+c*r];
    seam(a,[point(.05,-.43),point(.149,-.445),point(.19,-.472),point(.204,-.502)],.0058,bronze);
    a.oval(...point(.205,-.491),.009,.011,.009,bronze,12,6);
  }
}

/** The centre bay is clear of both longitudinal tracks. */
export function clubCeiling(a:Atelier,b:Bay,depth:number,soffit:number){
  const y=soffit-.095;
  for(let j=0;j<3;j++){
    const v=depth*(j+.5)/3;
    const [x,,z]=locate(b,0,y,v);
    bowl(a,x,y,z);
    for(const sign of [-1,1]){
      a.block(b,sign*1.335,y-.016,v,.055,.032,2.767,pearl);
      a.block(b,0,y-.016,v+sign*1.356,2.616,.032,.055,pearl);
      a.block(b,sign*1.299,y-.015,v,.012,.028,2.640,bronze);
      a.block(b,0,y-.015,v+sign*1.315,2.588,.028,.012,bronze);
    }
  }
}
