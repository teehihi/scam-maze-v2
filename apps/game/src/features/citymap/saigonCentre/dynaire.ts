import { axis, Finish, light, paint, steel, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { facesVoid,type Item } from './fit';
import { arc,form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const dynaireUnit='L1-28';
const root=axis(0,0);
const navy=paint(0x13243f,Finish.enamel,.55), midnight=paint(0x172330,Finish.enamel,.59);
const blue=light(0x70bdff,1.32), board=paint(0xdadbdc,Finish.enamel,.44);
const alloy=steel(0xa6acb0,.42), warmAlloy=steel(0xb59078,.51);
const copper=paint(0xc26d61,Finish.enamel,.38), slate=paint(0x4b6884,Finish.enamel,.46);
const mesh=paint(0x313746,Finish.textile,.66), glow=light(0xfff4df,1.39);

export function dynaireScheme(s:Scheme):Scheme{
  return {...s,fascia:navy,trim:midnight,lining:midnight,end:navy,cabinetry:navy,
    backing:navy,top:board,lamp:glow,style:3,logo:0xf0f5ff};
}

export function dynaireMark(print:Mill['print'],a:Atelier,b:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(dynaireUnit,a,b,u,y,z,size))
    print.sign(a,b,u,y,z,size*3,size,'DYNAIRE',0xf0f5ff,3,.38);
}

export function dynaireDemo(a:Atelier,kind:number){
  const stand=kind===2?alloy:midnight;
  a.block(root,0,.012,0,.379,.025,.310,stand);
  if(kind===0){
    a.round(0,.081,.02,.109,.111,navy,14);
    form(a,root,0,.104,.02,[[0,.102,.079],[.028,.121,.089],[.292,.113,.092],
      [.317,.078,.059]],warmAlloy,18,.59);
    for(let n=0;n<4;n++){
      const h=.148+n*.037;
      form(a,root,0,.105,.02,[[h-.105,.115,.093],[h-.102,.115,.093]],mesh,17);
    }
    for(const z of [-.006,.038])arc(a,root,0,.430,z,.103,.128,.011,slate,24,0,Math.PI*2);
    a.round(0,.360,.021,.045,.091,navy,12);
    a.box(0,.42,-.039,.034,.009,.009,blue);
  }else if(kind===1){
    for(const [i,x] of [-.105,.107].entries()){
      const z=i*.04;
      a.round(x,.037,z,.066,.029,navy,14);
      a.tube([x,.048,z],[x+.024,.272,z+.032],.023,i?copper:slate,13,.020,false);
      a.tube([x+.024,.247,z-.009],[x+.024,.27,z+.092],.041,alloy,18,.037,false);
      a.round(x+.026,.306,z+.036,.013,.012,blue,10);
      a.tube([x,.04,z],[x-.024,.035,z+.099],.009,mesh,8,.006,false);
    }
  }else{
    const start:V3=[-.06,.087,.033], end:V3=[.025,.346,.035];
    a.tube(start,end,.028,slate,16,.021,false);
    a.tube(end,[.038,.43,.032],.033,alloy,16,.029,false);
    for(let n=0;n<7;n++)a.round(.037,.377+n*.007,.031,.033,.0019,mesh,14);
    a.tube([-.06,.077,.033],[-.08,.052,.135],.008,mesh,9,.007,false);
    for(const [i,x] of [-.118,.129].entries()){
      a.round(x,.061,-.072,.027,.070,i?warmAlloy:navy,13);
      a.round(x,.110,-.072,.023,.041,i?mesh:copper,14);
    }
  }
}

export function dynaireItem(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  if(c.s.id!==dynaireUnit||!['wall','cabinet','plinth'].includes(i.kind))return false;
  if(i.kind==='wall'){
    if(facesVoid(b))return false;
    a.block(b,0,y+1.44,d*.5-.064,w,2.86,.091,midnight);
    a.block(b,0,y+.249,0,w-.038,.472,d-.038,navy);
    const count=Math.max(1,Math.floor(w/1.14)), pitch=w/count;
    for(let j=0;j<count;j++){
      const u=(j-(count-1)*.5)*pitch, slot=(number+j)%3;
      a.block(b,u,y+1.548,.12,pitch-.079,2.24,.052,navy);
      for(const k of [-1,1])a.block(b,u+k*(pitch*.5-.09),y+1.67,.086,.018,1.807,.018,blue);
      for(let row=0;row<2;row++){
        const h=y+.647+row*.808;
        a.block(b,u,h-.027,-d*.139,pitch-.126,.059,d*.68,board);
        c.put('DYNAIRE display '+((slot+row)%3),kit=>dynaireDemo(kit,(slot+row)%3),b,u,h+.005,-.059,.89,.89,.89);
      }
      dynaireMark(mill.print,a,b,u,y+2.435,.088,pitch-.16,.182);
    }
    return true;
  }
  const top=y+.987;
  a.block(b,0,y+.498,0,w-.048,.953,d-.055,navy);
  a.block(b,0,top-.03,0,w-.022,.064,d-.015,board);
  dynaireMark(mill.print,a,b,0,y+.493,-d*.5+.01,w-.18,.298);
  const amount=Math.max(1,Math.floor(w/.609));
  for(let j=0;j<amount;j++){
    const u=(j-(amount-1)*.5)*(w-.142)/amount,slot=(j+number)%3;
    c.put('DYNAIRE demo '+slot,kit=>dynaireDemo(kit,slot),b,u,top+.006,0);
  }
  return true;
}
