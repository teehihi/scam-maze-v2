import { type Atelier, locate, paint, Finish, steel } from '../atelier';
import type { Bay } from '../geometry';

const backing=steel(0x867968,.343),rim=steel(0xbdb8ac,.223);
const seal=paint(0x302f2c,Finish.enamel,.63);

/** Neoprene saddles and the two sets of fasteners on each L1 glass shoe. */
export function landingRail(a:Atelier,b:Bay,y:number,u:number,w:number){
  for(const side of [-1,1]){
    const x=u+side*.36*w;
    a.block(b,x,y+.128,0,.061,.089,.082,backing);
    a.block(b,x,y+.154,0,.065,.014,.087,seal);
    a.block(b,x,y+.176,0,.062,.047,.056,rim);
    const p=(h:number,v:number)=>locate(b,x,y+h,v);
    a.tube(p(.212,-.021),p(.212,.021),.022,seal,16);
    for(const s of [-1,1]){
      a.tube(p(.212,s*.019),p(.212,s*.024),.019,rim,18);
      a.tube(p(.212,s*.024),p(.212,s*.025),.005,backing,6);
      a.tube(p(.069,s*.056),p(.069,s*.062),.013,rim,12);
      a.tube(p(.069,s*.062),p(.069,s*.0628),.006,seal,6);
    }
  }
  a.block(b,u,y+1.065,0,w-.016,.013,.042,seal);
  a.block(b,u,y+.097,0,w-.008,.008,.105,rim);
  a.block(b,u+.5*w,y+.057,0,.003,.068,.115,seal);
}
