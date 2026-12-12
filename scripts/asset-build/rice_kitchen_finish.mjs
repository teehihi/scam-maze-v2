// Local wear painted against the authored metre coordinates, not tiled noise.
// No shader cost or extra draw calls. Seeded so rebuilding is reproducible.
export async function workSurface(glb,sharp) {
  const dim=384;
  const root=glb.getRoot();
  const cart=root.listNodes().find(n=>n.getName()==='RiceKitchen').getMesh();
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const falloff=(d,w)=>clamp(1-Math.abs(d)/w);
  let seed=12345678;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  async function bake(name,enamel) {
    const prim=cart.listPrimitives().find(p=>p.getMaterial().getName()===name);
    const pos=prim.getAttribute('POSITION');
    const uv=new Float32Array(pos.getCount()*2);
    const pt=[];
    for(let i=0;i<pos.getCount();i++){
      const [x,y,z]=pos.getElement(i,pt);
      uv[2*i]=clamp(.5+x/1.6);
      // Reserve the centre third of the steel map for the full worktop, the
      // upper strip for metal edges. Painted panels receive unique wear.
      uv[2*i+1]=enamel?clamp(1-y/1.62):
        Math.abs(y-.837)<.005?(.5+z/1.6):clamp(.228-.122*y);
    }
    prim.setAttribute('TEXCOORD_0',glb.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
    const mask=Buffer.alloc(dim*dim*3), color=Buffer.alloc(dim*dim*3);
    const material=prim.getMaterial();
    const [r,g,b]=material.getBaseColorFactor().map(v=>Math.pow(v,1/2.2)*255);
    for(let j=0;j<dim;j++) {
      const brushed=noise()-.5;
      for(let i=0;i<dim;i++) {
        const off=3*(i+j*dim);
        const x=(i/dim-.5)*1.6,z=(j/dim-.5)*1.6,h=(1-j/dim)*1.62;
        const tiny=noise()-.5;
        const wash=.5+.2*Math.sin(47*x+30*z)+.16*Math.sin(15*x-37*z)+.14*Math.sin(27*x+17*z);
        let tint=1,wear=0,rough=0;
        if(enamel){
          const dist=Math.min(
            Math.max(Math.abs(x)-.7145,Math.abs(h-.503)-.2625)**2,
            Math.max(Math.abs(x)-.747,Math.abs(h-1.487)-.0795)**2
          )**.5;
          const edges=falloff(dist,.017);
          const chip=edges*clamp(6*(tiny-.23+.22*(wash-.5)));
          tint=.92+.116*wash+.038*tiny+.075*edges-.14*falloff(h-.25,.1);
          wear=chip*.58;
          rough=.56+.12*wash+tiny*.045-.21*chip;
        } else {
          const corner = (x0,z0) => Math.max(Math.abs(x-x0)-.112,Math.abs(z-z0)-.11);
          const edge=Math.max(Math.abs(x)-.783,Math.abs(z)-.328);
          const pan=Math.min(corner(.343,-.144),corner(.616,-.144),corner(.343,.127),corner(.616,.127));
          const pot=Math.hypot(x+.497,z+.038);
          const stacks=Math.min(Math.hypot(x+.189,z-.175),Math.hypot(x-.053,z-.145));
          const drag=falloff(z+.2,.06)*falloff(x,.28);
          const rings=falloff(Math.hypot(x-.084,z+.132)-.063,.004)*(.46+wash);
          const soil=Math.max(falloff(edge,.023),falloff(pan,.03),falloff(pot-.17,.021),falloff(stacks-.076,.020));
          tint=.945+.046*wash+.052*tiny+.06*brushed-.24*soil-.060*rings;
          rough=.49+.12*wash+.125*brushed+.045*tiny-.17*drag+.13*soil+.10*rings;
        }
        for(const [n,v] of [r,g,b].entries())color[off+n]=clamp((1-wear)*v*tint+wear*(204-n*15),0,255);
        mask[off]=255;
        mask[off+1]=clamp(rough)*255;
        mask[off+2]=255;
      }
    }
    async function texture(bytes,tag){
      return glb.createTexture(name+' '+tag).setMimeType('image/jpeg').setImage(
        await sharp(bytes,{raw:{width:dim,height:dim,channels:3}}).jpeg({quality:81,chromaSubsampling:'4:2:0'}).toBuffer());
    }
    material.setBaseColorFactor([1,1,1,1]).setBaseColorTexture(await texture(color,'work marks'));
    material.setRoughnessFactor(enamel?.76:.60).setMetallicRoughnessTexture(await texture(mask,'satin wear'));
  }
  await bake('Green enamel',true);
  await bake('Rolled rim',false);
}
