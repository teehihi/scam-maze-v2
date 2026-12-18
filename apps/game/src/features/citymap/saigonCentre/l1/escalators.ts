import { Atelier, Finish, glass, light, locate, paint, steel, type Skin, type V3 } from '../atelier';
import { BANK_HALF, COMB, GROUND, LANE, type Flight } from '../plan';

const gasket=paint(0x242325,Finish.enamel,.67);
const belt=paint(0x1e1e20,Finish.enamel,.41,.064);
const skirt=steel(0x8c8e8b,.336), lip=steel(0xbcc3c4,.242);
const champagne=steel(0xb69b76,.319), dark=steel(0x494744,.431);
const edge=glass(0x4d8f87,.51);
const marker=paint(0xefad1a,Finish.enamel,.394,.147,.057);
const exitLamp=light(0xe1f4ff,1.74);
const steelWeb=steel(0x7e8182,.417);
const ceramic=paint(0x232323,Finish.enamel,.278);

/** All ribs belong to the same moving solid as the step. Motion remains on
 * the original instance matrix. Tooth spacing matches the comb below. */
const teeth=112,span=1.046,tooth=span/teeth;
export function stepEdges(a:Atelier,pitch:number){
  const l=-pitch*.5,r=pitch*.5;
  for(let k=0;k<teeth;k++){
    const z=-span/2+(k+.5)*tooth,half=.257*tooth;
    const p=(x:number,y:number,s:number):V3=>[x,y,z+s*half];
    a.quad(p(l+.029,-.0009,1),p(r,-.0009,1),p(r,-.0009,-1),p(l+.029,-.0009,-1),steelWeb);
    a.quad(p(l-.0085,-.196,1),p(l-.0085,-.028,1),p(l-.0085,-.028,-1),p(l-.0085,-.196,-1),skirt);
    for(const s of [-1,1]){
      const start=s<0?r:l+.029,stop=s<0?l+.029:r;
      a.quad(p(start,-.0057,s),p(stop,-.0057,s),p(stop,-.0009,s),p(start,-.0009,s),dark);
    }
  }
  for(const s of [-1,1]){
    a.box(0,-.0028,s*.526,pitch,.005,.008,dark);
    a.box(l-.008,-.103,s*.539,.004,.149,.016,marker);
    a.box(l-.008,-.104,s*.556,.004,.182,.012,dark);
  }
  a.box(l+.029,-.002,0,.003,.005,1.053,gasket);
  a.box(l-.008,-.026,0,.006,.004,1.106,dark);
}

/** Folded steel landing plate with two service hatches, recessed
 * bolts and interleaved comb fingers on the original plate datum. */
export function landing(a:Atelier,f:Flight,end:number,s:number,enter:boolean){
  const {bank:b,half}=f,v=s*LANE,y=GROUND.y;
  const u=(delta:number)=>end*(half+delta);
  const plate=paint(0x9f9f9c,Finish.landingPlate,.379,.61);
  a.block(b,u(-.042),y+.019,v,.476,.004,1.188,dark);
  for(const side of [-1,1]){
    const z=v+side*.286;
    a.block(b,u(-.043),y+.021,z,.443,.004,.568,plate);
    for(const fastener of [-1,1]){
      for(const dv of [-.248,.242]){
        const [x,h,q]=locate(b,u(-.043+fastener*.188),y+.023,z+side*dv);
        a.round(x,h,q,.009,.002,gasket,10);
        a.round(x,h+.0008,q,.0064,.0026,lip,8);
        a.box(x,h+.0024,q,.007,.0006,.0018,dark,.21);
      }
    }
    a.block(b,u(-.043),y+.022,v+side*.581,.465,.005,.011,lip);
    a.block(b,u(.183),y+.022,z,.009,.006,.56,lip);
    a.block(b,u(-.294),y+.026,z,.029,.008,.557,dark);
  }
  for(let k=0;k<teeth;k++){
    const dz=-span/2+k*tooth;
    a.block(b,u(-.361),y+.031,v+dz,.064,.009,.0041,marker);
    a.block(b,u(-.306),y+.031,v+dz,.048,.006,.0037,skirt);
  }
  // A textured anti-slip mat inside the existing entrance markings.
  a.rug(b,u(.64),y+.012,v,.875,1.686,paint(0x3d3d3e,Finish.entryMat,.809));
  for(const side of [-1,1]){
    a.block(b,u(.64),y+.012,v+side*.839,.875,.004,.008,skirt);
    a.block(b,u(.64+side*.43),y+.012,v,.011,.005,1.681,skirt);
  }
  // Emergency stop in a cast housing beside the moving outer return.
  const z=v+s*.652;
  a.block(b,u(.213),y+.114,z+s*.116,.176,.216,.132,dark);
  const face=(height:number)=>locate(b,u(.217),y+height,z+s*.122);
  a.tube(face(.216),face(.229),.049,marker,24);
  a.tube(face(.229),face(.243),.028,gasket,20);
  a.tube(face(.243),face(.257),.036,paint(0xbb3028,Finish.enamel,.25),22,.041);
  a.block(b,u(.447),y+.086,z,.027,.146,.169,ceramic);
  const lens=(d:number)=>locate(b,u(d),y+.091,z);
  a.tube(lens(.458),lens(.462),.058,skirt,22);
  a.tube(lens(.462),lens(.465),.047,gasket,22);
  const icon=light(enter?0x48e493:0xf84725,1.21);
  if(enter){
    for(const side of [-1,1])a.beam(locate(b,u(.468),y+.111,z),locate(b,u(.468),y+.086,z+side*.026),.006,.007,icon);
    a.block(b,u(.468),y+.087,z,.006,.044,.008,icon);
  }else a.block(b,u(.468),y+.091,z,.006,.009,.054,icon);
}

/** Continuous moulded return over a steel guide, keeping the existing
 * centre line. The lower straight run hides inside the skirt. */
export function returnWheel(a:Atelier,f:Flight,end:number,z:number,pane:Skin) {
  const h=GROUND.y+.63,u=end*f.half;
  const b=f.bank;
  const radial=(t:number,r:number,v=0):V3=>[
    b.dx*end*r*Math.sin(t)-b.dz*v,r*Math.cos(t), b.dz*end*r*Math.sin(t)+b.dx*v,
  ];
  const at=(theta:number,offset:number,v=0):V3=>
    locate(b,u+end*(.431+offset)*Math.sin(theta),h+(.443+offset)*Math.cos(theta),z+v);
  const sections=[
    [-.037,-.039],[-.032,-.048],[-.019,-.0525],[.018,-.0525],[.028,-.048],
    [.034,-.04],[.037,-.019],[.037,.019],[.034,.04],[.028,.048],[.018,.0525],
    [-.019,.0525],[-.032,.048],[-.037,.039],[-.037,-.039],
  ];
  const weights=sections.map((_,k)=>{
    const l=sections[(k+sections.length-2)%(sections.length-1)],r=sections[(k+1)%(sections.length-1)];
    const dr=r[1]-l[1],dv=l[0]-r[0],n=Math.hypot(dr,dv);
    return [dr/n,dv/n];
  });
  const centre=locate(b,u,h,z);
  const n=44;
  for(let j=0;j<n;j++){
    const t0=(end>0?j:n-j)*Math.PI/n,t1=t0+end*Math.PI/n;
    const p=(k:number,t:number)=>at(t,sections[k][0],sections[k][1]);
    const norm=(k:number,t:number)=>radial(t,weights[k][0],weights[k][1]);
    for(let k=1;k<sections.length;k++){
      a.quad(p(k-1,t0),p(k,t0),p(k,t1),p(k-1,t1),belt,
        [(k-1)*.019,t0*.437,k*.019,t1*.437],norm(k-1,t0),norm(k,t0),norm(k,t1),norm(k-1,t1));
    }
    a.quad(centre,at(t0,-.056),at(t1,-.056),centre,pane);
    a.quad(at(t0,-.062,-.009),at(t1,-.062,-.009),at(t1,-.062,.009),at(t0,-.062,.009),edge);
    a.quad(at(t0,-.052,-.031),at(t1,-.052,-.031),at(t1,-.052,.031),at(t0,-.052,.031),lip);
    for(const s of [-1,1]){
      a.quad(at(t0,-.036,s*.032),at(t1,-.036,s*.032),at(t1,-.057,s*.032),at(t0,-.057,s*.032),skirt);
    }
  }
}

/** Stepped kick plate, dry joints, clamping disks and access fasteners.
 * The glass has a single transparent surface with solid laminated edges. */
export function sidePanel(a:Atelier,f:Flight,s:number,sign:number,z:number) {
  const {bank:b,length}=f;
  const pos=(distance:number,dy:number,v=0)=>{
    const [u,y]=f.at(distance);
    return locate(b,u,y+dy,z+v);
  };
  for(const [l,r] of [[0,COMB],[COMB,length-COMB],[length-COMB,length]]){
    const n=Math.ceil((r-l)/1.94),pitch=(r-l)/n;
    const outer=sign===s;
    for(const face of [-1,1]){
      const line=(height:number,v:number,w:number,t:number,skin:Skin)=>
        a.beam(pos(l,height,face*v),pos(r,height,face*v),w,t,skin,l);
      line(.204,.014,.012,.023,skirt);
      line(1.042,.034,.009,.007,champagne);
      line(.116,.092,.004,.014,lip);
      if(face===-sign){
        line(.056,.095,.007,.033,gasket);
        line(.072,.097,.008,.006,skirt);
      }
    }
    for(let j=0;j<n;j++){
      const centre=l+(j+.5)*pitch;
      for(const side of [-1,1]){
        const d=centre+side*.388*pitch;
        a.tube(pos(d,.258,-.017),pos(d,.258,.017),.027,skirt,16);
        for(const face of [-1,1]){
          a.tube(pos(d,.258,face*.016),pos(d,.258,face*.022),.0214,lip,16);
          a.tube(pos(d,.258,face*.022),pos(d,.258,face*.0226),.0054,dark,6);
        }
        a.tube(pos(d,.097,-sign*.091),pos(d,.097,-sign*.095),.008,lip,8);
      }
      const seam=l+(j+1)*pitch-.008;
      a.beam(pos(seam,.207,.003),pos(seam,.994,.003),.014,.01,edge);
      if(outer){
        const exterior=sign*(BANK_HALF+.003-Math.abs(z));
        const x0=centre-.5*pitch+.005,x1=centre+.5*pitch-.005;
        a.quad(pos(x0,-.78,exterior),pos(x1,-.78,exterior),
          pos(x1,-.254,exterior),pos(x0,-.254,exterior),skirt,[0,0,pitch,.526]);
        a.beam(pos(x0,-.273,exterior),pos(x1,-.273,exterior),.005,.017,champagne);
        a.beam(pos(x0,-.73,exterior),pos(x1,-.73,exterior),.009,.029,lip);
        for(const d of [x0+.064,x1-.064])for(const h of [-.338,-.678]){
          a.tube(pos(d,h,exterior),pos(d,h,exterior+sign*.008),.011,skirt,10);
        }
      }
    }
  }
}

export function undercarriage(a:Atelier,f:Flight) {
  const {bank,length}=f;
  const lo=COMB,hi=length-COMB;
  const at=(s:number,z:number,h:number)=>{
    const [u,y]=f.at(s);
    return locate(bank,u,y+h,z);
  };
  const panels=Math.ceil((hi-lo)/1.32);
  for(let k=0;k<panels;k++){
    const l=lo+(hi-lo)*k/panels+.006,r=lo+(hi-lo)*(k+1)/panels-.006;
    for(const z of [-1.221,0,1.221]){
      const w=z===0?.778:.361;
      a.quad(at(l,z-w,-.842),at(r,z-w,-.842),at(r,z+w,-.842),at(l,z+w,-.842),
        z===0?champagne:lip,[0,0,1.32,2*w]);
      for(const s of [-1,1])a.beam(at(l,z+s*w,-.847),at(r,z+s*w,-.847),.013,.017,skirt);
    }
    a.beam(at(l,-1.629,-.84),at(l,1.629,-.84),.011,.005,dark);
    for(const s of [-1,1])a.beam(at(l,s*1.563,-.86),at(r,s*1.563,-.86),.023,.01,exitLamp);
  }
}
