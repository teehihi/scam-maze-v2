// Three individual chops at different points in cooking. Centre x/z in
// metres relative to the charcoal bed, cut direction, width/depth, glaze.
export const chops=[
  [-.104,-.07,-.44,1.32,1.19,[.87,.65,.49]],
  [.067,-.059,.25,1.17,1.42,[1,.90,.79]],
  [-.011,.082,2.79,1.53,1.09,[.76,.53,.45]],
];
const cx=-1.067,cz=.012;
const clip=v=>Math.min(1,Math.max(0,v));
const heat=(x,z)=>Math.max(...chops.map(([px,pz])=>Math.max(0,1-Math.hypot(px-x,pz-z)*6.8)));

// Generate thermal stains against actual grate coordinates. Higher-contact
// zones take a sticky browner deposit; smooth worn ends retain a steel glint.
export async function weatherGrill(doc,sharp) {
  const root=doc.getRoot();
  const cart=root.listNodes().find(n=>n.getName()==='RiceKitchen').getMesh();
  const primary=cart.listPrimitives().find(p=>p.getMaterial().getName()==='Seasoned grate');
  const pos=primary.getAttribute('POSITION');
  const uv=new Float32Array(pos.getCount()*2);
  for(let i=0;i<pos.getCount();i++){
    const [x,,z]=pos.getElement(i,[]);
    uv[2*i]=(x-cx)*2+.5;
    uv[2*i+1]=(z-cz)*2+.5;
  }
  primary.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
  const size=256,albedo=Buffer.alloc(size*size*3),mask=Buffer.alloc(size*size*3);
  let seed=1447;
  const noise=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=(i/size-.5)*.5,z=(j/size-.5)*.5;
    const oil=.42+.18*Math.sin(91*x+45*z)+.19*Math.sin(207*z-32*x)+.14*Math.sin(104*x-321*z);
    const contact=heat(x,z);
    const scrub=clip((Math.max(Math.abs(x),Math.abs(z))-.145)*13);
    const crust=clip((oil+.62*noise()-.34+contact*.33)*1.55)*(1-.7*scrub);
    const steel=82+38*scrub-55*crust+21*(noise()-.5)-23*contact;
    const off=3*(i+size*j);
    albedo[off]=Math.max(8,steel+16*crust);
    albedo[off+1]=Math.max(6,steel+3*crust);
    albedo[off+2]=Math.max(6,steel-13*crust);
    mask[off]=255;
    mask[off+1]=255*clip(.68+.15*crust-.24*scrub+.16*noise());
    mask[off+2]=255*clip(.6+.36*scrub-.32*crust);
  }
  async function bake(data,label){
    return doc.createTexture('Grate '+label).setMimeType('image/jpeg').setImage(
      await sharp(data,{raw:{width:size,height:size,channels:3}}).jpeg({quality:84}).toBuffer());
  }
  primary.getMaterial().setBaseColorFactor([1,1,1,1]).setBaseColorTexture(await bake(albedo,'heat'))
    .setRoughnessFactor(.74).setMetallicRoughnessTexture(await bake(mask,'oil'));
  // Dark recesses, ashy faces; only a hint of red at the bottom of the bed.
  for(const p of cart.listPrimitives()) {
    if(!['Sweet ember','Burnt charcoal','Patinated iron'].includes(p.getMaterial().getName()))continue;
    const position=p.getAttribute('POSITION'),normal=p.getAttribute('NORMAL');
    const rgb=new Float32Array(3*position.getCount());
    for(let i=0;i<position.getCount();i++){
      const [x,y,z]=position.getElement(i,[]);
      const vertical=normal.getElement(i,[])[1];
      const h=clip((y-.62)*7);
      const gray=.30+.45*h+.22*vertical+.13*Math.sin(19*x+43*z);
      const tarnish=clip(h*heat(x-cx,z-cz));
      rgb.set([clip(gray+.18*tarnish),clip(gray),clip(gray-.07*tarnish)],3*i);
    }
    p.setAttribute('COLOR_0',doc.createAccessor().setType('VEC3').setArray(rgb).setBuffer(root.listBuffers()[0]));
  }
}

// A continuous material-space warp across meat, glaze and fibres. Applied to the
// three uncut display pieces only, never the player's portion geometry. Translate
// old normals through the inverse transpose so bark still catches grazing light.
function heatWarp(k,x,y,z) {
  const [px,pz,angle,w,d]=chops[k], c=Math.cos(angle),s=Math.sin(angle);
  const u=((x-cx-px)*c-(z-cz-pz)*s)/.057;
  const v=((x-cx-px)*s+(z-cz-pz)*c)/.049;
  const curl=(u*u+.45*v*v);
  const ridge=.5*Math.cos(u*4.6-k)+.5*Math.sin(v*4.23+.71);
  const shoulder=[.10*v+.07*ridge, -.14*v+.11*ridge, -.20*v+.075*Math.sin(v*5)][k];
  const fat=[-.09*u+.05*ridge,.13*u-.04*ridge,-.12*u*u+.09*ridge][k];
  const a=.057*w*(u*(1+shoulder)+.09*(v*v-.3));
  const b=.049*d*(v*(1+fat)+.11*(u*u-.4));
  const bend=[.0039,.0021,.0053][k]*curl;
  const thick=[.85,1.05,.75][k];
  return [cx+px+c*a+s*b,.797+(y-.797)*thick+bend+.0017*ridge,cz+pz-s*a+c*b];
}

export function seasonPork(doc,scene) {
  const base=doc.getRoot().listBuffers()[0];
  const pieces=[[],[],[]];
  const floor=[Infinity,Infinity,Infinity];
  const step=.00005;
  const diff=(a,b)=>a.map((v,i)=>(v-b[i])/step);
  function cross([x,y,z],[a,b,c]){return [y*c-z*b,z*a-x*c,x*b-y*a];}
  for (const node of scene.listChildren()) {
    if(!node.getMesh()) continue;
    if(node.getTranslation().some(v=>Math.abs(v)>1e-5)) throw Error('Expected flattened, metre-space pork LOD');
    for(const p of node.getMesh().listPrimitives()){
      const pos=p.getAttribute('POSITION'), normal=p.getAttribute('NORMAL');
      const tint = p.getAttribute('COLOR_0') ?? doc.createAccessor().setType('VEC3')
        .setArray(new Float32Array(pos.getCount()*3).fill(1)).setBuffer(base);
      for(let i=0;i<pos.getCount();i++) {
        const [x,y,z]=pos.getElement(i,[]);
        if(x>-.795) continue;
        const ranges=chops.map(([a,b])=>Math.hypot(x-cx-a,z-cz-b));
        const k=ranges.indexOf(Math.min(...ranges));
        const q=heatWarp(k,x,y,z);
        pieces[k].push([pos,i]);
        floor[k]=Math.min(floor[k],q[1]);
        const dx=diff(heatWarp(k,x+step,y,z),q);
        const dy=diff(heatWarp(k,x,y+step,z),q);
        const dz=diff(heatWarp(k,x,y,z+step),q);
        const [nx,ny,nz]=normal.getElement(i,[]);
        const a=cross(dy,dz),b=cross(dz,dx),c=cross(dx,dy);
        const n=a.map((v,j)=>v*nx+b[j]*ny+c[j]*nz);
        const length=Math.hypot(...n);
        if(length>1e-6) normal.setElement(i,n.map(v=>v/length));
        pos.setElement(i,q);
        const mark=Math.pow(Math.max(0,Math.cos((q[0]-cx)*2*Math.PI/.021)),3);
        const crust=.71+.22*Math.sin(q[0]*168+q[2]*94)+.07*Math.sin(q[2]*321);
        const scorch=clip(.06+.29*mark*crust+.14*crust-.12*ny);
        const col=tint.getElement(i,[]);
        for(let j=0;j<3;j++) col[j]*=chops[k][5][j]*(1-scorch);
        tint.setElement(i,col);
      }
      p.setAttribute('COLOR_0',tint);
    }
  }
  const counts=pieces.map(v=>v.length);
  if(!counts.every(n=>n===counts[0] && n>500)) throw Error('Missing or split chop: '+counts.join(','));
  // Each piece touches the grate even when its edges curl up from heat.
  for(const [k,points] of pieces.entries()) for(const [attr,i] of points) {
    const q=attr.getElement(i,[]);
    q[1]+=.7958-floor[k];
    attr.setElement(i,q);
  }
  console.info('grate: three distinct chops, vertices',counts,'floor offsets',floor.map(y=>(.7958-y).toFixed(4)));

}
