import { type Atelier, Finish, locate, paint, steel } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import type { Bay } from './geometry';
import type { Mill } from './studio';

export const anNhaMarketUnit='B2-01',anNhaCafeUnit='B2-02';
export const anNhaMarketName='AN NHÀ MARKET',anNhaCafeName='AN NHÀ CAFÉ';
const ink=paint(0x1d2521,Finish.enamel,.61);
const green=paint(0x2b583d,Finish.enamel,.58);
const trim=steel(0xa79e78,.49);
const paper=paint(0xe5dbbc,Finish.enamel,.66);
const cream=0xffecd3;

export function anNhaHeader(a:Atelier,b:Bay,y:number,cap:number,mill:Mill,cafe:boolean){
  const width=cafe?2.73:3.21,h=Math.min(.77,cap*.88);
  a.block(b,0,y,-.046,width,h,.091,ink);
  a.block(b,0,y-h*.5+.016,-.097,width-.078,.017,.021,trim);
  mill.print.anNha(a,b,-width*.312,y+.012,-.104,h*.91);
  mill.print.sign(a,b,width*.089,y+.019,-.101,width*.505,h*.52,cafe?'CAFÉ':'MARKET',cream,3,.72);
}

export function anNhaCounter(c:Joinery,b:Bay,y:number,v:number){
  c.a.block(b,0,y,v-.037,.50,.412,.051,ink);
  c.mill.print.anNha(c.a,b,0,y,v-.068,.355);
}

export function anNhaMenu(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth}=i;
  const v=-depth*.47, u=0, ht=y+2.76;
  a.block(b,u,ht,v,3.46,.843,.092,ink);
  mill.print.anNha(a,b,u-1.348,ht,v-.054,.61);
  for(const [j,entries] of [
    ['CÀ PHÊ & TRÀ','Cà phê sữa','Trà cam','Cà phê đen'],
    ['BÁNH & MÓN NHẸ','Bánh bơ','Bánh mì phô mai','Salad rau theo mùa'],
  ].entries()){
    const x=u+.32+(j-.5)*1.333;
    a.face(b,x,ht,v-.049,1.277,.737,paper);
    a.face(b,x,ht+.216,v-.054,1.274,.267,green);
    mill.print.sign(a,b,x,ht+.217,v-.057,1.21,.130,entries[0],cream,3,.64);
    for(const [k,item] of entries.slice(1).entries())
      mill.print.sign(a,b,x,ht+.031-k*.131,v-.055,1.18,.103,item,0x30291c,0,.12);
  }
}
export function anNhaCup(c:Joinery,b:Bay,u:number,y:number,v:number){
  const {a,mill}=c,[x,,z]=locate(b,u,y,v);
  a.round(x,y+.066,z,.045,.132,paper,16,.033);
  a.round(x,y+.067,z,.042,.056,green,16,.036);
  a.round(x,y+.135,z,.047,.013,ink,16);
  mill.print.anNha(a,b,u,y+.070,v-.043,.048);
}
export function anNhaShelf(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth,number}=i;
  if(number%4!==0)return;
  const name=['TRÁI CÂY','BÁNH MỚI','PHÔ MAI','THỰC PHẨM'][Math.floor(number/4)%4];
  const v=-depth*.5+.036,h=y+1.54, width=Math.min(b.width-.14,1.42);
  a.block(b,0,h,v,width,.209,.025,green);
  mill.print.sign(a,b,0,h,v-.015,width-.09,.105,name,cream,3,.44);
}

const crate=paint(0x9d7249,Finish.wood,.68);
const fruit=[0xb14432,0xc8702e,0x718b42];
export function anNhaSectionStock(c:Joinery,b:Bay,h:number,width:number,depth:number,section:number,row:number){
  const count=Math.max(1,Math.floor(width/.49)), step=width/count;
  const tone=(section+row)%3;
  for(let j=0;j<count;j++){
    const variant=(tone+j)%3;
    c.put('AN NHÀ shelf '+section+' '+variant,a=>{
      a.box(0,.018,0,.414,.036,.303,crate);
      if(section===0){
        for(const k of [-1,1]){
          a.box(k*.204,.034,0,.015,.067,.304,crate);
          a.box(0,.034,k*.144,.409,.067,.014,crate);
        }
        for(let i=0;i<7;i++){
          const x=(i%4-1.5)*.092,z=(i<4?-.062:.063);
          a.oval(x,.080,z,.042,.049,.041,fruit[(variant+Math.floor(i/3))%3],8,5);
          a.box(x,.129,z,.008,.016,.006,green);
        }
      }else if(section===1){
        for(const k of [-1,1]){
          const x=k*.094;
          a.oval(x,.084,0,.083,.052,.126,[0xc48948,0x9a6637,0xbf9b64][variant],10,5);
          for(let i=0;i<3;i++)a.oval(x,.127,(i-1)*.053,.038,.008,.009,0xeac88b,7,3);
        }
      }else if(section===2){
        for(const k of [-1,1]){
          const x=k*.098;
          a.round(x,.073,0,.080,.073,[0xf2d495,0xd5b369,0xecd8b5][variant],10);
          a.box(x,.112,0,.091,.006,.114,paper);
          a.box(x,.117,-.013,.077,.005,.042,green);
        }
      }else{
        for(let i=0;i<4;i++){
          const x=(i-1.5)*.084;
          a.round(x,.092,0,.032,.106,[0x65493f,0x9c6548,0x4e631f][variant],8);
          a.round(x,.150,0,.036,.019,ink,8);
          a.box(x,.091,-.035,.044,.045,.009,paper);
        }
      }
    },b,(j-(count-1)*.5)*step,h,0,Math.min(1,step/.45),1,Math.min(1,depth/.33));
  }
}
