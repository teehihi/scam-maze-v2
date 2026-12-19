import { Finish, locate, paint, steel, type Atelier, type V3 } from '../atelier';
import type { Bay } from '../geometry';

const returnMetal=steel(0x65615a,.363);
const cut=steel(0x4b4743,.431);
// Large, brushed door leaves need a broader reflection than the polished pulls.
const satin=paint(0xada699,Finish.satinPanel,.372,.86);
const bright=steel(0xd6d1c6,.196);
const dark=paint(0x161719,Finish.enamel,.616);
const rubber=paint(0x343433,Finish.enamel,.822);
const stone=paint(0xd9cfc1,Finish.stone,.472);

/** The original double leaves are fixed into the service core. Their
 * pressing and lock cylinders sit behind the former 179 mm pull envelope. */
export function serviceLeaf(a:Atelier,b:Bay,y:number,pivot:number,sign:number) {
  const u=pivot+sign*.51;
  const point=(x:number,h:number,z:number)=>locate(b,u+x*sign,y+h,z);
  const grip=(h:number,z:number)=>point(-.41,h,z);
  // Rolled edges and the recessed astragal, folded over the 22 mm leaf.
  a.block(b,u,y+1.246,-.103,.992,2.461,.003,returnMetal);
  a.block(b,u,y+1.247,-.105,.981,2.452,.002,satin);
  for(const side of [-1,1]) {
    a.block(b,u+.491*side,y+1.25,-.106,.002,2.438,.002,bright);
    a.block(b,u+.496*side,y+1.25,-.105,.005,2.45,.003,cut);
  }
  a.block(b,u+sign*.501,y+1.244,-.095,.005,2.474,.027,rubber);
  a.block(b,u,y+.135,-.107,.973,.19,.003,returnMetal);
  a.block(b,u,y+.23,-.109,.971,.0021,.002,bright);
  // Vent is an inset grille of overlapping, angled steel folds.
  a.block(b,u,y+.491,-.109,.683,.382,.006,cut);
  a.face(b,u,y+.491,-.113,.663,.365,dark);
  for(let j=0;j<15;j++){
    const h=.313+.024*j;
    const at=(x:number,t:number,z:number):V3=>locate(b,u+x,y+h+t,z);
    a.quad(at(.328,.001,-.131),at(-.328,.001,-.131),at(-.328,.016,-.114),at(.328,.016,-.114),satin);
    a.block(b,u,y+h,-.1305,.656,.003,.0019,returnMetal);
  }
  for(const side of [-1,1]){
    a.block(b,u+side*.336,y+.491,-.122,.015,.377,.023,satin);
    a.block(b,u,y+.491+side*.188,-.12,.687,.013,.027,satin);
  }
  for(const h of [.366,1.24,2.097]){
    const x=u+sign*.502;
    a.block(b,x,y+h,-.102,.047,.117,.012,cut);
    for(let j=-1;j<=1;j++){
      const at=(offset:number)=>point(.501,h+offset,-.116);
      a.tube(at(j*.039-.018),at(j*.039+.018),.0104,j?returnMetal:bright,18);
    }
  }
  // Continuous 30 mm tube with a proper air gap behind the grip.
  for(const h of [.85,1.33]){
    a.tube(grip(h,-.105),grip(h,-.111),.034,cut,28,.033);
    a.tube(grip(h,-.111),grip(h,-.115),.031,bright,26,.029);
    a.tube(grip(h,-.115),grip(h,-.163),.0127,satin,22,.0136);
    for(const s of [-1,1]){
      const bolt=(z:number)=>point(-.41+s*.022,h,z);
      a.tube(bolt(-.115),bolt(-.116),.0031,cut,10);
    }
  }
  a.tube(grip(.812,-.163),grip(1.368,-.163),.0153,bright,28);
  for(const height of [.811,1.369])a.oval(...grip(height,-.163),.0152,.0029,.0152,satin,22,6);
  // Flush edge keep on the inactive leaf, bored-out euro cylinder opposite.
  const lock=(h:number,z:number)=>point(-.33,h,z);
  if(sign>0){
    a.tube(lock(1.071,-.105),lock(1.071,-.11),.029,cut,28,.028);
    a.tube(lock(1.071,-.11),lock(1.071,-.115),.026,satin,26,.024);
    a.tube(lock(1.075,-.115),lock(1.075,-.117),.01,bright,22);
    a.block(b,u-sign*.33,y+1.07,-.118,.0024,.014,.0018,dark);
  }
}

export function servicePanel(a:Atelier,b:Bay,y:number,h:number) {
  const w=b.width;
  a.block(b,0,y+.176,-.028,w,.012,.056,returnMetal);
  a.block(b,0,y+.182,-.018,w,.004,.037,stone);
  a.block(b,0,y+2.614,-.01,w,.008,.018,cut);
  a.block(b,0,y+2.626,-.007,w,.011,.014,stone);
  a.block(b,0,y+h-.228,-.016,w,.024,.031,cut);
  a.block(b,0,y+h-.143,-.038,w,.006,.074,bright);
  a.shade(b,0,y+.001,-.048,w+.041,.182,.491);
  if(w<5.4)return;
  const p=-w*.5+1.72;
  a.block(b,p,y+1.242,-.097,.014,2.474,.016,rubber);
  a.block(b,p,y+2.486,-.092,2.047,.016,.017,cut);
  a.block(b,p,y+2.507,-.087,2.168,.02,.022,satin);
  a.block(b,p,y+.014,-.092,2.049,.024,.081,returnMetal);
  for(const sign of [-1,1]){
    a.block(b,p+sign*1.035,y+1.25,-.094,.05,2.5,.026,satin);
    a.block(b,p+sign*1.061,y+1.25,-.109,.005,2.5,.004,bright);
  }
  a.shade(b,p,y+.002,-.109,2.218,.134,.579);
}
