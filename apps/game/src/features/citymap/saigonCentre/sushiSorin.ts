import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier, type Skin } from './atelier';
import type { Joinery } from './casework';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const sorinUnit='L5-06';
const black=paint(0x241e1a,Finish.enamel,.48);
const soot=paint(0x322b27,Finish.enamel,.49);
const amber=veneer(0xb68458);
const pale=veneer(0xc6a277);
const rice=paint(0xf3ede0,Finish.ceramic,.72);
const ochre=paint(0x964b34,Finish.ceramic,.46,.038);
const coral=paint(0xbe674c,Finish.enamel,.51);
const deepTeal=paint(0x345557,Finish.ceramic,.41,.05);
const ink=paint(0x302a23,Finish.ceramic,.42,.06);
const ivory=paint(0xf2e4c9,Finish.stone,.63);
const cloth=paint(0xad6049,Finish.textile,.79);
const brass=steel(0xa9895c,.46);
const lit=light(0xffdeb0,1.35);
const glaze=glass(0xc5d4cb,.097);
const pink=paint(0xe28a65,Finish.enamel,.58);
const red=paint(0xa74949,Finish.enamel,.62);
const ivoryFish=paint(0xe9c9b7,Finish.enamel,.64);
const nori=paint(0x304639,Finish.fabric,.75);
const ginger=paint(0xe7a0a0,Finish.enamel,.62);
const salmonVein=paint(0xf8c5a0,Finish.enamel,.61);
const wasabi=paint(0x83a451,Finish.enamel,.70);
const root=axis(0,0);

export function sorinScheme(s:Scheme):Scheme{
  return {...s,fascia:black,trim:amber,lining:ivory,backing:soot,end:pale,floor:pale,cabinetry:amber,
    top:ivory,logo:0xfef2da,glazing:glaze,ceiling:ivory,lamp:lit,fabric:cloth,swatch:[0xad6049,0xf2e4c9,0x345557,0x964b34]};
}

export const sorinTableCloth:Skin=cloth;

/** The visible menu insert stays within the original left window portrait. */
export function sorinWindowMenu(a:Atelier,b:Bay,x:number,y:number,v:number,mill:Mill){
  a.face(b,x,y,v,.765,1.542,ivory);
  a.face(b,x,y+.27,v-.002,.676,.016,coral);
  a.face(b,x,y-.564,v-.002,.638,.026,coral);
  mill.print.suppliedSign(sorinUnit,a,b,x,y+.534,v-.004,.233);
  const card=paint(0xd8cdb5,Finish.enamel,.71);
  const menu=['NIGIRI','MAKI','SASHIMI'];
  for(let j=0;j<menu.length;j++){
    const h=y+.119-.235*j;
    a.face(b,x,h,v-.0015,.621,.144,card);
    a.face(b,x-.254,h,v-.003,.026,.112,j===1?soot:coral);
    mill.print.sign(a,b,x+.027,h,v-.004,.46,.077,menu[j],0x363027,3,.23);
  }
}

/** Painted and glazed service pieces at fixed stations, not a conveyor or animated prop. */
export function sorinPlate(a:Atelier,style:number){
  const glaze=[ochre,deepTeal,ink][style];
  const radius=style===2?.159:.143;
  form(a,root,0,0,0,[[0,radius-.04,radius-.04],[.012,radius-.027,radius-.027],
    [.023,radius,radius],[.031,radius-.006,radius-.006],[.029,radius-.027,radius-.027],[.022,radius-.04,radius-.04]],glaze,18,1,false);
  a.round(0,.015,0,radius-.038,.028,glaze,18);
  if(style===0){
    for(const k of [-1,0,1]){
      const x=k*.075;
      form(a,root,x,.028,-.021,[[0,.030,.046],[.009,.033,.046],[.033,.028,.044],[.038,.024,.04]],rice,11,.51);
      a.oval(x,.063,-.021,.032,.014,.048,pink,10,5);
      for(let j=-1;j<=1;j++)a.tube([x-.02,.072,-.022+j*.019],[x+.021,.071,-.034+j*.019],.002, salmonVein,5);
    }
  }else if(style===1){
    for(let j=0;j<5;j++){
      const theta=j*Math.PI*.4, x=Math.cos(theta)*.065,z=Math.sin(theta)*.065-.012;
      a.round(x,.051,z,.027,.048,nori,12,.025);
      a.round(x,.076,z,.021,.008,rice,12);
      a.round(x,.082,z,.008,.008,j%2?wasabi:red,8);
      a.round(x+.006,.084,z-.007,.006,.006,pink,8);
    }
  }else{
    for(const j of [-1,0,1]){
      const x=j*.055;
      const f=axis(x,.018,Math.PI*.13+j*.2);
      form(a,f,0,.032,0,[[0,.036,.039],[.025,.041,.039,-.009],[.042,.035,.036,-.012]],j===0?ivoryFish:red,10,.53);
      a.tube(locate(f,-.026,.061,-.017),locate(f,.013,.066,.011),.002, salmonVein,5);
    }
  }
  for(const j of [-1,0,1])a.oval(.074+j*.017,.035,.077,.02,.007,.011,ginger,9,5);
  a.oval(-.074,.037,.084,.015,.012,.012,wasabi,8,5);
}

export function sorinMeal(c:Pick<Joinery,'put'|'s'>,b:Bay,u:number,y:number,v:number,yaw:number,order:number){
  const style=(order+c.s.variant)%3;
  c.put(`SUSHI SORIN plated ${style===0?'salmon nigiri':style===1?'nori maki':'sashimi'}`,a=>sorinPlate(a,style),b,u,y,v,.96,1,.96,yaw);
}

/** Low panel on the existing order board; the upper GỌI MÓN sign stays wayfinding. */
export function sorinTill(a:Atelier,b:Bay,u:number,y:number,v:number,mill:Mill){
  a.face(b,u,y,v,1.307,.325,ivory);
  mill.print.suppliedSign(sorinUnit,a,b,u,y,v-.002,.303);
}

/** The prep-line's own short, flush display behind the counter. */
export function sorinBackplate(a:Atelier,b:Bay,w:number,y:number,d:number,mill:Mill){
  const u=-w*.227, v=d*.5-.119;
  a.block(b,u,y+2.347,v,w*.385,.521,.028,black);
  const h=Math.min(.407,(w*.385-.074)/3);
  a.face(b,u,y+2.347,v-.016,h*3+.048,h+.027,ivory);
  mill.print.suppliedSign(sorinUnit,a,b,u,y+2.347,v-.018,h);
  a.block(b,u,y+2.058,v-.021,w*.37,.017,.035,coral);
  a.block(b,u,y+2.628,v-.012,w*.385,.021,.041,brass);
}
