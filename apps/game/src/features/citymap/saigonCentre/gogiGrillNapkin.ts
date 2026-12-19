import { Finish, locate, paint, type Atelier, type RectUV, type Skin, type V3 } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';

// Glazed ceramic dispenser: molded grill motifs and painted accents.
// Only the tissue is paper; the grill insert has no live ember or light.
export const grillStampUV: RectUV=[4/512,1-380/512,124/512,1-260/512];
const tray=paint(0x352a24,Finish.gogiCeramicTray,.34);
const edge=paint(0x584134,Finish.gogiCeramicTray,.37);
const inlay=paint(0x995326,Finish.gogiCeramicTray,.43);
const inner=paint(0x322119,Finish.gogiPanel,.87);
const ceramic=paint(0xedb47b,Finish.gogiGrillBelly,.29);
const glaze=paint(0xaf5d34,Finish.gogiGrillGlaze,.45);
const slot=paint(0x88512e,Finish.gogiCeramicTray,.39);
const eye=paint(0x3a261d,Finish.gogiVessel,.49);
const cheeks=paint(0xdba28c,Finish.gogiVessel,.63);
const paper=paint(0xf5efe2,Finish.gogiPaper,.95);
const ph= (x:number,e=.61)=>Math.sign(x)*Math.pow(Math.abs(x),e);

export function grillNapkin(a: Atelier,b: Bay,u: number,y: number,v: number) {
  const pos=(x:number,h:number,z:number):V3=>locate(b,u+x,y+h,v+z);
  // Build normals from the curved chart rather than giving each quad a
  // flat highlight. The open mesh keeps the folded paper thin at its edge.
  function patch(cols:number,rows:number,at:(i:number,j:number)=>V3,skin:Skin,
    flip=false,loop=false,chart?:(i:number,j:number)=>readonly [number,number]) {
    const n=(i:number,j:number):V3=>{
      const l=at(loop?(i+cols-1)%cols:Math.max(0,i-1),j);
      const r=at(loop?(i+1)%cols:Math.min(cols,i+1),j);
      const p=at(i,Math.max(0,j-1)),q=at(i,Math.min(rows,j+1));
      const x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2];
      const xx=q[0]-p[0],yy=q[1]-p[1],zz=q[2]-p[2];
      const v:V3=[y*zz-z*yy,z*xx-x*zz,x*yy-y*xx];
      const k=(flip?-1:1)/(Math.hypot(...v)||1);
      return [v[0]*k,v[1]*k,v[2]*k];
    };
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const ids:[number,number][]=flip?[[i+1,j],[i,j],[i,j+1],[i+1,j+1]]:[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
      const [p,q,r,t]=ids.map(([x,y])=>at(x,y)), [A,B,C,D]=ids.map(([x,y])=>n(x,y));
      const uv=chart?ids.map(([x,y])=>chart(x,y)) as [ReturnType<typeof chart>,ReturnType<typeof chart>,ReturnType<typeof chart>,ReturnType<typeof chart>]:undefined;
      a.quad(p,q,r,t,skin,undefined,A,B,C,D,uv);
    }
  }
  a.shade(b,u,y-.008,v,.292,.194,.54);
  a.shade(b,u,y-.007,v,.239,.16,.37);
  form(a,b,u,y,v,[[.003,.118,.077],[.01,.122,.082],[.032,.132,.088],
    [.038,.129,.087],[.04,.124,.084]],tray,48,.64);
  form(a,b,u,y,v,[[.035,.132,.089],[.041,.132,.089],[.044,.129,.086]],edge,48,.64,false);
  // Rim, handles and slate ribs. The holes in the lateral handles and the
  // folded-paper slot are drawn as voids, not dark rectangles painted on top.
  for(const k of [-1,1]){
    const grip=(t:number) => pos(k*(.124+.027*Math.sin(t)),.032,Math.cos(t)*.0245);
    for(let i=0;i<14;i++)
      a.tube(grip(i*Math.PI/14),grip((i+1)*Math.PI/14),.0046,tray,9);
    const x=k*.094;
    for(const j of [-1,1]){
      const xx=x+j*.012, z=-.086*Math.pow(1-Math.pow(Math.abs(xx)/.132,2/.64),.64/2);
      a.block(b,u+xx,y+.021,v+z,.011,.014,.004,inner);
      a.block(b,u+xx,y+.02,v+z-.0023,.007,.008,.0016,inlay);
    }
  }
  for(let i=-9;i<=9;i++){
    const x=i*.0125,len=.156*Math.sqrt(1-(x/.133)**4);
    a.block(b,u+x,y+.046,v,.007,.008,len,edge);
  }
  a.face(b,u,y+.020,v-.090,.072,.028,paint(0xffffff,Finish.gogiPropPaper,.81),grillStampUV);
  // The mould is amber-glazed ceramic, with a shallow fired band below
  // the roasted lid. Its silhouette still reads as a cut of meat.
  const edgeProfile=[[.045,.098,.054],[.049,.106,.062],[.056,.116,.067],
    [.065,.120,.071],[.076,.119,.071],[.087,.118,.071],[.095,.117,.071],
    [.101,.114,.068],[.106,.110,.066],[.109,.107,.064]];
  function ridge(t:number){
    return .0023*Math.sin(4*t+.37)+.0021*Math.sin(7*t-.8)+.0013*Math.sin(11*t+1.07);
  }
  function crustSide(i:number,j:number):V3 {
    const [h,rx,rz]=edgeProfile[j],t=i*Math.PI/40;
    const taper=Math.sin(Math.PI*j/18),d=ridge(t)*taper;
    const frontWeight=Math.max(0,-Math.sin(t));
    const faceEase=Math.max(0,1-Math.abs(Math.cos(t))*1.8)*frontWeight;
    const wide=1+.026*Math.sin(t-.7)-.024*Math.cos(3*t);
    const x=(rx+d*.66)*ph(Math.cos(t),.59)*wide+.0028*taper*Math.sin(t+.8);
    const z=(rz+d*(.75-.51*faceEase))*ph(Math.sin(t),.59)+.00155*Math.cos(2*t)*taper;
    return pos(x,h+d*(.49+.32*Math.cos(t)),z);
  }
  patch(80,9,crustSide,ceramic,true,true,(i,j)=>[i/80,j/9]);
  const n=80, slotZ=.012;
  function onRing(j:number,i:number):V3 {
    const t=i*Math.PI*2/n;
    if(j===0){
      const p=crustSide(i,9),x=p[0]-b.x,z=p[2]-b.z;
      return [x*b.dx+z*b.dz-u,p[1]-y,-x*b.dz+z*b.dx-v];
    }
    const [rx,rz,h,z,e]=[
      [.107,.064,.109,0,.59],[.103,.059,.115,.001,.61],[.094,.052,.119,.001,.66],
      [.081,.043,.119,.003,.67],[.071,.034,.118,.006,.65],[.063,.025,.116,.008,.55],
      [.059,.014,.111,slotZ,.38],[.056,.012,.094,slotZ,.35],
    ][j];
    const amp=[0,.67,.88,.98,.91,.61,.22,.08][j];
    const lobes=ridge(t)*amp*.31+(Math.sin(2*t+.4)+.7*Math.sin(5*t+2.6))*amp*.00083;
    const x=(rx+lobes*.42)*ph(Math.cos(t),e)*(1+.019*Math.sin(t-.45))+.004*Math.sin(t+.8)*(1-j/7);
    const zz=z+(rz+lobes*.36)*ph(Math.sin(t),e);
    // Shallow parallel ribs are molded into the glazed lid, not painted
    // muscle fibers. Fade at the sculpted rim and at the tissue opening.
    const field=(x/.214+.5)*4.9+(zz/.128+.5)*1.02;
    const lane=field-Math.floor(field+.5);
    const groove=Math.exp(-lane*lane*98)*.00165*[0,.48,.76,1,.92,.69,.26,0][j];
    return [x,h+lobes-groove,zz];
  }
  const lidRings=Array.from({length:8},(_,j)=>Array.from({length:n+1},(_,i)=>onRing(j,i)));
  const sample=(j:number,i:number)=>lidRings[j][i];
  const lid=(i:number,j:number)=>pos(...sample(j,i));
  patch(n,6,lid,glaze,true,true,(i,j)=>{
    const p=sample(j,i);return [p[0]/.214+.5,p[2]/.128+.5];
  });
  patch(n,1,(i,j)=>pos(...sample(j+6,i)),slot,true,true);
  a.block(b,u,y+.086,v+slotZ,.113,.003,.024,inner);
  for(const k of [-1,1]){
    a.oval(...pos(k*.024,.079,-.0717),.0067,.0076,.0027,eye,16,8);
    a.oval(...pos(k*.045,.066,-.0707),.0081,.0050,.00165,cheeks,16,8);
  }
  const smile=(i:number) => pos((i/10-.5)*.028,.067-.0065*Math.sin(i*Math.PI/10),-.0731);
  for(let i=0;i<10;i++) a.tube(smile(i),smile(i+1),.00155,eye,8);
  // Trace the lid itself to seat the sesame and onion pieces; they
  // stay in contact even where the scalloped rim rises near the slot.
  function topAt(x:number,z:number){
    for(let j=0;j<6;j++)for(let i=0;i<n;i++){
      const A=sample(j,i),B=sample(j,i+1),C=sample(j+1,i+1),D=sample(j+1,i);
      for(const [a,b,c] of [[A,B,C],[A,C,D]]){
        const ax=a[0]-c[0],az=a[2]-c[2],bx=b[0]-c[0],bz=b[2]-c[2];
        const det=ax*bz-az*bx;
        if(Math.abs(det)<1e-8)continue;
        const u=((x-c[0])*bz-(z-c[2])*bx)/det,v=(ax*(z-c[2])-az*(x-c[0]))/det;
        if(u>=-.0001&&v>=-.0001&&u+v<=1.0001)return c[1]+u*(a[1]-c[1])+v*(b[1]-c[1]);
      }
    }
    return .110;
  }
  const green=paint(0x65784b,Finish.gogiCeramicTray,.4);
  const sesame=paint(0xe4c39a,Finish.gogiCeramicTray,.42);
  for(const [i,[x,z]] of [[-.031,-.023],[.016,-.024],[.042,-.016],[-.055,-.011],[.007,-.041]].entries()){
    const p=(t:number) => {
      const xx=x+.0055*Math.cos(t),zz=z+.0038*Math.sin(t);
      return pos(xx,topAt(xx,zz)+.0010+.00022*Math.sin(i),zz);
    };
    for(let k=0;k<12;k++)a.tube(p(k*Math.PI/6),p((k+1)*Math.PI/6),.00115,green,6);
  }
  for(let i=0;i<17;i++){
    const x=Math.sin(i*2.37)*.077,z=-.020-.024*(.5+.5*Math.cos(i*3.11));
    a.oval(...pos(x,topAt(x,z)+.0011,z),.00215,.00092,.0011,sesame,8,5,i*.67);
  }
  // One small ruffled lettuce cluster underneath the rear-left corner.
  // The blade is a creased, asymmetrical sheet with lobes, not green beads.
  const greens=[paint(0x769451,Finish.gogiCeramicTray,.4),paint(0x617a42,Finish.gogiCeramicTray,.42),
    paint(0x93a965,Finish.gogiCeramicTray,.41)];
  for(let k=0;k<3;k++){
    const cx=-.080+k*.019;
    patch(14,9,(i,j)=>{
      const s=i/7-1,f=j/9,width=(.024+Math.sin(k)*.004)*Math.sin(Math.PI*f*.87);
      const frill=(.0041*Math.sin(s*13+k*1.7)+.0028*Math.sin(s*26-4*f))*f*Math.abs(s);
      return pos(cx+s*width-.014*f,.054+.063*f-.017*Math.abs(s)*f+frill,
        .054+.027*f+.005*Math.sin(s*8+k)*f);
    },greens[k]);
  }
  const garlic=paint(0xe2bd85,Finish.gogiCeramicTray,.38);
  for(const [x,z,tilt] of [[-.109,-.062,.2],[-.094,-.073,-.37]])
    a.oval(...pos(x,.052,z),.009,.0065,.007,garlic,16,8,tilt);
  for(let i=0;i<3;i++){
    const red=paint([0xc9753b,0xd78f4d,0xb95334][i],Finish.gogiCeramicTray,.39);
    a.oval(...pos(.103+.005*i,.048+.003*i,-.060-.001*i),.011,.0035,.008,red,18,7,.26);
  }
  const tissue=(i:number,j:number):V3=>{
    const s=i/24*2-1,f=j/18;
    const ribs=.018*Math.sin(7.7*s+.37+.62*f)+.005*Math.sin(14.9*s+.69*f);
    const waviness=.005*Math.sin(4.5*s+.62)+.0027*Math.sin(11*s);
    return pos(s*(.050+.033*f)-.009*f,.087+f*(.105-.019*s+waviness),
      slotZ+.004*Math.sin(s*8)*(1-f)+f*(.027+ribs));
  };
  patch(24,18,tissue,paper);
}
