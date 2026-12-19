import { Finish, light, locate, paint, steel, type Atelier, type Skin } from '../atelier';
import { point, sides, type Bay } from '../geometry';
import { ATRIUM } from '../plan';
import { turn } from './turned';

const shadow=paint(0x33312f,Finish.enamel,.786);
const champagne=steel(0xc6b294,.343);
const inside=steel(0x645b51,.423);
const ceramic=paint(0xf8f6ef,Finish.ceramic,.369);
const led=light(0xffefda,2.386);
const flange=paint(0xcac1af,Finish.enamel,.517,.164,.067);
const returnFace=paint(0xebe6d9,Finish.ceramic,.441,.07,.124);

/** The lower face of the L1 lightwell. The existing head centres, cove,
 * stair cut and upper-level parapet remain at their surveyed locations. */
export function lightwellTrim(a:Atelier,ceiling:number){
  for(const b of sides(ATRIUM)){
    const n=Math.ceil(b.width/3.02);
    const step=b.width/n;
    const run=b.width-.04;
    // Shadow kerfs, a folded white trim, a polished edge and the two
    // baffles either side of the existing recessed line of light.
    a.block(b,0,ceiling-.068,-.048,run,.012,.051,shadow);
    a.block(b,0,ceiling-.067,-.012,run,.017,.022,ceramic);
    a.block(b,0,ceiling-.068,-.087,run,.012,.016,champagne);
    // A continuous folded return flanks the original 79 mm diffuser.
    // The inner edge clears its face by 1 mm. A wider satin bottom
    // replaces the two overlapping, subpixel black strips at grazing angles.
    for(const side of [-1,1]){
      const p=(u:number,offset:number,drop:number)=>locate(b,u,ceiling-drop,-.58+side*offset);
      const strip=(r0:number,d0:number,r1:number,d1:number,skin:Skin)=>{
        const x=side*run*.5;
        a.quad(p(-x,r0,d0),p(x,r0,d0),p(x,r1,d1),p(-x,r1,d1),skin,[0,0,run,Math.hypot(d1-d0,r1-r0)]);
      };
      strip(.0405,.061,.0405,.086,returnFace);
      strip(.0405,.086,.044,.089,returnFace);
      strip(.044,.089,.065,.089,flange);
      strip(.065,.089,.071,.083,ceramic);
      strip(.071,.083,.071,.061,ceramic);
    }
    for(let j=0;j<n;j++){
      const u=(j+.5)*step-b.width*.5;
      const [x,z]=point(b,u,-.237);
      const at:[number,number,number]=[x,ceiling-.064,z];
      // Curved return, separate graphite cone and a frosted aperture.
      turn(a,at,[[.073,.003],[.073,-.003],[.069,-.006],[.054,-.009],
        [.05,-.012],[.049,-.019]],ceramic,30);
      turn(a,at,[[.05,-.015],[.049,-.022],[.047,-.025],[.045,-.027],[.033,-.027]],shadow,32);
      turn(a,at,[[.033,-.025],[.032,-.028],[.029,-.031],[.008,-.032],[0,-.032]],led,26);
      if(j){
        const joint=u-step*.5;
        for(const [v,w] of [[-.302,.41],[-.768,.227]]){
          a.block(b,joint,ceiling-.065,v,.006,.003,w,inside);
          a.block(b,joint+.005,ceiling-.066,v,.003,.002,w,ceramic);
        }
      }
    }
  }
}

/** A removable bezel around each original advertisement. Its deepest
 * surface is 84 mm from the wall. No film is placed over the artwork. */
export function posterCase(a:Atelier,b:Bay,x:number,y:number){
  const rim=(u:number,h:number,v:number,w:number,t:number,d:number,skin:Skin)=>
    a.block(b,x+u,y+h,v,w,t,d,skin);
  for(const side of [-1,1]){
    rim(side*.727,0,-.069,.012,3.109,.01,shadow);
    rim(side*.741,0,-.072,.014,3.137,.016,champagne);
    rim(side*.746,0,-.081,.004,3.136,.003,inside);
    rim(0,side*1.553,-.07,1.453,.011,.012,shadow);
    rim(0,side*1.564,-.075,1.49,.009,.012,champagne);
    rim(0,side*1.574,-.062,1.495,.007,.026,inside);
    for(const j of [-1,0,1]){
      const p=(z:number)=>locate(b,x+side*.827,y+j*1.449,z);
      a.tube(p(-.078),p(-.0825),.009,champagne,18,.0079);
      a.tube(p(-.0825),p(-.0834),.0035,shadow,6);
    }
  }
}

export function inlayFrame(a:Atelier,b:Bay,y:number){
  for(const sign of [-1,1]){
    a.block(b,0,y+2.249+sign*1.55,-.041,4.932,.039,.032,inside);
    a.block(b,0,y+2.249+sign*1.547,-.062,4.92,.014,.02,champagne);
    a.block(b,sign*2.455,y+2.249,-.044,.033,3.109,.035,inside);
    a.block(b,sign*2.454,y+2.249,-.069,.014,3.108,.017,champagne);
    a.block(b,sign*2.421,y+2.249,-.064,.006,2.972,.008,shadow);
  }
}
