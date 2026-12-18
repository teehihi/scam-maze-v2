import { axis, Finish, glass, light, locate, paint, steel, veneer, type Atelier, type Skin } from '../atelier';
import type { Joinery } from '../casework';
import { form } from '../forms';
import type { Bay } from '../geometry';
import { ring, turn } from './turned';

const bench=axis(0,0);
const gilt=steel(0xd4b076,.193), nickel=steel(0xc9c3be,.163), bronze=steel(0xa3714d,.224);
const ink=paint(0x211c19,Finish.enamel,.266,.095);
const wax=paint(0xe9dfc7,Finish.ceramic,.327);
const vellum=paint(0xeee4cd,Finish.fabric,.635);
const saffron=paint(0xd6ac53,Finish.fabric,.584);
const clear=glass(0xecf3ee,.136);
const smoked=glass(0xac9280,.313);
const glassFoot=paint(0xbcaca0,Finish.enamel,.117,.316);
const malachite=paint(0x1f4137,Finish.enamel,.281,.126);
const oxblood=paint(0x47252a,Finish.enamel,.278,.172);
const amber=[0x9a572d,0xd2a964,0x865137,0xb97845,0xcd9569,0x653120];
const pigment=[0x5e7149,0x305242,0x803825,0xd4a251,0x623329,0x8f5721];
const tea=[0xc8ac72,0xdbcda3,0xbb8748,0xe5d4bd,0x8b6b4b,0xb58d5d];
const blackTea=[0x58242c,0x24352d,0x583a2b,0x452828,0x464035,0x1e2022];
const foil=[0xf5d78e,0xb38c52,0xf4e3a6,0xf4b981,0xecc981,0xe4b261];

function house(id:string) {
  switch(id){
    case 'L1-05':return {colour:pigment,edge:bronze,paper:saffron,lining:veneer(0xab7542),lid:gilt};
    case 'L1-06':return {colour:blackTea,edge:gilt,paper:oxblood,lining:oxblood,lid:gilt};
    case 'L1-14':return {colour:tea,edge:nickel,paper:vellum,lining:ink,lid:nickel};
    default:return {colour:amber,edge:gilt,paper:vellum,lining:malachite,lid:ink};
  }
}

function presentationBox(a:Atelier,c:Joinery,n:number) {
  const id=c.s.id, {paper,edge,lining}=house(id);
  const ribbon=id==='L1-14', giltPaper=id==='L1-06', ochre=id==='L1-05';
  const half=.053;
  const height=.166+(n%2)*.011;
  const stock=n===3&&!ribbon?lining:paper;
  const dark=giltPaper||(n===3&&!ribbon);
  const mark=dark?0xf3e6cd:0x28231e;
  form(a,bench,0,0,0,[[.001,.049,.049],[.004,half,half],[height,half,half],[height+.002,.051,.051]],stock,24,.17);
  a.box(0,height-.022,-half-.0007,half*1.93,.0017,.0014,edge);
  for(const s of [-1,1]){
    a.box(0,height*.5+s*.034,-half-.001,.076,.0011,.001,edge);
    a.box(s*.038,height*.5,-half-.001,.0011,.068,.001,edge);
  }
  if(ribbon){
    a.box(0,height+.0028,0,.008,.0013,.091,ink);
    a.box(0,height+.0027,0,.101,.0012,.008,ink);
    for(const s of [-1,1]){
      a.oval(s*.015,height+.008,.001,.018,.005,.008,ink,12,6,s*.22);
      a.box(s*.013,height+.004,.017,.006,.0015,.031,ink,s*.61);
    }
    a.oval(0,height+.008,0,.006,.006,.007,ink,10,5);
  }
  c.mill.print.sign(a,bench,0,height*.536,-half-.002,.073,.014,c.s.displayName??c.s.name,mark,3,.08);
  const stamp=ochre?malachite:edge;
  for(const s of [-1,1])a.oval(s*.005,height*.377,-half-.0012,.006,.0024,.0008,stamp,12,5);
  a.shade(bench,0,.0013,0,.145,.149,.632);
}

function stopper(a:Atelier,id:string,n:number,h:number,lid:Skin,edge:Skin) {
  turn(a,[0,h,0],[[.012,0],[.016,0],[.017,.002],[.017,.01],[.015,.012],[.012,.012]],edge,24);
  if(id==='L1-06'){
    // A petal-shaped metal stopper and a short knurled collar.
    form(a,bench,0,h,0,[[.009,.013,.011],[.017,.022,.014],[.034,.031,.015],
      [.048,.027,.012],[.059,.012,.009],[.062,.004,.004]],lid,12,.85);
    for(const s of [-1,1])a.tube([s*.011,h+.019,-.012],[0,h+.048,-.012],.0016,ink,6);
    ring(a,[0,h+.009,0],.017,.0013,.0014,ink,24);
    return;
  }
  const rounded=id==='L1-14';
  turn(a,[0,h,0],rounded?[
    [.013,.011],[.021,.012],[.025,.017],[.026,.025],[.024,.034],[.018,.04],[0,.041]]:
    [[.013,.011],[.021,.011],[.022,.013],[.022,.037],[.02,.04],[0,.04]],lid,28);
  if(!rounded)for(let k=0;k<24;k++){
    const t=k*Math.PI/12,x=.0219*Math.cos(t),z=.0219*Math.sin(t);
    a.tube([x,h+.014,z],[x,h+.036,z],.00075,lid,5,.00075,false);
  }
  ring(a,[0,h+.014,0],rounded?.023:.022,.0011,.0011,edge,28);
  a.round(0,h+.0409,0,.011,.001,n%2?edge:lid,22);
}

function perfume(a:Atelier,c:Joinery,n:number) {
  const id=c.s.id, {colour,edge,lid}=house(id);
  const oval=id==='L1-16', cut=id==='L1-06', square=id==='L1-14';
  const r=oval?.047:cut?.043:square?.034:.038;
  const d=oval?.027:cut?.031:square?.026:.033;
  const h=oval?.105:cut?.108:square?.119:.098;
  const q=oval?.874:cut?.596:square?.27:.725;
  const facets=cut?14:32;
  const liquid=paint(colour[n],Finish.enamel,.134,.225,.054);
  const heel=oval?.011:.008;
  // Separate heavy heel, thinner colour reservoir with a meniscus, shoulder and neck.
  form(a,bench,0,0,0,[[.001,r*.843,d*.818],[.003,r*.967,d*.955],[heel,r,d]],
    glassFoot,facets,q);
  form(a,bench,0,0,0,[[heel-.0006,r*.898,d*.874],[heel+.003,r*.925,d*.899],
    [h*.714,r*.916,d*.896],[h*.774,r*.842,d*.835],[h*.784,r*.783,d*.753]],liquid,facets,q);
  form(a,bench,0,0,0,[[h*.772,r*.858,d*.848],[h*.787,r*.788,d*.762]],
    paint(foil[n],Finish.enamel,.071,.272),facets,q);
  a.tube([0,h*.776,0],[0,h+.004,0],.0022,nickel,8);
  form(a,bench,0,0,0,[[heel-.003,r*.981,d*.97],[heel,r,d],[h*.688,r,d],[h*.795,r*.979,d*.984],
    [h*.857,r*.9,d*.94],[h*.936,r*(square?.83:.632),d*.716],[h*.966,.015,.014],[h,.014,.014]],
    cut?smoked:clear,facets,q,false);
  form(a,bench,0,0,0,[[heel,r,d],[heel+.0016,r,d]],clear,facets,q,false);
  stopper(a,id,n,h,n===5 && square?ink:lid,edge);
  const middle=h*.489,label=d+.0007;
  const mark=cut?0xffdeab:0x201c19;
  if(oval){
    a.oval(0,middle,-label+.003,.029,.031,.0054,ink,28,9);
    a.oval(0,middle,-label+.001,.0265,.029,.0044,wax,28,9);
    for(let i=0;i<21;i++){
      const t=i*Math.PI*2/21;
      a.oval(Math.sin(t)*.0235,middle+Math.cos(t)*.0255,-label-.0007,
        .00135,.00145,.00085,ink,6,4);
    }
  }else{
    form(a,bench,0,middle,-label+.001,[[ -.021,r*.683,.002],[.021,r*.683,.002]],cut?oxblood:vellum,20,.236);
    for(const k of [-1,1]){
      a.box(0,middle+.019*k,-label-.0015,r*1.282,.00072,.0004,cut?edge:ink);
      a.box(k*r*.623,middle,-label-.0015,.00071,.038,.00041,cut?edge:ink);
    }
  }
  const face=oval?-label-.004:-label-.00194;
  c.mill.print.sign(a,bench,0,middle+.003,face,.04,.0103,c.s.displayName??c.s.name,mark,3,.092);
  a.box(0,middle-.0045,face,.024,.00065,.00039,edge);
  for(const k of [-1,1])a.oval(k*.0037,middle-.009,face,.0035,.00145,.00045,edge,9,4);
  if(cut)ring(a,[0,h-.004,0],.015,.002,.002,gilt,18);
  a.shade(bench,0,.0013,0,r*3.23,d*3.51,.75);
}

function travel(a:Atelier,id:string) {
  const {edge,lining}=house(id);
  turn(a,[0,0,0],[[0,0],[.0165,0],[.018,.003],[.018,.071],[.016,.074],[0,.074]],lining,20);
  turn(a,[0,0,0],[[.016,.073],[.018,.074],[.018,.093],[.016,.095],[0,.095]],edge,20);
  for(const h of [.006,.065,.074,.088])ring(a,[0,h,0],.018,.0007,.0008,edge,20);
  a.shade(bench,0,.0006,0,.061,.067,.63);
}

export function houseFragrance(id:string){
  return id==='L1-05'||id==='L1-06'||id==='L1-14'||id==='L1-16';
}

/** All packs stay on the original illuminated shelf. Larger flacons at the ends
 * and paired gift cartons behind the low step leave a clear sight line to labels. */
export function fragranceSet(c:Joinery,b:Bay,x:number,y:number,v:number,width:number,variation:number){
  const {a,s,put}=c, id=s.id, {lining,edge}=house(id);
  const count=Math.max(1,Math.floor(width/.177)),pitch=width/count;
  const ceramic=id==='L1-14'?wax:lining;
  const selected=variation%3===1;
  const depth=.291;
  a.block(b,x,y+.012,v,width-.013,.024,depth,ceramic);
  a.block(b,x,y+.007,v-depth/2,width-.017,.003,.002,edge);
  a.block(b,x,y+.038,v+.067,width-.023,.028,.123,ceramic);
  a.block(b,x,y+.049,v+.004,width-.032,.003,.003,edge);
  a.shade(b,x,y+.001,v,width+.025,.363,.471);
  for(let i=0;i<count;i++){
    const tone=(variation+Math.floor(i/2))%6,hero=i===(selected?0:Math.floor(count/2));
    const scale=Math.min(1,pitch/.145);
    const u=x+(i-(count-1)/2)*pitch;
    put('L1 cased fragrance '+id+' '+tone,a=>presentationBox(a,c,tone),b,u,y+.052,v+.068,scale,hero?1.143:1,1);
    const loc=v-.06;
    const size=hero?1.178:i%2?.914:1.026;
    const radius=Math.min(.065,pitch*.431);
    const rise=hero?.031:.006;
    const [gx,,gz]=locate(b,u,y,loc);
    a.round(gx,y+.024+rise*.5,gz,radius,rise,hero?edge:ceramic,24);
    a.round(gx,y+.025+rise,gz,radius*.976,.002,ceramic,24);
    put('L1 crystal flacon '+id+' '+tone,kit=>perfume(kit,c,tone),b,u,y+.026+rise,loc,
      scale*size,size,size,.072*Math.sin(i+variation));
    if(!hero&&i%2&&pitch>.171){
      put('L1 refill '+id,kit=>travel(kit,id),b,u+pitch*.394,y+.024,v-.102);
    }
  }
}

export function perfumeShelf(c:Joinery,b:Bay,y:number,depth:number,step:number){
  const {a,s}=c;
  const {edge,lining}=house(s.id), width=b.width,d=depth*.365;
  a.block(b,0,y-.024,-d,width,.029,.018,lining);
  a.block(b,0,y-.011,-d-.011,width,.005,.004,edge);
  a.block(b,0,y-.034,-d-.011,width,.0025,.003,edge);
  if(step>0)a.block(b,0,y-.046,-d+.031,width-.026,.008,.016,light(0xffedca,1.489));
}
