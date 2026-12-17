import { Atelier, axis, black, Finish, light, locate, paint, steel, veneer, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated } from './fit';
import { form, leaf } from './forms';
import type { Bay } from './geometry';
import type { Space } from './programme';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const asanomoriUnit='L5-07';
const fir=veneer(0xc49364), amberWood=veneer(0xaa754e);
const cream=paint(0xe6d3b1,Finish.stone,.69);
const plaster=paint(0xac855f,Finish.stone,.70);
const ochre=paint(0xd3af78,Finish.stone,.76);
const charcoal=paint(0x292425,Finish.enamel,.67);
const moss=paint(0x29382c,Finish.enamel,.59);
const ink=light(0xffead1,.37), opal=light(0xffd68f,1.57);
const azuki=paint(0x9c3d31,Finish.textile,.77);
const steelTone=steel(0xb1ab9b,.46);
const laid=axis(0,0);

export function asanomoriScheme(st:Scheme):Scheme {
  return {
    ...st,fascia:moss,logo:0xffecd2,style:0,trim:amberWood,lining:cream,end:ochre,
    floor:paint(0xc3b196,Finish.granite,.59),cabinetry:fir,top:paint(0xd9cbb8,Finish.granite,.43),
    backing:plaster,lamp:opal,ceiling:charcoal,fabric:azuki,
  };
}

// The original panel sizes remain: a portrait near the door, a rectangular
// podium inset, and a very narrow physical tent card beside the register.
export function asanomoriMenu(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,h:number,mill:Mill) {
  a.face(b,u,y,v,w,h,moss);
  const logoH=Math.min((w-.035)/3,h*.26),logoY=y+h*.354;
  mill.print.suppliedSign(asanomoriUnit,a,b,u,logoY,v-.002,logoH);
  const small=w<.3;
  const items=small?['LẨU','HAI VỊ']:['LẨU HAI VỊ','NẤM & RAU THEO MÙA','NƯỚC DÙNG CAY'];
  a.block(b,u,y+h*.177,v-.003,w*.72,h*.009,.004,ink);
  for(let j=0;j<items.length;j++) {
    mill.print.sign(a,b,u,y+h*(.035-j*.139),v-.006,w*.83,h*(j===0?.146:.111),
      items[j],j===0?0xffead0:0xd6c2a4,j===0?3:0,.38);
  }
  const rad=Math.min(.111,w*.18,h*.14), low=y-h*.348;
  // Small warm hotpot icon, never used in place of the generated identity.
  const arc=(x:number,t:number)=>locate(b,u+x,low+t,v-.004);
  a.quad(arc(-rad,rad*.17),arc(rad,rad*.17),arc(rad*.72,-rad*.47),arc(-rad*.72,-rad*.47),ochre);
  for (const k of [-1,1]) {
    a.beam(arc(k*rad*.96,0),arc(k*rad*1.27,rad*.17),rad*.105,.004,ochre);
    a.beam(arc(k*rad*.32,rad*.37),arc(k*rad*.25,rad*.61),rad*.086,.004,ink);
  }
}

// Alternate the real interior's wood-backed geometric language rather than
// use the other restaurants' repeated generic landscape panels. The support
// is shallow and entirely within the already built side-wall finish volume.
function patternedWalls(a:Atelier,s:Space,side:number,y:number) {
  const span=s.depth-4.15, step=span/3;
  const wall=rotated(s.front,side*(s.width/2-.156),span/2+1.31,span,(-side*Math.PI)/2);
  const panelY=y+2.138,h=1.506;
  a.block(wall,0,panelY,0,span,h+.089,.059,amberWood);
  for(let j=0;j<3;j++) {
    const u=(j-1)*step,mode=(j+(side>0?1:0))%3;
    const width=step-.064,rows=4,cols=Math.floor(width/.292), dx=(width-.083)/cols, dh=(h-.109)/rows;
    a.face(wall,u,panelY,-.031,width,h,mode===1?plaster:cream);
    const line=mode===1?ochre:amberWood;
    const at=(x:number,z:number):V3=>locate(wall,x,z,-.035);
    const rod=(x:number,z:number,tx:number,tz:number)=>a.beam(at(x,z),at(tx,tz),.012,.008,line);
    for(let row=0;row<rows;row++){
      for(let column=0;column<cols;column++){
        const x=u+(column+.5-cols/2)*dx, z=panelY+(row+.5-rows/2)*dh;
        const w=dx*(mode===0?.5:.38), v=dh*(mode===0?.5:.38);
        if(mode===2){
          rod(x-w,z-v,x+w,z+v);
          rod(x-w,z+v,x+w,z-v);
          rod(x-w,z,x+w,z);
        }else{
          rod(x-w,z,x,z-v); rod(x,z-v,x+w,z);
          rod(x+w,z,x,z+v); rod(x,z+v,x-w,z);
          if(mode===0)rod(x,z-v,x,z+v);
          else if((row+column)%2)rod(x-w,z,x+w,z);
        }
      }
    }
    for(const k of [-1,1]) a.block(wall,u+k*width*.5,panelY,-.03,.034,h+.026,.037,amberWood);
  }
  for(const k of [-1,1])a.block(wall,0,panelY+k*(h/2+.012),-.036,span-.018,.037,.07,amberWood);
  a.block(wall,0,panelY-h/2-.078,-.047,span-.067,.023,.09,opal);
}

export function asanomoriSoffit(a:Atelier,s:Space,y:number,h:number,st:Scheme) {
  const {front:b,width:w,depth:d}=s;
  a.block(b,0,h+.084,d*.5,w-.19,.168,d-.268,st.ceiling);
  for(const k of [-1,1]){
    patternedWalls(a,s,k,y);
    const u=k*(w/2-.309);
    a.block(b,u,h-.071,d*.5,.112,.126,d-.425,amberWood);
    a.block(b,u,h-.139,d*.5,.063,.014,d-.502,opal);
  }
  // Thin suspended timber rail paths above the original seats only. The
  // public centreline is left completely unsupported and unobstructed.
  for(const k of [-1,1]){
    const u=k*w*.263;
    a.block(b,u,h-.103,d*.5,.101,.087,d-.72,fir);
    for(let j=0;j<3;j++){
      const v=.93+(j+.5)*(d-2.08)/3;
      a.block(b,u,h-.057,v,1.988,.058,.082,fir);
      for(const l of [-1,1])a.round(...locate(b,u+l*.75,h-.151,v),.076,.042,opal,10);
    }
  }
}

export function asanomoriGlobe(a:Atelier,b:Bay,h:number,n:number) {
  const shift=n%2?.16:-.16, level=h-.73-.044*(n%3);
  a.block(b,shift,h-.213,0,.048,.427,.055,amberWood);
  a.block(b,shift-.105,h-.434,0,.697,.057,.067,fir);
  a.block(b,shift-.36,(h-.46+level)/2,0,.016,h-.46-level,.016,steelTone);
  a.round(...locate(b,shift-.36,level-.004,0),.045,.026,amberWood,10);
  a.oval(...locate(b,shift-.36,level-.145,0),.157,.159,.157,opal,14,8);
}

const bowls=[0xc7bfaa,0x807865,0x9f7447].map(c=>paint(c,Finish.ceramic,.43));
const lids=[0xb89464,0xcfa371,0xbb8a50].map(c=>veneer(c));
function personalPot(a:Atelier,n:number) {
  const bowl=bowls[n%3],cap=lids[n%3];
  const r=.124+.006*(n%3);
  a.round(0,.007,0,r+.025,.013,black,14);
  form(a,laid,0,0,0,[[.013,r*.73,r*.73],[.024,r*.91,r*.91],[.091,r,r],[.105,r,r]],bowl,14);
  a.round(0,.092,0,r+.002,.015,steelTone,14);
  form(a,laid,0,.103,0,[[0,r,r],[.012,r,r],[.029,r*.89,r*.89],[.034,r*.74,r*.74]],cap,14);
  a.round(0,.141,0,.025,.024,amberWood,10);
  for(const k of [-1,1])a.box(k*(r+.008),.068,0,.028,.018,.055,charcoal);
  for(let j=0;j<5;j++){
    const x=(j-2)*.027;
    a.oval(x,.059,-Math.sqrt(r*r-x*x)+.001,.004,.007,.004,cream,7,4);
  }
}

function potsAndTray(a:Atelier,n:number) {
  personalPot(a,n);
  // Small ceramic accompaniments occupy the centre gap, not the seat.
  a.round(.017,.009,.209,.093,.018,cream,12);
  for(let j=0;j<4;j++)
    leaf(a,laid,-.043+.03*j,.019,.198,.068,.015,.016,.023,j*.75,0x69844b);
}

export function asanomoriCover(c:Pick<Joinery,'put'>,b:Bay,u:number,h:number,v:number,n:number,comp=false) {
  c.put('ASANOMORI '+(comp?'pot and seasonal greens ':'personal pot ')+n,
    (a)=>comp?potsAndTray(a,n):personalPot(a,n),b,u,h,v,1,1,1,v>0?Math.PI:0);
}
