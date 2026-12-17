import { axis, Finish, glass, light, paint, type Atelier } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';
import type { Scheme } from './shopStyles';
import type { Mill } from './studio';

export const jellyHopUnit='B1-34';
const b=axis(0,0);
export const hopBlush=paint(0xc5a2c6,Finish.enamel,.58), hopMilk=paint(0xece0d2,Finish.enamel,.59),
  hopPlum=paint(0x593a57,Finish.enamel,.54);
const apricot=paint(0xbd8069,Finish.enamel,.54), pearl=paint(0xe9d0a7,Finish.enamel,.44);
const gelTone=[0xb68ab9,0xe0a190,0x986ea2,0xb1beae,0xd8b394,0x853958];
const gel=gelTone.map(h=>glass(h,.42));
const soles=gelTone.map(h=>paint(h,Finish.enamel,.43));
const glint=light(0xffecd6,1.13);

export function jellyHopScheme(s:Scheme):Scheme{
  return {...s,fascia:hopBlush,trim:hopPlum,lining:hopMilk,end:apricot,cabinetry:hopBlush,
    top:hopMilk,backing:hopPlum,lamp:glint,style:3,logo:0x482145};
}
export function jellyHopMark(print:Mill['print'],a:Atelier,host:Bay,u:number,y:number,z:number,w:number,h:number){
  const size=Math.min(h,w/3);
  if(!print.suppliedSign(jellyHopUnit,a,host,u,y,z,size))
    print.sign(a,host,u,y,z,3*size,size,'JELLY HOP',0x482145,3,.33);
}
export function jellyHopShoe(a:Atelier,n:number){
  const tone=n%gel.length, g=gel[tone], s=soles[tone];
  // Layers are authored in local shoe coordinates and remain inside a
  // 31 cm shelf footprint. The heel never sets the toe off the surface.
  for(const side of [-1,1]){
    const u=side*.061;
    a.oval(u,.013,-.015,.048,.013,.131,s,18,8);
    a.oval(u,.029,-.02,.044,.009,.124,hopMilk,18,8);
    if(n%3===0){
      for(const strap of [-1,1]){
        const z=-.036+strap*.032;
        for(let i=0;i<8;i++){
          const a0=i*Math.PI/8,a1=(i+1)*Math.PI/8;
          a.tube([u+Math.cos(a0)*.043,.034+Math.sin(a0)*.046,z],
            [u+Math.cos(a1)*.043,.034+Math.sin(a1)*.046,z],.008,g,7,.006,false);
        }
      }
      a.oval(u,.086,-.040,.008,.008,.011,pearl,10,6);
    }else{
      form(a,b,u,.027,-.046,[[0,.045,.096],[.018,.044,.091],
        [.035,.037,.069],[.037,.028,.053]],g,18,.62);
      for(let i=0;i<9;i++){
        const a0=i*Math.PI/9,a1=(i+1)*Math.PI/9;
        a.tube([u+Math.cos(a0)*.041,.037+Math.sin(a0)*.058,-.014],
          [u+Math.cos(a1)*.041,.037+Math.sin(a1)*.058,-.014],.0055,s,7,.0055,false);
      }
      if(n%3===1){
        a.oval(u-.016,.083,-.077,.017,.008,.009,apricot,10,6);
        a.oval(u+.016,.083,-.077,.017,.008,.009,apricot,10,6);
        a.oval(u,.084,-.078,.008,.007,.008,pearl,8,6);
      }
    }
  }
}
