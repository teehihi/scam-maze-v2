import { axis, Finish, light, locate, paint, steel, veneer, type Atelier, type V3 } from './atelier';
import type { Joinery } from './casework';
import { rotated, type Item } from './fit';
import { form } from './forms';
import type { Scheme } from './shopStyles';

export const blokoniqUnit='L3-24';
export const balimiuUnit='L3-25';

const root=axis(0,0);
const birch=veneer(0xc6aa80), milk=paint(0xf1e8d5,Finish.stone,.58);
const calm=paint(0xf1dfcb,Finish.enamel,.56), edge=steel(0x9a8e79,.55);
const lamp=light(0xffecd9,1.39);
const toyInk=paint(0x3a505c,Finish.enamel,.54), rust=paint(0xaa644b,Finish.enamel,.48);
const leaf=paint(0x729185,Finish.enamel,.55), gold=paint(0xd5ad60,Finish.enamel,.56);
const plum=paint(0x745f72,Finish.enamel,.50), mauve=paint(0xad8c9e,Finish.enamel,.53);
const sage=paint(0xa1b39a,Finish.enamel,.52);
const brikMaterials=[leaf,rust,gold];
const rainColours=[0xc69ba9,0x91afad,0xd9b272,0xa69ab4,0xa7b58d,0xd7b6a5];
const textile=(value:number)=>paint(value,Finish.textile,.76);

export function blokoniqScheme(s:Scheme):Scheme {
  return {...s,fascia:toyInk,logo:0xf2e7d3,trim:edge,lining:milk,end:leaf,floor:milk,
    cabinetry:birch,top:milk,backing:toyInk,lamp,fabric:textile(0xd3b7a5)};
}
export function balimiuScheme(s:Scheme):Scheme {
  return {...s,fascia:plum,logo:0xf2e7d3,trim:edge,lining:milk,end:mauve,floor:milk,
    cabinetry:birch,top:calm,backing:sage,lamp,fabric:textile(0xc5abbb),swatch:rainColours};
}

/** Puzzle-like wedges and tongue profiles rather than branded stud blocks.
 * The station, low houses and bridge each have different assembled silhouettes. */
function wedge(a:Atelier,x:number,y:number,z:number,w:number,d:number,h:number,material:typeof milk){
  const l=x-w/2,r=x+w/2,n=z-d/2,f=z+d/2;
  const a0:V3=[l,y,n],a1:V3=[x,y+h,n],a2:V3=[r,y,n],b0:V3=[l,y,f],b1:V3=[x,y+h,f],b2:V3=[r,y,f];
  a.quad(a0,a1,a2,a2,material);
  a.quad(b2,b1,b0,b0,material);
  a.quad(a0,b0,b1,a1,material);
  a.quad(a1,b1,b2,a2,material);
}
export function blokoniqTown(a:Atelier,kind:number) {
  const colour=brikMaterials[kind%3];
  a.block(root,0,.019,0,.63,.038,.37,creamForTown);
  if(kind===1){
    // Short cantilever bridge assembled from layered beams, with clear opening.
    for(const k of [-1,1]){
      for(let h=0;h<3;h++)
        a.block(root,k*(.216-h*.034),.073+h*.067,0,.170,.069,.25,h%2?gold:colour);
      a.block(root,k*.214,.284,0,.137,.053,.26,rust);
    }
    a.block(root,0,.242,0,.431,.054,.29,leaf);
    a.block(root,0,.289,-.127,.465,.041,.043,toyInk);
    a.block(root,0,.289,.127,.465,.041,.043,toyInk);
    for(let j=-2;j<=2;j++)a.block(root,j*.082,.269,0,.01,.008,.243,edge);
    return;
  }
  const count=kind===2?2:1;
  for(let j=0;j<count;j++){
    const u=(j-(count-1)*.5)*.272,w=count===1?.378:.221;
    const h=.041+(kind===2?j*.051:.054);
    a.block(root,u,.086,0,w,.100,.262,leaf);
    for(let k=0;k<2;k++) {
      for(const side of [-1,1])
        a.block(root,u+side*(w*.36),h+.079+k*.066,0,w*.243,.066,.242,k===0?colour:gold);
      a.block(root,u,h+.080+k*.066,.093,w*.69,.065,.057,k===0?colour:gold);
    }
    const top=h+.212;
    a.block(root,u,top-.017,0,w+.003,.068,.277,colour);
    const roof=kind===2&&j===1?leaf:rust;
    wedge(a,u,top+.016,0,w+.066,.301,.119,roof);
    a.block(root,u-w*.266,top+.065,.057,.046,.117,.056,colour);
    a.block(root,u,h+.133,-.124,w*.167,.052,.012,toyInk);
    a.block(root,u,h+.133,-.132,w*.103,.029,.010,calm);
  }
}
const creamForTown=paint(0xdac7a5,Finish.stone,.73);
function cratePack(a:Atelier,tone:number){
  const colour=brikMaterials[tone%3];
  form(a,root,0,0,0,[[0,.153,.073],[.033,.169,.087],[.247,.164,.081],[.326,.128,.073]],calm,12,.33);
  a.block(root,0,.163,-.082,.239,.239,.02,colour);
  a.block(root,0,.073,-.095,.182,.042,.009,creamForTown);
  // Cut-paper kit graphic, using only original simple wedge and arch silhouettes.
  wedge(a,0,.174,-.101,.153,.009,.063,toyInk);
  for(const k of [-1,1])
    a.block(root,k*.058,.153,-.103,.049,.042,.005,toyInk);
  a.block(root,0,.171,-.103,.105,.015,.005,toyInk);
  a.block(root,0,.276,-.083,.144,.023,.009,toyInk);
  a.tube([-.042,.331,0],[.042,.331,0],.012,rust,8);
}

function brickCabinet(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  a.block(b,0,y+.14,0,w-.027,.276,d-.030,toyInk);
  a.block(b,0,y+.532,0,w-.116,.83,.064,leaf);
  for(const k of [-1,1]){
    a.block(b,k*(w*.5-.041),y+.475,0,.067,.929,d-.048,birch);
    const f=rotated(b,0,k*d*.245,w,k>0?Math.PI:0);
    for(let row=0;row<2;row++){
      const h=y+.302+row*.384;
      a.block(f,0,h-.022,0,w-.127,.045,d*.465,calm);
      a.block(f,0,h-.030,-d*.216,w-.176,.012,.024,row===0?rust:leaf);
      for(let j=0;j<7;j++){
        const u=(j-3)*(w-.182)/7,pick=(j+row+number+(k>0?2:0))%3;
        c.put('BLOKONIQ carton '+pick,p=>cratePack(p,pick),f,u,h+.002,-.048,1,1,1,((j+row)%3-1)*.14);
      }
    }
    mill.print.suppliedSign(blokoniqUnit,a,f,0,y+.142,-d*.254,.154);
  }
  const top=y+.966;
  a.block(b,0,top-.026,0,w-.022,.049,d-.022,milk);
  for(let j=0;j<3;j++){
    const u=(j-1)*(w-.263)/3,variant=(j+number)%3;
    a.block(b,u,top+.018,0,.918,.036,.616,variant===1?toyInk:variant===2?leaf:rust);
    c.put('BLOKONIQ built town '+variant,p=>blokoniqTown(p,variant),b,u,top+.037,-.014,1.11,1.11,1.11,number%2?.16:-.11);
  }
}

/** Small hooded rain shell. The open hood, overlapping front flap, cuffs
 * and slightly asymmetrical hem are modeled instead of a printed garment panel. */
export function balimiuRaincoat(a:Atelier,tone:number,tall:boolean){
  const shell=textile(rainColours[tone%rainColours.length]), lining=textile(0xeadacb);
  const trim=textile(rainColours[(tone+3)%rainColours.length]);
  const H=tall?.692:.571;
  // The bar crosses the hook at y=0. Fabric begins lower, on a real hanger.
  a.tube([.024,-.021,0],[.004,.007,0],.0048,edge,7);
  a.tube([.004,.007,0],[-.018,-.007,0],.0048,edge,7);
  a.tube([-.018,-.007,0],[0,-.062,0],.0048,edge,7);
  for(const k of [-1,1])
    a.beam([0,-.061,0],[k*.142,-.147,0],.025,.016,birch);
  const levels=[[-.115,.072],[-.157,.147],[-.239,.143],[-.349,.141],[-H+.017,.18],[-H,.177]];
  function at(j:number,x:number,k:number):V3 {
    const [y,w]=levels[j];
    return [w*x,y+.015*Math.sin(x*6+j*.39),k*(.039+.009*(1-x*x)+.006*Math.sin(j*.7+x*9))];
  }
  for(let j=1;j<levels.length;j++) {
    for(const k of [-1,1]){
      for(let n=0;n<5;n++){
        const left=(n-2.5)*.4,right=left+.4;
        const p=[at(j-1,left,k),at(j,left,k),at(j,right,k),at(j-1,right,k)] as const;
        if(k>0)a.quad(...p,j===levels.length-1?trim:shell);
        else a.quad(p[3],p[2],p[1],p[0],j===levels.length-1?trim:shell);
      }
    }
    for(const k of [-1,1]){
      const p=[at(j-1,k,-1),at(j,k,-1),at(j,k,1),at(j-1,k,1)] as const;
      if(k>0)a.quad(...p,shell);
      else a.quad(p[3],p[2],p[1],p[0],shell);
    }
  }
  const front=-.056;
  for(const k of [-1,1]){
    const cuff:V3=[k*(tall?.259:.235),-H*.74,.004];
    a.tube([k*.122,-.173,0],[k*.199,-H*.55,-.008],.047,shell,10,.038);
    a.tube([k*.199,-H*.55,-.008],cuff,.037,shell,10,.030);
    a.tube(cuff,[k*(tall?.263:.239),-H*.759,.006],.032,trim,10);
    a.face(root,k*.079,-H*.639,front,.061,.067,trim);
    a.block(root,k*.079,-H*.577,front,.072,.013,.007,lining);
  }
  a.block(root,.013,-(H+.114)*.5,front,.029,H-.129,.009,trim);
  for(let j=1;j<=4;j++)a.round(.024,-.132-j*(H-.191)/5,front-.006,.006,.005,edge,8);
  // Back hood scoop with contrasting lining and an oval face opening.
  for(let j=0;j<13;j++){
    const t=j*Math.PI/12,next=(j+1)*Math.PI/12;
    function hood(t:number,z:number):V3 {return [.073*Math.cos(t),-.146+.113*Math.sin(t),z];}
    a.quad(hood(t,.041),hood(next,.041),hood(next,.092),hood(t,.092),shell);
    a.tube(hood(t,.039),hood(next,.039),.008,lining,6);
    a.quad([0,-.146,.092],hood(next,.092),hood(t,.092),[0,-.146,.092],shell);
  }
  const drop=-.194;
  a.tube([-.079,drop,front-.002],[-.091,drop-.024,front-.002],.004,lining,6);
  a.tube([-.091,drop-.024,front-.002],[-.071,drop-.025,front-.002],.004,lining,6);
  a.tube([-.071,drop-.025,front-.002],[-.079,drop,front-.002],.004,lining,6);
}

function kidRail(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d,number}=i,w=b.width;
  const bar=y+1.478, crown=y+1.692;
  a.block(b,0,y+.086,0,w-.059,.149,d-.066,plum);
  for(const k of [-1,1]){
    a.block(b,k*(w*.5-.092),y+.874,0,.067,1.58,d-.30,birch);
    a.block(b,k*(w*.5-.092),y+.176,0,.089,.039,d-.126,edge);
    a.block(b,0,crown,k*.274,w-.169,.201,.039,number%2?mauve:sage);
    a.block(b,0,crown-.109,k*.27,w-.199,.015,.047,lamp);
    const side=rotated(b,0,-k*.281,w,k<0?Math.PI:0);
    mill.print.suppliedSign(balimiuUnit,a,side,0,crown,-.021,.146);
    a.tube(locate(b,-w*.434,bar,k*.282),locate(b,w*.434,bar,k*.282),.015,edge,8);
    for(let j=0;j<4;j++){
      const u=(j-1.5)*(w-.211)/4,tone=(j+number+(k>0?1:3))%rainColours.length,tall=j%2===0;
      c.put('BALIMIU raincoat '+tone+' '+tall,p=>balimiuRaincoat(p,tone,tall),b,u,bar,k*.282,
        1,1,1,(k>0?Math.PI:0)+(j%2?-.14:.13));
    }
  }
}

// Folded rain layers and paired boots, distinct from the next knitwear ranges.
function foldedShell(a:Atelier,tone:number){
  const m=textile(rainColours[tone%rainColours.length]);
  form(a,root,0,0,0,[[0,.139,.098],[.023,.151,.113],[.071,.152,.114],[.105,.128,.098]],m,16,.41);
  a.block(root,-.062,.075,-.103,.067,.036,.012,m);
  a.block(root,.062,.079,-.103,.091,.030,.011,calm);
}
function rainBoot(a:Atelier,tone:number){
  const m=paint(rainColours[tone%rainColours.length],Finish.enamel,.54);
  form(a,root,0,0,-.043,[[0,.052,.114],[.014,.054,.113],[.065,.051,.106],[.092,.042,.083]],m,16,.45);
  form(a,root,0,0,.034,[[.055,.049,.051],[.127,.046,.054],[.221,.057,.055],[.244,.058,.052]],m,16,.66);
  form(a,root,0,0,.034,[[.215,.050,.047],[.247,.049,.047]],plum,16,.66);
  a.block(root,0,.016,-.048,.093,.018,.193,plum);
  for(const side of [-1,1])a.block(root,side*.048,.177,.049,.009,.017,.026,calm);
}
function kidTable(c:Joinery,i:Item){
  const {a,y,mill}=c,{b,depth:d}=i,w=b.width;
  a.block(b,0,y+.353,0,w-.035,.70,d-.034,sage);
  a.block(b,0,y+.705,0,w-.024,.045,d-.021,calm);
  for(const k of [-1,1]){
    a.block(b,0,y+.412,k*(d*.5-.012),w-.263,.402,.03,plum);
    mill.print.suppliedSign(balimiuUnit,a,b,0,y+.414,k*(d*.5+.009),.261,k>0);
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.256,v=k*.360,h=y+.75+j*.063;
      a.block(b,u,y+.732+j*.029,v,.62,.034+j*.058,.514,j===1?sage:birch);
      const tone=j+(k>0?2:1);
      for(const side of [-1,1]){
        const x=u+side*.124;
        if(j===1)c.put('BALIMIU rain boot '+tone,p=>rainBoot(p,tone),b,x,h,v,1,1,1,k>0?Math.PI:-.19);
        else c.put('BALIMIU folded shell '+tone,p=>foldedShell(p,tone),b,x+side*.031,h,v,1,1,1,side*.08);
      }
    }
  }
}
export function familyPairItem(c:Joinery,i:Item){
  if(c.s.id===blokoniqUnit&&i.kind==='cabinet') {brickCabinet(c,i);return true;}
  if(c.s.id!==balimiuUnit)return false;
  if(i.kind==='rail')kidRail(c,i);
  else if(i.kind==='plinth')kidTable(c,i);
  else return false;
  return true;
}
