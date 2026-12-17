import { Finish, light, paint, steel, veneer } from './atelier';
import type { Joinery } from './casework';
import type { Item } from './fit';
import { makeShoe } from './footwear';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';

export const xyzUnit = 'B1-35', xyzName = 'XYZ GRANDSTEP';
const xyzInk=paint(0x1c2226,Finish.enamel,.55);
const metal=steel(0x646c69,.39);
const green=paint(0x9cb340,Finish.enamel,.46);
const sand=paint(0xe4ddd0,Finish.enamel,.60);
const warm=light(0xfff0d4,1.21);
const cream=0xfff7e3;
const kits=[
  [0xeee7d7,0x314547,0xd7cfb7],[0x2a363f,0xadb464,0xe5e2ce],
  [0xc47955,0x434557,0xe9dcc7],[0x7b8594,0xb7783f,0xf0ecd8],
] as const;

export function xyzScheme(s:Scheme):Scheme{
  return {...s,fascia:xyzInk,logo:cream,style:3,trim:metal,lining:sand,end:xyzInk,
    floor:paint(0xaca79c,Finish.tile,.59),cabinetry:veneer(0xac9675),top:sand,backing:xyzInk,lamp:warm};
}

function shoe(c:Joinery,b:Bay,u:number,y:number,v:number,n:number,turn:number){
  const [upper,tape,sole]=kits[n%4];
  c.put('B1 XYZ sneaker '+(n%4),a=>makeShoe(a,n%3,{upper,tape,sole,ankle:.021}),b,u,y,v,1,1,1,turn);
}

/** Illuminated modular sneaker wall inset in the existing solid side fixtures. */
export function xyzShoeWall(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth,number}=i,w=b.width,h=Math.min(c.soffit-y-.52,2.82);
  const section=Math.max(1,Math.round(w/1.62)),dx=w/section;
  a.block(b,0,y+h/2,depth*.39,w,h,.065,xyzInk);
  a.block(b,0,y+.102,0,w,.205,depth-.042,metal);
  for(let j=0;j<section;j++){
    const u=(j-(section-1)*.5)*dx;
    a.block(b,u,y+h*.49,.145,dx-.045,h-.24,.048,sand);
    a.block(b,u,y+h-.29,-depth*.32,dx-.084,.255,.047,green);
    mill.print.sign(a,b,u,y+h-.283,-depth*.32-.029,dx-.12,.120,
      ['ĐƯỜNG PHỐ','CHẠY BỘ','GIÀY HẰNG NGÀY'][(j+number)%3],0x20252a,3,.09);
    a.block(b,u,y+h-.45,-depth*.30,dx-.147,.031,.033,warm);
    for(let k=0;k<5;k++){
      const ht=y+.359+k*(h-.90)/4;
      a.block(b,u,ht-.019,0,dx-.084,.038,depth*.87,metal);
      const n=Math.max(2,Math.round(dx/.48));
      for(let l=0;l<n;l++)shoe(c,b,u+(l-(n-1)*.5)*dx/n,ht,0,(j+k+l+number)%4,-.29);
    }
  }
}

export function xyzFeature(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth,number}=i,w=b.width;
  a.block(b,0,y+.398,0,w-.04,.79,depth-.04,xyzInk);
  a.block(b,0,y+.796,0,w,.067,depth,sand);
  a.block(b,0,y+.662,-depth*.505,w*.80,.087,.021,green);
  mill.print.xyzGrandstep(a,b,0,y+.429,-depth*.525,Math.min(.222,w*.246));
  const n=Math.max(1,Math.min(4,Math.floor(w/.44)));
  for(let j=0;j<n;j++)shoe(c,b,(j-(n-1)*.5)*Math.min(.43,w/n),y+.831,0,number+j,.41);
}
