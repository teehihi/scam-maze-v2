import { type Atelier, type V3, Finish, glass, light, paint, steel } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import type { Scheme } from './shopStyles';

export const casiqoUnit='L3-17';
const navy=paint(0x202d43,Finish.enamel,.48);
const black=paint(0x252a32,Finish.enamel,.47);
const cobalt=paint(0x315680,Finish.enamel,.43);
const silver=steel(0x869dad,.46);
const titanium=steel(0x34424e,.43);
const sand=paint(0xd6dfe0,Finish.honedTile,.62);
const paper=paint(0xe3e9e8,Finish.fabric,.72);
const felt=paint(0x626e7b,Finish.fabric,.78);
const cool=light(0xd6edff,1.5);
const clear=glass(0xccdfe8,.087);
const reverse=paint(0x263844,Finish.display,.39,.035,.25);
const lcd=paint(0x9ab194,Finish.display,.55,.022,.35);
const lcdInk=paint(0x243630,Finish.enamel,.51);
const negativeInk=paint(0xd1ece3,Finish.display,.42,.024,.33);
const accent=paint(0x9cc8c4,Finish.enamel,.46);
const colors=[0x252d35,0x3f4757,0x2d5375,0x916459,0x677d70,0xaeb5af,0x4c596a];
const resin=(n:number)=>paint(colors[n%colors.length],Finish.enamel,.59);

export function casiqoScheme(st:Scheme):Scheme {
  return {...st,fascia:navy,logo:0xddeff9,trim:silver,lining:sand,end:navy,floor:sand,cabinetry:navy,
    top:sand,backing:felt,lamp:cool,glazing:clear,ceiling:sand,fabric:felt,swatch:colors};
}

const led = [
  [-.00153,-.00191,.00153,-.00191], [.00207,-.00142,.00207,-.00033], [.00207,.00033,.00207,.00142],
  [-.00153,.00191,.00153,.00191], [-.00207,.00033,-.00207,.00142], [-.00207,-.00142,-.00207,-.00033], [-.00153,0,.00153,0]
] as const;
const digits=['012345','12','01654','01623','5612','05623','056234','012','0123456','012356'] as const;

function watch(a:Atelier,cx:number,cz:number,style:number,tone:number,dial:number) {
  const body=resin(tone), slim=style===1;
  const inverted=style===2, face=inverted?reverse:lcd;
  const hx=slim?.026:inverted?.031:.034, hz=slim?.026:inverted?.031:.027;
  const s=inverted?.0081:.0063;
  const points=[[-hx+s,-hz],[hx-s,-hz],[hx,-hz+s],[hx,hz-s],[hx-s,hz],[-hx+s,hz],[-hx,hz-s],[-hx,-hz+s]] as const;
  const start=.055;
  function p(x:number,y:number,z:number):V3 {return [cx+x,start+y+.288*z,cz+z];}
  const height=slim?.035:.043;
  const bezel=slim?titanium:inverted?cobalt:navy;
  const support=(z:number)=>p(0,-.008,z)[1];
  const block=(x:number,y:number,z:number,w:number,h:number,d:number,skin: Parameters<Atelier['box']>[6])=>{
    a.box(...p(x,y,z),w,h,d,skin);
  };
  // A low fitted riser follows each watch band and physically supports it.
  block(0,-.009,0,hx*1.21,.025,.072,paper);
  a.quad([cx-.068,.016,cz-.111],[cx-.068,support(-.111),cz-.111],
    [cx-.068,support(.111),cz+.111],[cx-.068,.016,cz+.111],felt);
  a.quad([cx+.068,.016,cz+.111],[cx+.068,support(.111),cz+.111],
    [cx+.068,support(-.111),cz-.111],[cx+.068,.016,cz-.111],felt);
  a.quad([cx-.068,support(-.111),cz-.111],[cx-.068,support(.111),cz+.111],
    [cx+.068,support(.111),cz+.111],[cx+.068,support(-.111),cz-.111],felt);
  a.block({x:cx,z:cz,dx:1,dz:0,width:.136},0,.018,-.111,.136,.004,.006,silver);
  for(const q of [-1,1]){
    const strips=8;
    for(let j=0;j<strips;j++){
      const z=q*(hz+j*.0091), ratio=(j+1)/strips;
      const y=.0175-.021*ratio*ratio;
      const w=(slim?.030:.039)*(1-.168*ratio);
      const weak=.0082;
      a.quad(p(-w/2,y,z-.0046),p(-w/2,y,z+.0046),p(w/2,y,z+.0046),p(w/2,y,z-.0046),body);
      a.quad(p(w/2,y,z-.0046),p(w/2,y,z+.0046),p(w/2,y-weak,z+.0046),p(w/2,y-weak,z-.0046),body);
      a.quad(p(-w/2,y-weak,z-.0046),p(-w/2,y-weak,z+.0046),p(-w/2,y,z+.0046),p(-w/2,y,z-.0046),body);
      if(j%2===0) block(0,y+.0004,z,.012,.0014,.0045,black);
    }
    for(const k of [-1,1]) {
      const x=k*(hx+.0019);
      a.tube(p(x-k*.004,height*.56,q*hz*.478),p(x+k*.004,height*.56,q*hz*.478),.0038,titanium,7);
    }
  }
  const support0=.001;
  for(let n=0;n<points.length;n++){
    const [x,z]=points[n], [u,v]=points[(n+1)%points.length];
    a.quad(p(x,support0,z),p(x,height*.79,z),p(u,height*.79,v),p(u,support0,v),body);
    a.quad(p(x,height*.79,z),p(x*.935,height,z*.935),p(u*.935,height,v*.935),p(u,height*.79,v),bezel);
    const c=p(0,height,0);
    a.quad(c,p(u*.935,height,v*.935),p(x*.935,height,z*.935),c,bezel);
  }
  const rx=hx*.722, rz=hz*.546, dy=height+.0018;
  a.quad(p(-rx,dy,-rz),p(-rx,dy,rz),p(rx,dy,rz),p(rx,dy,-rz),face);
  for(const q of [-1,1]) {
    block(q*hx*.65,height+.0024,hz*.76,.007,.0016,.003,q>0?accent:silver);
    block(q*hx*.68,height+.0024,-hz*.76,.006,.0016,.003,bezel);
  }
  const data=dial%3===0?[1,0,3,8]:dial%3===1?[0,8,4,6]:[2,1,1,7];
  for(let n=0;n<4;n++){
    const x=(n-1.5)*.0062+(n>1?.0007:-.0007);
    for(const k of digits[data[n]]){
      const [x0,z0,x1,z1]=led[Number(k)];
      a.tube(p(x+x0,dy+.00068,z0*2),p(x+x1,dy+.00068,z1*2),.00037,inverted?negativeInk:lcdInk,5);
    }
  }
  for(const j of [-1,1]) block(0,dy+.00056,j*.0019,.00079,.001,.00079,inverted?negativeInk:lcdInk);
  block(0,height+.0022,hz*.836,.022,.001,.0019,style===2?accent:silver);
}

export function casiqoTray(a:Atelier,mode:number,index:number) {
  a.box(0,.008,0,1.184,.016,.306,black);
  a.box(0,.013,0,1.152,.01,.286,paper);
  for(const q of [-1,1]) a.box(0,.022,q*.148,1.164,.012,.013,titanium);
  for(let j=0;j<4;j++) watch(a,(j-1.5)*.274,0,(mode+(j>2?1:0))%3,index+j,j+index);
}

export function casiqoCounter(c:Joinery,i:Item) {
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const top=y+.908;
  a.block(b,0,y+.093,0,w-.11,.184,d-.067,black);
  a.block(b,0,y+.465,0,w-.032,.773,d-.049,navy);
  a.block(b,0,y+.844,0,w-.015,.018,d-.022,silver);
  a.block(b,0,top-.031,0,w,.062,d,sand);
  for(const k of [-1,1]){
    const v=k*(d/2-.012);
    a.block(b,0,y+.468,v,.884,.292,.029,black);
    mill.print.suppliedSign(casiqoUnit,a,b,0,y+.467,v+k*.018,.228,k>0);
    a.block(b,k*(w*.5-.072),y+.465,v,.014,.632,.018,cobalt);
    a.block(b,0,top+.279,k*(d/2-.019),w-.054,.016,.026,silver);
    a.block(b,0,top+.258,k*(d/2-.046),w-.087,.012,.025,cool);
    a.face(b,0,top+.143,k*(d/2-.025),w-.045,.285,clear,undefined,k>0);
    for(const j of [-1,1]) a.block(b,j*(w/2-.024),top+.147,k*(d/2-.027),.017,.294,.026,titanium);
    const facing=rotated(b,0,k*.239,w,k>0?Math.PI:0);
    for(const j of [-1,1]){
      const mode=(number+(j>0?1:0)+(k>0?2:0))%3, index=(number+j+k+2)%5;
      const u=j*(w*.226);
      a.block(facing,u,top+.027,0,1.527,.054,.365,felt);
      c.put('CASIQO digital resin stock '+mode+' '+index,kit=>casiqoTray(kit,mode,index),facing,u,top+.054,0,1,1,1);
    }
  }
  for(const k of [-1,1]){
    const end=rotated(b,k*(w/2-.023),0,d,k*Math.PI/2);
    a.face(end,0,top+.143,0,d-.052,.285,clear);
  }
  a.rug(b,0,top+.293,0,w-.047,d-.047,clear);
  a.block(b,0,top+.032,0,.479,.062,.548,cobalt);
  for(const k of [-1,1]) mill.print.suppliedSign(casiqoUnit,a,b,0,top+.033,k*.278,.041,k>0);
}

export function casiqoScreen(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  // Exact baseline extents: 3.80 x .18 x 2.14 m panel, nothing suspended.
  a.block(b,0,y+1.07,0,w,2.14,d,navy);
  for(const k of [-1,1]){
    const raised=k*(d/2+.009);
    a.face(b,0,y+1.32,raised,w-.13,1.398,black,undefined,k>0);
    mill.print.suppliedSign(casiqoUnit,a,b,0,y+1.73,raised+k*.002,.444,k>0);
    for(const edge of [-1,1]) a.block(b,edge*(w/2-.097),y+1.045,raised,.022,2.031,.021,cool);
    for(let j=0;j<3;j++) a.face(b,0,y+.537+j*.086,raised+k*.003,w-.282,.015,j%2?cobalt:accent,undefined,k>0);
  }
}
