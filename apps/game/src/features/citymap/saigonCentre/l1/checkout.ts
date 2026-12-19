import { Finish, light, locate, paint, steel, type Atelier, type Skin, type V3 } from '../atelier';
import type { Joinery } from '../casework';
import type { Bay } from '../geometry';
import type { Item } from '../fit';
import { form } from '../forms';
import { turn } from './turned';

const rubber=paint(0x282729,Finish.enamel,.755);
const graphite=paint(0x39383d,Finish.enamel,.405,.164);
const paper=paint(0xfff7e8,Finish.enamel,.801);
const ink=paint(0x514e50,Finish.enamel,.753);
const blank=paint(0x151a1e,Finish.enamel,.213,.193);
const satin=steel(0x8c8a85,.373);
const clip=steel(0xb69c69,.251);
const screen=light(0x46666a,.249);
const white=light(0xc5e9d9,.518);

type Stroke=(x:number,y:number,w:number,h:number)=>void;

// Segment strokes keep the key legends sharp on both the angled reader
// and the cashier's display. The terminal is idle and shows an empty sale.
function numeral(n:number,x:number,y:number,size:number,stroke:Stroke){
  const mask=[63,6,91,79,102,109,125,7,127,111][n];
  for(const bit of [1,64,8])if(mask&bit)
    stroke(x,y+(bit===1?.5:bit===8?-.5:0)*size,.49*size,.104*size);
  for(const bit of [2,4,16,32])if(mask&bit)
    stroke(x+(bit<8?1:-1)*.251*size,y+(bit===2||bit===32?1:-1)*.251*size,.106*size,.419*size);
}

const glyphs:Record<string,number[]> = {
  A:[14,17,17,31,17,17,17],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],
  E:[31,16,16,30,16,16,31],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
  L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],S:[15,16,16,14,1,1,30],
  T:[31,4,4,4,4,4,4],V:[17,17,17,17,17,10,4],Y:[17,17,10,4,4,4,4],
};
function label(word:string,x:number,y:number,pitch:number,draw:Stroke){
  for(let k=0;k<word.length;k++){
    const lines=glyphs[word[k]];
    for(let j=0;j<7;j++){
      for(let i=0;i<5;i++){
        if(!(lines[j]&(16>>i)))continue;
        const first=i;
        while(i<4&&(lines[j]&(8>>i)))i++;
        draw(x+(6*k+(first+i)/2+1-3*word.length)*pitch,y+(3-j)*pitch,(i-first+1)*pitch,pitch);
      }
    }
  }
}

function customerPad(a:Atelier,b:Bay,u:number,h:number,z:number) {
  form(a,b,u,h,z,[[0,.044,.081],[.004,.048,.087],[.028,.051,.089],[.041,.05,.086],
    [.046,.047,.081]],graphite,28,.327);
  form(a,b,u,h+.024,z,[[0,.0513,.0893],[.0025,.0513,.0893]],blank,24,.325,false);
  a.block(b,u,h+.046,z+.036,.083,.003,.075,rubber);
  a.rug(b,u,h+.048,z+.036,.075,.06,screen);
  for(const side of [-1,1]){
    a.block(b,u+side*.046,h+.05,z-.038,.004,.009,.071,graphite);
    a.rug(b,u+side*.011,h+.0486,z+.022,.017,.002,white);
  }
  // Three concentric contactless marks inlaid in the reader.
  for(let j=0;j<3;j++){
    const r=.006+j*.003;
    const p=(k:number)=>locate(b,u+.003-r*Math.cos(k*.223),h+.0486,z+.048+r*Math.sin(k*.223));
    for(let k=-4;k<4;k++)a.tube(p(k),p(k+1),.00058,white,6);
  }
  const keys=[0x519876,0xefbb4a,0xac554b];
  for(let j=0;j<4;j++)for(let c=0;c<3;c++){
    const x=u+(c-1)*.025,v=z-.009-j*.018;
    const key=paint(j===3?keys[c]:0x69696c,Finish.enamel,.598);
    a.block(b,x,h+.048,v,.021,.004,.013,key);
    a.block(b,x,h+.0502,v,.018,.001,.011,key);
    // The customer looks along +v, opposite the cashier. Both the
    // columns and the individual strokes therefore read right to left in u.
    const mark:Stroke=(px,py,w,d)=>a.rug(b,2*x-px,h+.05096,py,w,d,paper);
    if(j!==3||c===1)numeral(j===3?0:j*3+3-c,x,v,.0074,mark);
    else{
      const at=(dx:number,dy:number)=>locate(b,x-dx*.001,h+.05095,v+dy*.001);
      const line=(x0:number,y0:number,x1:number,y1:number)=>
        a.tube(at(x0,y0),at(x1,y1),.00057,paper,6);
      if(c===0){line(-4,0,-1,-3);line(-1,-3,4,3);}
      else{line(-3,-3,3,3);line(-3,3,3,-3);}
    }
  }
  a.block(b,u,h+.026,z-.089,.071,.009,.003,rubber);
  a.face(b,u,h+.026,z-.091,.058,.003,blank);
  a.shade(b,u,h-.0083,z,.132,.213,.31);
}

function monitor(a:Atelier,b:Bay,x:number,h:number){
  // Extruded aluminium lip, vent apertures, VESA plate and four screws.
  for(const side of [-1,1]){
    a.block(b,x+.191*side,h+.267,0,.008,.246,.042,graphite);
    a.block(b,x,h+.267+.12*side,0,.387,.009,.043,graphite);
    a.block(b,x,h+.267+.115*side,.023,.37,.003,.004,rubber);
    a.block(b,x+.181*side,h+.267,.022,.004,.231,.005,rubber);
    for(const k of [-1,1]){
      const p=(v:number)=>locate(b,x+.15*side,h+.267+.086*k,v);
      a.tube(p(-.02),p(-.021),.0047,satin,12);
      a.tube(p(-.021),p(-.0218),.0019,blank,6);
    }
  }
  a.block(b,x,h+.252,-.024,.113,.102,.011,rubber);
  a.block(b,x,h+.253,-.031,.095,.089,.009,graphite);
  for(let j=0;j<22;j++){
    a.block(b,x-.078+j*.0076,h+.36,-.0206,.0031,.028,.0014,blank);
  }
  const near=light(0x202d37,.136),key=light(0xd9e2e0,.282);
  const aqua=light(0x69b9a7,.315),fog=light(0x8ba4ac,.247);
  const fill=(u:number,y:number,w:number,d:number,ink:Skin,v=.02463)=>
    a.face(b,x+u,h+.267+y,v,w,d,ink,undefined,true);
  const mark:Stroke=(px,py,w,d)=>fill(px,py,w,d,near,.02538);
  fill(0,0,.353,.221,near,.024);
  fill(0,.093,.347,.024,screen);
  for(let i=0;i<3;i++)fill(-.154,.093+i*.0043-.0043,.012,.0013,white,.0252);
  for(let i=0;i<4;i++)fill(.155+i*.003,.088+i*.0015,.0017,.003+i*.003,white,.0252);
  fill(-.062,.028,.21,.098,key);
  fill(-.062,.063,.21,.02,fog,.0251);
  const negative:Stroke=(px,py,w,d)=>fill(px,py,w,d,near,.02568);
  const positive:Stroke=(px,py,w,d)=>fill(px,py,w,d,white,.02525);
  label('POS',-.128,.093,.00139,positive);
  label('ITEM',-.134,.063,.00125,negative);
  label('QTY',-.055,.063,.00125,negative);
  label('TOTAL',.009,.063,.00125,negative);
  for(let i=0;i<4;i++)fill(-.062,.049-i*.019,.208,.0008,fog,.02515);
  for(let i=0;i<19;i++)fill(-.139+i*.0038,-.045,.0012+(i%3)*.0005,.017,white);
  // Balance, decimal point, numeric keypad and confirm field.
  for(const dx of [-.018,.008,.029])numeral(0,dx,-.047,.022,
    (px,py,w,d)=>fill(px,py,w,d,white));
  fill(-.006,-.057,.003,.003,white);
  for(let j=0;j<4;j++)for(let i=0;i<3;i++){
    const u=.07+.039*i,v=.06-.033*j;
    fill(u,v,.036,.03,j===3&&i===2?aqua:key);
    if(j<3||i===1)numeral(j===3?0:7-j*3+i,u,v,.013,mark);
    else{
      mark(u,v,.011,.0015);
      if(i===2)mark(u,v,.0015,.011);
    }
  }
  fill(.109,-.082,.114,.032,aqua);
  fill(-.117,-.082,.098,.032,screen);
  fill(-.012,-.082,.104,.032,screen);
  label('VOID',-.117,-.082,.00158,positive);
  label('CASH',-.012,-.082,.00158,positive);
  label('PAY',.109,-.082,.00169,negative);
  a.block(b,x+.14,h+.146,-.021,.009,.002,.003,light(0x8dd4af,.652));
  a.shade(b,x,h-.0082,0,.294,.198,.346);
  // A cable returns to a flush grommet in the worktop.
  const cable:V3[]=[locate(b,x,h+.234,-.035),locate(b,x,h+.167,-.038),
    locate(b,x+.025,h+.052,-.046),locate(b,x+.122,h+.017,.041),locate(b,x+.168,h+.004,.083)];
  for(let i=1;i<cable.length;i++)a.tube(cable[i-1],cable[i],.0033,rubber,10);
  const at=locate(b,x+.168,h,.083);
  turn(a,at,[[.012,0],[.027,0],[.027,.003],[.024,.004],[.009,.004]],satin,20);
  a.round(at[0],h+.002,at[2],.011,.003,blank,16);
}

function receipt(a:Atelier,b:Bay,x:number,h:number){
  a.block(b,x,h+.159,-.085,.182,.006,.077,graphite);
  a.block(b,x,h+.187,-.085,.141,.003,.044,blank);
  const curve=(u:number,t:number,offset=0):V3=>locate(b,x+u,h+.188+.074*t-.061*t*t+offset,-.088-.106*t);
  const leaf=(u:number,w:number,near:number,far:number,skin:Skin,d=0)=>
    a.quad(curve(u-w/2,near,d),curve(u+w/2,near,d),curve(u+w/2,far,d),curve(u-w/2,far,d),skin);
  for(let i=0;i<12;i++)leaf(0,.079,i/12,(i+1)/12,paper);
  for(let j=0;j<6;j++){
    const t=.22+j*.084;
    leaf(-.009,.032+.005*(j%3),t,t+.011,ink,.00061);
    leaf(.023,.012,t,t+.011,ink,.00061);
  }
  for(let j=0;j<21;j++)leaf(-.024+j*.0024,.0007+(j%3)*.00028,.783,.884,ink,.00071);
  a.block(b,x,h+.076,-.151,.16,.002,.003,blank);
  a.block(b,x+.079,h+.114,-.151,.01,.005,.004,white);
  a.shade(b,x,h-.008,-.038,.277,.27,.314);
}

function ledger(c:Joinery,b:Bay,x:number,h:number,shade:number) {
  const {a,s}=c;
  const fabric=s.use==='fashion'||s.use==='shoes';
  const cover=paint(shade,fabric?Finish.fabric:Finish.calf,fabric?.69:.479);
  form(a,b,x,h,.129,[[0,.142,.1],[.004,.144,.102],[.008,.142,.1]],cover,24,.147);
  a.block(b,x-.028,h+.016,.126,.18,.017,.158,paper);
  a.block(b,x-.028,h+.025,.126,.183,.003,.16,cover);
  a.block(b,x+.038,h+.027,.126,.007,.002,.161,ink);
  for(let j=0;j<7;j++)a.block(b,x-.07+j*.013,h+.027,.128,.006,.001,.009,clip);
  const p=(z:number)=>locate(b,x+.094,h+.016,z);
  a.tube(p(.059),p(.075),.0009,clip,14,.0056);
  a.tube(p(.075),p(.193),.0056,blank,18);
  a.tube(p(.192),p(.199),.0058,clip,14,.0045);
  a.tube(p(.162),p(.166),.006,clip,16);
  a.tube(locate(b,x+.094,h+.024,.155),locate(b,x+.094,h+.021,.196),.0017,clip,10);
  a.shade(b,x,h-.008,.129,.322,.233,.283);
}

/** Retain the assigned counter, terminal position, tenant lettering, campaign
 * plate and shoe-salon writing set. Details fit the 790 mm top. */
export function tillDetails(c:Joinery,item:Item) {
  const {a,y,s,st}=c,{b,depth:d}=item,w=b.width,h=y+1.009;
  const x=w*.13;
  monitor(a,b,x,h);
  receipt(a,b,x-.36,h);
  customerPad(a,b,x+.172,h,-.247);
  if(s.id!=='L1-02'&&s.id!=='L1-19')ledger(c,b,-w*.322,h,st.swatch[s.variant%st.swatch.length]??0x50362f);
  if(s.id==='L1-02')return;
  const width=w-.103,back=d*.5-.011;
  a.block(b,0,y+.942,-d/2+.0015,w-.012,.003,.004,satin);
  a.block(b,0,y+.907,-d/2+.004,w-.012,.005,.009,st.trim);
  a.block(b,0,y+.179,back,width,.004,.003,ink);
  a.block(b,0,y+.734,back,width,.005,.003,ink);
  for(let j=0;j<4;j++){
    const u=width*(j/3-.5);
    a.block(b,u,y+.521,back,.003,.738,.004,ink);
    if(j===3)break;
    const centre=u+width/6;
    a.block(b,centre,y+.825,back+.001,.156,.023,.004,blank);
    a.block(b,centre,y+.834,back+.005,.164,.009,.008,st.trim);
    a.block(b,centre,y+.734,back+.002,width/3-.007,.0018,.0018,satin);
  }
}
