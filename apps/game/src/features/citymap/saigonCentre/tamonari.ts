import { type Atelier, type V3, Finish, light, locate, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Item } from './fit';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const tamonariUnit='L5-21';
const dark=paint(0x2c382f,Finish.enamel,.47);
const green=paint(0x606c55,Finish.enamel,.54);
const pale=paint(0xeee4cd,Finish.honedTile,.63);
const chick=paint(0xf2dbaf,Finish.ceramic,.49);
const china=paint(0xe6ddc5,Finish.ceramic,.34);
const rim=paint(0x385c4c,Finish.ceramic,.33);
const broth=paint(0xbc8040,Finish.ceramic,.29,.01,.26);
const noodle=paint(0xffe8ba,Finish.ceramic,.44);
const tempura=[0xc08e43,0xdfac61,0xe7bd77].map(n=>paint(n,Finish.stone,.59));
const foliage=paint(0x69824d,Finish.fabric,.66);
const seaweed=paint(0x354938,Finish.stone,.74);
const pink=paint(0xbd755c,Finish.ceramic,.55);
const steelPan=steel(0x747d75,.45);
const bronze=steel(0xb29670,.45);
const lamp=light(0xffe8bb,1.47);
export const tamonariWood=veneer(0xc69e71);
export const tamonariCloth=paint(0x6b7861,Finish.textile,.73);

export function tamonariScheme(s:Scheme):Scheme {
  return {...s,fascia:dark,logo:0xf5ead4,trim:bronze,lining:pale,end:green,
    floor:paint(0x9b8e7b,Finish.honedTile,.64),cabinetry:tamonariWood,backing:pale,top:pale,
    ceiling:green,lamp,fabric:tamonariCloth,swatch:[0x2c382f,0x606c55,0xe6ddc5,0xc69e71,0xb29670]};
}

export function tamonariBowl(a:Atelier,edition:number) {
  // Thick Sanuki noodles are individually raised strands in shallow golden
  // dashi instead of the short thin garnish in the neighbouring ramen.
  const n=20;
  const cone=[[.0,.059],[.012,.062],[.032,.087],[.074,.112],[.093,.124],[.099,.122]] as const;
  const lining=[[.099,.122],[.098,.113],[.078,.107]] as const;
  function pt(i:number,y:number,r:number):V3 {
    const t=i*2*Math.PI/n;
    return [r*Math.cos(t),y,r*Math.sin(t)];
  }
  for (let i=0;i<n;i++){
    for(let j=1;j<cone.length;j++){
      const [y,r]=cone[j-1],[z,q]=cone[j];
      a.quad(pt(i,y,r),pt(i,z,q),pt(i+1,z,q),pt(i+1,y,r),j===5?rim:china);
    }
    for(let j=1;j<lining.length;j++){
      const [y,r]=lining[j-1],[z,q]=lining[j];
      a.quad(pt(i,y,r),pt(i,z,q),pt(i+1,z,q),pt(i+1,y,r),china);
    }
  }
  a.round(0,.077,0,.108,.009,broth,23,.107);
  for(let j=0;j<9;j++){
    const L=.014+.008*j;
    const at=(k:number):V3=>{
      const t=k*.347+j*.619,r=L+.007*Math.sin(k*.83+j);
      return [r*Math.cos(t),.092+.008*Math.sin(k*.41+j)+.002*(j%3),r*Math.sin(t)];
    };
    for(let k=0;k<13;k++) a.tube(at(k),at(k+1),.0059+(j%2)*.0004,noodle,7,.0055,false);
  }
  for(let j=0;j<7;j++){
    const t=j*1.619, r=.043+.005*(j%3);
    a.tube([-.028+r*Math.cos(t),.103,.019+r*Math.sin(t)],
      [-.024+r*Math.cos(t),.108,.025+r*Math.sin(t)],.0053,j%3?foliage:seaweed,7);
    if(j<4) a.oval(.031+j*.014,.109,-.051+(j%2)*.01,.011,.004,.006,pink,8,4,j*.51);
  }
  if(edition===1){
    a.oval(-.036,.116,-.018,.034,.018,.031,chick,12,6);
    a.oval(-.033,.132,-.017,.021,.012,.019,tempura[1],11,5);
  } else if(edition===2) {
    for(let j=0;j<3;j++)
      a.oval(-.029-j*.012,.11+j*.003,.022+j*.009,.021,.007,.039,tempura[j],11,5,.46);
  } else {
    // A small side tempura portion shares the serving tray without overhang.
    a.round(.148,.020,.040,.048,.031,china,13,.055);
    for(let j=0;j<2;j++) {
      a.oval(.143+j*.019,.054,.037-.017*j,.021,.024,.039,tempura[j],12,6,.2);
      for(let k=0;k<8;k++) {
        const a0=k*2.4;
        a.oval(.144+j*.019+.012*Math.cos(a0),.061+.016*(k%2),.028-.017*j+.022*Math.sin(a0),.008,.005,.006,tempura[k%3],7,4,a0);
      }
      a.oval(.146+j*.018,.049,.074-.021*j,.008,.008,.012,pink,7,5);
    }
  }
  for(const k of [-1,1])
    a.tube([-.139+.011*k,.012,-.104],[-.134+.011*k,.018,.097],.0032,tamonariWood,6,.0022);
  a.box(-.135,.009,.058,.043,.018,.026,rim);
}

export function tamonariMeal(c:Pick<Joinery,'put'>,b:Bay,u:number,y:number,v:number,yaw:number,edition:number){
  c.put('TAMONARI UDON bowl '+edition,a=>tamonariBowl(a,edition),b,u,y,v,1,1,1,yaw);
}

export function tamonariBlancher(a:Atelier){
  a.box(0,.053,0,.842,.106,.648,steelPan);
  a.box(0,.117,-.018,.809,.022,.604,dark);
  a.box(0,.126,-.02,.744,.007,.553,broth);
  for(let j=0;j<3;j++){
    const x=(j-1)*.248,z=j%2?.089:-.073;
    a.round(x,.135,z,.082,.025,steelPan,14);
    a.round(x,.152,z,.074,.013,chick,14);
    for(const k of [-1,1]) a.tube([x+k*.053,.162,z+.064],[x+k*.053,.221,z+.254],.008,bronze,7);
    a.tube([x-.054,.221,z+.254],[x+.054,.221,z+.254],.008,tamonariWood,7);
  }
  for(let n=0;n<6;n++) a.round((n-2.5)*.121,.071,-.318,.016,.028,dark,10);
}

export function tamonariPrep(a:Atelier){
  a.box(-.092,.02,-.013,.786,.04,.482,tamonariWood);
  a.box(-.184,.056,-.031,.461,.032,.31,china);
  for(let j=0;j<5;j++){
    const x=-.345+j*.079;
    a.oval(x,.092,-.038+(j%2)*.073,.039,.018,.063,tempura[j%3],11,6,(j-2)*.104);
    for(let k=0;k<7;k++) {
      const t=k*2.392;
      a.oval(x+.03*Math.cos(t),.113,-.038+(j%2)*.073+.049*Math.sin(t),.011,.007,.012,tempura[k%3],7,4,t);
    }
  }
  a.round(.251,.077,-.003,.082,.154,china,13,.074);
  a.round(.251,.156,-.003,.078,.017,foliage,13);
  for(const k of [-1,0,1]) a.tube([.251+k*.027,.133,.009],[.26+k*.024,.237,.032],.004,tamonariWood,6);
}

export function tamonariCard(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,h:number,mill:Mill){
  a.face(b,u,y,v,w,h,dark);
  a.face(b,u,y,v-.002,w*.92,h*.908,pale);
  mill.print.suppliedSign(tamonariUnit,a,b,u,y+h*.222,v-.005,Math.min(w*.284,h*.335));
  if(h>.6){
    a.face(b,u,y+h*.079,v-.007,w*.805,.011,bronze);
    mill.print.sign(a,b,u,y-h*.082,v-.009,w*.843,h*.094,'SANUKI UDON',0x394b3b,3,.57);
    mill.print.sign(a,b,u,y-h*.282,v-.009,w*.83,h*.075,'DASHI  ·  TEMPURA',0x42533f,3,.57);
  }
}

export function tamonariBackbar(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number:n}=i,w=b.width;
  const v=d/2-.123;
  a.block(b,0,y+2.565,v,Math.min(w-.16,2.74),.418,.037,dark);
  mill.print.suppliedSign(tamonariUnit,a,b,-.217,y+2.617,v-.024,.275);
  mill.print.sign(a,b,.63,y+2.484,v-.024,1.061,.094,n%2?'TEMPURA':'UDON PASS',0xf4e3bf,3,.57);
  a.block(b,0,y+2.391,v-.023,Math.min(w-.225,2.67),.011,.011,bronze);
}

export function tamonariPendant(a:Atelier,b:Bay,h:number){
  const drop=.948;
  a.block(b,0,h-drop*.5,0,.013,drop,.013,steelPan);
  const y=h-drop;
  form(a,b,0,y,0,[[0,.226,.159],[.029,.241,.168],[.144,.225,.153],[.239,.098,.077]],rim,18,.43);
  const [x,,z]=locate(b,0,y,0);
  a.oval(x,y+.012,z,.202,.021,.13,lamp,16,6);
  a.block(b,0,y+.062,0,.375,.009,.295,bronze);
}
