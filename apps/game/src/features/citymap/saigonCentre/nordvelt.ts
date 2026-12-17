import { Atelier, Finish, paint, steel, veneer } from './atelier';
import type { Bay } from './geometry';
import type { PrintRoom } from './printRoom';
import { makeShoe } from './footwear';

export const nordveltUnit = 'L2-20';
export const nordveltName = 'NORDVELT';
export const nordveltLinen = paint(0xe1d8c7, Finish.stone, .64);
export const nordveltSlate = paint(0x536574, Finish.enamel, .48);
export const nordveltSteel = steel(0xa0a4a3,.375);
export const nordveltWood = veneer(0xb28d67);
export const nordveltInk = 0x172b43;

const colors = [
  {upper:0xe5dfd0,tape:0xdbcfb7,sole:0xcab89c,ankle:.008},
  {upper:0x6d4938,tape:0x76544a,sole:0xcfc0ac,ankle:.018},
  {upper:0x95a7af,tape:0x7c8c97,sole:0xe4dbcb,ankle:.01},
  {upper:0x3c3031,tape:0x66524e,sole:0x695347,ankle:.005},
  {upper:0x85573c,tape:0xa17b56,sole:0x624c3b,ankle:.007},
  {upper:0x394857,tape:0x51616f,sole:0x615b55,ankle:.004},
] as const;

/** Original colour/material treatment of existing comfort sneakers and classic leather uppers. */
export function nordveltShoe(a: Atelier, model: number) {
  const kit=colors[model];
  makeShoe(a,model,kit);
  if(model<3){
    // Three subtle molded tread accents near the sole's front flex line, not an applied brand stripe.
    const flex=paint(0x978677,Finish.fabric,.72);
    for(const side of [-1,1])
      for(let i=0;i<3;i++) a.box(-.075+i*.027,.015,side*.051,.009,.006,.008,flex);
  }
}

export function nordveltMark(print: PrintRoom, a: Atelier, b: Bay, u:number,y:number,v:number,w:number,h:number) {
  if (!print.suppliedSign(nordveltUnit,a,b,u,y,v,Math.min(h,w/3)))
    print.sign(a,b,u,y,v,w,h,nordveltName,nordveltInk,3,.30);
}
