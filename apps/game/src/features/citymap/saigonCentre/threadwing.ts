import { Atelier, Finish, axis, paint, veneer, type Skin, type V3 } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';

export const threadwingUnit = 'L2-47';
export const threadwingName = 'THREADWING';
export const threadwingIvory = paint(0xf2e6cf, Finish.enamel, .55);
export const threadwingIndigo = paint(0x273952, Finish.textile, .67);
export const threadwingWood = veneer(0xb09273);
const terracotta = paint(0xaf6257, Finish.textile, .72);
const tea = paint(0x617c6c, Finish.textile, .72);
const biscuit = paint(0xc1a26c, Finish.textile, .72);
const powder = paint(0xa3b9c1, Finish.textile, .72);
const ecru = paint(0xf6e7c9, Finish.textile, .72);
const ruby = paint(0x8c3f4b, Finish.textile, .74);
const bags = [threadwingIndigo,ecru,terracotta,tea,powder,ruby] as const;
const stitches = [ecru,threadwingIndigo,ecru,biscuit,threadwingIndigo,ecru] as const;
const axis0=axis(0,0);

/** Original stitch motifs, independent of any commercial embroidery. */
function motif(a: Atelier, p: (u: number, h: number) => V3, mode: number, tone: Skin) {
  if (mode===0) {
    // Swallow made of long and short stitch rows.
    for (let j=0;j<8;j++) {
      const u=(j-3.5)*.012;
      for (const k of [-1,1]) {
        const end=.020+.022*Math.abs(u)*17;
        a.tube(p(u,-.012-k*.006),p(u+k*.009,end*(k===-1?.82:1)),.002,tone,4);
      }
    }
    a.tube(p(-.057,-.024),p(.040,.006),.0025,tone,5);
  } else if(mode===1) {
    // Three staggered rolling lines.
    for (const row of [-1,0,1]) for (let j=0;j<11;j++) {
      const u=(j-5.5)*.011;
      const wave=(x:number)=>row*.021+.013*Math.cos(x*48+row*.7);
      a.tube(p(u,wave(u)),p(u+.009,wave(u+.009)),.0017,tone,4);
    }
  } else {
    // Diamond blossom with thread-only rays and a hand-stitched core.
    for (let j=0;j<12;j++) {
      const h=j*Math.PI/6;
      a.tube(p(Math.cos(h)*.021,Math.sin(h)*.021),p(Math.cos(h)*.048,Math.sin(h)*.048),.0019,tone,4);
    }
    const [x,y,v]=p(0,0);
    a.oval(x,y,v,.009,.009,.003,tone,8,5);
  }
}

export function threadwingTote(a: Atelier, choice: number) {
  const color=bags[choice], contrast=stitches[choice], handle=choice%2?threadwingIndigo:biscuit;
  const w=choice%3===1?.123:.148;
  const top=.191+(choice%2)*.021;
  const clothProfile=[[.002,w*.84,.047],[.021,w*.94,.061],[top*.73,w,.053],[top,w*.99,.036]] as const;
  // Gentle trapezoid and side gussets rather than solid leather briefcases.
  form(a,axis0,0,0,0,clothProfile,color,20,.62);
  const clothPoint = (x:number,y:number): V3 => {
    const above = clothProfile.findIndex(row=>row[0]>=y);
    const low=clothProfile[Math.max(0,above-1)], high=clothProfile[above<1 ? 1 : above];
    const t=(y-low[0])/(high[0]-low[0]);
    const width=low[1]+(high[1]-low[1])*t, depth=low[2]+(high[2]-low[2])*t;
    // Approximate the rounded front with the same superellipse as form() plus an embroidery offset.
    const v=-depth*Math.pow(1-Math.pow(Math.min(1,Math.abs(x)/width),2/.62),.62/2)-.0016;
    return [x,y,v];
  };
  a.box(0,top-.014,0,w*1.87,.021,.064,handle);
  for(const k of [-1,1]) {
    // Braided-fabric arcs stitch into each side of the rim.
    let last:V3=[-.075,top-.017,k*.033];
    for(let j=1;j<=12;j++) {
      const t=j/12;
      const next:V3=[-.075+.15*t,top-.017+.076*Math.sin(Math.PI*t),k*(.036+.010*Math.sin(Math.PI*t))];
      a.tube(last,next,.0062,handle,6,.0062,false);
      if(j%3===0) a.tube(next,[next[0]+.003,next[1]-.003,next[2]],.0057,contrast,5);
      last=next;
    }
    for(const u of [-.075,.075])a.box(u,top-.027,k*.04,.017,.041,.012,handle);
  }
  // Place designs on the bag front before curving into the seam; no floating billboard.
  motif(a,(u,v)=>clothPoint(u,.109+v),choice%3,contrast);
  for (const k of [-1,1])
    for(let j=0;j<9;j++) {
      const [x,y,v]=clothPoint(k*w*.81,.055+j*.013);
      a.box(x,y,v,.005,.005,.004,contrast);
    }
}

/** Exact existing shelf slots: four textile totes each, never another floor fixture. */
export function threadwingShelf(c: Joinery, b: Bay, y: number, width: number, depth: number, seed: number, level: number) {
  const n=4, pitch=width/n;
  for(let j=0;j<n;j++) {
    const x=(j-(n-1)*.5)*pitch, model=(seed+j+level*2)%bags.length;
    c.put('THREADWING stitched tote '+model,kit=>threadwingTote(kit,model),b,x,y,-Math.min(.061,depth*.17),
      1,1,1,(j%2 ? .094 : -.10));
  }
}

export function threadwingMark(print: PrintRoom, a: Atelier, b: Bay, u: number, y: number, v: number, w: number, h: number, inside=false) {
  if (!print.suppliedSign(threadwingUnit,a,b,u,y,v,Math.min(h,w/3),inside))
    print.sign(a,b,u,y,v,w,h,threadwingName,0x273952,3,.50,inside);
}

export function threadwingScreen(c: Joinery, i: Item) {
  const {a,y,st,mill:{print}}=c, {b,depth}=i, w=b.width;
  // Re-use the existing double sided opaque island divider and its original light rails.
  a.block(b,0,y+1.07,0,w,2.14,depth,threadwingIvory);
  for(const k of [-1,1]) {
    const face = k*(depth*.5+.009);
    threadwingMark(print,a,b,0,y+1.4,face,w-.22,.35,k>0);
    for (const s of [-1,1]) {
      a.face(b,0,y+1.4+s*.295,face,w*.65,.016,s<0?terracotta:threadwingIndigo,undefined,k>0);
      a.block(b,s*(w*.5-.061),y+1.06,face,.032,2.09,.021,st.lamp);
    }
    print.sign(a,b,0,y+.90,face,w*.70,.122,'TÚI THÊU',0x273952,3,.36,k>0);
  }
}
