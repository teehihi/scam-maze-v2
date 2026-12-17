import { axis, Finish, glass, light, locate, paint, steel, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const armannoParfumUnit='L1-39';
const lacquer=paint(0x151519,Finish.enamel,.34,.115);
const ink=paint(0x202026,Finish.enamel,.44,.078);
const soot=paint(0x28272b,Finish.enamel,.34,.15);
const ivory=paint(0xf3e9d6,Finish.stone,.50);
const pale=paint(0xf0e7d3,Finish.enamel,.40,.052);
const steelNeck=steel(0xbda38f,.34);
const chrome=steel(0x8c8581,.39);
const oxblood=paint(0x6c252a,Finish.enamel,.31,.13);
const garnet=paint(0x913640,Finish.enamel,.34,.095);
const cognac=paint(0xb78259,Finish.enamel,.34,.13);
const silk=paint(0x51464a,Finish.textile,.78);
const glassEdge=glass(0xd5d6d1,.13);
const glow=light(0xffe8cf,1.33);

export function armannoParfumScheme(s:Scheme):Scheme{
  return {...s,fascia:lacquer,logo:0xffefd8,trim:chrome,lining:ivory,backing:ink,end:soot,
    floor:ivory,cabinetry:lacquer,top:ivory,lamp:glow,glazing:glassEdge,fabric:silk,swatch:[0x6c252a,0x913640,0xb78259,0xf3e9d6]};
}

/** Rounded shop fittings follow the existing L1 beauty-counter envelope and y datums. */
function armannoShell(c:Joinery,{b,depth:d}:Item){
  const {a,y,mill}=c,w=b.width, x=w*.5,z=d*.5;
  form(a,b,0,y,0,[[0,x-.05,z-.055],[.106,x-.05,z-.055]],ink,20,.21);
  form(a,b,0,y,0,[[.106,x-.033,z-.032],[.135,x-.033,z-.032]],chrome,20,.21);
  form(a,b,0,y,0,[[.135,x-.030,z-.030],[.858,x-.030,z-.030]],lacquer,20,.18);
  form(a,b,0,y,0,[[.858,x-.023,z-.026],[.887,x-.023,z-.026]],chrome,20,.21);
  form(a,b,0,y,0,[[.887,x-.017,z-.019],[.911,x,z],[.955,x,z],[.963,x-.006,z-.006]],ivory,24,.25);
  for(const side of [-1,1]){
    const face=rotated(b,0,0,w,side===1?0:Math.PI);
    const h=.338,v=-z+.005;
    a.block(face,0,y+.496,v+.007,h*3+.115,.409,.024,ink);
    mill.print.suppliedSign(armannoParfumUnit,a,face,0,y+.496,v-.008,h);
    a.block(face,0,y+.819,v+.023,w*.865,.018,.017,glow);
    for(const k of [-1,1]){
      a.block(face,k*(h*1.5+.069),y+.497,v+.004,.018,.380,.018,chrome);
      a.block(face,k*w*.317,y+.48,v+.019,.019,.284,.027,oxblood);
    }
  }
}

/** Original simple flacon moulds, not a copy of the commercial Sì bottle. */
function flacon(a:Atelier,style:number,large:boolean){
  const b=axis(0,0), wide=large?1.28:1, h=([.129,.147,.161,.139] as const)[style]*wide;
  const r=([.046,.047,.058,.048] as const)[style]*wide, z=r*(style===2?.69:.76);
  const body=[garnet,oxblood,cognac,pale][style], lid=style===3?oxblood:soot;
  form(a,b,0,0,0,[[0,r*.79,z*.81],[h*.080,r*.945,z*.94],[h*.253,r,z],[h*.758,r*.90,z*.965],
    [h*.915,r*.679,z*.73],[h,r*.582,z*.665]],body,14,style%2?.65:.425);
  // Metal neck ring and fitted cap sit on the shoulders.
  a.round(0,h+.009,0,r*.361,.021,steelNeck,12,r*.325);
  form(a,b,0,h+.018,0,[[0,r*.38,r*.345],[.011,r*.405,r*.386],[.033,r*.393,r*.38],[.041,r*.34,r*.326]],lid,12,.75);
  a.block(b,0,h*.48,-z*.954,r*1.032,h*.298,.008,style===3?soot:ivory);
  a.block(b,0,h*.48,-z*.954-.005,r*.452,.004,.002,steelNeck);
  a.block(b,-r*.61,h*.46,-z*.876,.004,h*.57,.009,style===3?ivory:glassEdge);
}

function fragranceTrays(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,top=y+.963;
  const n=Math.floor((w-.154)/.81), step=(w-.154)/n;
  const gap=(n-1)*.5;
  for(let j=0;j<n;j++){
    const u=(j-gap)*step, style=(j+number*2)%4, tier=j%2===0?.158:.193;
    a.block(b,u,top+.022,-.235,step-.114,.044,.473,soot);
    a.block(b,u,top+.045,-.228,step-.154,.012,.376,silk);
    a.block(b,u,top+.041,-.477,step-.188,.038,.011,ivory);
    for(let k=-1;k<=1;k++) {
      const x=u+k*step*.251;
      const faceCaps=(style+k+5)%4;
      c.put(`ARMANNO PARFUM ${faceCaps} sample ${k===0?'hero':'travel'}`,
        kit=>flacon(kit,faceCaps,k===0),b,x,top+.052,-.217+k*.032,1,1,1,k*-.095);
      const slot=u+k*.045+step*.115;
      a.beam(locate(b,slot,top+.050,-.369),locate(b,slot-.006,top+.051,-.443),.003,.014,pale);
    }

    const v=d*.283;
    a.block(b,u,top+tier*.5,v,step-.122,tier,.256,ink);
    a.block(b,u,top+tier+.007,v,step-.147,.014,.237,steelNeck);
    for(const side of [-1,1]){
      a.block(b,u,top+.033,v+side*.125,step-.15,.019,.013,chrome);
      a.block(b,u,top+.055,v+side*.124,step-.147,.013,.016,oxblood);
    }
    // One graphic campaign per fixture, inside the retained rear riser.
    if(j===1){
      for(const side of [-1,1])
        mill.print.suppliedSign(armannoParfumUnit,a,b,u,top+tier*.53,v+side*.13,Math.min(.145,tier-.023),side>0);
    }
    for(let k=-1;k<=1;k++){
      const selection=(style+k+4)%4, x=u+k*step*.229;
      c.put(`ARMANNO PARFUM ${selection} riser ${k===0&&j%2===0?'hero':'travel'}`,
        kit=>flacon(kit,selection,k===0&&j%2===0),b,x,top+tier+.014,v,.92,.97,.88,k*.064);
    }
  }
}

export function armannoParfumSales(c:Joinery,i:Item) {
  armannoShell(c,i);
  fragranceTrays(c,i);
}
