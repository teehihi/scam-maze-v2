import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type Skin, type V3 } from '../atelier';
import type { Joinery } from '../casework';
import { type Item } from '../fit';
import { form } from '../forms';
import type { Bay } from '../geometry';
import { decimillimetres as unpack, pattern } from './patterns';
import { turn } from './turned';
import pump from './pump.json';
import loafer from './loafer.json';
import runner from './runner.json';

const b0=axis(0,0), gold=steel(0xc0975a,.222), nickel=steel(0xb5ada0,.209);
const welt=paint(0x272223,Finish.calf,.451),sole=paint(0x9c2021,Finish.enamel,.277,.06);
const heel=paint(0x2c2524,Finish.enamel,.64);
const satin=paint(0xc89767,Finish.calf,.609),cloud=paint(0xefebe4,Finish.fabric,.64);
const cream=paint(0xe5dcd0,Finish.ceramic,.375);
const dyes=[0x272123,0xd4a98b,0x9b2c30,0x5d312a,0xd5bc98,0x273f3d,0xe6d8c3,0x3b414c,0x873732];

function piping(a:Atelier,curve:number[][],skin:Skin,r:number,sew=false){
  const loop=curve.map(unpack);
  for(let k=0;k<loop.length;k++){
    const p=loop[k],q=loop[(k+1)%loop.length];
    a.tube(p,q,r,skin,6,r,false);
    if(sew){
      const spot=(t:number):V3=>[p[0]+(q[0]-p[0])*t,p[1]+r+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
      for(let j=0;j<2;j++)a.tube(spot(j/2+.044),spot(j/2+.368),.00037,satin,4);
    }
  }
}

function stiletto(a:Atelier,dye:Skin,id:number){
  turn(a,[0,0,.092],[[0,0],[.005,0],[.005,.004],[.004,.013],[.004,.042],
    [.005,.063],[.009,.075],[.017,.082],[.023,.087],[0,.089]],dye,22);
  a.round(0,.002,.092,.0054,.004,heel,18);
  a.round(0,.008,.092,.005,.002,gold,18);
  a.oval(0,.083,.092,.026,.006,.022,dye,23,8);
  if(id===2)for(let i=-3;i<=3;i++){
    const x=.007*i;
    a.oval(x,.0398-.00052*i*i,-.067,.003,.0027,.003,gold,10,5);
  }
  if(id===1){
    const at=(j:number):V3=>[.025*Math.cos(Math.PI*j/36),.106+.047*Math.sin(Math.PI*j/36),
      .069-.011*Math.sin(Math.PI*j/36)];
    for(let k=0;k<36;k++)a.tube(at(k),at(k+1),.0035,dye,8,.0035,false);
    a.box(.022,.129,.064,.007,.013,.011,gold);
  }
  a.shade(b0,0,-.008,.092,.029,.032,.565);
  a.shade(b0,0,-.008,-.048,.111,.099,.448);
}

function heelBlock(a:Atelier,walking:boolean){
  const z=walking?.102:.096;
  form(a,b0,0,0,z,[[0,.031,.029],[.003,.033,.031],[.012,.034,.036],
    [.016,.035,.036]],walking?cream:heel,22,.56);
  if(!walking)for(let k=0;k<3;k++)
    form(a,b0,0,0,z,[[.003+k*.004,.033,.031],[.004+k*.004,.0335,.031]],welt,20,.56,false);
  a.shade(b0,0,-.008,z,.113,.114,.491);
}

function trainer(a:Atelier,dye:Skin) {
  heelBlock(a,true);
  const rows=runner.lace.map(row=>row.map(unpack));
  for(let k=0;k<rows.length;k++){
    const p=rows[k][0],q=rows[k][1];
    for(const edge of [p,q])a.oval(...edge,.0037,.0028,.004,nickel,10,6);
    if(k===0)continue;
    for(const s of [0,1]){
      const x=rows[k-1][s],end=rows[k][1-s];
      const mid:V3=[(x[0]+end[0])/2,(x[1]+end[1])/2+.006+s*.0018,(x[2]+end[2])/2];
      a.tube(x,mid,.0018,cloud,6);
      a.tube(mid,end,.0018,cloud,6);
    }
  }
  for(const s of [-1,1]){
    const path:V3[]=[[s*.045,.031,-.074],[s*.052,.044,-.022],
      [s*.04,.056,.046],[s*.036,.08,.094],[s*.024,.091,.122]];
    for(let j=0;j<path.length-1;j++)a.tube(path[j],path[j+1],.003,dye,8);
    for(let j=0;j<9;j++)a.oval(s*(.041+.008*Math.cos((j-2)*.37)),.021,.012*j-.047,.003,.002,.002,heel,7,4);
  }
}

function penny(a:Atelier,dye:Skin){
  heelBlock(a,false);
  const pt=(i:number):V3=>[.042*Math.cos(i*Math.PI/19),.053-.008*Math.abs(Math.cos(i*Math.PI/19)),
    -.032-.071*Math.sin(i*Math.PI/19)];
  for(let k=0;k<19;k++)a.tube(pt(k),pt(k+1),.002,welt,8,.002,false);
  for(const s of [-1,1]){
    a.tube([s*.038,.042,-.029],[s*.018,.064,-.029],.0067,dye,14);
    a.tube([s*.018,.064,-.029],[0,.067,-.029],.0067,dye,14);
    a.oval(s*.016,.071,-.03,.0067,.003,.005,gold,12,7);
  }
  a.tube([-.013,.072,-.03],[.013,.072,-.03],.002,gold,9);
}

function shoe(a:Atelier,id:number){
  const dress=id<3, walk=id>=6;
  const model=dress?pump:walk?runner:loafer;
  const dye=paint(dyes[id],walk?Finish.textile:Finish.calf,dress?.214:walk?.658:.409,.047);
  pattern(a,model.base,dress?sole:walk?cream:heel);
  pattern(a,model.upper,dye);
  pattern(a,model.lining,walk?cloud:satin);
  pattern(a,model.pad,walk?cream:satin);
  piping(a,model.collar,walk?cloud:dye,.0016,!dress);
  piping(a,model.seam,walk?sole:welt,.0015,!dress);
  if(dress)stiletto(a,dye,id);
  else if(walk)trainer(a,dye);
  else penny(a,dye);
  a.shade(b0,0,-.008,0,.147,.327,dress?.128:.29);
}

export function pairs(c:Joinery,b:Bay,y:number,z:number,w:number,seed:number,level:number) {
  const count=Math.max(1,Math.floor(w/.413)),step=w/count;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*step;
    const variant=(seed+i+level)%3;
    const id=variant+(level===1?6:level===0?3:level===2&&i%2?3:0);
    const s=Math.min(1,step/.355);
    const angle=((i+seed)%3===0?-.851:i%2?.536:-1.076);
    c.put('L1 salon shoe '+id,kit=>shoe(kit,id),b,x,y,z,s,s,s,angle);
    if((i+level)%3===1){
      c.a.block(b,x+.081,y+.011,z-.158,.071,.022,.018,gold);
      c.a.block(b,x+.081,y+.013,z-.168,.067,.017,.002,cream);
      c.a.block(b,x+.081,y+.014,z-.1695,.029,.002,.001,welt);
    }
  }
}

const blanched=veneer(0xd9c4ae), chestnut=veneer(0x743832);
const oyster=paint(0xe2d3be,Finish.stone,.481), walnut=veneer(0x76543b);
const sheen=paint(0xadd0c9,Finish.salonSilk,.48,.063,.074);
const lamp=light(0xffe7c5,1.793),bead=steel(0x9e7448,.32);
const red=paint(0xa11d2e,Finish.glazedRed,.242,.122),scarlet=paint(0xaf2632,Finish.carpet,.711);

function arch(a:Atelier,b:Bay,y:number,d:number,r:number){
  const back=d*.5-.092,front=-d*.5+.016;
  const spring=y+2.986-r;
  const p=(t:number,z:number,radius=r)=>locate(b,radius*Math.cos(t),spring+radius*Math.sin(t),z);
  a.block(b,0,y+1.568,back+.024,b.width,2.973,.026,blanched);
  a.block(b,0,(y+.45+spring)*.5,back,r*2,spring-y-.45,.017,sheen);
  for(const s of [-1,1]){
    a.block(b,s*(r+.026),(spring+y+.452)*.5,0,.052,spring-y-.452,d-.042,blanched);
    a.block(b,s*(r+.009),(spring+y+.452)*.5,front,.006,spring-y-.452,.011,gold);
    a.block(b,s*(r-.008),(spring+y+.452)*.5,back-.015,.014,spring-y-.452,.014,lamp);
  }
  const roof=y+3.068;
  const top=(t:number)=>locate(b,r*Math.cos(t),roof,front);
  const centre=locate(b,0,spring,back-.0085);
  for(let k=0;k<42;k++){
    const l=k*Math.PI/42,h=(k+1)*Math.PI/42;
    a.quad(p(l,front),p(h,front),top(h),top(l),blanched);
    a.quad(p(l,front),p(l,back-.009),p(h,back-.009),p(h,front),oyster);
    a.quad(p(h,back-.0085),p(l,back-.0085),centre,centre,sheen);
    a.tube(p(l,front-.003,r+.009),p(h,front-.003,r+.009),.0047,gold,7,.0047,false);
    a.tube(p(l,back-.015,r-.008),p(h,back-.015,r-.008),.0072,lamp,7,.0072,false);
  }
  // The removable shelf rests on pins instead of crossing through the arch.
  for(const side of [-1,1])a.block(b,side*(r+.043),(spring+roof)*.5,front,.086,roof-spring,.025,blanched);
}

export function salonWall(c:Joinery,b:Bay,d:number,seed:number){
  const {a,y}=c,w=b.width,front=-d*.5+.014;
  const radius=Math.min(.821,w/2-.052);
  arch(a,b,y,d,radius);
  for(const sign of [-1,1]){
    const u=sign*w*.25;
    a.block(b,u,y+.236,front,w/2-.007,.372,.031,blanched);
    a.block(b,u,y+.232,front-.018,w/2-.074,.301,.014,walnut);
    for(let k=0;k<9;k++){
      a.block(b,u,y+.111+k*.029,front-.03,w/2-.099,.011,.016,bead);
      a.block(b,u,y+.119+k*.029,front-.025,w/2-.111,.005,.008,chestnut);
    }
    a.block(b,u,y+.334,front-.046,.106,.009,.032,gold);
    a.block(b,u,y+.32,front-.061,.106,.026,.007,gold);
  }
  for(let n=0;n<5;n++){
    const h=y+.46+n*.456;
    const span=n===4?radius*1.794:radius*2-.012;
    const depth=n===4?d*.621:d*.781;
    a.block(b,0,h-.018,0,span,.036,depth,blanched);
    a.block(b,0,h-.014,-depth/2-.004,span,.018,.009,oyster);
    a.block(b,0,h-.029,-depth/2-.003,span,.006,.007,bead);
    a.block(b,0,h-.039,-depth*.392,span-.031,.007,.023,lamp);
    for(const s of [-1,1]){
      const x=s*(span/2-.024);
      a.block(b,x,h-.046,0,.031,.018,depth*.703,bead);
      a.tube(locate(b,x,h-.046,-depth*.359),locate(b,x,h-.046,-depth*.389),.006,gold,10);
    }
    pairs(c,b,h,.004,span-.074,seed,n);
  }
}

/** The approved two street displays keep the original window and artwork.
 * Each table is fitted to exactly the same plinth and stopping distance. */
export function salonTable(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d}=i,w=b.width;
  for(const row of [-1,1])for(const sign of [-1,1]){
    const x=sign*(w/2-.067),z=row*(d/2-.063);
    a.block(b,x,y+.411,z,.061,.81,.061,chestnut);
    a.block(b,x,y+.062,z,.066,.1,.066,bead);
    a.block(b,x,y+.683,z,.066,.011,.066,gold);
    a.block(b,x,y+1.073,z,.014,.557,.014,gold);
  }
  for(const [k,h] of [.196,.806,1.339].entries()){
    a.block(b,0,y+h-.022,0,w-.045,.035,d-.049,k===2?bead:chestnut);
    a.block(b,0,y+h-.004,0,w-.094,.008,d-.091,k===2?oyster:blanched);
    a.block(b,0,y+h-.028,-d/2+.021,w-.049,.006,.003,gold);
    pairs(c,b,y+h,-.028,w-.176,i.number,k);
  }
}

export function salonThreshold(a:Atelier,b:Bay,y:number,depth:number,w:number,head:number,h:number){
  // Low pile inside the lease with a narrow timber and brass perimeter strip.
  a.rug(b,0,y+.015,depth/2,w-.11,depth-.17,walnut);
  a.rug(b,0,y+.017,depth/2,w-.39,depth-.49,scarlet);
  for(const sign of [-1,1]){
    a.block(b,sign*(w/2-.191),y+.017,depth/2,.013,.003,depth-.478,gold);
    a.block(b,0,y+.017,depth/2+sign*(depth/2-.237),w-.377,.003,.012,gold);
    const side=sign*(w/2-.134);
    // Glazed red ceramic pilasters stay over the outer window jambs.
    const rows=24,pitch=head/rows;
    for(let j=0;j<rows;j++){
      a.block(b,side,y+(j+.5)*pitch,-.131,.219,pitch-.005,.019,red);
      a.block(b,side,y+(j+.5)*pitch,-.143,.163,.004,.007,j%2?chestnut:bead);
    }
    a.block(b,side+sign*.119,y+head*.5,-.132,.012,head,.023,gold);
    a.block(b,side-sign*.119,y+head*.5,-.132,.008,head,.023,bead);
  }
  // A continuous glazed mosaic under the original projecting nameplate.
  a.block(b,0,y+(head+h)*.5,-.041,w-.017,h-head-.041,.01,red);
  for(const top of [head+.042,h-.028])a.block(b,0,y+top,-.052,w-.006,.012,.012,bead);
}

/** Warm fitted soffit below the existing black track and the shared
 * mechanical plenum. Concealed lamps wash the curved back panels. */
export function salonCeiling(a:Atelier,b:Bay,y:number,w:number,d:number) {
  const plaster=paint(0xf2eae1,Finish.enamel,.68,.018,.076);
  const h=y+3.32;
  a.block(b,0,h+.052,d/2,w-.156,.104,d-.178,plaster);
  a.block(b,0,h-.016,d/2,w-1.79,.042,d-1.79,plaster);
  for(const side of [-1,1]){
    const v=d/2+side*(d/2-.858);
    a.block(b,side*(w/2-.103),y+1.663,d*.5,.052,3.3,d-.21,blanched);
    a.block(b,side*(w/2-.835),h-.025,d*.5,.063,.038,d-1.601,blanched);
    a.block(b,side*(w/2-.871),h-.01,d*.5,.023,.022,d-1.691,lamp);
    a.block(b,0,h-.027,v,w-1.74,.027,.042,lamp);
    for(let j=0;j<5;j++){
      const u=side*(w*.5-1.19),t=1.18+(d-2.36)*j/4;
      const at=locate(b,u,h-.038,t);
      turn(a,at,[[.024,-.009],[.027,-.015],[.046,-.015],[.055,-.009],[.058,.006]],bead,20);
      turn(a,at,[[0,-.008],[.024,-.008],[.028,-.017]],lamp,20);
    }
  }
  a.block(b,0,y+1.663,d-.109,w-.17,3.3,.047,blanched);
}

export function salonMill(c:Joinery,b:Bay,d:number,count:number) {
  const {a,y}=c;
  const w=b.width,front=-d*.5+.019;
  a.block(b,0,y+3.175,0,w,.29,d-.019,blanched);
  a.block(b,0,y+3.08,front-.011,w,.009,.016,gold);
  a.block(b,0,y+3.286,front-.011,w,.012,.018,bead);
  for(let i=0;i<=count;i++){
    const u=w*(i/count-.5);
    a.block(b,u,y+1.54,0,.055,3.05,d-.03,blanched);
    a.block(b,u,y+1.55,front-.021,.082,3.049,.018,blanched);
    a.block(b,u,y+1.55,front-.033,.007,3.04,.009,bead);
  }
}

export function salonDesk(c:Joinery,i:Item){
  const {a,y}=c,{b,depth:d}=i,w=b.width;
  for(const s of [-1,1]){
    a.block(b,s*(w/2-.023),y+.49,0,.027,.8,d-.037,blanched);
    a.block(b,s*(w/2-.018),y+.49,-d*.38,.024,.782,.013,bead);
    const z=s*(d/2-.006);
    a.block(b,0,y+.517,z,w-.05,.695,.012,chestnut);
    for(let k=0;k<27;k++){
      const u=(w-.082)*(k/26-.5);
      a.block(b,u,y+.521,z+.007*s,.042,.69,.011,blanched);
    }
    a.block(b,0,y+.921,s*(d/2+.001),w-.01,.011,.008,gold);
  }
  // Leather writing mat, two receipt books and a spun pen cup.
  const x=-w*.307,h=y+1.009;
  a.block(b,x,h+.002,0,.465,.004,.527,paint(0x76483c,Finish.calf,.48));
  for(const side of [-1,1])a.block(b,x+side*.214,h+.004,0,.002,.001,.502,gold);
  a.block(b,x,h+.019,.083,.217,.029,.279,chestnut);
  a.block(b,x+.004,h+.019,.079,.214,.02,.275,cream);
  a.block(b,x-.048,h+.034,.083,.006,.001,.277,gold);
  const at=locate(b,x-.081,h+.004,-.165);
  turn(a,at,[[0,0],[.027,0],[.032,.087],[.029,.087],[.026,.014]],bead,22);
  for(const s of [-1,1])a.tube([at[0],at[1]+.019,at[2]],[at[0]+s*.025,at[1]+.151,at[2]+s*.011],
    .0037,s===1?gold:welt,9);
}
