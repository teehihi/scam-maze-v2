import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const briscoviUnit = 'B1-22';
const root = axis(0, 0);
const walnut = veneer(0x75533d), ivory = paint(0xf1e1c8, Finish.stone, .54);
const moss = paint(0x314439, Finish.enamel, .45), darker = paint(0x272e26, Finish.enamel, .49);
const brass = steel(0xb29061, .49), black = paint(0x392d28, Finish.enamel, .68);
const trim = paint(0x9a5736, Finish.fabric, .58), shade = paint(0x5c3628, Finish.fabric, .64);
const lamp = light(0xffe4ba, 1.59);
const fabric = [0x687156, 0x746555, 0x6c4941, 0x434a40, 0xc0a889];
export function briscoviScheme(s: Scheme): Scheme {
  return {...s, fascia: moss, lining: ivory, end: walnut, floor: ivory, logo: 0xf0dfbd,
    trim: brass, cabinetry: walnut, top: ivory, backing: moss, lamp, fabric: shade, swatch: fabric};
}

/** Soft canvas volumes, shaped leather corner patches and bridge handles.
 * Shell tooling is deliberately absent: this is a leather-trim travel label. */
export function briscoviCase(a: Atelier, holdall: boolean, tone: number) {
  const body = paint(fabric[tone % fabric.length], Finish.textile, .78);
  const w = holdall ? .245 : .184, depth = holdall ? .124 : .105;
  const top = holdall ? .259 : .546, foot = holdall ? .022 : .060;
  form(a, root, 0, 0, 0, [[foot,w*.79,depth*.72],[foot+.035,w*.96,depth*.93],
    [top*.39,w,depth],[top*.72,w*.982,depth*.962],[top-.029,w*.892,depth*.86],
    [top,w*.721,depth*.697]], body, 18, .51);
  for (const x of [-1,1]) {
    for (const z of [-1,1]) {
      const u=x*w*.83,v=z*depth*.72;
      if (holdall) a.box(u,.013,v,.047,.026,.039,shade);
      else {
        a.box(u,.054,v,.044,.052,.043,shade);
        a.tube([u-.023,.027,v],[u+.023,.027,v],.027,black,9);
      }
      // Leather patches track the profile into the perimeter seam.
      const curve = [[u,foot+.016,v*1.23],[x*w*.85,foot+.055,v*1.30],
        [x*w*.827,foot+.103,v*1.29]] as const;
      for (let i=1; i<curve.length; i++)
        a.beam([...curve[i-1]], [...curve[i]], .044, .012, trim);
    }
    a.tube([x*w*.887,foot+.026,-depth*.83],[x*w*.954,top-.068,-depth*.83],.007,shade,6);
  }
  for (const k of [-1,1]) {
    const z=k*depth*.56, anchor=holdall?.123:.078;
    if (holdall) {
      for (const x of [-1,1]) a.block(root,x*anchor,top*.63,k*depth*.963,.033,.095,.011,trim);
      const curve: [number,number,number][]=[[-anchor,top-.077,k*depth*.895],[-anchor*.67,top+.044,z],
        [-anchor*.38,top+.083,z],[anchor*.38,top+.083,z],
        [anchor*.67,top+.044,z],[anchor,top-.077,k*depth*.895]];
      for (let i=1;i<curve.length;i++) a.tube(curve[i-1],curve[i],.012,shade,7);
    } else {
      for (const x of [-1,1]) a.box(x*anchor,top+.006,z,.033,.023,.037,shade);
      a.tube([-anchor,top+.031,z],[anchor,top+.031,z],.012,shade,8);
    }
  }
  const zip = holdall ? top+.002 : top-.17;
  const y = holdall ? zip : zip-.045;
  a.block(root,0,zip,holdall?0:-depth+.008,w*1.48,.009,.011,brass);
  a.block(root,w*.48,zip-.006,holdall?-.012:-depth+.003,.026,.024,.01,trim);
  a.block(root,0,y-.04,-depth-.003,w*.37,.055,.009,trim);
  a.face(root,0,y-.04,-depth-.009,w*.209,.008,brass);
}

function stock(c: Joinery, b: Bay, u:number, y:number, v:number, holdall:boolean, tone:number, scale:number, yaw:number) {
  const pick=tone%fabric.length;
  c.put('BRISCOVI canvas '+(holdall?'weekender ':'upright ')+pick, a=>briscoviCase(a,holdall,pick),
    b,u,y,v,scale,scale,scale,yaw);
}

function cabinet(c: Joinery, i: Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i, w=b.width;
  a.block(b,0,y+.143,0,w-.023,.282,d-.026,darker);
  a.block(b,0,y+.677,0,w-.065,1.266,.054,moss);
  for (const k of [-1,1]) {
    a.block(b,k*(w/2-.037),y+.68,0,.066,1.345,d-.033,walnut);
    const front=rotated(b,0,k*d*.245,w,k>0?Math.PI:0);
    for (const [row,ht] of [[0,.321],[1,.814]]) {
      const h=y+ht;
      a.block(front,0,h-.022,0,w-.125,.043,d*.45,ivory);
      a.block(front,0,h-.028,-d*.214,w-.172,.013,.022,brass);
      for(let j=0;j<5;j++) {
        const u=(j-2)*(w-.25)/5;
        const holdall=row===1||j%3!==1;
        const yaw=((j+number+k)%3-1)*.124;
        stock(c,front,u,h+.002,.011,holdall,number+j+row+(k>0?1:0),row===1?.88:holdall?.95:.82,yaw);
      }
    }
    a.block(front,0,y+1.218,-d*.219,w-.127,.205,.031,walnut);
    a.block(front,0,y+1.109,-d*.193,w-.14,.014,.02,lamp);
    mill.print.suppliedSign(briscoviUnit,a,front,0,y+1.218,-d*.235,.135);
  }
  a.block(b,0,y+1.338,0,w-.023,.036,d-.023,ivory);
}

function campaign(c: Joinery, i: Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.057,0,w-.018,2.11,d-.012,moss);
  for(const k of [-1,1]) {
    const f=rotated(b,0,k*(d/2),w,k>0?Math.PI:0);
    a.face(f,0,y+1.265,-.021,w-.28,1.45,ivory);
    a.block(f,0,y+1.589,-.025,w-.51,.514,.01,moss);
    mill.print.suppliedSign(briscoviUnit,a,f,0,y+1.589,-.033,.348);
    mill.print.sign(a,f,0,y+1.052,-.031,w-.57,.119,'CANVAS & LEATHER',0x47362b,1,.43);
    for(const side of [-1,1]) a.block(f,side*(w/2-.139),y+1.272,-.022,.022,1.461,.018,brass);
    a.block(f,0,y+.693,-.021,w-.277,.019,.019,brass);
  }
}
export function briscoviItem(c: Joinery, i: Item) {
  if(c.s.id!==briscoviUnit) return false;
  if(i.kind==='cabinet') cabinet(c,i);
  else if(i.kind==='screen') campaign(c,i);
  else return false;
  return true;
}
