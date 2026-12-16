import { axis, Finish, light, paint, steel, veneer, type Atelier } from './atelier';
import { terminal, type Joinery } from './casework';
import { rotated, type Item } from './fit';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const waveBrushUnit='B1-40';
const root=axis(0,0);
const dark=paint(0x45263c,Finish.enamel,.55), rose=paint(0xc79cab,Finish.enamel,.52);
const white=paint(0xf3e1d8,Finish.enamel,.52), plum=paint(0x80517d,Finish.enamel,.47);
const wood=veneer(0xba8668), salmon=paint(0xe1a1a5,Finish.enamel,.55);
const alloy=steel(0xac878b,.51), matte=paint(0x423343,Finish.textile,.76);
const lightLine=light(0xffecdc,1.26);
const colors=[plum,rose,salmon,white,paint(0x737d86,Finish.enamel,.47),paint(0x9a8184,Finish.enamel,.55)];

export function waveBrushScheme(s:Scheme):Scheme{
  return {...s,fascia:rose,trim:alloy,lining:white,end:wood,cabinetry:plum,top:white,
    backing:rose,lamp:lightLine,style:3,logo:0x472237};
}
export function waveBrushMark(print:Mill['print'],a:Atelier,b:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(waveBrushUnit,a,b,u,y,z,size,inside))
    print.sign(a,b,u,y,z,size*3,size,'WAVE BRUSH',0x492439,3,.26,inside);
}
export function waveBrushKit(a:Atelier,edition:number){
  const shade=colors[edition%6], pin=edition%2===0?dark:rose;
  a.block(root,0,.012,0,.415,.025,.263,wood);
  a.block(root,0,.027,0,.389,.009,.237,white);
  for(const k of [-1,1]){
    const x=k*.097;
    a.block(root,x,.056,.034,.087,.054,.094,dark);
    a.tube([x,.057,.02],[x,.154,-.018],.016,shade,10,.014,false);
    a.oval(x,.205,-.023,.045,.066,.016,shade,17,9);
    a.oval(x,.205,-.039,.038,.055,.004,matte,16,7);
    for(let j=0;j<5;j++)for(let i=-2;i<=2;i++){
      if((j===0||j===4)&&Math.abs(i)>1)continue;
      const u=x+i*.013,h=.170+j*.017;
      a.tube([u,h,-.044],[u-i*.001,h+.004,-.058],.0018,pin,5,.0014,false);
      a.oval(u-i*.001,h+.004,-.059,.0021,.0021,.0021,shade,7,4);
    }
    if(edition%3===0)a.box(x,.071,.105,.088,.059,.058,shade);
  }
  if(edition%3===1)a.block(root,0,.042,.077,.254,.016,.082,shade);
}
export function waveBrushCounter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width,h=y+.966;
  a.block(b,0,y+.45,0,w-.057,.89,d-.027,plum);
  a.block(b,0,y+.057,0,w-.095,.10,d-.065,dark);
  a.block(b,0,h-.034,0,w-.033,.071,d-.028,white);
  for(const k of [-1,1]) {
    const face=rotated(b,0,k*(d*.5-.027),w,k>0?Math.PI:0);
    a.block(face,0,y+.515,.003,Math.min(1.22,w-.13),.346,.027,rose);
    waveBrushMark(mill.print,a,face,0,y+.516,-.018,w-.21,.303);
    for(const j of [-1,1])a.block(face,j*(w*.5-.083),y+.52,.009,.023,.647,.015,alloy);
  }
  if(n===0)terminal(a,b,-w*.347,h+.006,.04);
  const amount=Math.max(2,Math.floor(w/.57));
  for(let j=0;j<amount;j++){
    if(n===0&&j===0)continue;
    const u=((j+.5)/amount-.5)*(w-.097), edition=(j+2*n)%6;
    c.put('WAVE BRUSH paddle samples '+edition,kit=>waveBrushKit(kit,edition),b,u,h+.009,.011);
  }
  const side=rotated(b,0,0,w);
  const signY=h+.162,z=Math.min(d*.22,.211);
  a.block(side,0,signY,z,Math.min(w-.15,.704),.244,.027,rose);
  waveBrushMark(mill.print,a,side,0,signY,z-.02,Math.min(w-.2,.66),.227);
}
