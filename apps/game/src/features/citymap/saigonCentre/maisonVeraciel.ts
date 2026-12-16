import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const veracielUnit='L1-44';
const pearl=paint(0xeee4d5,Finish.marble,.46);
const travertine=paint(0xcbb498,Finish.honedTile,.56);
const shell=paint(0xf0e5cb,Finish.enamel,.49);
const gold=steel(0xb6a17e,.46);
const mist=steel(0x889393,.39);
const cinnamon=paint(0x98564c,Finish.enamel,.5,.13);
const wine=paint(0x6c333e,Finish.enamel,.44,.14);
const silk=paint(0xd0b9a3,Finish.fabric,.70);
const maple=veneer(0xc4a47d);
const card=paint(0xece0c9,Finish.carton,.69);
const lightSand=light(0xffe5c4,.93);
const base=axis(0,0);
const colours=[0xc4a36e,0xb5c4bc,0xb36b73,0xc18d7d];
const trim=[0x997144,0x617377,0x714553,0x95695d];
const boxSkins=[wine,shell,cinnamon];

export function veracielScheme(s:Scheme):Scheme{
  return {...s,fascia:shell,trim:gold,lining:pearl,cabinetry:maple,top:pearl,backing:cinnamon,end:maple,
    floor:travertine,lamp:lightSand,glazing:glass(0xc2c5bd,.24),fabric:silk,ceiling:pearl,logo:0x60343b,
    swatch:[0xdac9ae,0xc19566,0x9c5660,0x7f4f3e,0xecdfc7],style:1};
}

function decanter(a:Atelier,tone:number,statement:boolean){
  const tint=glass(colours[tone]!,.24), liquid=paint(colours[tone]!,Finish.enamel,.63);
  const u=statement?1.23:1, h=(.135+tone*.009)*u, r=(.070+(tone%2)*.010)*u;
  const rZ=r*.71, shift=tone%2?.012*u:-.008*u;
  // A crisp unbalanced trapezoid is unique to this fictional collection.
  form(a,base,0,0,0,[[0,r*.873,rZ*.81],[.012*u,r,rZ],[h*.69,r*.83,rZ*.84,shift*.41],
    [h*.877,r*.63,rZ*.69,shift*.74],[h,r*.414,rZ*.53,shift]],tint,12,.41);
  form(a,base,0,.018*u,0,[[0,r*.69,rZ*.70],[h*.56,r*.632,rZ*.63,shift*.47]],liquid,12,.44);
  a.block(base,shift,h+.009*u,0,r*.68,.018*u,rZ*.83,gold);
  form(a,base,shift,h+.018*u,0,[[0,r*.42,rZ*.44],[.013*u,r*.49,rZ*.51],[.039*u,r*.399,rZ*.448,.006*u]],
    tone===1?mist:gold,12,.43);
  a.block(base,-.011*u,h*.41,-rZ*.91,r*.903,h*.426,.003*u,card);
  a.block(base,-.011*u,h*.465,-rZ*.95,r*.59,h*.066,.003*u,wine);
  a.block(base,-.011*u,h*.354,-rZ*.97,r*.42,.005*u,.003*u,gold);
}
function discovery(a:Atelier,tone:number){
  // A low windowed sample sleeve with five sculpted micro-flacons.
  const colour=boxSkins[tone%3]!;
  a.box(0,.017,0,.286,.034,.205,colour);
  a.box(0,.036,0,.272,.011,.191,card);
  for(let i=0;i<5;i++){
    const x=(i-2)*.046;
    a.box(x,.044,0,.035,.006,.148,silk);
    a.box(x,.059,-.012,.022,.024,.116,glass(colours[(tone+i)%4]!,.30));
    a.box(x,.060,.056,.026,.026,.020,gold);
  }
  a.box(0,.077,0,.279,.012,.196,glass(0xe0d9c7,.20));
  a.box(0,.083,-.069,.236,.004,.014,colour);
}
function votive(a:Atelier,tone:number){
  const jar=paint(trim[tone]!,Finish.enamel,.43,.12);
  a.round(0,.050,0,.069,.100,jar,20);
  a.round(0,.101,0,.064,.011,gold,20);
  a.round(0,.107,0,.059,.010,card,20);
  a.box(0,.12,0,.006,.016,.006,wine);
  a.face(base,0,.056,-.070,.056,.038,card);
  a.face(base,0,.057,-.071,.033,.007,cinnamon);
}

export function veracielCounter(c:Joinery,i:Item){
  const {a,y,st,mill}=c,{b,number:n,depth:d}=i,w=b.width;
  const top=y+.963, half=d*.5;
  // White-gold trim and contrasted oak within the original sales furniture.
  a.block(b,0,y+.068,0,w-.113,.136,d-.088,travertine);
  a.block(b,0,y+.505,0,w-.072,.734,d-.065,st.cabinetry);
  a.block(b,0,y+.893,0,w-.038,.042,d-.039,gold);
  a.block(b,0,top-.025,0,w,.050,d,st.top);
  for(const k of [-1,1]){
    const v=k*(half-.029);
    a.block(b,0,y+.543,v,w-.143,.555,.029,st.fascia);
    a.face(b,0,y+.294,v+k*.016,w-.201,.018,st.trim);
    // Staggered three-piece crystalline border, not a commercial monogram.
    for(const side of [-1,1]){
      const u=side*w*.329;
      a.face(b,u,y+.557,v+k*.017,w*.165,.167,k===1?cinnamon:travertine);
      a.face(b,u+side*.120,y+.622,v+k*.018,w*.111,.013,gold);
    }
    mill.print.suppliedSign(veracielUnit,a,b,0,y+.547,v+k*.019,.323,k>0);
  }

  const pitch=(w-.139)/4;
  for(let j=0;j<4;j++){
    const u=(j-1.5)*pitch, t=(j+n)%4, k=(n+j)%2===0?1:-1;
    const pad=pitch-.067, v=k*.220;
    a.block(b,u,top+.020,0,pad,.040,1.112,st.backing);
    a.block(b,u,top+.049,0,pad-.038,.018,1.081,silk);
    const rise=j%2===0?.098:.146;
    const su=u-pitch*.088;
    form(a,b,su,top+.058,v,[[0,pad*.312,.220],[rise*.31,pad*.335,.213],
      [rise,pad*.283,.199]],st.top,12,.51);
    a.face(b,su,top+.092,v-k*.219,pad*.423,.011,st.trim);
    c.put('MAISON VERACIEL decanter '+t,kit=>decanter(kit,t,true),b,su-.109,top+.058+rise,v,1,1,1,.182*k);
    c.put('MAISON VERACIEL cut-glass sample '+((t+2)%4),kit=>decanter(kit,(t+2)%4,false),b,su+.139,top+.058+rise,v,1,1,1,-.112*k);
    const lower=-k*.296;
    if(j%2===0) c.put('MAISON VERACIEL discovery sleeve '+t,kit=>discovery(kit,t),b,u,top+.058,lower,1,1,1,.10*k);
    else for(const side of [-1,1]) c.put('MAISON VERACIEL unlit votive '+((t+side+4)%4),kit=>votive(kit,(t+side+4)%4),
      b,u+side*.132,top+.058,lower,1,1,1,.12*k);
    a.beam(locate(b,u-.115,top+.062,-k*.446),locate(b,u+.041,top+.062,-k*.467),.014,.005,card);
    a.beam(locate(b,u-.161,top+.062,-k*.487),locate(b,u-.005,top+.062,-k*.509),.015,.005,card);
  }
}
