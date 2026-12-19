import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type Skin, type V3 } from '../atelier';
import type { Joinery } from '../casework';
import type { Item } from '../fit';
import { rotated } from '../fit';
import { form } from '../forms';
import type { Bay } from '../geometry';
import { decimillimetres as unpack, pattern } from './patterns';
import shellCut from './carryon.json';
import canvasCut from './backpack.json';

const b0=axis(0,0);
const aluminium=steel(0xc7c7c6,.295), nickel=steel(0x888b8c,.228);
const brass=steel(0xb39368,.309), graphite=steel(0x383635,.452);
const rubber=paint(0x191a1d,Finish.enamel,.739);
const welt=paint(0x232225,Finish.calf,.56);
const ash=veneer(0xb49370), smokedOak=veneer(0x6c4a35);
const stone=paint(0xe8ddc9,Finish.marble,.33), grey=paint(0x777274,Finish.stone,.38);
const red=paint(0xa43321,Finish.enamel,.34,.07);
const onyx=paint(0x26272b,Finish.enamel,.281,.074);
const cloth=[0x3b4549,0x383e37,0x302e2e,0x493b30].map(rgb=>paint(rgb,Finish.textile,.673));
const anodised=[0xadb3b8,0x4f5357,0xb7a18a,0x69777b].map(rgb=>paint(rgb,Finish.steel,.329,.759));
const polymer=[0x333940,0x44494b,0x746459,0x49574e].map(rgb=>paint(rgb,Finish.enamel,.336,.312));

function cord(a:Atelier,path:V3[],r:number,skin:Skin,closed=false){
  for(let k=1;k<path.length;k++)a.tube(path[k-1],path[k],r,skin,6,r,false);
  if(closed)a.tube(path[path.length-1],path[0],r,skin,6,r,false);
}

function caster(a:Atelier,b:Bay,x:number,z:number,edge:Skin){
  const p=(u:number,h:number,v:number)=>locate(b,x+u,h,z+v);
  a.tube(p(0,.055,0),p(0,.091,0),.013,edge,12,.022);
  a.tube(p(0,.061,0),p(0,.066,0),.021,rubber,16);
  a.tube(p(0,.03,.004),p(0,.06,0),.012,graphite,10,.014);
  for(const sign of [-1,1]){
    const at=(u:number)=>p(u*sign,.026,.004);
    a.tube(at(.006),at(.019),.026,rubber,24);
    a.tube(at(.019),at(.021),.019,edge,22,.017);
    a.tube(at(.021),at(.0225),.012,graphite,20,.011);
    a.tube(at(.0225),at(.0235),.005,aluminium,14);
  }
  a.shade(b,x,-.0083,z,.107,.137,.819);
}

function carryOn(a:Atelier,b:Bay,tone:number,alloy:boolean){
  const mat=alloy?anodised[tone]:polymer[tone];
  const edge=alloy?(tone===2?brass:aluminium):graphite;
  const ridge=alloy?anodised[(tone===1)?3:tone]:polymer[tone];
  const local=(x:number,y:number,z:number)=>locate(b,x,y,z);
  pattern(a,shellCut.body,mat,local(0,0,0),Math.atan2(-b.dz,b.dx));
  for(const s of [-1,1]){
    for(const end of [-1,1])caster(a,b,s*.136,end*.082,edge);
    const at=(v:number)=>shellCut.join.map(point=>{
      const [x,h]=unpack(point);
      return local(x,h,v);
    });
    cord(a,at(s*.004),.0047,rubber,true);
    cord(a,at(s*.011),.0042,edge,true);
    cord(a,at(s*.017),.0022,graphite,true);
    // Rounded end caps and an individual lip at the outer edge of each raised rib.
    const ribs=alloy?5:3;
    for(let j=-ribs;j<=ribs;j++){
      const x=j*.116/ribs;
      const length=.407-Math.abs(j)*.004;
      const v=s*.12;
      const r=alloy?.0057:.0103;
      const p=local(x,.345-length*.5,v),q=local(x,.345+length*.5,v);
      a.tube(p,q,r,ridge,9,r,false);
      for(const end of [p,q])a.oval(...end,r,r,r,ridge,9,5);
      a.tube(local(x+r*.71,.351-length*.5,v+s*r*.635),
        local(x+r*.71,.34+length*.5,v+s*r*.635),.00095,edge,6);
    }
    for(const sign of [-1,1]){
      const x=sign*.128;
      for(const yy of [.128,.557]){
        a.block(b,x,yy,s*.119,.055,.047,.008,edge);
        for(const dir of [-1,1])a.tube(local(x+dir*.016,yy,s*.123),
          local(x+dir*.016,yy,s*.126),.0032,graphite,9);
      }
    }
    const latch=(u:number,h:number,v:number)=>local(s*u,h,v);
    for(const y of [.192,.486]){
      a.block(b,s*.18,y,0,.009,.082,.077,graphite);
      a.block(b,s*.186,y,0,.008,.066,.065,edge);
      a.block(b,s*.192,y-.007,-.009,.006,.045,.031,onyx);
      for(const k of [-1,0,1])a.tube(latch(.191,y+.014*k,-.008),latch(.197,y+.014*k,-.008),.0055,nickel,9);
    }
    a.block(b,s*.178,.343,0,.016,.159,.033,edge);
    for(const end of [-1,1])a.block(b,s*.185,.343+end*.062,0,.027,.023,.031,graphite);
    a.tube(latch(.196,.281,0),latch(.196,.405,0),.011,welt,12);
    a.block(b,s*.061,.613,0,.032,.024,.032,edge);
    a.block(b,s*.061,.629,0,.015,.02,.019,graphite);
  }
  a.tube(local(-.068,.637,0),local(.068,.637,0),.011,welt,16);
  a.block(b,.066,.45,-.13,.086,.033,.008,alloy?graphite:welt);
  a.block(b,.066,.45,-.135,.049,.004,.002,edge);
  a.block(b,.099,.45,-.135,.003,.023,.002,red);
  a.shade(b,0,-.008,0,.56,.428,.518);
}

function zipper(a:Atelier,x:number,h:number,z:number,edge:Skin) {
  a.box(x,h,z,.023,.012,.007,edge);
  a.box(x+.003,h-.019,z-.004,.009,.034,.003,edge,.09);
  a.box(x+.003,h-.024,z-.006,.003,.012,.001,graphite,.09);
}

function rucksack(a:Atelier,n:number){
  const textile=cloth[n],edge=n===3?brass:nickel;
  pattern(a,canvasCut.body,textile);
  pattern(a,canvasCut.front,textile);
  for(const curve of canvasCut.sides)cord(a,curve.map(unpack),.0031,welt);
  const seam=canvasCut.piping.map(unpack);
  cord(a,seam,.0036,welt,true);
  for(let j=0;j<seam.length;j++){
    const [x,h,z]=seam[j];
    a.oval(x,h,z-.002,.001,.0015,.0013,edge,5,3);
  }
  for(const s of [-1,1]){
    const path=Array.from({length:25},(_,k):V3=>{
      const t=k/24;
      return [s*(.098-.049*t),.058+.362*t,.062+.084*Math.sin(Math.PI*(.083+.817*t))];
    });
    cord(a,path,.017,welt);
    cord(a,path.map(([x,y,z]):V3=>[x+s*.018,y,z]),.012,textile);
    a.box(.105*s,.153,.122,.049,.025,.013,graphite,s*.091);
    a.box(s*.054,.458,.017,.023,.022,.029,welt);
    a.oval(s*.147,.161,-.019,.027,.095,.055,textile,16,8);
    a.tube([s*.151,.236,-.068],[s*.151,.236,.024],.004,welt,9);
    a.tube([s*.154,.162,-.058],[s*.154,.162,.046],.008,graphite,8);
    a.box(s*.118,.303,-.107,.021,.039,.011,welt);
  }
  // Reinforced grab handle and the attachment tabs on both faces.
  const hoop=Array.from({length:23},(_,j):V3=>{
    const f=j*Math.PI/22;
    return [.057*Math.cos(f),.461+.047*Math.sin(f),.018];
  });
  cord(a,hoop,.0092,welt);
  a.tube([-.112,.245,-.149],[.112,.245,-.149],.0049,welt,10);
  a.tube([-.105,.243,-.153],[.105,.243,-.153],.0014,edge,7);
  zipper(a,.076,.245,-.155,edge);
  a.box(0,.175,-.154,.111,.056,.008,welt);
  a.box(0,.177,-.159,.084,.023,.004,graphite);
  a.box(0,.177,-.162,.051,.0035,.002,edge);
  a.box(-.043,.177,-.163,.004,.021,.002,red);
  form(a,b0,0,0,0,[[0,.137,.065],[.006,.146,.079],[.025,.154,.084]],welt,32,.64);
  a.shade(b0,0,-.0082,-.011,.426,.363,.68);
}

// Only substitute the moulds at the original product placements. Keep the approved
// fixture builders, their load order, brand marks, case keys and scale clearances.
export function travelMill(c:Joinery):Joinery {
  if(c.s.id!=='L1-18'&&c.s.id!=='L1-09')return c;
  const put:Joinery['put']=(key,original,...placement)=>{
    const pack=/^L1 Rivage travel (\d+)$/.exec(key);
    if(pack){
      const n=Number(pack[1]);
      return c.put(key,a=>{
        if(n%2)rucksack(a,Math.floor(n/2)%4);
        else carryOn(a,b0,Math.floor(n/2)%4,false);
      },...placement);
    }
    const alloy=/^RIMORA alloy (shelf|hero|short) (\d+)$/.exec(key);
    if(!alloy)return c.put(key,original,...placement);
    const display=alloy[1],v=Number(alloy[2])%4;
    c.put(key,a=>{
      if(display==='shelf'){
        const pair=v!==2;
        carryOn(a,axis(pair?-.234:0,0,-.06),v,true);
        if(pair)carryOn(a,axis(.234,0,.065),(v+1)%4,true);
      }else if(display==='hero')carryOn(a,axis(0,0,-.11),v,true);
      else carryOn(a,axis(0,0,.14),(v+1)%4,true);
    },...placement);
  };
  return {...c,put};
}

const warm=light(0xffedcf,1.269),frost=light(0xe7f1ff,1.213);

function brassPlate(a:Atelier,b:Bay,u:number,y:number,z:number,w:number,rim:Skin) {
  a.block(b,u,y,z,w,.025,.008,rim);
  for(const s of [-1,1])a.tube(locate(b,u+s*(w*.5-.017),y,z-.004),
    locate(b,u+s*(w*.5-.017),y,z-.006),.0031,graphite,7);
}

function shelfEdge(c:Joinery,b:Bay,height:number,front:number,width:number){
  const {a}=c,rim=c.s.id==='L1-18'?brass:nickel;
  a.block(b,0,height-.023,front+.026,width,.031,.021,rim);
  a.block(b,0,height-.019,front+.014,width,.009,.003,graphite);
  a.block(b,0,height-.036,front+.045,width-.021,.012,.029,c.s.id==='L1-18'?warm:frost);
  for(const side of [-1,1]){
    const u=side*(width/2-.037);
    a.block(b,u,height-.056,front+.147,.031,.034,.225,graphite);
    a.block(b,u,height-.04,front+.069,.038,.024,.085,rim);
  }
}

export function luggageDetails(c:Joinery,i:Item){
  const {a,s,y}=c,{b,depth:d}=i;
  const w=b.width, rivage=s.id==='L1-18',trim=rivage?brass:aluminium;
  if(!rivage&&s.id!=='L1-09')return;
  if(i.kind==='cabinet'){
    const h=y+1.255;
    for(const sign of [-1,1]){
      const side=rotated(b,0,0,w,sign>0?Math.PI:0);
      const front=-d/2;
      for(const z of [y+.24,y+.7475,h]){
        shelfEdge(c,side,z,front-.031,w-.028);
        if(z<h)for(const u of [-1,1])brassPlate(a,side,u*w*.256,z-.022,front-.003,.117,trim);
      }
      a.block(side,0,y+.143,front+.024,w-.058,.089,.038,rivage?smokedOak:graphite);
      a.block(side,0,y+.074,front+.005,w-.064,.007,.008,trim);
      a.block(side,0,y+.093,front+.009,w-.089,.008,.008,rivage?warm:frost);
      const edge=rotated(b,sign*(w/2-.02),0,d,sign*Math.PI*.5);
      a.block(edge,0,y+.693,0,d-.03,1.089,.029,rivage?ash:grey);
      for(const dir of [-1,1])a.block(edge,dir*(d/2-.043),y+.693,-.017,.012,1.107,.006,trim);
      for(const u of [-1,1]){
        a.block(side,u*(w*.5-.032),y+.723,front+.003,.044,1.004,.014,trim);
        a.block(side,u*(w*.5-.032),y+.723,front-.006,.015,.986,.006,graphite);
      }
    }
    // Bronze inset and a leather resting mat follow the full length of the old cap.
    a.block(b,0,h+.031,0,w-.02,.008,d-.019,trim);
    a.block(b,0,h+.038,0,w-.048,.008,d-.052,rivage?ash:grey);
    a.block(b,0,h+.043,0,w-.098,.005,d-.1,rivage?stone:graphite);
    const number=rivage?2:3,step=(w-.135)/number;
    for(let j=0;j<number;j++){
      const x=step*(j-(number-1)/2),n=(i.number+j)%4;
      const view=(j%2?Math.PI:0)+.236*(j%2?1:-1);
      a.block(b,x,h+.049,0,.482,.008,.396,welt);
      a.shade(b,x,h+.037,0,.626,.532,.433);
      if(rivage)c.put('RIVAGE cap '+n,kit=>n%2?rucksack(kit,n):carryOn(kit,b0,n,false),
        b,x,h+.053,0,.839,.839,.839,view);
      else{
        // Low alloy and leather swatches leave the sight line over this cabinet open.
        const sheet=rotated(b,x,0,.4,view);
        const tone=anodised[n];
        form(a,sheet,0,h+.053,0,[[0,.183,.123],[.01,.189,.131],[.032,.187,.13],[.046,.177,.118]],tone,28,.278);
        for(let k=0;k<10;k++){
          const pos=(v:number)=>locate(sheet,(k-4.5)*.034,h+.1,v);
          a.tube(pos(-.093),pos(.093),.0038,tone,8);
        }
        a.block(sheet,.079,h+.103,0,.048,.011,.239,n===0?brass:graphite);
        a.block(sheet,.079,h+.111,-.031,.063,.008,.039,aluminium);
        a.block(sheet,.079,h+.116,-.031,.043,.003,.024,graphite);
        a.block(sheet,0,h+.077,-.13,.061,.022,.006,aluminium);
        a.block(sheet,0,h+.077,-.134,.024,.015,.003,graphite);
      }
    }
  }

  if(i.kind==='plinth'&&rivage){
    a.block(b,0,y+.377,-d*.5+.016,w-.049,.511,.009,ash);
    for(const t of [.118,.609,.675])a.block(b,0,y+t,-d*.5+.003,w-.039,.011,.008,trim);
    for(const sign of [-1,1]){
      a.block(b,sign*w*.433,y+.367,-d*.5+.008,.008,.477,.008,trim);
      a.block(b,sign*w*.341,y+.367,-d*.5+.009,.157,.159,.006,smokedOak);
    }
  }
  if(i.kind==='wall'&&rivage){
    const h=Math.min(2.84,c.soffit-y-.34);
    const bays=Math.max(2,Math.round(w/1.07)),step=w/bays;
    const rear=d*.49-.073;
    for(let j=0;j<bays;j++){
      const u=(j-(bays-1)*.5)*step;
      a.block(b,u,y+h*.5,rear,step-.034,h-.074,.018,j%3===1?ash:stone);
      for(const sign of [-1,1]){
        const edge=u+sign*(step*.5-.03);
        a.block(b,edge,y+h*.5,rear-.014,.017,h-.164,.014,trim);
        a.block(b,edge,y+h*.5,rear-.026,.007,h-.23,.006,warm);
      }
      a.block(b,u,y+.137,-d*.5-.007,step-.011,.183,.017,ash);
      brassPlate(a,b,u,y+.175,-d*.5-.017,.172,brass);
      a.block(b,u,y+h-.033,0,step-.007,.081,d-.027,smokedOak);
      a.block(b,u,y+h-.084,-.122,step-.086,.011,.033,warm);
    }
    a.block(b,0,y+.027,-d*.5-.006,w-.012,.044,.007,graphite);
    for(let j=0;j<4;j++){
      const at=y+.27+j*(h-.49)/4;
      shelfEdge(c,b,at,-d*.435-.011,w-.034);
    }
    for(let j=0;j<=bays;j++){
      const u=(j-bays*.5)*step;
      a.block(b,u,y+h*.5,-d*.36-.026,.028,h-.014,.013,graphite);
      a.block(b,u,y+h*.5,-d*.36-.034,.006,h-.043,.006,trim);
    }
  }
}
