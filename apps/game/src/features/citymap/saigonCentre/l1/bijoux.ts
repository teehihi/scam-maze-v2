import { axis, Finish, glass, light, locate, paint, steel, type Atelier, type V3 } from '../atelier';
import type { Joinery } from '../casework';
import type { Item } from '../fit';
import { form } from '../forms';
import type { Bay } from '../geometry';
import { ring, turn } from './turned';

const mount=axis(0,0);
const tau=Math.PI*2;
const gold=steel(0xd2a258,.191), silver=steel(0xc6cbd1,.158), rose=steel(0xce916f,.203);
const ivory=paint(0xe8dcca,Finish.fabric,.81), ink=paint(0x25242b,Finish.fabric,.735);
const loden=paint(0x244337,Finish.fabric,.79), petrol=paint(0x293947,Finish.fabric,.76);
const silk=paint(0xcdb898,Finish.textile,.67), shadow=paint(0x292424,Finish.enamel,.515);
const jade=[0x407969,0x76ad8a,0x164137,0xaccd98,0x518c74,0x246451];
const aquamarine=[0x5b93a8,0xcde1ea,0x35607a,0xf5faf7,0x91c6d8,0x628798];
const garnet=[0x762c37,0xcd8771,0x631736,0xf6b4a0,0x952050,0x8c3d40];
const diamond=[0xdfe7ee,0xb4b9cb,0xf8faf6,0x7c8e94,0xffefca,0xd0e7e8];
const facing=([x,y,z]:V3):V3=>[x,z,-y];

function palette(id:string) {
  if(id==='L1-22')return {edge:gold, bed:loden, soft:ivory, stone:jade};
  if(id==='L1-30'||id==='L1-34')return {edge:silver, bed:petrol, soft:ivory, stone:aquamarine};
  return {edge:rose, bed:ink, soft:silk, stone:garnet};
}
type Colours=ReturnType<typeof palette>;

// Table, eight star facets, alternating kite / girdle cuts and the pavilion.
// Use independent flat normals so each face picks up its own strip-light reflection.
function brilliant(a:Atelier,at:V3,r:number,stone:number[],stretch=1) {
  const vertex=(i:number,radius:number,z:number):V3=>[
    at[0]+radius*r*Math.cos(i*tau/16),at[1]+radius*r*stretch*Math.sin(i*tau/16),at[2]+z*r];
  const planes=stone.map((rgb,k)=>paint(rgb,Finish.enamel,.105+.021*(k%3),.31,.06));
  const centre=vertex(0,0,-.49), point=vertex(0,0,.47);
  for(let i=0;i<16;i+=2){
    const left=vertex(i,1,0),middle=vertex(i+1,1,0),right=vertex(i+2,1,0);
    const lo=vertex(i,.515,-.49),hi=vertex(i+2,.515,-.49);
    a.quad(hi,lo,centre,centre,planes[0]);
    a.quad(left,lo,middle,middle,planes[(i+2)%6]);
    a.quad(middle,lo,hi,hi,planes[(i+1)%6]);
    a.quad(right,middle,hi,hi,planes[(i+3)%6]);
    a.quad(left,middle,point,point,planes[(i+5)%6]);
    a.quad(middle,right,point,point,planes[(i+4)%6]);
  }
}

function setting(a:Atelier,x:number,y:number,z:number,r:number,c:Colours,kind:number) {
  const long=kind===0?1.33:1;
  const oval=([u,h,v]:V3):V3=>[u,v*long,-h];
  ring(a,[x,y,z+.001],r*1.11,.002,.002,c.edge,24,oval);
  brilliant(a,[x,y,z],r,kind===2?diamond:c.stone,long);
  for(let i=0;i<6;i++){
    const f=(i+.5)*tau/6, u=x+r*Math.cos(f),h=y+r*long*Math.sin(f);
    a.tube([u,h,z+.005],[u,h,z-.002],.0013,c.edge,6);
    a.oval(u,h,z-.002,.0014,.0014,.0012,c.edge,7,4);
  }
}

function bust(a:Atelier,c:Colours,kind:number) {
  const velvet=kind===2?c.soft:c.bed;
  form(a,mount,0,0,0,[[0,.101,.065],[.009,.111,.074],[.019,.111,.074],[.023,.103,.07]],velvet,32,.61);
  form(a,mount,0,0,0,[[.017,.111,.074],[.02,.111,.074]],c.edge,32,.61,false);
  // Offset the neck rearwards from the breast. The chain follows the convex velvet.
  form(a,mount,0,0,0,[
    [.021,.085,.057,0,.005],[.042,.096,.068,0,.003],[.074,.104,.077,0,-.002],
    [.111,.113,.081,0,-.004],[.152,.118,.08,0,-.005],[.19,.129,.071,0,-.002],
    [.208,.126,.066,0,.002],[.227,.111,.061,0,.006],[.249,.077,.051,0,.014],
    [.262,.062,.047,0,.017],[.283,.058,.046,0,.021],[.297,.056,.044,0,.023],
    [.303,.05,.039,0,.023]],velvet,32,.896);
  const curve=(t:number):V3=>[.084*t,.105+.158*Math.pow(Math.abs(t),1.45),-.089+.087*t*t];
  for(let j=0;j<54;j++){
    const t=j/27-1,p=curve(t),q=curve(t+1/27);
    a.tube(p,q,.00145,c.edge,7,.00145,false);
    if(kind===2 || (j%3===0 && j>5 && j<49)){
      const r=kind===2?.0039:.0027;
      a.oval(...p,r,r,r,kind===2?paint(0xffefd6,Finish.ceramic,.22,.18):c.edge,8,5);
    }
  }
  ring(a,[0,.104,-.091],.005,.0013,.0014,c.edge,18,facing);
  setting(a,0,.085,-.094,.0113,c,kind);
  if(kind===1)for(const s of [-1,1]){
    const p=curve(s*.34);
    setting(a,p[0],p[1],p[2]-.003,.0066,c,0);
  }
  a.shade(mount,0,.0007,-.003,.319,.218,.69);
}

function earrings(a:Atelier,c:Colours,k:number){
  form(a,mount,0,0,0,[[0,.067,.047],[.015,.068,.049],[.021,.061,.042]],c.bed,20,.4);
  a.tube([0,.011,.013],[0,.162,.013],.0031,c.edge,10);
  a.tube([-.052,.162,.013],[.052,.162,.013],.0031,c.edge,10);
  for(const s of [-1,1]){
    const x=s*.036;
    a.oval(x,.162,.009,.007,.007,.006,c.edge,12,6);
    ring(a,[x,.136,.006],.023,.0019,.0019,c.edge,26,facing);
    for(let i=-1;i<=1;i++)brilliant(a,[x+i*.009,.117+Math.abs(i)*.003,.003],.004,diamond);
    setting(a,x,.096,.003,.009,c,k%2);
  }
  a.shade(mount,0,.0007,0,.198,.136,.69);
}

function rings(a:Atelier,c:Colours){
  form(a,mount,0,0,0,[[0,.113,.074],[.011,.116,.078],[.016,.113,.076]],c.edge,20,.35);
  for(let j=0;j<6;j++){
    const z=(j-2.5)*.0227;
    a.tube([-.108,.024,z],[.108,.024,z],.0118,c.soft,12);
  }
  for(let n=0;n<5;n++){
    const x=(n<3?n-1:n-3.5)*.063,z=n<3?-.024:.024;
    ring(a,[x,.041,z],.0137,.0022,.00185,c.edge,26,facing);
    setting(a,x,.056,z-.001,.0067,c,1+n%2);
  }
  a.shade(mount,0,.0009,0,.311,.23,.58);
}

export function jewelLine(c:Joinery,b:Bay,y:number,v:number,width:number,key:number,shallow=false){
  const id=c.s.id, colours=palette(id);
  const count=Math.max(1,Math.floor(width/.311)), pitch=width/count;
  for(let n=0;n<count;n++){
    const style=(n+key)%6;
    const x=(n-(count-1)*.5)*pitch,scale=Math.min(1,pitch/.302);
    const bustStyle=style%2===0;
    const size=id==='L1-43'&&bustStyle?(style===2?.899:.836):(bustStyle && (style!==2 || shallow))?.794:1;
    c.put('L1 jewellery '+id+' '+style,a=>{
      if(bustStyle)bust(a,colours,style/2);
      else if(style===3)rings(a,colours);
      else earrings(a,colours,style);
    },b,x,y,v,size*scale,size*scale,size*scale*(shallow?.702:1),.086*Math.sin(n+key));
  }
}

const gunmetal=steel(0x565556,.216);
const chronoDials=[0x253640,0x24342b,0xdbc9a7,0x412326,0x292528,0xefead7];
const calf=paint(0x603a24,Finish.fabric,.557);
const angled=([u,h,v]:V3):V3=>[u,.6*h+.8*v,-.8*h+.6*v];
function movement(a:Atelier,id:number){
  const edge=id%3===0?gold:id%3===1?silver:rose;
  const lume=id%3===2?gunmetal:paint(0xf6e6ca,Finish.ceramic,.3,.1,.23);
  const dial=paint(chronoDials[id],Finish.enamel,.282,.28);
  const strap=id%2?calf:edge;
  const support=id%2?ivory:ink;
  form(a,mount,0,0,0,[[.001,.069,.068],[.007,.072,.071],[.012,.071,.07],[.016,.065,.064]],support,20,.41);
  form(a,mount,0,0,0,[[.008,.072,.071],[.01,.072,.071]],edge,20,.41,false);
  a.tube([-.041,.078,.007],[.041,.078,.007],.048,support,36);
  for(const s of [-1,1])a.tube([s*.041,.078,.007],[s*.044,.078,.007],.045,support,32,.044);
  for(let k=0;k<28;k++){
    const joint=(s:number):V3=>[0,.078+.05*Math.cos(s*tau/28),.007+.05*Math.sin(s*tau/28)];
    const p=joint(k),q=joint(k+.978);
    for(const s of [-1,1]){
      const at=(t:V3,x:number):V3=>[x,t[1],t[2]];
      if(id%2) {
        a.beam(at(p,s*.007),at(q,s*.007),.014,.003,strap);
        if(k%2)a.tube(at(p,s*.011),at(q,s*.011),.00066,silk,5);
      }else a.beam(at(p,.011*s),at(q,.011*s),.008,.004,strap);
    }
    if(!(id%2))a.beam(p,q,.014,.0045,silver);
  }
  a.tube([0,.016,.01],[0,.046,.01],.019,gunmetal,16);
  const at:V3=[0,.109,-.033];
  const pt=(x:number,h:number,v:number):V3=>[at[0]+x,at[1]+.6*h+.8*v,at[2]-.8*h+.6*v];
  turn(a,at,[[0,0],[.028,0],[.033,.002],[.033,.011],[.031,.014],[.028,.015],[0,.015]],edge,40,angled);
  turn(a,pt(0,.0149,0),[[0,0],[.028,0],[.028,.001],[0,.001]],dial,40,angled);
  ring(a,pt(0,.015,0),.029,.0015,.0013,edge,40,angled);
  for(let k=0;k<36;k++){
    const tick=(r:number)=>pt(r*Math.sin(k*tau/36),.0164,r*Math.cos(k*tau/36));
    a.tube(tick(k%3===0?.021:.0245),tick(.026),k%3===0?.0009:.00034,lume,5);
  }
  if(id%2===0)for(const s of [-1,1]){
    const sub=pt(s*.011,.0161,-.005);
    ring(a,sub,.0063,.00056,.00042,edge,20,angled);
    a.tube(sub,pt(s*.012,.01645,0),.00051,lume,5);
  }
  a.tube(pt(0,.017,0),pt(.019,.017,.012),.001,lume,7);
  a.tube(pt(0,.0176,0),pt(-.014,.0176,.009),.00155,lume,7);
  a.tube(pt(.003,.018,.006),pt(-.009,.018,-.021),.00047,rose,5);
  a.tube(pt(0,.017,0),pt(0,.019,0),.0022,edge,10);
  a.tube(pt(.031,.006,0),pt(.038,.006,0),.0049,edge,12);
  turn(a,pt(0,.018,0),[[.027,0],[.025,.0019],[0,.00255]],glass(0xd4e4ec,.075),32,angled);
  a.shade(mount,0,.0018,0,.189,.188,.63);
}

export function chronometers(c:Joinery,b:Bay,x:number,y:number,z:number,w:number,variation:number){
  const n=Math.max(1,Math.floor(w/.202)),step=w/n;
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)/2)*step,id=(i+variation)%6;
    const rise=(i+variation)%3===0?.048:.011;
    const size=Math.min(1.045,step/.173);
    c.a.block(b,u,y+rise/2,z,.163*size,rise,.178,i%2?ink:ivory);
    c.a.block(b,u,y+.006,z-.09,.13*size,.003,.0019,silver);
    c.put('L1 chronometer '+id,a=>movement(a,id),b,u,y+rise,z,size,size,size,-u*.105);
    c.a.shade(b,u,y+.0009,z,.231*size,.224,.533);
  }
}

/** Reuse the original display pads and nameplates. The rear strip of the existing
 * case can take taller compositions without obscuring the original front trays. */
export function vitrine(c:Joinery,i:Item,base:number){
  const {a,s}=c,{b,depth:d}=i;
  if(!s.id.startsWith('L1-'))return;
  const front=-d*.5,w=b.width;
  const trim=s.id==='L1-34'||s.id==='L1-30'||s.id==='L1-31'?silver:s.id==='L1-43'?rose:gold;
  if(s.use==='jewels'){
    const shallow=s.id==='L1-34';
    const stepped=s.id==='L1-43';
    const v=shallow?.242:d*(stepped?.286:.182);
    const span=shallow?.142:.207;
    // A higher rear step keeps pendants above the front rail in the approach view.
    const rise=stepped?.11:.044, bed=palette(s.id).bed;
    a.block(b,0,base+rise*.5,v,w-.169,rise-.006,span,bed);
    a.block(b,0,base+rise-.014,v,w-.167,.005,span+.004,trim);
    a.block(b,0,base+rise-.004,v,w-.17,.008,span-.008,bed);
    if(stepped){
      a.block(b,0,base+.021,v-.104,w-.18,.003,.002,trim);
      for(let j=-2;j<=2;j++)a.block(b,j*w*.184,base+.053,v-.105,.009,.074,.005,trim);
    }
    jewelLine(c,b,base+rise,v,w-.21,s.variant+i.number,shallow);
  }
  // Lock cylinder, gasket, corners, sliding panel seams and under-lip strip.
  const panels=Math.max(1,Math.ceil(w/1.27));
  for(let n=1;n<panels;n++){
    const u=(n/panels-.5)*w;
    a.block(b,u,base+.209,front+.008,.005,.396,.009,glass(0x8cabac,.534));
    const p=(v:number)=>locate(b,u+.03,base+.058,front+v);
    a.tube(p(.018),p(.003),.016,trim,24);
    a.tube(p(.003),p(.001),.01,shadow,16);
    a.block(b,u+.03,base+.058,front+.0006,.003,.013,.001,trim);
  }
  for(const side of [-1,1]){
    a.block(b,0,base+.429,side*(d/2-.023),w-.012,.004,.035,trim);
    a.block(b,0,base+.396,side*(d/2-.026),w-.085,.008,.013,shadow);
    a.block(b,0,base+.015,side*(d/2-.027),w-.069,.024,.017,trim);
    for(const end of [-1,1]){
      a.block(b,side*(w*.5-.022),base+.38,end*(d/2-.026),.037,.057,.046,trim);
      a.block(b,side*(w*.5-.023),base+.054,end*(d/2-.026),.035,.087,.045,trim);
    }
  }
  a.block(b,0,base-.044,front+.004,w-.01,.009,.008,trim);
  a.block(b,0,base-.104,front+.017,w-.089,.003,.006,light(0xffe3b2,1.17));
}
