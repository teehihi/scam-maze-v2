import { axis, brass, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { arc, form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const mavemontUnit='L1-19';
const umber=veneer(0x63402d), espresso=paint(0x30221c,Finish.enamel,.56);
const stone=paint(0xd8c7ac,Finish.stone,.58), tray=paint(0xc69c70,Finish.fabric,.72);
const edge=steel(0xae8057,.56), bronze=steel(0xc09166,.50);
const lamp=light(0xffe4c4,1.05);
const color=[0xb67438,0x3c2f2c,0x794c3b,0x9b8867];
const binding=[0x784122,0x231b19,0x4c281e,0x695238];
const root=axis(0,0);
export function mavemontScheme(s:Scheme):Scheme {
  return {...s,lining:umber,backing:umber,cabinetry:espresso,end:umber,floor:stone,fascia:espresso,top:stone,trim:edge,lamp,ceiling:stone};
}

// The travel collection uses 3 visibly different cuts with physically sewn pockets,
// carry handles and restrained metalwork, rather than the adjacent case-shop hard shells.
const cuts=['commuter backpack','weekender duffel','zip organiser'] as const;
function bag(c:Joinery,b:Bay,u:number,y:number,v:number,cut:number,tone:number,scale:number,yaw:number) {
  const skin=paint(color[tone]!,Finish.fabric,.59,.043);
  const seam=paint(binding[tone]!,Finish.enamel,.45);
  c.put('MAVEMONT '+cuts[cut]+' '+tone,a=>{
    if(cut===0){
      form(a,root,0,0,0,[[0,.155,.073],[.027,.187,.101],[.39,.179,.095],[.477,.129,.074],[.488,.079,.049]],skin,12,.57);
      form(a,root,0,0,-.086,[[.045,.132,.026],[.070,.147,.037],[.251,.139,.032],[.26,.132,.025]],skin,12,.47);
      a.box(0,.24,-.121,.207,.011,.009,seam);
      a.box(.078,.222,-.128,.012,.034,.008,bronze);
      a.box(0,.35,-.095,.079,.038,.008,seam);
      a.box(0,.35,-.102,.037,.014,.006,brass);
      arc(a,root,0,.461,.007,.061,.073,.013,seam,12);
      for(const k of [-1,1]){
        a.box(k*.165,.186,.07,.033,.263,.027,seam);
        a.box(k*.105,.088,-.117,.046,.094,.012,seam);
      }
    } else if(cut===1){
      form(a,root,0,0,0,[[0,.207,.105],[.025,.271,.154],[.198,.283,.152],[.269,.236,.114],[.282,.180,.061]],skin,14,.32);
      a.box(0,.279,0,.409,.013,.021,seam);
      a.box(.16,.284,-.014,.02,.009,.036,bronze);
      for(const side of [-1,1]){
        arc(a,root,0,.244,side*.102,.096,.112,.015,seam,12);
        for(const k of [-1,1]){
          a.box(k*.103,.125,side*.133,.045,.185,.02,seam);
          a.box(k*.103,.191,side*.146,.024,.032,.008,bronze);
        }
      }
      a.box(0,.171,-.144,.061,.035,.009,seam);
      a.box(0,.17,-.15,.025,.012,.006,brass);
    } else {
      form(a,root,0,0,0,[[0,.131,.065],[.018,.167,.080],[.101,.165,.084],[.126,.139,.071]],skin,12,.3);
      a.box(0,.107,-.072,.235,.012,.023,seam);
      a.box(.083,.099,-.087,.028,.007,.018,bronze);
      a.box(0,.056,-.082,.061,.030,.008,seam);
      a.box(0,.057,-.087,.033,.008,.005,brass);
    }
  },b,u,y,v,scale,scale,scale,yaw);
}

function wall(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d,number}=i,w=b.width;
  const h=Math.min(2.88,c.soffit-y-.34);
  a.block(b,0,y+h*.5,d*.5-.029,w,h,.057,umber);
  a.block(b,0,y+.169,0,w,.338,d,espresso);
  a.block(b,0,y+h-.058,0,w,.116,d,espresso);
  const n=Math.round(w/1.47), step=w/n;
  for(let j=0;j<=n;j++) a.block(b,(w-.026)*(j/n-.5),y+h*.5,0,.026,h,d-.025,edge);
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*step;
    if(number===0&&j===n-1){
      // Display feature on the back wall above one pocket; keep the face inside the fixture.
      const brandH=Math.min(.369,(step-.135)/3);
      a.block(b,u,y+1.96,.20,step-.09,1.033,.052,espresso);
      c.mill.print.suppliedSign(mavemontUnit,a,b,u,y+2.005,.171,brandH);
      a.block(b,u,y+1.57,.174,(step-.23)*.85,.018,.010,bronze);
      a.block(b,u,y+.521,0,step-.095,.047,d-.058,stone);
      bag(c,b,u,y+.545,-.015,1,0,.95,.12);
      continue;
    }
    for(const [j2,l] of [.539,1.237,1.921].entries()){
      const level=y+l;
      a.block(b,u,level-.022,0,step-.089,.043,d-.061,stone);
      a.block(b,u,level-.054,-d*.36,step-.109,.014,.023,lamp);
      const cut=(number+j+j2)%3;
      bag(c,b,u-.055,level,-.015,cut,(number+j*3+j2)%4,cut===1?.97:.94,j%2===0?-.10:.14);
      if(cut!==1 && step>1.2) bag(c,b,u+.41,level,-.055,2,(number+j+j2+1)%4,.60,-.13);
    }
  }
}

function showcase(c:Joinery,i:Item) {
  const {a,y}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.325,0,w-.025,.65,d-.021,espresso);
  a.block(b,0,y+.655,0,w,.043,d,stone);
  const n=Math.max(2,Math.round(w/1.22)), step=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*step;
    const cut=(number+j)%3;
    a.block(b,u,y+.699,0,Math.min(step-.064,.85),.045,d*.65,tray);
    bag(c,b,u,y+.722,0,cut,(number+2*j)%4,i.depth<.85?1.11:1.14,j%2===0?.16:-.21);
  }
  for(const sign of [-1,1]){
    const plaqueH=Math.min(.247,(w-.152)/3), v=sign*(d*.5-.006);
    c.mill.print.suppliedSign(mavemontUnit,a,b,0,y+.387,v,plaqueH,sign>0);
    a.block(b,0,y+.181,sign*(d*.5-.008),w-.092,.016,.014,bronze);
  }
}

export function mavemontCheckout(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d}=i,h=Math.min(.285,(b.width-.162)/3);
  const z=-(d-.025)/2;
  a.block(b,0,y+.492,z-.004,h*3+.039,h+.043,.015,espresso);
  c.mill.print.suppliedSign(mavemontUnit,a,b,0,y+.492,z-.013,h);
  bag(c,b,-b.width*.21,y+1.009,.057,2,0,.73,.13);
}
export function mavemontItem(c:Joinery,i:Item){
  if(i.kind==='wall') wall(c,i);
  else if(i.kind==='plinth') showcase(c,i);
  else return false;
  return true;
}

// A leather-tooling triptych in the same existing shallow street poster slots.
// Use matte emboss-like diagrams rather than bringing shared campaign photos over.
export function mavemontStreetPanels(a:Atelier,b:Bay,y:number,span:number,mill:Mill){
  for(const side of [-1,0,1]){
    const u=side*span/3.2;
    a.block(b,u,y+1.95,-.063,1.61,3.17,.09,espresso);
    a.face(b,u,y+1.95,-.109,1.48,3.04,side===0?tray:umber);
    const wide=side===0?.75:.66, ht=side===0?1.16:.80;
    const base=side===0?1.39:1.55;
    a.face(b,u,y+base+ht*.5,-.110,wide,ht,espresso);
    for(const k of [-1,1]){
      a.face(b,u+k*(wide*.5-.035),y+base+ht*.5,-.111,.016,ht-.047,bronze);
      a.face(b,u,y+base+ht*(k*.43+.5),-.111,wide-.080,.014,bronze);
    }
    a.face(b,u,y+base+ht*.63,-.112,wide*.58,.018,edge);
    a.face(b,u,y+base+ht*.59,-.113,.041,.068,bronze);
    a.face(b,u,y+base+ht+.049,-.111,wide*.23,.099,espresso);
    a.face(b,u,y+base+ht+.043,-.112,wide*.15,.063,side===0?tray:umber);
    a.face(b,u,y+.97,-.111,1.03,.020,bronze);
  }
  mill.print.suppliedSign(mavemontUnit,a,b,0,y+3.904,-.098,Math.min(.537,(span-.70)/3));
}
