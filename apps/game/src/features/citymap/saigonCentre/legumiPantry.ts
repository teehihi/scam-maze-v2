import { axis, Finish, glass, light, paint, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const legumiUnit='B2-08';
const b=axis(0,0);
const cream=paint(0xe9d8ae,Finish.enamel,.64), dark=paint(0x355137,Finish.enamel,.58);
const tan=paint(0xb98b58,Finish.fabric,.72), gold=paint(0xc39249,Finish.enamel,.55);
const walnut=veneer(0x9c6e49), glow=light(0xffedc4,1.18), window=glass(0xece9d2,.34);
const pods=[0x8e663e,0xb7814b,0x89514b,0xd2ad6d,0xb78a70].map(x=>paint(x,Finish.enamel,.50));
const papers=[cream,tan,gold,dark,paint(0xae8060,Finish.enamel,.65)];

export function legumiScheme(s:Scheme):Scheme{
  return {...s,fascia:cream,trim:gold,lining:cream,end:walnut,cabinetry:walnut,backing:dark,
    top:cream,lamp:glow,style:3,logo:0x33503a};
}
export function legumiMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number,inside=false){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(legumiUnit,a,host,u,y,z,size,inside))
    print.sign(a,host,u,y,z,size*3,size,'LEGUMI PANTRY',0x304a31,3,.25,inside);
}
export function legumiPack(a:Atelier,stage:number){
  const n=stage%5, paper=papers[n];
  if(n===0||n===4){
    form(a,b,0,0,0,[[0,.054,.051],[.022,.065,.058],[.177,.065,.058],
      [.191,.059,.052]],window,14,.79);
    a.round(0,.197,0,.066,.012,paper,14);
    for(let j=0;j<14;j++){
      const n0=j*2.43,r=.026+(j%3)*.009;
      a.oval(r*Math.cos(n0),.029+Math.floor(j/3)*.029,r*Math.sin(n0),
        .014,.012,.010,pods[j%5],9,5);
    }
    a.block(b,0,.121,-.058,.103,.039,.006,paper);
  }else{
    form(a,b,0,0,0,[[0,.061,.039],[.018,.073,.044],[.064,.070,.034],
      [.196,.068,.027],[.229,.071,.015]],paper,16,.49);
    a.block(b,0,.221,-.006,.132,.011,.032,dark);
    a.block(b,0,.125,-.039,.106,.067,.005,cream);
    a.oval(0,.137,-.042,.023,.013,.003,dark,12,6);
    a.block(b,0,.108,-.042,.043,.004,.004,gold);
    a.block(b,0,.062,-.048,.068,.023,.006,pods[n]);
  }
}
export function legumiShelf(c:Joinery,host:Bay,h:number,w:number,d:number,seed:number){
  const count=Math.max(3,Math.floor(w/.233)),step=w/count;
  for(let i=0;i<count;i++){
    const u=(i-(count-1)*.5)*step,stage=(i+seed*3)%5;
    c.put('LEGUMI PANTRY seed gift '+stage,kit=>legumiPack(kit,stage),host,u,h,Math.min(d*.1,.041));
    c.a.block(host,u,h-.012,-d*.453,.084,.021,.013,cream);
    c.a.block(host,u,h-.014,-d*.477,.048,.004,.004,dark);
  }
}

/** Keep both original divider faces and do not change the shared GẠO print. */
export function legumiScreen(c:Joinery,{b,depth:d}:{b:Bay;depth:number}){
  const {a,y,mill}=c, w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,dark);
  for(const side of [-1,1]){
    const z=side*(d*.5+.009),reverse=side>0;
    a.face(b,0,y+1.37,z,w-.13,1.43,cream,undefined,reverse);
    legumiMark(mill.print,a,b,0,y+1.56,z+side*.002,w-.21,.32,reverse);
    for(const k of [-1,1]) a.face(b,0,y+1.37+k*.535,z+side*.002,w*.81,.014,gold,undefined,reverse);
    mill.print.sign(a,b,0,y+1.075,z+side*.002,w*.81,.10,'HẠT · QUẢ SẤY',0x304a31,3,.42,reverse);
  }
}
