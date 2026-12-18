import { axis, Finish, light, locate, paint, steel, type Atelier, type Skin } from '../atelier';
import type { Bay } from '../geometry';
import { GROUND } from '../plan';

const bronze=steel(0xa18764,.255), champagne=steel(0xcab597,.24);
const stainless=steel(0xb9b7b2,.28), nickel=steel(0x736b61,.32);
const gasket=paint(0x504a41,Finish.enamel,.74);
const diffuser=light(0xfff0d8,1.82);
const apse=paint(0xe9dcc7,Finish.honedLimestone,.284);
const sand=paint(0xe1cfb3,Finish.honedLimestone,.366);
const plaster=paint(0xeae9e5,Finish.enamel,.674);

/** Dressed stone mounted on the existing substructure, with a 2 mm
 * chamfer on each edge. The approved shoe still sets the footprint. */
function stone(a:Atelier,b:Bay,low:number,top:number,width:number,m:Skin){
  const height=top-low,h=(low+top)/2,r=width/2;
  a.face(b,0,h,-.4025,width-.004,height-.004,m);
  for(const s of [-1,1]){
    const edge=(x:number,y:number,z:number)=>locate(b,x*s,h+y*s,z);
    a.quad(edge(-r,height/2,-.399),edge(r,height/2,-.399),
      edge(r-.002,height/2-.002,-.4025),edge(.002-r,height/2-.002,-.4025),m);
    a.quad(edge(r,-height/2,-.399),edge(r-.002,-height/2+.002,-.4025),
      edge(r-.002,height/2-.002,-.4025),edge(r,height/2,-.399),m);
  }
}

/** The Lê Lợi columns face the main aisle with opal strips. Around the
 * glass vitrines the same profile carries a quiet satin bronze reveal. */
export function supportFinish(a:Atelier,x:number,z:number) {
  const {y,soffit}=GROUND;
  const lit=x < -28 && Math.abs(z-4.6)<.1;
  const datum=y+.19,top=soffit-.279,h=top-datum,mid=(top+datum)*.5;
  for(let i=0;i<4;i++){
    const b=axis(x,z,i*Math.PI/2);
    const lens=lit && i%2===1;
    const width=lens?.603:.706;
    const metal=lit?champagne:stainless;
    a.block(b,0,y+.093,-.406,.809,.154,.004,nickel);
    a.block(b,0,y+.019,-.409,.816,.013,.006,gasket);
    a.block(b,0,y+.163,-.41,.815,.019,.008,metal);
    a.block(b,0,y+.184,-.401,.794,.015,.009,gasket);
    a.block(b,0,mid,-.396,.725,h,.002,gasket);
    // Preserve the vertical datum all the way round the pillar.
    for(let k=0;k<4;k++){
      const lo=datum+k*h/4+.0021,hi=lo+h/4-.0042;
      stone(a,b,lo,hi,width,lit?apse:sand);
    }
    for(const s of [-1,1]){
      a.block(b,s*.377,mid,-.401,.05,h,.006,bronze);
      a.block(b,s*.397,mid,-.403,.012,h,.004,metal);
      a.block(b,s*(width/2+.004),mid,-.401,.007,h,.009,nickel);
      if(lens){
        a.block(b,s*.333,mid,-.399,.045,h,.006,champagne);
        a.block(b,s*.332,mid,-.402,.027,h-.035,.006,diffuser);
        a.block(b,s*.349,mid,-.403,.003,h,.004,gasket);
      }
    }
    // Shadow gap, light shelf and stepped soffit joint.
    a.block(b,0,top-.008,-.405,.816,.012,.012,metal);
    a.block(b,0,top+.008,-.406,.824,.015,.014,nickel);
    a.block(b,0,soffit-.205,-.431,.874,.025,.028,metal);
    a.block(b,0,soffit-.163,-.427,.876,.062,.029,plaster);
    a.block(b,0,soffit-.12,-.432,.874,.007,.014,gasket);
    a.block(b,0,soffit-.107,-.444,.904,.011,.036,champagne);
    a.block(b,0,soffit-.074,-.466,.994,.045,.076,plaster);
    a.block(b,0,soffit-.042,-.543,1.222,.024,.145,plaster);
    a.block(b,0,soffit-.028,-.629,1.319,.014,.071,diffuser);
  }
}
