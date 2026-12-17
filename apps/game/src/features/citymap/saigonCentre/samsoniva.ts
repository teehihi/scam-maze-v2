import { type Atelier, axis, Finish, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const samsonivaUnit = 'L4-21';
const root = axis(0,0);
const ink = paint(0x172f3b, Finish.enamel, .44);
const shadow = paint(0x182531, Finish.enamel, .57);
const oxidised = paint(0x45747b, Finish.enamel, .48);
const warmWhite = paint(0xeae7de, Finish.enamel, .58);
const stone = paint(0xe2ddd2, Finish.honedTile, .62);
const birch = veneer(0xbeb09a);
const rail = steel(0x737b7e,.55);
const grip = paint(0x24282a, Finish.fabric, .76);
const label = paint(0xcae4dd, Finish.stone, .52);
const lamp = light(0xeaeeec,1.51);
const cores = [0x2a475a,0x38494f,0x77796c,0x9c493e,0x496668,0x456a81,0x34383e];
const title = ['MOLDED SHELL','CABIN','TRAVEL SOFT'] as const;

export function samsonivaScheme(s: Scheme): Scheme {
  return {...s,fascia:ink,trim:rail,logo:0xe9f4ec,lining:warmWhite,end:oxidised,floor:stone,
    top:warmWhite,cabinetry:ink,backing:birch,ceiling:warmWhite,lamp,fabric:grip,swatch:cores};
}

// Rounded lightweight shell, not RIMORA's straight metal attaché.
// Fabric cases get external pockets instead of the raised molded ribs.
// Twin swivel casters and actual twin-tube extending grip are readable
// independently of the brand sign. Wheels contact the authored deck.
export function samsonivaLuggage(a: Atelier, style: number, tone: number, extended: boolean) {
  const soft = style === 2;
  const H = style === 1 ? .54 : soft ? .57 : .626;
  const W = style === 1 ? .192 : soft ? .202 : .221;
  const D = style === 1 ? .116 : soft ? .136 : .141;
  const shell = paint(cores[tone % cores.length], soft ? Finish.fabric : Finish.enamel, soft ? .78 : .41);
  const ridge = paint(cores[tone % cores.length], soft ? Finish.fabric : Finish.enamel, soft ? .7 : .34, .065);
  const spine = paint(0x303634, Finish.enamel, .55);
  const deck = .081;
  const top = deck + H;
  form(a,root,0,deck,0,[[0,W*.803,D*.69],[.026,W*.931,D*.876],[H*.16,W,D],
    [H*.64,W*.98,D*.99],[H*.88,W*.929,D*.91],[H*.96,W*.826,D*.782],[H,W*.647,D*.59]], shell, 20, soft ? .43 : .64);
  const join = .023;
  for(const k of [-1,1]) {
    a.block(root,k*(W-.012),deck+H*.51,join,.018,H*.74,.011,spine);
    a.block(root,k*(W-.027),deck+H*.845,join,.031,.032,.022,spine);
    for(const z of [-1,1]) {
      const u=k*W*.76, v=z*D*.713;
      a.box(u,.069,v,.043,.055,.040,spine);
      for(const j of [-1,1])
        a.tube([u+j*.019-.009,.031,v],[u+j*.019+.009,.031,v],.031,grip,10);
      a.tube([u-.03,.031,v],[u+.03,.031,v],.0115,rail,7);
    }
  }
  // Fixed top carry grip follows the shell contour; rear adjustable rails
  // appear only fully extended on the two in-window display specimens.
  for(const k of [-1,1]) {
    const x=k*W*.365;
    a.box(x,top+.006,-.022,.043,.022,.049,spine);
    a.tube([x,top+.01,-.022],[x,top+.03,-.022],.012,spine,8);
    const real = top+(extended?.28:.023);
    a.tube([x,top-.17,D*.63],[x,real,D*.63],.0095,rail,8);
    a.tube([x,real-.017,D*.63],[x,real+.001,D*.63],.009,spine,8);
  }
  a.tube([-W*.365,top+.03,-.022],[W*.365,top+.03,-.022],.013,grip,8);
  const real = top+(extended?.28:.023);
  a.tube([-W*.365,real,D*.63],[W*.365,real,D*.63],.014,grip,9);
  if (soft) {
    form(a,root,0,deck+.09,-D*.74,[[0,W*.71,.029],[.037,W*.8,.044],[.215,W*.8,.046],
      [.257,W*.72,.038],[.279,W*.582,.018]], ridge, 16, .42);
    a.block(root,0,deck+.319,-D-.016,W*1.31,.012,.009,spine);
    a.block(root,W*.37,deck+.312,-D-.021,.022,.032,.008,rail);
  } else {
    // The ribs bend inward near the cap; they are physical ribs, not flat stripes.
    for(let n=-3;n<=3;n++) {
      const x=n*W*.225;
      const z=-D+.011+Math.abs(n)*D*.032;
      const r=style===1?.009:.011;
      a.tube([x*.9,deck+.094,z+.013],[x,deck+.173,z],r,ridge,7);
      a.tube([x,deck+.173,z],[x*.981,deck+H-.155,z-.005],r,ridge,7);
      a.tube([x*.981,deck+H-.155,z-.005],[x*.84,deck+H-.082,z+.014],r,ridge,7);
    }
  }
  a.face(root,0,deck+H-.067,-D-.013,W*.54,.043,spine);
  a.face(root,0,deck+H-.068,-D-.014,W*.34,.008,label);
}

function stock(c: Joinery,b: Bay,u: number,y: number,v: number,style: number,tone: number,scale: number,turn=0,extended=false) {
  const colour=tone%cores.length;
  c.put('SAMSONIVA travel '+style+' '+colour+' '+extended,a=>samsonivaLuggage(a,style,colour,extended),
    b,u,y,v,scale,scale,scale,turn);
}

function shelf(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const front=-d/2+.02;
  const span=w-.14, n=Math.max(2,Math.floor(span/.78)), step=span/n;
  a.block(b,0,y+1.326,d/2-.05,w-.028,2.652,.086,birch);
  a.block(b,0,y+.097,0,w-.024,.19,d-.025,ink);
  a.block(b,0,y+2.58,0,w-.03,.193,d-.033,ink);
  a.block(b,0,y+2.468,front+.05,w-.095,.02,.033,lamp);
  if(number<2)
    mill.print.suppliedSign(samsonivaUnit,a,b,0,y+2.578,front-.011,.160);
  else mill.print.sign(a,b,0,y+2.577,front-.011,w-.296,.102,title[number%title.length],0xe4f4ed,3,.54);
  for(let tier=0;tier<3;tier++) {
    const h=y+.229+tier*.787;
    const backing=number%2?oxidised:shadow;
    a.block(b,0,h+.352,d/2-.106,w-.122,.685,.023,backing);
    a.block(b,0,h-.023,0,w-.066,.046,d-.092,warmWhite);
    a.block(b,0,h-.019,front+.022,w-.087,.012,.018,rail);
    for(let j=0;j<n;j++) {
      const u=(j-(n-1)*.5)*step;
      const style=(number+tier+j)%3;
      const scale=tier===0?.966:tier===1?.90:.774;
      const turn=((j+number)%3-1)*.164;
      stock(c,b,u,h,-.022,style,Math.floor(j/2)+number+tier,scale,turn);
      if(j%2===0) {
        a.face(b,u+.234,h-.024,front+.003,.111,.027,label);
        a.face(b,u+.239,h-.022,front+.002,.064,.004,ink);
      }
    }
  }
  for(const k of [-1,1]) a.block(b,k*(w/2-.036),y+1.338,0,.054,2.67,d-.04,ink);
}

function display(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const side=number%2?1:-1;
  a.block(b,0,y+.216,0,w-.032,.429,d-.032,ink);
  a.block(b,0,y+.451,0,w,.045,d,warmWhite);
  a.block(b,0,y+.068,-d*.487,w-.079,.016,.009,rail);
  for(const k of [-1,1])
    mill.print.suppliedSign(samsonivaUnit,a,b,0,y+.229,k*(d/2+.002),.183,k>0);
  const demoOffset=side*.254*w;
  a.block(b,demoOffset,y+.51,.056,.637,.075,.479,number%2?oxidised:shadow);
  stock(c,b,demoOffset,y+.548,.039,number%2?1:0,number%2?3:5,1.10,-side*.21,true);
  stock(c,b,-side*.224*w,y+.474,-.019,2,number%2?2:1,.98,side*.21);
}

function cabinet(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.147,0,w-.032,.292,d-.035,shadow);
  a.block(b,0,y+.652,0,w-.058,1.292,.055,oxidised);
  for(const k of [-1,1])
    a.block(b,k*(w/2-.027),y+.644,0,.051,1.288,d-.015,ink);
  for(const k of [-1,1]) {
    const face=rotated(b,0,k*d*.255,w,k>0?Math.PI:0);
    const n=Math.max(2,Math.floor((w-.13)/.57));
    for(const tier of [0,1]) {
      const h=y+(tier?.779:.31);
      a.block(face,0,h-.021,0,w-.101,.042,d*.457,warmWhite);
      for(let j=0;j<n;j++) {
        const u=(j-(n-1)*.5)*(w-.19)/n;
        stock(c,face,u,h,.025,(j+tier)%3,j+number+(k>0?2:0),.59,.04);
      }
    }
    a.block(face,0,y+1.229,-d*.218,w-.118,.114,.019,ink);
    mill.print.suppliedSign(samsonivaUnit,a,face,0,y+1.229,-d*.218-.012,.089);
  }
  a.block(b,0,y+1.306,0,w-.02,.043,d-.014,ink);
}

export function samsonivaTill(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d}=i,v=-d/2+.004;
  a.block(b,0,y+.492,v+.003,.952,.295,.024,oxidised);
  mill.print.suppliedSign(samsonivaUnit,a,b,0,y+.492,v-.011,.272);
  a.block(b,-.47,y+1.029,-.142,.292,.044,.206,ink);
  a.block(b,-.47,y+1.054,-.142,.238,.013,.152,label);
}

export function samsonivaItem(c: Joinery,i: Item) {
  if(c.s.id!==samsonivaUnit) return false;
  if(i.kind==='wall') shelf(c,i);
  else if(i.kind==='plinth') display(c,i);
  else if(i.kind==='cabinet') cabinet(c,i);
  else return false;
  return true;
}
