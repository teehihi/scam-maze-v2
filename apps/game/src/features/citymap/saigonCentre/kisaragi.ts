import { axis, Finish, glass, light, paint, steel, veneer, type Atelier } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const kisaragiUnit='B2-24';
export const kisaragiName='KISARAGI SWEETS';
const root=axis(0,0);
const ink=paint(0x302923,Finish.enamel,.56);
const walnut=veneer(0x77533e);
const parchment=paint(0xede1c9,Finish.carton,.81);
const amber=paint(0x9f7b50,Finish.carton,.80);
const burgundy=paint(0x66373d,Finish.carton,.73);
const moss=paint(0x515b46,Finish.carton,.73);
const rice=paint(0xe4dccb,Finish.stone,.71);
const bean=paint(0x653a36,Finish.stone,.65);
const edge=paint(0xbf8d5b,Finish.stone,.73);
const pastry=paint(0xc69653,Finish.stone,.66);
const toast=paint(0x996132,Finish.stone,.63);
const petal=paint(0x9e5b66,Finish.stone,.71);
const glint=paint(0xeff4d8,Finish.enamel,.37);
const mirror=steel(0xa39274,.65);
const lamp=light(0xffeccc,1.21);
const wax=paint(0xdcd5bd,Finish.honedTile,.60);

export function kisaragiScheme(s:Scheme):Scheme{
  return {...s,fascia:ink,trim:mirror,lining:wax,end:walnut,cabinetry:walnut,top:wax,
    backing:ink,floor:wax,lamp,style:3,logo:0xf7ecd5};
}

function dorayaki(a:Atelier,x:number,z:number,cut:boolean){
  const r=cut?.051:.057;
  a.block(root,x,.017,z,r*2.38,.020,r*2.12,parchment);
  form(a,root,x,.027,z,[[0,r*.78,r*.74],[.005,r,r*.95],[.011,r*.949,r*.933],[.014,r*.82,r*.82]],pastry,18,.91);
  a.round(x,.047,z,r*.83,.014,bean,17,r*.78);
  form(a,root,x,.054,z,[[0,r*.87,r*.86],[.005,r,r*.94],[.013,r*.89,r*.84],[.017,r*.69,r*.71]],toast,18,.93);
  if(cut){
    const v=z-r*.81;
    a.block(root,x,.048,v,r*1.02,.016,.01,bean);
    a.block(root,x,.058,v-.004,r*1.07,.005,.006,edge);
    a.block(root,x,.038,v-.004,r*1.09,.006,.007,edge);
  }
  for(let i=0;i<3;i++)a.round(x+(i-1)*.011,.071,z+.013*(i-1),.0035,.0019,edge,6);
}

function blossom(a:Atelier,x:number,z:number,pink:boolean){
  a.block(root,x,.015,z,.102,.015,.096,parchment);
  const tone=pink?petal:rice;
  form(a,root,x,.022,z,[[0,.025,.023],[.011,.038,.034],[.023,.038,.036],[.039,.023,.022]],tone,15);
  for(let j=0;j<5;j++){
    const p=j*2*Math.PI/5, u=x+.022*Math.cos(p), v=z+.022*Math.sin(p);
    a.oval(u,.055,v,.017,.012,.017,tone,10,5);
    a.round(x+.024*Math.cos(p),.065,z+.024*Math.sin(p),.002,.0025,pink?rice:petal,6);
  }
  a.round(x,.061,z,.008,.006,amber,9);
}
function fruitJelly(a:Atelier,x:number,z:number,rose:boolean){
  const jelly=rose?glass(0xce777d,.46):glass(0xc7c377,.53);
  a.block(root,x,.017,z,.091,.019,.088,parchment);
  form(a,root,x,.027,z,[[0,.032,.026],[.013,.039,.035],[.049,.038,.032],[.068,.025,.022]],jelly,14,.67);
  a.oval(x,.055,z,.014,.016,.015,rose?petal:pastry,9,5);
  a.block(root,x-.016,.087,z+.008,.019,.004,.013,glint);
}

function ribbonBox(a:Atelier,x:number,z:number,pack:number){
  const w=pack%2?.164:.188, d=.133, h=pack%2?.082:.058;
  const color=[burgundy,moss,amber,ink][pack%4];
  a.block(root,x,.012+h*.50,z,w,h,d,color);
  a.block(root,x,h+.012,z,w+.007,.017,d+.007,color);
  a.block(root,x+.021,h+.022,z,.023,.005,d+.010,parchment);
  a.block(root,x,h+.025,z+.011,w+.008,.006,.016,parchment);
  a.block(root,x-.021,.044,z-d*.5-.003,w*.39,.022,.003,parchment);
  for(let i=0;i<3;i++)a.block(root,x-.021+(.010*(i-1)),.044,z-d*.5-.005,.003,.009,.002,color);
  a.round(x+.022,h+.029,z+.009,.015,.007,amber,10);
}

// Each original tray is confined to its own glass shelf bay; warm
// bean-filled cakes, restrained seasonal wagashi and wrapped gift sets.
export function kisaragiTray(a:Atelier,pick:number){
  const tier=Math.floor(pick/2),edit=pick%2;
  a.block(root,0,.006,0,.625,.012,.398,ink);
  a.block(root,0,.013,0,.591,.004,.363,parchment);
  for(const s of [-1,1])a.block(root,s*.306,.021,0,.012,.018,.366,walnut);
  if(tier===2){
    for(let j=0;j<3;j++){
      const u=(j-1)*.194;
      ribbonBox(a,u,-.076,(j+edit)%4);
      ribbonBox(a,u,.086,(j+edit+2)%4);
    }
  }else for(let j=0;j<(tier===0?4:5);j++)for(const k of [-1,1]){
    const u=tier===0?(j-1.5)*.143:(j-2)*.103, v=k*.077+(.004*(j%2));
    if(tier===0)dorayaki(a,u,v,(j+edit)%3===0);
    else if((j+edit+k)%3===0)fruitJelly(a,u,v,k<0);
    else blossom(a,u,v,(j+edit)%2===0);
  }
}

export function kisaragiScreen(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+1.07,0,w,2.14,d,ink);
  for(const k of [-1,1]){
    const z=k*(d*.5-.008);
    a.block(b,0,y+1.096,z,w-.112,1.896,.012,walnut);
    a.block(b,0,y+1.628,z+k*.008,w-.30,.466,.016,ink);
    mill.print.suppliedSign(kisaragiUnit,a,b,0,y+1.628,z+k*.019,.348,k>0);
    mill.print.sign(a,b,0,y+1.264,z+k*.015,w-.38,.126,'DORAYAKI  ·  WAGASHI',0xffe9c9,3,.52,k>0);
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.239, skin=[burgundy,moss,amber][j];
      a.block(b,u,y+.876,z+k*.008,w*.164,.284,.017,skin);
      a.block(b,u+(j%2?.047:-.048),y+.878,z+k*.018,.021,.255,.004,parchment);
      for(const t of [-1,1])a.block(b,u,y+.876+t*.096,z+k*.018,w*.148,.007,.004,mirror);
    }
  }
}
