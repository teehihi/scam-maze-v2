import { Finish, paint, type Atelier } from './atelier';
import type { Bay } from './geometry';
import type { Mill } from './studio';

export const kenzooUnit='L1-17';
const cream=paint(0xf3e8d4,Finish.enamel,.4,.04,.34);
const rule=paint(0x9e917f,Finish.enamel,.4,.04,.23);

/** Preserve the old portrait print window in place, changing only artwork
 * on its face. The 3:1 brand artwork is never stretched to portrait. */
export function kenzooCampaign(a:Atelier,b:Bay,u:number,y:number,v:number,w:number,h:number,mill:Mill){
  a.face(b,u,y,v,w,h,cream);
  for(const k of [-1,1])a.face(b,u,y+k*h*.395,v-.001,w*.704,Math.min(.015,h*.040),rule);
  mill.print.suppliedSign(kenzooUnit,a,b,u,y+.05*h,v-.002,Math.min(h*.72,w*.89/3));
}
