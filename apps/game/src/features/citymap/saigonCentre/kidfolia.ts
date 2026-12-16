import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { arc, form } from './forms';
import type { Scheme } from './shopStyles';

export const kidfoliaUnit='L3-21';
const root=axis(0,0);
const mulberry=paint(0x62435f,Finish.enamel,.56), ink=paint(0x49364a,Finish.enamel,.58);
const cream=paint(0xefe3cb,Finish.stone,.57), ecru=paint(0xf1e7d4,Finish.enamel,.59);
const wood=veneer(0xc6ad98), brass=steel(0xc3b392,.55), led=light(0xffead6,.96);
const colors=[0x72678c,0xd6ad60,0xaa6b75,0x4f6e85,0x8d9a80,0xd2c0b0,0x717995,0x87555e];
const cotton=colors.map(rgb=>paint(rgb,Finish.textile,.81));
const stitch=paint(0xebd0a9,Finish.textile,.74);
const dressing=paint(0xd5c2ae,Finish.textile,.84);

export function kidfoliaScheme(s:Scheme):Scheme{
  return {...s,fascia:mulberry,logo:0xf4e6d0,trim:brass,lining:cream,end:mulberry,
    cabinetry:wood,backing:ink,top:cream,lamp:led,fabric:dressing,swatch:colors};
}
function hanger(a:Atelier,width:number){
  arc(a,root,0,-.016,0,.023,.031,.0047,brass,10,-1.15,5.19);
  a.tube([.012,-.032,0],[0,-.081,0],.006,brass,7);
  for(const k of [-1,1])a.tube([0,-.076,0],[k*width,-.122,0],.012,wood,7);
}

export function kidfoliaPolo(a:Atelier,tone:number,long:boolean){
  const body=cotton[tone%cotton.length], stripe=cotton[(tone+3)%cotton.length];
  hanger(a,.207);
  form(a,root,0,0,0,[[-.583,.174,.055],[-.539,.184,.064],[-.376,.180,.077],[-.233,.181,.072],
    [-.166,.198,.059],[-.124,.177,.049]],body,14,.61);
  form(a,root,0,0,0,[[-.588,.178,.058],[-.562,.182,.061]],stripe,14,.60);
  // Continuous bands trace the rounded knit body instead of floating planes.
  for(const h of [-.467,-.374,-.281]){
    form(a,root,0,0,0,[[h,.184,.079],[h+.025,.184,.080]],stripe,14,.61,false);
  }
  for(const k of [-1,1]){
    const end=long?-.419:-.265, shift=k*(long?.079:.050);
    form(a,root,k*.198,0,0,[[end-.012,.041,.044,shift],[end+.040,.048,.047,shift],
      [-.196,.063,.060,k*.013],[-.142,.055,.051]],body,12,.62);
    form(a,root,k*.198,0,0,[[end-.019,.042,.046,shift],[end+.013,.045,.047,shift]],
      stripe,12,.64);
    const p=(u:number,y:number,v:number):V3=>[k*u,y,v];
    // Split knit collar reveals the small button placket underneath.
    const joins=[p(.074,-.139,-.053),p(.027,-.160,-.062),p(.066,-.206,-.075),p(.116,-.169,-.059)] as const;
    if(k<0)a.quad(joins[0],joins[1],joins[2],joins[3],stripe);
    else a.quad(joins[3],joins[2],joins[1],joins[0],stripe);
  }
  a.block(root,0,-.226,-.078,.031,.111,.009,body);
  for(const h of [-.193,-.222,-.251])a.tube([0,h,-.083],[0,h,-.089],.007,stitch,6);
}

export function kidfoliaPleated(a:Atelier,tone:number,hanging:boolean){
  const body=cotton[tone%cotton.length], alternate=cotton[(tone+1)%cotton.length];
  if(hanging)hanger(a,.166);
  form(a,root,0,0,0,[[-.389,.129,.055],[-.327,.134,.057],[-.213,.164,.071],
    [-.143,.137,.055]],body,14,.63);
  for(const side of [-1,1]){
    form(a,root,side*.156,0,0,[[-.221,.040,.041,side*.028],[-.188,.051,.048,side*.016],
      [-.147,.041,.044]],body,10,.66);
  }
  form(a,root,0,0,0,[[-.391,.135,.059],[-.376,.136,.062]],alternate,15,.68);
  const n=30;
  const at=(j:number,hem:boolean):V3=>{
    const t=Math.PI*2*j/n, wide=j%2===0?1:.881;
    return [Math.cos(t)*(hem?.240:.133)*wide,hem?-.784+j%2*.007:-.390,
      Math.sin(t)*(hem?.133:.062)*wide];
  };
  for(let j=0;j<n;j++){
    const k=(j+1)%n,cloth=j%5===0?alternate:body;
    a.quad(at(k,true),at(j,true),at(j,false),at(k,false),cloth);
  }
  // Waistband dart and a small side bow, neither part of a copied pattern.
  a.oval(.079,-.388,-.061,.027,.017,.013,alternate,8,5);
  a.oval(.108,-.379,-.061,.027,.018,.014,alternate,8,5);
  a.tube([.089,-.392,-.07],[.097,-.433,-.086],.007,alternate,7);
}
function foldedEdit(a:Atelier,tone:number){
  const main=cotton[tone%cotton.length], rule=cotton[(tone+3)%cotton.length];
  for(let j=0;j<2;j++){
    form(a,root,j*.019,.055*j,j*.017,[[0,.157,.104],[.023,.171,.112],[.051,.158,.108]],j===0?rule:main,14,.44);
    a.block(root,j*.019,.055*j+.026,-.104+j*.017,.286,.011,.014,j===0?main:rule);
  }
}
function editRail(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,rod=y+1.52;
  a.block(b,0,y+.080,0,w-.049,.136,d-.064,ink);
  for(const k of [-1,1]){
    a.block(b,k*(w*.5-.088),y+.843,0,.061,1.56,.475,wood);
    a.block(b,k*(w*.5-.089),y+.169,0,.093,.046,d-.141,brass);
    const face=rotated(b,0,k*.313,w,k>0?Math.PI:0);
    a.block(face,0,y+1.627,0,w-.232,.183,.050,mulberry);
    a.block(face,0,y+1.528,-.014,w-.257,.017,.030,led);
    if(number===1||number===4)
      mill.print.suppliedSign(kidfoliaUnit,a,face,0,y+1.625,-.029,.151);
  }
  a.tube(locate(b,-w*.449,rod,0),locate(b,w*.449,rod,0),.016,brass,8);
  for(let j=0;j<6;j++){
    const u=(j-2.5)*(w-.248)/6,tone=(j+number*2)%colors.length;
    const dress=(number>=4)===(j%6!==2&&j%6!==5);
    if(dress)c.put('KIDFOLIA pleated dress '+tone,p=>kidfoliaPleated(p,tone,true),b,u,rod,0,1,1,1,(j%3-1)*.148);
    else {
      const long=j%2===0;
      c.put('KIDFOLIA knit polo '+tone+' '+long,p=>kidfoliaPolo(p,tone,long),b,u,rod,0,1,1,1,(j%3-1)*.176);
    }
  }
}
function editorialTable(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width,base=y+.759;
  a.block(b,0,y+.085,0,w-.053,.144,d-.077,ink);
  a.block(b,0,y+.426,0,w-.062,.619,d-.055,wood);
  a.block(b,0,base-.023,0,w-.025,.047,d-.041,cream);
  const face=rotated(b,0,-d*.5+.027,w);
  a.block(face,0,y+.402,0,1.05,.284,.05,mulberry);
  mill.print.suppliedSign(kidfoliaUnit,a,face,0,y+.410,-.029,.247);
  for(let j=0;j<3;j++){
    const u=(j-1)*w*.269,tone=(number+j*2)%colors.length;
    if(j===1){
      a.block(b,u,base+.023,0,.594,.046,.489,mulberry);
      a.block(b,u,base+.243,0,.041,.4,.039,brass);
      a.block(b,u,base+.407,.021,.163,.247,.115,dressing);
      c.put('KIDFOLIA occasion sample '+tone,p=>kidfoliaPleated(p,tone,false),b,u,base+.625,-.014,.73,.73,.73,number%2?-.13:.13);
    } else {
      a.block(b,u,base+.031,0,.684,.062,.487,j===0?ecru:mulberry);
      for(const k of [-1,1])c.put('KIDFOLIA folded knit '+tone,p=>foldedEdit(p,tone),b,u+k*.178,base+.064,0,.87,.87,.87,k*.131);
    }
  }
}
function editorialDivider(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i;
  a.block(b,0,y+1.07,0,b.width,2.14,d,mulberry);
  for(const k of [-1,1]){
    const f=rotated(b,0,k*(d*.5-.011),b.width,k>0?Math.PI:0);
    a.block(f,0,y+1.089,0,b.width-.16,1.82,.018,cream);
    mill.print.suppliedSign(kidfoliaUnit,a,f,0,y+1.379,-.012,.72);
    // Material swatches, not substitute labels or copied seasonal ads.
    for(let j=0;j<5;j++)a.block(f,(j-2)*.349,y+.667,-.007,.309,.108+(j%3)*.018,.012,cotton[j]);
    a.block(f,0,y+.433,-.006,b.width-.665,.019,.012,brass);
  }
}
export function kidfoliaItem(c:Joinery,i:Item):boolean{
  if(c.s.id!==kidfoliaUnit)return false;
  if(i.kind==='rail'){editRail(c,i);return true;}
  if(i.kind==='plinth'){editorialTable(c,i);return true;}
  if(i.kind==='screen'){editorialDivider(c,i);return true;}
  return false;
}
