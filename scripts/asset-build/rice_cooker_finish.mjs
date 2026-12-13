// Model-specific metre-space UVs: one rice bed, not repeated plates.
// All texture data below is generated offline, with no external imagery.
export async function cookerSurfaces(glb,sharp) {
  const root=glb.getRoot();
  const material=name=>root.listMaterials().find(m=>m.getName()===name);
  const texture=(name,data,type='image/jpeg')=>glb.createTexture(name).setMimeType(type).setImage(data);
  const uv=(name,project)=>{
    for(const node of root.listNodes()) for(const part of node.getMesh()?.listPrimitives()??[]) {
      if(part.getMaterial().getName()!==name)continue;
      const pos=part.getAttribute('POSITION'),coords=new Float32Array(pos.getCount()*2);
      for(let i=0;i<pos.getCount();i++)coords.set(project(...pos.getElement(i,[])),2*i);
      part.setAttribute('TEXCOORD_0',glb.createAccessor().setType('VEC2').setArray(coords).setBuffer(root.listBuffers()[0]));
    }
  };
  const clamp=v=>Math.max(0,Math.min(1,v));
  let seed=91826;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const paint=async(title,n,f,quality=79)=>{
    const bytes=Buffer.alloc(n*n*3);
    for(let i=0;i<n*n;i++){
      const rgb=f((i%n)/n,Math.floor(i/n)/n);
      for(let c=0;c<3;c++)bytes[3*i+c]=Math.max(0,Math.min(255,rgb[c]));
    }
    return texture(title,await sharp(bytes,{raw:{width:n,height:n,channels:3}}).jpeg({quality}).toBuffer());
  };
  uv('Cooker inox',(x,y,z)=>[clamp((x+.74)/.49),clamp((1.05-y+.09*z)/.56)]);
  const metal=material('Cooker inox');
  const grain=Array.from({length:192},()=>rnd()-.5);
  metal.setBaseColorTexture(await paint('Brushed shell',192,(u,v)=>{
    const l=234+grain[Math.floor(u*192)]*22+6*Math.sin(u*34+v*2)+5*(rnd()-.5);
    return [l,l,l-2];
  })).setMetallicRoughnessTexture(await paint('Contact polish',192,(u,v)=>{
    const marks=Math.exp(-((v-.21)**2)/.004)*Math.exp(-((u-.5)**2)/.02);
    return [255,211+grain[Math.floor(u*192)]*39-30*marks+(rnd()-.5)*13,242];
  })).setRoughnessFactor(.50);
  uv('Cook switch',(x,y)=>[clamp((x+.533)/.072),clamp((.974-y)/.081)]);
  const label=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="200">
    <rect width="180" height="200" fill="#232329"/><g font-family="DejaVu Sans" font-weight="bold" text-anchor="middle" fill="#fff9ea">
    <rect x="22" y="31" width="39" height="12" rx="5" fill="#991d13"/><rect x="119" y="31" width="39" height="12" rx="5" fill="#ffa429"/>
    <text x="42" y="65" font-size="20">NẤU</text><text x="138" y="65" font-size="20">HÂM</text>
    <text x="42" y="82" font-size="13">COOK</text><text x="138" y="82" font-size="13">WARM</text></g></svg>`);
  material('Cook switch').setBaseColorTexture(texture('Cook Warm',await sharp(label).png({palette:true,colors:48}).toBuffer(),'image/png'));
  uv('Oiled wood',(x,y,z)=>[clamp(.5+x/.09),clamp((z+.075)/.27)]);
  material('Oiled wood').setBaseColorTexture(await paint('Wood pores',128,(u,v)=>{
    const f=u+.018*Math.sin(9*v+.5*u)+.045*Math.sin(17*u+v*4);
    const a=11*Math.sin(f*126)+8*Math.sin(f*244)+19*(rnd()-.5)+26*Math.exp(-((v-.32)**2)/.036);
    return [156+a,97+a*.93,48+a*.71];
  }));
  const size=224, height=new Float32Array(size*size);
  // Elliptical top grains produce a normal field in addition to the
  // actual undulating surface and ridgeline grains made in Blender.
  for(let i=0;i<7600;i++){
    const x=rnd()*size,y=rnd()*size,t=rnd()*Math.PI,c=Math.cos(t),s=Math.sin(t);
    for(let j=Math.floor(y)-3;j<=y+3;j++)for(let k=Math.floor(x)-3;k<=x+3;k++){
      if(k<0||j<0||k>=size||j>=size)continue;
      const a=(k-x)*c+(j-y)*s,b=(j-y)*c-(k-x)*s;
      height[j*size+k]=Math.max(height[j*size+k],1-a*a/7-b*b/1.44);
    }
  }
  uv('Steamed rice',(x,y,z)=>[clamp((x+.649)/.304),clamp((z+.19)/.304)]);
  const rice=material('Steamed rice');
  rice.setBaseColorTexture(await paint('Broken grains',size,(u,v)=>{
    const i=Math.round(v*size)*size+Math.round(u*size),l=192+56*height[i]+8*rnd();
    return [l+7,l+3,l-12];
  })).setNormalTexture(await paint('Grain ridges',size,(u,v)=>{
    const i=Math.round(v*size)*size+Math.round(u*size);
    return [128+88*((height[i-1]??0)-(height[i+1]??0)),128+88*((height[i+size]??0)-(height[i-size]??0)),244];
  },71)).setNormalScale(.68);
}
