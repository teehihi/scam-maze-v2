import { Finish, light, paint, steel, type Atelier, type V3 } from './atelier';
import { terminal, type Joinery } from './casework';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';

export const softstrideUnit='B1-24';
const navy=paint(0x253447,Finish.enamel,.55);
const slate=paint(0x425268,Finish.enamel,.58);
const porcelain=paint(0xf1ece5,Finish.enamel,.63);
const floor=paint(0xd2cdc4,Finish.honedTile,.56);
const metal=steel(0x8a9ba3,.60);
const lamp=light(0xebf0e8,1.30);
const sock=paint(0x49504e,Finish.fabric,.84);
const black=paint(0x3a4044,Finish.fabric,.85);
const foam=paint(0xe8e3d4,Finish.enamel,.78);
const colors=[0x5b6d76,0x343b49,0x978878,0x69706a,0xb4a79a,0x44626c];
const tags=[0x88aca2,0xc98867,0xa3aca5];
export function softstrideScheme(s:Scheme):Scheme{
  return {...s,fascia:navy,trim:metal,lining:porcelain,end:slate,floor,cabinetry:navy,top:porcelain,
    backing:slate,ceiling:porcelain,lamp,logo:0xf4f3eb,fabric:sock,swatch:colors};
}

const z=[-.160,-.145,-.124,-.092,-.055,-.014,.024,.059,.091,.123,.143,.154];
const ws=[.016,.039,.049,.056,.057,.053,.044,.039,.040,.040,.027,.012];
const spine=[.039,.050,.059,.064,.074,.082,.084,.070,.072,.086,.078,.052];
const rise=[.026,.014,.006,.001,0,0,0,0,.002,.007,.013,.020];
// Actual toe rocker and molded foam sidewall; the upper has an inset footbed
// and open collar, not a monolithic block. All proportions and accents are original.
export function softstrideShoe(a:Atelier,style:number,tone:number){
  const knit=paint(colors[tone%colors.length],Finish.textile,.83);
  const welt=paint(colors[tone%colors.length],Finish.enamel,.68);
  const tag=paint(tags[style%3],Finish.enamel,.63);
  const slip=style===1, walking=style===0;
  const leftX=style===2?1.055:1;
  const soleLift=slip?.034:walking?.041:.046;
  const split=slip?5:6;
  function at(i:number,j:number,k:number):V3{
    const softHeel=(slip&&i>=8?.014:0);
    const z0=z[i];
    const ys=[rise[i],rise[i]+.006,rise[i]+soleLift,
      Math.max(rise[i]+soleLift+.006,spine[i]+softHeel),spine[i]+softHeel-.008,rise[i]+soleLift+.003];
    const ratios=[.87,.98,1,.884,.715,.678];
    return [k*ws[i]*ratios[j]*leftX,ys[j],z0];
  }
  const sideMats=[black,foam,knit,welt,sock];
  for(let i=1;i<z.length;i++) {
    const open=i>split&&i<z.length-1;
    for(const k of [-1,1])for(let j=0;j<(open?5:3);j++) {
      const band=[at(i-1,j,k),at(i,j,k),at(i,j+1,k),at(i-1,j+1,k)] as const;
      k<0?a.quad(...band,sideMats[j]):a.quad(band[3],band[2],band[1],band[0],sideMats[j]);
    }
    const j=open?5:3;
    a.quad(at(i-1,j,-1),at(i,j,-1),at(i,j,1),at(i-1,j,1),open?sock:knit);
    a.quad(at(i-1,0,1),at(i,0,1),at(i,0,-1),at(i-1,0,-1),black);
    if(i===split+1||i===z.length-1)
      a.quad(at(i-1,3,-1),at(i-1,3,1),at(i-1,5,1),at(i-1,5,-1),welt);
  }
  for(const i of [0,z.length-1])for(let j=0;j<3;j++){
    const k=i===0?1:-1;
    a.quad(at(i,j,k),at(i,j,-k),at(i,j+1,-k),at(i,j+1,k),sideMats[j]);
  }
  for(const k of [-1,1]){
    for(let j=2;j<8;j++){
      const [x,h,v]=at(j,1,k),[x2,h2,v2]=at(j+1,1,k);
      a.tube([x,h+.007,v],[x2,h2+.008,v2],.0021,black,5);
    }
    a.tube([k*.036,.050,.056],[k*.032,.062,.108],.0032,tag,6);
    a.tube([k*.034,.045,.054],[k*.031,.057,.102],.0022,tag,5);
    for(const v of [-.085,-.054,.037,.075]) a.box(k*.025,.002+Math.abs(v)*.015,v,.041,.004,.025,black);
  }
  if(slip){
    a.tube([-.019,.089,.127],[0,.105,.138],.005,welt,6);
    a.tube([0,.105,.138],[.019,.089,.127],.005,welt,6);
  }else for(let i=3;i<=6;i++){
    const [x,h,v]=at(i,3,1);
    a.tube([-x*.55,h+.003,v],[x*.55,h+.005,v+.009],.0031,foam,6);
  }
}

function pair(c:Joinery,i:Item,u:number,h:number,v:number,kind:number,tone:number,turn=.20){
  for(const k of [-1,1])
    c.put('SOFTSTRIDE cushioned '+kind+' '+tone,a=>softstrideShoe(a,kind,tone),i.b,
      u+k*.076,h,v+k*.026,1,1,1,turn+k*.07);
}

function shelf(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,n=Math.max(2,Math.round(w/1.04)),step=(w-.10)/n;
  const f=-d/2, h=Math.min(2.69,c.soffit-y-.27);
  a.block(b,0,y+h*.5,d/2-.047,w-.023,h,.082,porcelain);
  a.block(b,0,y+.128,0,w-.04,.23,d-.042,navy);
  a.block(b,0,y+h-.105,.003,w-.039,.205,d-.046,navy);
  a.block(b,0,y+h-.225,f+.058,w-.104,.016,.021,lamp);
  if(number===0)mill.print.suppliedSign(softstrideUnit,a,b,0,y+h-.106,f+.015,.170);
  else{
    const labels=['WALKING','KNIT SLIP-ON','CUSHIONED WALK','EVERYDAY MESH'];
    mill.print.sign(a,b,0,y+h-.109,f+.015,w-.18,.101,labels[number%4],0xe8ecdf,3,.58);
  }
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*step;
    a.block(b,u,y+1.403,d/2-.100,step-.052,2.19,.029,j%2===0?slate:navy);
    a.block(b,u-(step-.040)*.5,y+1.34,.005,.032,2.18,d-.051,porcelain);
    for(let k=0;k<4;k++){
      const y0=y+.517+k*.430;
      a.block(b,u,y0-.024,0,step-.127,.048,d-.12,porcelain);
      a.block(b,u,y0-.048,f+.073,step-.149,.012,.024,lamp);
      pair(c,i,u-.118,y0,0,(j+k+number)%3,(number+k*2+j)%colors.length,k%2===0?.34:-.31);
      a.face(b,u+.24,y0-.022,f+.058,.086,.023,porcelain);
      a.face(b,u+.24,y0-.023,f+.056,.048,.005,navy);
    }
  }
}

function tryOn(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+.418,0,w-.064,.831,d-.084,navy);
  a.block(b,0,y+.861,0,w,.059,d,porcelain);
  a.block(b,0,y+.437,-d/2+.009,w-.14,.282,.029,slate);
  mill.print.suppliedSign(softstrideUnit,a,b,0,y+.443,-d/2-.008,.185);
  const demo=-w*.235;
  a.block(b,demo,y+.909,0,.475,.037,.394,slate);
  pair(c,i,demo,y+.928,0,1,4,-.15);
  terminal(a,b,w*.17,y+.8905,.036);
}
export function softstrideItem(c:Joinery,i:Item){
  if(c.s.id!==softstrideUnit)return false;
  if(i.kind==='wall')shelf(c,i);
  else if(i.kind==='sales')tryOn(c,i);
  else return false;
  return true;
}
