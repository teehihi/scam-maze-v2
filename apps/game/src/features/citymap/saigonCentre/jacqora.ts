import { axis, Finish, light, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';

export const jacqoraUnit = 'B1-23';
const root=axis(0,0);
const ivory=paint(0xeee3d3,Finish.stone,.57), ash=veneer(0xb18e73);
const taupe=paint(0xa28676,Finish.enamel,.56);
const oxblood=paint(0x744543,Finish.enamel,.49), velvet=paint(0xbc9880,Finish.textile,.86);
const brass=steel(0xa68772,.59), lamp=light(0xffe8d9,1.53);
const tones=[0x392e31,0x936a5e,0x503735,0xa99982,0x753d41,0xb79278,0x56645c];
export function jacqoraScheme(s: Scheme): Scheme {
  return {...s,fascia:ivory,logo:0x4b3733,trim:brass,lining:ivory,end:taupe,floor:ivory,
    cabinetry:ash,top:ivory,backing:velvet,lamp,fabric:velvet,swatch:tones};
}

const z=[-.147,-.137,-.113,-.080,-.047,-.016,.018,.054,.088,.117,.139,.145];
const widths=[.014,.038,.048,.050,.047,.041,.036,.037,.037,.034,.021,.009];
const leatherFloor=paint(0xa47865,Finish.fabric,.74);
/** Rounded hand-finished leather flats: thin soles, visible cutout and a
 * small heel stack. The dressing is either a suede ribbon or a broad vamp. */
export function jacqoraFlat(a: Atelier, loafer: boolean, tone: number) {
  const upper=paint(tones[tone%tones.length],Finish.fabric,.63);
  const sole=paint(0x573c35,Finish.enamel,.64), edge=paint(0x8b694e,Finish.enamel,.52);
  const strip=loafer?upper:oxblood;
  const heel=[.015,.028,.035,.041,.049,.038,.030,.029,.042,.052,.051,.041];
  const cutoff=loafer?5:4;
  function at(j:number,k:number,side:number):V3 {
    const s=z[j], w=widths[j]*(loafer?1.065:1);
    const top=heel[j]+(loafer&&j>=2&&j<=5?.013:0);
    const v=[0,.006,.014,top,top-.005,.016][k];
    return [w*side*[.86,.982,1.0,.887,.745,.71][k],v,s];
  }
  function cross(i:number,j:number,k:number,colour:typeof upper) {
    a.quad(at(i,k,-1),at(j,k,-1),at(j,k,1),at(i,k,1),colour);
  }
  for(let j=1;j<z.length;j++) {
    const open=j>cutoff;
    for(const s of [-1,1]) for(let k=0;k<(open?5:3);k++) {
      const m=k===0?sole:k===1?edge:k===2?upper:k===3?strip:leatherFloor;
      const band=[at(j-1,k,s),at(j,k,s),at(j,k+1,s),at(j-1,k+1,s)] as const;
      if(s<0)a.quad(...band,m);
      else a.quad(band[3],band[2],band[1],band[0],m);
    }
    cross(j-1,j,open?5:3,open?leatherFloor:upper);
    if(j===cutoff+1) a.quad(at(j-1,3,-1),at(j-1,3,1),at(j-1,5,1),at(j-1,5,-1),strip);
    if(j>cutoff)for(const s of [-1,1])a.tube(at(j-1,3,s),at(j,3,s),.0022,strip,5);
  }
  for(const j of [0,z.length-1])for(let k=0;k<3;k++) {
    const s=j===0?-1:1;
    a.quad(at(j,k,-s),at(j,k,s),at(j,k+1,s),at(j,k+1,-s),k<2?sole:upper);
  }
  a.block(root,0,.006,.108,.061,.012,.063,sole);
  if(loafer) {
    for(const side of [-1,1])for(let j=2;j<=4;j++){
      const [x,h,v]=at(j-1,3,side), [x2,h2,v2]=at(j,3,side);
      a.tube([x*.68,h+.001,v],[x2*.68,h2+.001,v2],.0015,edge,5);
    }
    const tab=.043;
    a.block(root,0,.055,-.058,.077,.004,.021,strip);
    a.block(root,0,.059,-.058,tab,.004,.007,edge);
  } else {
    const v=-.071;
    for(const k of [-1,1]) {
      a.tube([0,.045,v],[k*.016,.047,v-.008],.0024,strip,6);
      a.tube([k*.016,.047,v-.008],[k*.02,.043,v],.0024,strip,6);
      a.tube([k*.02,.043,v],[0,.044,v+.001],.0024,strip,6);
    }
    a.round(0,.046,v,.004,.007,strip,7);
  }
}

function pair(c:Joinery,i:Item,u:number,y:number,v:number,style:boolean,tone:number,scale=1,turn=.17) {
  for(const k of [-1,1])
    c.put('JACQORA leather '+(style?'loafer ':'ballet ')+(tone%tones.length),a=>jacqoraFlat(a,style,tone),
      i.b,u+k*.062,y,v+k*.021,scale,scale,scale,turn+k*.062);
}

function shelf(c: Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const z=d*.5, count=Math.max(2,Math.round(w/1.34)), pitch=(w-.091)/count;
  const ceiling=Math.min(y+2.77,c.soffit-.31);
  const h=ceiling-y;
  a.block(b,0,y+h*.5,z-.052,w-.021,h,.092,ash);
  a.block(b,0,y+.19,0,w-.033,.38,d-.028,taupe);
  a.block(b,0,ceiling-.116,.013,w-.025,.220,d-.048,ivory);
  a.block(b,0,ceiling-.234,-z+.066,w-.104,.013,.024,lamp);
  const at=ceiling-.116, v=-z+.019;
  if(number<2) mill.print.suppliedSign(jacqoraUnit,a,b,0,at,v,.185);
  else mill.print.sign(a,b,0,at,v,w-.28,.115,number===2?'BALLET FLATS':'LEATHER LOAFERS',0x59433f,1,.45);
  for(let j=0;j<count;j++) {
    const u=(j-(count-1)*.5)*pitch;
    const trim=(j+number)%3===0?oxblood:taupe;
    a.block(b,u,y+1.44,z-.106,pitch-.058,1.93,.025,trim);
    a.block(b,u-(pitch-.078)/2,y+1.474,0,.03,1.965,d-.043,ash);
    for(let k=0;k<4;k++) {
      const f=y+.508+k*.482;
      a.block(b,u,f-.022,-.021,pitch-.126,.045,d-.132,ivory);
      a.block(b,u,f-.045,-z+.073,pitch-.16,.011,.026,lamp);
      for(const side of [-1,1]){
        const pick=(number+j+k+(side>0?3:0))%tones.length;
        pair(c,i,u+side*pitch*.22,f+.002,-.036,(k+(side>0?1:0)+number)%3===0,pick,.94,side*.25);
      }
    }
  }
}

function consultation(c: Joinery,i: Item) {
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+.407,0,w-.037,.81,d-.051,taupe);
  a.block(b,0,y+.828,0,w-.026,.052,d-.021,ivory);
  a.block(b,0,y+.409,-d/2+.006,w-.14,.308,.022,oxblood);
  mill.print.suppliedSign(jacqoraUnit,a,b,0,y+.415,-d/2-.006,.199);
  const u=-w*.226;
  a.block(b,u,y+.881,.067,.499,.058,.373,velvet);
  pair(c,i,u,y+.912,.061,false,1,.92,-.17);
  terminal(a,b,w*.16,y+.86,.035);
}

export function jacqoraItem(c: Joinery,i: Item) {
  if(c.s.id!==jacqoraUnit) return false;
  if(i.kind==='wall') shelf(c,i);
  else if(i.kind==='sales') consultation(c,i);
  else return false;
  return true;
}
