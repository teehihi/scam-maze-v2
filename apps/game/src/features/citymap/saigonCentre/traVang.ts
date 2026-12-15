import { axis, Finish, glass, light, locate, paint, porcelain, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';

export const traVangUnit = 'L2-08';
const brass = steel(0xc0a46b, .34);
const walnut = veneer(0x714f32);
const dark = paint(0x403323, Finish.enamel, .68);
const honey = paint(0xc1a077, Finish.marble, .54);
const stone = paint(0xe1d1ab, Finish.stone, .55);
const warm = light(0xffe5bd, 1.19);
const tinColors = [0xc29951,0x9a3736,0x3c7162,0x527094,0xc69a88,0xb19654];
const macarons = [0xbe5c69,0x89a65f,0xcdad54,0x6c4130];

export function traVangScheme(s:Scheme):Scheme {
  return {...s,floor:honey,lining:stone,cabinetry:walnut,backing:dark,top:stone,trim:brass,lamp:warm};
}

export function traVangBackbar(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth,number}=i,w=b.width;
  const h=Math.min(2.86,c.soffit-y-.23);
  a.block(b,0,y+.414,0,w-.025,.827,depth-.018,walnut);
  a.block(b,0,y+.83,0,w,.075,depth,stone);
  a.block(b,0,y+1.74,depth*.42,w,h-1,.074,dark);
  const count=Math.max(3,Math.round(w/.50)),step=w/count;
  for(let j=0;j<=count;j++){
    a.block(b,(j-count*.5)*step,y+(h+.823)*.5,-depth*.255,.023,h-.81,.042,brass);
  }
  for(let row=0;row<4;row++){
    const ht=y+.888+row*(h-.912)/4;
    a.block(b,0,ht-.020,0,w-.029,.039,depth*.72,walnut);
    a.block(b,0,ht-.040,-depth*.354,w-.078,.015,.022,warm);
    for(let j=0;j<count;j++){
      const u=(j-(count-1)*.5)*step, k=(j+row+number*3)%tinColors.length;
      const large=(j+row)%3!==0;
      c.put('L2 Trà Vàng tin '+k+' '+Number(large),kit=>{
        const radius=large?.102:.083, h=large?.319:.257;
        kit.round(0,h*.5,0,radius,h,paint(tinColors[k],Finish.enamel,.41,.16),16);
        kit.round(0,h+.008,0,radius+.008,.019,brass,16);
        kit.round(0,h*.29,0,radius+.001,.028,brass,16);
        kit.block(axis(0,0),0,h*.59,-radius-.002,radius*1.42,h*.34,.007,stone);
      },b,u,ht,0,Math.min(1,step/.27),1,1,0);
    }
  }
  const top=y+h-.123,front=-depth*.268;
  a.block(b,0,top,front,w-.028,.219,.058,walnut);
  a.block(b,0,top-.106,front-.013,w-.043,.019,.055,brass);
  if(w>2.1)mill.print.sign(a,b,0,top+.006,front-.033,Math.min(w-.3,1.64),.096,'TRÀ LÁ · HỘP QUÀ',0xfce8bb,1,.3);
}

/** Uses the existing tea service counter footprint and leaves both ends open. */
export function traVangDisplay(c:Joinery,i:Item) {
  const {a,y}=c,{b,depth,number}=i,w=b.width;
  const face=-depth*.5;
  a.block(b,0,y+.47,0,w-.024,.91,depth-.024,walnut);
  a.block(b,0,y+.10,face+.016,w-.042,.093,.035,brass);
  a.block(b,0,y+.92,0,w,.091,depth,stone);
  const n=Math.max(2,Math.round(w/.79)),pitch=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*pitch;
    a.block(b,u,y+.478,face+.012,pitch-.078,.49,.038,brass);
    a.block(b,u,y+.478,face-.009,pitch-.113,.452,.023,walnut);
  }
  const span=Math.min(w-.66,3.18),off=-w*.18,y0=y+.982;
  if(span<.80)return;
  a.block(b,off,y0+.066,0,span,.10,depth*.69,brass);
  a.block(b,off,y0+.238,-depth*.331,span,.305,.015,glass(0xd4e2df,.19));
  a.block(b,off,y0+.397,0,span,.013,depth*.69,glass(0xd4e2df,.19));
  for(const k of [-1,1])a.block(b,off+k*span*.498,y0+.231,0,.025,.31,depth*.68,brass);
  const trays=Math.max(2,Math.floor(span/.43));
  for(let j=0;j<trays;j++){
    const u=off+(j-(trays-1)*.5)*span/trays;
    c.put('L2 Trà Vàng macaron '+(j+number)%4,kit=>{
      kit.box(0,.014,0,.35,.029,.32,stone);
      for(let k=0;k<6;k++){
        const x=(k%3-1)*.102,z=(Math.floor(k/3)-.5)*.128;
        const hue=macarons[(j+k+number)%4];
        kit.oval(x,.056,z,.046,.020,.043,hue,10,5);
        kit.round(x,.071,z,.044,.013,0xe1d3a6,12);
        kit.oval(x,.092,z,.046,.019,.043,hue,10,5);
      }
    },b,u,y0+.116,0,Math.min(1,span/trays/.38),1,1);
  }
}

/** Bone-china tea service resting on the top of the unchanged L2 tables. */
export function traVangTable(c:Joinery,i:Item) {
  const {a,y}=c,{b,number}=i;
  if(number%3===2)return;
  const trayY=y+.824;
  const tea=paint(0xc58243,Finish.ceramic,.41);
  for(const k of [-1,1]){
    const [x,,z]=locate(b,k*.272,trayY,k*.206);
    a.round(x,trayY+.009,z,.099,.018,porcelain,18);
    a.round(x,trayY+.047,z,.050,.060,porcelain,16,.037);
    a.round(x,trayY+.078,z,.042,.004,tea,14);
    const f=locate(b,k*.272+k*.049,trayY+.063,k*.206);
    const t=locate(b,k*.272+k*.073,trayY+.040,k*.206);
    a.tube(f,t,.009,porcelain,8);
    a.tube(t,locate(b,k*.272+k*.047,trayY+.028,k*.206),.009,porcelain,8);
  }
  const [x,,z]=locate(b,.027,trayY,-.010);
  a.round(x,trayY+.007,z,.111,.014,porcelain,18);
  a.oval(x,trayY+.079,z,.069,.064,.066,porcelain,16,7);
  a.round(x,trayY+.141,z,.048,.009,brass,16);
  a.oval(x,trayY+.157,z,.013,.018,.013,porcelain,12,6);
  a.tube(locate(b,.079,trayY+.076,-.01),locate(b,.137,trayY+.113,-.021),.020,porcelain,9,.013);
  a.tube(locate(b,-.026,trayY+.066,-.01),locate(b,-.061,trayY+.091,-.013),.011,porcelain,9);
  a.tube(locate(b,-.061,trayY+.091,-.013),locate(b,-.028,trayY+.121,-.009),.011,porcelain,9);
}
