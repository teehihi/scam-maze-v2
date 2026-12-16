/**
 * Ice-cream row for B2-19. Use inside the existing refrigerated counter
 * shell, in place of the three-tier pastry trays. No collider is added.
 */
import { type Atelier, Finish, locate, paint, steel } from './atelier';
import type { Bay } from './geometry';

export const azukiSoraUnit = 'B2-19';
export const azukiSoraFace = paint(0x3c281f, Finish.counterOak, .58);
export const azukiSoraMenuBkg = paint(0xe7ddc3, Finish.enamel, .52, .04);

const stainless = steel(0xb7bab3, .43);
const darkPan = paint(0x626860, Finish.enamel, .69);
const washes = [0x82994f, 0xece2c6, 0x55534e, 0x9d574a, 0xb8a181, 0x91a86a]
  .map(rgb => paint(rgb, Finish.ceramic, .76));

export function azukiSoraPans(a: Atelier,b: Bay,u: number,y: number,v: number,width: number,depth: number) {
  const n=Math.max(3,Math.min(8,Math.round(width/.49)));
  const pitch=(width-.07)/n, panW=pitch*.86, panD=Math.min(.42,depth*.74);
  for (let i=0;i<n;i++) {
    const x=u+(i-(n-1)*.5)*pitch, z=v+depth*.52, ice=washes[i%washes.length];
    a.block(b,x,y+.051,z,panW,.088,panD,stainless);
    a.block(b,x,y+.096,z,panW-.032,.012,panD-.035,darkPan);
    a.block(b,x,y+.106,z,panW-.047,.025,panD-.052,ice);
    for(const j of [-1,0,1]) {
      const height=.038+((i+(j+2)*2)%4)*.011;
      a.oval(...locate(b,x+j*panW*.2,y+.116,z+j*.033),panW*.213,height,panD*.334,ice,12,6);
    }
    // Small cream label rail at the transparent side, not heavy restaurant graphics.
    a.block(b,x,y+.037,v+.038,panW*.73,.044,.022,stainless);
    a.face(b,x,y+.037,v+.025,panW*.64,.033,azukiSoraMenuBkg);
  }
}
