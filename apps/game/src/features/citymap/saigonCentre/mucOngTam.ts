import { Finish, glass, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import { terminal,type Joinery } from './casework';
import type { Item } from './fit';
import { form,leaf } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const mucOngTamUnit='B2-16';
const brick=paint(0x8e3c31,Finish.enamel,.51);
const driedChili=paint(0x74332a,Finish.enamel,.51);
const orange=paint(0xd47754,Finish.enamel,.58);
const vermilion=paint(0xb84437,Finish.enamel,.51);
const paleGold=paint(0xefd4a3,Finish.enamel,.64);
const cream=paint(0xead9b8,Finish.tile,.62);
const warmChalk=paint(0xf2e5cb,Finish.ceramic,.44,.055);
const terra=paint(0xc7a079,Finish.wood,.54);
const timber=veneer(0x9c6a4d);
const reed=paint(0xb99165,Finish.textile,.87);
const cane=paint(0xd6af75,Finish.textile,.82);
const mutedSteel=steel(0x979385,.48);
const brass=steel(0xaa8663,.56);
const smoke=steel(0xa9bac0,.42);
const lamp=light(0xffe4c0,1.38);
const chili=paint(0xac3e2e,Finish.enamel,.52);
const herbs=[0x43673e,0x689653,0x78a965].map(c=>paint(c,Finish.leaf,.72));
const broth=paint(0xb48144,Finish.ceramic,.40,.021);
const squid=paint(0xf3eadd,Finish.enamel,.59);
const noodle=paint(0xf6e3b9,Finish.fabric,.72);
const waterSteam=glass(0xf8e9cd,.037);
const lineGold=paint(0xd9a86a,Finish.enamel,.64);
const lightSoup=paint(0xcb9759,Finish.ceramic,.44,.025);

export function mucOngTamScheme(s:Scheme):Scheme{
  return {...s,fascia:driedChili,logo:0xffe5bf,trim:brass,lining:cream,end:brick,floor:cream,
    cabinetry:timber,top:warmChalk,backing:cream,lamp,fabric:brick,
    swatch:[0x8e3c31,0xead9b8,0xc7a079,0xb99165,0x689653]};
}

function squidRing(a:Atelier,b:Bay,u:number,y:number,v:number,r:number,angle:number){
  const pos=(j:number)=>{
    const t=j*Math.PI/6; return locate(b,u+r*Math.cos(t),y+.004*Math.sin(t+angle),v+r*.72*Math.sin(t));
  };
  for(let j=0;j<12;j++)a.tube(pos(j),pos(j+1),.0058,squid,6,.0052,false);
}

function shrimp(a:Atelier,b:Bay,u:number,y:number,v:number){
  const pos=(j:number):V3=>{
    const t=j*.535;
    return locate(b,u+.028*Math.cos(t),y+.004*Math.sin(t),v+.024*Math.sin(t));
  };
  for(let j=0;j<5;j++){
    a.tube(pos(j),pos(j+1),.010-j*.0012,j%2?orange:paleGold,7,.009-j*.00125);
  }
  a.beam(pos(5),locate(b,u-.041,y-.001,v+.014),.015,.005,vermilion);
  a.beam(pos(5),locate(b,u-.040,y-.001,v+.029),.014,.005,vermilion);
}

function brothBowl(a:Atelier,b:Bay,u:number,y:number,v:number,edition:number,steam:boolean){
  form(a,b,u,y,v,[[0,.061,.061],[.016,.068,.068],[.049,.094,.094],[.083,.134,.134],
    [.111,.147,.147],[.116,.146,.146],[.115,.136,.136],[.099,.129,.129],[.055,.085,.085]],
    warmChalk,20,1,false);
  a.round(...locate(b,u,y+.017,v),.063,.027,warmChalk,16,.059);
  a.round(...locate(b,u,y+.104,v),.130,.009,edition%2?broth:lightSoup,20,.128);
  form(a,b,u,y,v,[[.108,.147,.147],[.115,.147,.147],[.116,.143,.143],[.114,.139,.139]],brick,20,1,false);
  // Four loose pale noodle coils sit immediately under the ingredients.
  for(let k=0;k<4;k++){
    const step=(j:number)=>{
      const t=j*.598+k*.59;
      return locate(b,u+.070*Math.cos(t)+.012*k-.019,y+.112+.002*Math.sin(t*2),v+.060*Math.sin(t));
    };
    for(let j=0;j<8;j++)a.tube(step(j),step(j+1),.0028,noodle,5,.0024,false);
  }
  squidRing(a,b,u-.059,y+.123,v-.042,.024,.3);
  squidRing(a,b,u-.029,y+.125,v-.007,.028,1.5);
  squidRing(a,b,u-.045,y+.128,v+.047,.021,.5);
  shrimp(a,b,u+.034,y+.125,v-.038);
  shrimp(a,b,u+.064,y+.122,v+.033);
  for(let j=0;j<7;j++){
    const t=j*2.399;
    leaf(a,b,u+.014,y+.121,v+.021,.044+.012*(j%3),.010,.025,.028,t,herbs[(edition+j)%3]);
  }
  if(steam){
    // Few static transparent curves over the hot bowls, not a particle effect.
    for(const side of [-1,1]){
      const path=(j:number)=>{
        const t=j/8;
        return locate(b,u+side*.038+.021*Math.sin(t*4.1+edition+side),y+.145+t*.114,v-.022+t*.038);
      };
      for(let j=0;j<7;j++)a.tube(path(j),path(j+1),.007-j*.00055,waterSteam,6,.006-j*.00052,false);
    }
  }
}

function condiments(a:Atelier,b:Bay,u:number,y:number,v:number){
  a.block(b,u,y+.015,v,.403,.030,.266,terra);
  for(const k of [-1,1]){
    const x=u+k*.094;
    const colour=k===1?chili:broth;
    a.round(...locate(b,x,y+.058,v),.060,.063,warmChalk,14,.052);
    a.round(...locate(b,x,y+.092,v),.049,.008,colour,14,.047);
    for(let j=-1;j<=1;j++)a.oval(...locate(b,x+j*.018,y+.099,v+.008),.008,.005,.015,k===1?lineGold:chili,7,4);
  }
  a.block(b,u+.129,y+.041,v+.085,.082,.023,.025,squid);
  a.tube(locate(b,u+.10,y+.049,v+.091),locate(b,u+.027,y+.073,v+.114),.008,warmChalk,7);
}

function foodCounter(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+.994,front=-d*.5;
  a.block(b,0,y+.077,0,w-.043,.128,d-.040,mutedSteel);
  a.block(b,0,y+.500,0,w-.059,.850,d-.039,brick);
  a.block(b,0,top-.044,0,w,.088,d,warmChalk);
  a.block(b,0,y+.827,front+.032,w-.081,.020,.026,lamp);
  const cells=Math.round(w/.49), step=w/cells;
  for(let j=0;j<cells;j++){
    const u=(j+.5-cells*.5)*step;
    a.block(b,u,y+.469,front+.023,step-.057,.485,.026,reed);
    for(let k=0;k<6;k++){
      const v=front+.007,p=u+((k+.5)/6-.5)*(step-.104);
      a.block(b,p,y+.468,v,.015,.427,.012,k%2?cane:terra);
    }
    for(let k of [-1,1])a.block(b,u,y+.459+k*.179,front+.005,step-.068,.024,.009,cane);
  }
  const u=w*.145;
  a.block(b,u,y+.507,front+.004,1.322,.486,.023,driedChili);
  mill.print.suppliedSign(mucOngTamUnit,a,b,u,y+.507,front-.010,.408);
  const pos=-w*.346;
  terminal(a,b,pos,top,-.041);
  const trayU=w*.024, span=Math.min(3.80,w*.571);
  a.block(b,trayU,top+.019,-.013,span,.038,.725,terra);
  a.block(b,trayU,top+.038,-.013,span-.106,.012,.638,cane);
  for(let j=0;j<7;j++){
    const x=trayU+span*((j+.5)/7-.5),z=j%2===0?-.134:.127;
    brothBowl(a,b,x,top+.045,z,j,j===3 || j===4);
  }
  condiments(a,b,w*.383,top,.014);
}

function soupPot(a:Atelier,b:Bay,u:number,y:number,v:number,closed:boolean){
  form(a,b,u,y,v,[[0,.157,.157],[.034,.167,.167],[.229,.169,.169],[.249,.168,.168]],mutedSteel,18,.88,false);
  form(a,b,u,y,v,[[.243,.168,.168],[.250,.172,.172],[.255,.169,.169],[.255,.161,.161]],brass,18,1,false);
  if(closed){
    a.round(...locate(b,u,y+.263,v),.166,.012,mutedSteel,18,.149);
    a.round(...locate(b,u,y+.286,v),.034,.035,brass,9,.022);
  }else{
    a.round(...locate(b,u,y+.250,v),.151,.005,lightSoup,18,.151);
    for(let j=0;j<3;j++){
      squidRing(a,b,u+j*.052-.051,y+.259,v+(j%2)*.033,.029,j);
      leaf(a,b,u+.031,y+.256,v-.044,.081,.013,.043,.048,j+1,herbs[j]);
    }
  }
  for(const s of [-1,1]){
    const x=u+s*.179;
    a.tube(locate(b,x,y+.228,v-.049),locate(b,x+s*.032,y+.235,v),.008,brass,7);
    a.tube(locate(b,x+s*.032,y+.235,v),locate(b,x,y+.223,v+.049),.008,brass,7);
  }
}

function prep(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width,top=y+.944,z=d*.5;
  a.block(b,0,y+.470,0,w-.036,.881,d-.043,timber);
  a.block(b,0,top-.041,0,w,.082,d,cream);
  a.block(b,0,y+1.993,z-.056,w-.014,2.093,.073,cream);
  const bc=Math.round(w/.657), step=w/bc;
  for(let j=0;j<bc;j++){
    const x=(j+.5-bc*.5)*step;
    a.block(b,x,y+.494,-z+.024,step-.024,.727,.048,j%2?timber:terra);
    a.block(b,x+.054,y+.754,-z+.006,.139,.013,.036,brass);
  }
  const x=-w*.247;
  a.block(b,x,top+.031,-.045,w*.323,.062,d*.684,smoke);
  soupPot(a,b,x-.42,top+.063,-.048,false);
  soupPot(a,b,x+.37,top+.063,-.038,true);
  const at=y+2.325;
  a.block(b,x,at,.038,w*.371,.327,d*.774,driedChili);
  a.block(b,x,at-.177,-z+.065,w*.342,.020,.035,lamp);
  a.block(b,x,y+2.805,z-.118,w*.245,.673,.046,brick);
  const u=w*.175;
  a.block(b,u,y+2.091,z-.111,w*.426,.476,.037,driedChili);
  mill.print.suppliedSign(mucOngTamUnit,a,b,u,y+2.094,z-.132,.391);
  mill.print.sign(a,b,u,y+1.777,z-.111,w*.370,.106,'HỦ TIẾU MỰC',0x66382e,3,.22);
  for(const row of [0,1]){
    const h=y+1.025+row*.307;
    a.block(b,u,h,.148,w*.427,.041,.382,timber);
    for(let j=-3;j<=3;j++){
      const p=u+j*w*.045, v=.114;
      if(row===0)a.round(...locate(b,p,h+.054,v),.101,.069,warmChalk,14,.082);
      else if(j%2===0)condiments(a,b,p,h+.022,v-.028);
      else a.round(...locate(b,p,h+.081,v),.086,.117,cream,13,.073);
    }
  }
}

export function mucOngTamItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==mucOngTamUnit)return false;
  switch(i.kind){
    case 'kitchen':prep(c,i);return true;
    case 'counter':foodCounter(c,i);return true;
    default:return false;
  }
}
