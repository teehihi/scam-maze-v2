import { axis, Finish, light, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';

export const inningUnit='L3-30';
const base=axis(0,0);
const ink=paint(0x212e43,Finish.enamel,.44), navy=paint(0x303c50,Finish.enamel,.54);
const stone=paint(0xe5ded0,Finish.honedTile,.62), bone=paint(0xf2e8d7,Finish.enamel,.54);
const infield=paint(0xa05e49,Finish.enamel,.50), seat=veneer(0xad8c70);
const trim=steel(0x9b9c92,.57), lamp=light(0xffead4,1.40);
const panels=[0xbfa995,0x7d6254,0x465776,0x975945,0x91977d,0x65566e];
const fabric=paint(0x34445b,Finish.textile,.83);
export function inningScheme(s:Scheme):Scheme {
  return {...s,fascia:ink,logo:0xf3e8d6,trim,lining:stone,end:navy,floor:stone,
    cabinetry:navy,top:bone,backing:seat,lamp,fabric,swatch:panels};
}

/** Retro low/mid-cut shape, not an existing silhouette or league emblem.
 * Fairly square heel, rounded toe bumper, stacked stitched foxing,
 * narrow cloth tongues and a criss-cross lacing path. */
export function inningShoe(a:Atelier, mid:boolean, tone:number) {
  const v=[-.163,-.155,-.129,-.095,-.055,-.007,.04,.078,.112,.145,.154];
  const w=[.018,.047,.059,.062,.058,.049,.047,.048,.047,.038,.015];
  const high=[.027,.041,.050,.057,.068,.089,.105,.103,.093,.082,.075];
  const upper=paint(tone%2===0?0xe5dece:panels[tone%panels.length],Finish.fabric,.58);
  const overlay=paint(panels[(tone+1)%panels.length],Finish.fabric,.72);
  const tongue=paint(0xd1c7b6,Finish.textile,.73);
  const midsole=paint(0xd8c7ab,Finish.enamel,.6);
  const stripe=paint(0x94785e,Finish.enamel,.56), groove=paint(0x50443b,Finish.enamel,.64);
  const lining=paint(0x35333b,Finish.textile,.85), thread=paint(0xf3e3ce,Finish.textile,.8);
  const top=(i:number)=>Math.max(.043,high[i]+(mid&&i>=5?.031:0));
  function p(i:number,l:number,k:number):V3 {
    const edge=[.88,.99,1,.948,.886,.72,.59][l];
    const toeLift=i<3?(3-i)*.003:0;
    const y=[0,.006,.028,.035,Math.min(.054,.035+(top(i)-.035)*.44),top(i),top(i)-.016][l]+toeLift;
    return [k*w[i]*edge,y,v[i]];
  }
  for(let i=1;i<v.length;i++) {
    const open=i>=8;
    for(const k of [-1,1])for(let j=0;j<(open?6:5);j++){
      const side=[p(i-1,j,k),p(i,j,k),p(i,j+1,k),p(i-1,j+1,k)] as const;
      const skin=j===0?groove:j===1?midsole:j===2?stripe:j===5?lining:
        j===3&&(i<=3||i>=8)?overlay:upper;
      if(k<0)a.quad(...side,skin);
      else a.quad(side[3],side[2],side[1],side[0],skin);
    }
    const l=open?6:5;
    a.quad(p(i-1,l,-1),p(i,l,-1),p(i,l,1),p(i-1,l,1),open?lining:i<=3?upper:tongue);
    a.quad(p(i-1,0,1),p(i,0,1),p(i,0,-1),p(i-1,0,-1),groove);
    if(i===8)
      a.quad(p(i-1,5,-1),p(i-1,5,1),p(i-1,6,1),p(i-1,6,-1),lining);
  }
  for(const i of [0,v.length-1])for(let j=0;j<5;j++){
    const k=i===0?-1:1;
    a.quad(p(i,j,-k),p(i,j,k),p(i,j+1,k),p(i,j+1,-k),j<=1?midsole:overlay);
  }
  for(const k of [-1,1])for(let i=3;i<10;i++){
    const finger=k*(w[i]*.97);
    a.block(base,finger,.022,v[i],.008,.012,.015,groove);
    if(i<7){
      const [x,n,z]=p(i,4,k),[q,h,r]=p(i+1,4,k);
      a.tube([x*1.026,n+.002,z],[q*1.026,h+.002,r],.00185,thread,5);
    }
  }
  for(let i=3;i<7;i++) {
    const x=.022+i*.0015,z=v[i],h=top(i)+.003;
    a.tube([-x,h,z],[x,top(i+1)+.003,v[i+1]],.0028,thread,5);
    a.tube([x,h,z],[-x,top(i+1)+.002,v[i+1]],.0028,thread,5);
    for(const s of [-1,1])a.round(s*x,h-.002,z,.0048,.005,trim,7);
  }
  // Physical heel pull-tab and a contrasting toe row, no copied team mark.
  const h=top(v.length-1);
  a.block(base,0,h+.005,.143,.025,.029,.009,overlay);
  for(let k=-2;k<=2;k++)
    a.round(k*.013,.059,-.089,.002,.003,groove,6);
}

function pair(c:Joinery,i:Item,u:number,y:number,v:number,mid:boolean,tone:number,scale=1,turn=.12) {
  const pick=tone%panels.length;
  for(const k of [-1,1])
    c.put('URBAN INNING '+(mid?'mid ':'low ')+pick,a=>inningShoe(a,mid,pick),
      i.b,u+k*.071,y,v+k*.016,scale,scale,scale,turn+k*.086);
}

function wall(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,z=d*.5;
  const end=Math.min(y+2.81,c.soffit-.17), mid=(end+y)/2;
  const modules=Math.max(2,Math.round(w/1.35)), pitch=(w-.09)/modules;
  a.block(b,0,mid,z-.053,w-.023,end-y,.103,navy);
  a.block(b,0,y+.187,0,w-.026,.372,d-.032,ink);
  a.block(b,0,end-.104,0,w-.026,.205,d-.034,number%3===0?infield:ink);
  a.block(b,0,end-.222,-z+.056,w-.089,.014,.025,lamp);
  if(number<2)mill.print.suppliedSign(inningUnit,a,b,0,end-.105,-z+.008,.186);
  else mill.print.sign(a,b,0,end-.104,-z+.008,w-.26,.113,number%2?'HERITAGE MID':'CLUBHOUSE LOW',0xf0dec7,3,.52);
  for(let j=0;j<modules;j++){
    const u=(j-(modules-1)*.5)*pitch;
    const focal=(number+j)%3===0;
    a.block(b,u,y+1.423,z-.11,pitch-.063,1.98,.026,focal?infield:seat);
    a.block(b,u-(pitch-.064)/2,y+1.45,.018,.025,2.04,d-.092,trim);
    for(let k=0;k<4;k++){
      const floor=y+.489+k*.506;
      a.block(b,u,floor-.019,-.017,pitch-.143,.038,d-.139,bone);
      a.block(b,u,floor-.045,-z+.061,pitch-.169,.012,.025,lamp);
      for(const side of [-1,1]) {
        const n=(number+j*2+k+side+panels.length)%panels.length;
        pair(c,i,u+side*pitch*.222,floor+.002,.016,(number+k+side)%3===0,n,.96,side*.25);
      }
    }
  }
}

function podium(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const front=-d/2+.012;
  a.block(b,0,y+.279,0,w-.035,.558,d-.027,ink);
  a.block(b,0,y+.568,0,w-.023,.035,d-.018,bone);
  a.block(b,0,y+.351,front,.873,.218,.026,infield);
  mill.print.suppliedSign(inningUnit,a,b,0,y+.351,front-.014,.183);
  for(const k of [-1,1]) {
    const u=k*.255*w, r=k===1?.233:.106;
    a.block(b,u,y+.586+r*.5,.041,.477,r,.425,k===1?seat:stone);
    pair(c,i,u,y+.586+r,.041,k===1,(number+(k>0?2:0))%panels.length,1.05,k*.21);
  }
}

function till(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  const front=-d*.5+.008;
  a.block(b,0,y+.447,0,w-.031,.892,d-.023,navy);
  a.block(b,0,y+.902,0,w-.02,.062,d-.017,bone);
  a.block(b,0,y+.47,front,w-.231,.318,.031,infield);
  mill.print.suppliedSign(inningUnit,a,b,0,y+.47,front-.018,.219);
  terminal(a,b,w*.144,y+.934,.014);
  a.block(b,-w*.282,y+.949,.052,.416,.028,.296,seat);
  for(const k of [-1,1])
    a.block(b,-w*.282+k*.128,y+.971,.041,.119,.014,.214,stone);
}

export function inningItem(c:Joinery,i:Item) {
  if(c.s.id!==inningUnit)return false;
  if(i.kind==='wall')wall(c,i);
  else if(i.kind==='plinth')podium(c,i);
  else if(i.kind==='cash')till(c,i);
  else return false;
  return true;
}
