import { Finish, locate, paint, type Atelier, type RectUV, type Skin, type V3 } from './atelier';
import { form } from './forms';
import type { Bay } from './geometry';

// Tabletop resin dispenser modelled from the supplied reference. The basting,
// garnishes and grill are part of the prop, not playable food or a light source.
export const grillStampUV: RectUV=[4/512,1-380/512,124/512,1-260/512];
const iron=paint(0x38312d,Finish.gogiPanel,.66,.22);
const edge=paint(0x514137,Finish.gogiVessel,.54,.22);
const ember=paint(0xe5712e,Finish.gogiVessel,.84,0,.56);
const inner=paint(0x322119,Finish.gogiPanel,.87);
const drip=paint(0x985334,Finish.gogiVessel,.56);
const fat=paint(0xe3a776,Finish.gogiVessel,.57);
const glaze=paint(0xad522e,Finish.gogiGrillGlaze,.46);
const crust=paint(0x99613e,Finish.gogiVessel,.61);
const eye=paint(0x2f150e,Finish.gogiVessel,.48);
const cheeks=paint(0xda8470,Finish.gogiVessel,.67);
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
    [.038,.129,.087],[.04,.124,.084]],iron,48,.64);
  form(a,b,u,y,v,[[.035,.132,.089],[.041,.132,.089],[.044,.129,.086]],edge,48,.64,false);
  // Rim, handles and slate ribs. The holes in the lateral handles and the
  // folded-paper slot are drawn as voids, not dark rectangles painted on top.
  for(const k of [-1,1]){
    const grip=(t:number) => pos(k*(.124+.027*Math.sin(t)),.032,Math.cos(t)*.0245);
    for(let i=0;i<14;i++)
      a.tube(grip(i*Math.PI/14),grip((i+1)*Math.PI/14),.0046,iron,9);
    const x=k*.094;
    for(const j of [-1,1]){
      const xx=x+j*.012, z=-.086*Math.pow(1-Math.pow(Math.abs(xx)/.132,2/.64),.64/2);
      a.block(b,u+xx,y+.021,v+z,.011,.014,.004,inner);
      a.block(b,u+xx,y+.02,v+z-.0023,.007,.008,.0016,ember);
    }
  }
  for(let i=-9;i<=9;i++){
    const x=i*.0125,len=.156*Math.sqrt(1-(x/.133)**4);
    a.block(b,u+x,y+.046,v,.007,.008,len,edge);
  }
  a.face(b,u,y+.020,v-.090,.072,.028,paint(0xffffff,Finish.gogiPropPaper,.81),grillStampUV);
  // Two layers form the sides so the seating-facing edge shows marbled fat
  // under a caramelised seam instead of looking like a uniformly brown box.
  const edgeProfile=[[.045,.101,.057],[.051,.109,.064],[.058,.116,.067],
    [.073,.119,.070],[.086,.118,.070],[.092,.116,.0685],[.097,.114,.067],
    [.102,.110,.065],[.105,.107,.063]];
  function crustSide(i:number,j:number):V3 {
    const [h,rx,rz]=edgeProfile[j],t=i*Math.PI/32;
    const waviness=Math.sin(7*t+.4)*.0014*Math.sin(Math.PI*j/8);
    return pos((rx+waviness)*ph(Math.cos(t),.63),h+waviness*.83,(rz+waviness)*ph(Math.sin(t),.63));
  }
  patch(64,5,crustSide,fat,true,true);
  patch(64,3,(i,j)=>crustSide(i,j+5),drip,true,true);
  const n=64, slotZ=.012;
  function onRing(j:number,i:number):V3 {
    const t=i*Math.PI*2/n;
    const [rx,rz,h,z,e]=[[.107,.063,.105,0,.63],[.097,.053,.113,0,.67],
      [.062,.034,.115,.004,.57],[.059,.013,.108,slotZ,.35],[.056,.011,.094,slotZ,.35]][j];
    const nib=j===0||j===4?0:Math.sin(5*t+.2)*.00115+Math.cos(11*t)*.0008;
    return [(rx+nib)*ph(Math.cos(t),e),h+nib*.85,z+(rz+nib)*ph(Math.sin(t),e)];
  }
  const lid=(i:number,j:number)=>pos(...onRing(j,i));
  patch(n,3,lid,glaze,true,true,(i,j)=>{
    const p=onRing(j,i);return [p[0]/.214+.5,p[2]/.126+.5];
  });
  patch(n,1,(i,j)=>pos(...onRing(j+3,i)),crust,true,true);
  a.block(b,u,y+.086,v+slotZ,.113,.003,.024,inner);
  for(const k of [-1,1]){
    a.oval(...pos(k*.024,.078,-.070),.0070,.008,.0032,eye,16,8);
    a.oval(...pos(k*.045,.065,-.069),.0082,.0053,.0026,cheeks,16,8);
  }
  const smile=(i:number) => pos((i/10-.5)*.028,.067-.0065*Math.sin(i*Math.PI/10),-.0706);
  for(let i=0;i<10;i++) a.tube(smile(i),smile(i+1),.00155,eye,8);
  // Restrained highlights: cast decorative scallion and sesame, all firmly
  // on the sculpted top, in front of (never across) the tissue opening.
  const green=paint(0x647140,Finish.gogiVessel,.61);
  const sesame=paint(0xe8c691,Finish.gogiVessel,.72);
  for(const [i,[x,z]] of [[-.031,-.023],[.016,-.024],[.042,-.016],[-.055,-.011]].entries()){
    const p=(t:number)=>pos(x+.0055*Math.cos(t),.116+.0008*Math.sin(i),z+.0038*Math.sin(t));
    for(let k=0;k<10;k++) a.tube(p(k*Math.PI/5),p((k+1)*Math.PI/5),.00115,green,5);
  }
  for(let i=0;i<10;i++){
    const x=Math.sin(i*2.37)*.076,z=-.021-.017*(.5+.5*Math.cos(i*3.11));
    a.oval(...pos(x,.114,z),.00215,.0009,.0011,sesame,8,5,i*.67);
  }
  const garlic=paint(0xe2bd85,Finish.gogiVessel,.62);
  for(const [x,z,tilt] of [[-.109,-.062,.2],[-.094,-.073,-.37]])
    a.oval(...pos(x,.052,z),.009,.0065,.007,garlic,16,8,tilt);
  for(let i=0;i<3;i++){
    const red=paint([0xc9753b,0xd78f4d,0xb95334][i],Finish.gogiVessel,.55);
    a.oval(...pos(.103+.005*i,.048+.003*i,-.060-.001*i),.011,.0035,.008,red,18,7,.26);
  }
  const tissue=(i:number,j:number):V3=>{
    const s=i/24*2-1,f=j/18;
    const ribs=.018*Math.sin(7.7*s+.37+.62*f)+.005*Math.sin(14.9*s+.69*f);
    const waviness=.008*Math.sin(5.3*s+.7)+.003*Math.sin(14*s);
    return pos(s*(.050+.033*f)-.009*f,.087+f*(.105-.019*s+waviness),
      slotZ+.004*Math.sin(s*8)*(1-f)+f*(.027+ribs));
  };
  patch(24,18,tissue,paper);
}
