// Local wear painted against the authored metre coordinates, not tiled noise.
// No shader cost or extra draw calls. Seeded so rebuilding is reproducible.
export async function workSurface(glb,sharp) {

  const root=glb.getRoot();
  const cart=root.listNodes().find(n=>n.getName()==='RiceKitchen').getMesh();
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const falloff=(d,w)=>clamp(1-Math.abs(d)/w);
  let seed=12345678;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  async function bake(name,frame) {
    const dim=frame?144:320;
    const prim=cart.listPrimitives().find(p=>p.getMaterial().getName()===name);
    const pos=prim.getAttribute('POSITION');
    const uv=new Float32Array(pos.getCount()*2);
    const pt=[];
    for(let i=0;i<pos.getCount();i++){
      const [x,y,z]=pos.getElement(i,pt);
      // Run the grain along the long edge of each fascia rather than
      // stretching a single texel across the short returns.
      const belt=!frame && y>.65 && y<.818;
      uv[2*i]=clamp(.5+(belt && Math.abs(x)>.754 && Math.abs(z)<.311 ? z : x)/1.6);
      // Reserve the centre third of the steel map for the full worktop, the
      // upper strip for metal edges. Aged rails receive unique wear.
      uv[2*i+1]=frame?clamp(1-y/1.62):
        belt ? .75+(.82-y)*1.4 : Math.abs(y-.837)<.005?(.5+z/1.6):clamp(.228-.122*y);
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
        if(frame){
          const dist=Math.min(
            Math.max(Math.abs(x)-.748,Math.abs(h-1.158)-.314)**2,
            Math.max(Math.abs(x)-.758,Math.abs(h-.496)-.323)**2
          )**.5;
          const edges=falloff(dist,.017);
          const chip=edges*clamp(6*(tiny-.23+.22*(wash-.5)));
          tint=.92+.116*wash+.038*tiny+.075*edges-.14*falloff(h-.25,.1);
          wear=chip*.58;
          rough=.56+.12*wash+tiny*.045-.21*chip;
        } else if(j/dim>.746) {
          const y=.82-(j/dim-.75)/1.4;
          const corner=falloff(Math.abs(x)-.74,.045);
          const seam=falloff(y-.663,.012)+falloff(y-.806,.009);
          const scuff=falloff(y-.73-.058*(x-.51),.0029)*falloff(x-.51,.091)
                     +falloff(y-.704+.035*(x+.48),.003)*falloff(x+.48,.051);
          tint=.923+.035*wash+.018*tiny+.10*brushed-.052*corner-.11*seam+.106*scuff;
          rough=.72+.17*brushed+.041*tiny+.09*corner+.12*seam-.23*scuff;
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
          rough=.61+.09*wash+.148*brushed+.04*tiny-.12*drag+.13*soil+.10*rings;
        }
        for(const [n,v] of [r,g,b].entries())color[off+n]=clamp((1-wear)*v*tint+wear*(204-n*15),0,255);
        mask[off]=255;
        mask[off+1]=clamp(rough)*255;
        mask[off+2]=255;
      }
    }
    async function texture(bytes,tag){
      return glb.createTexture(name+' '+tag).setMimeType('image/jpeg').setImage(
        await sharp(bytes,{raw:{width:dim,height:dim,channels:3}}).jpeg({quality:76,chromaSubsampling:'4:2:0'}).toBuffer());
    }
    material.setBaseColorFactor([1,1,1,1]).setBaseColorTexture(await texture(color,'work marks'));
    material.setRoughnessFactor(frame?.72:.60).setMetallicRoughnessTexture(await texture(mask,'satin wear'));
  }
  await bake('Oxidised aluminium',true);
  await bake('Rolled rim',false);
  // Use the fascia atlas for the folded sheet, sliding pull rails and
  // brushed stockpot instead of loading another texture or adding draws.
  const satin=cart.listPrimitives().find(p=>p.getMaterial().getName()==='Rolled rim').getMaterial();
  for(const node of root.listNodes()) for(const part of node.getMesh()?.listPrimitives()??[]) {
    if(part.getMaterial().getName()!=='Folded steel') continue;
    const mat=part.getMaterial();
    mat.setBaseColorFactor([.81,.84,.83,1]).setBaseColorTexture(satin.getBaseColorTexture())
      .setMetallicRoughnessTexture(satin.getMetallicRoughnessTexture()).setRoughnessFactor(.78);
    const pos=part.getAttribute('POSITION'), uv=new Float32Array(2*pos.getCount());
    for(let i=0;i<pos.getCount();i++) {
      const [x,y,z]=pos.getElement(i,[]);
      uv[2*i]=clamp(.5+(x+.36*z)/1.95);
      uv[2*i+1]=.848+.09*clamp((y-.70)*2.5+z*.5,-1,1);
    }
    part.setAttribute('TEXCOORD_0',glb.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
  }
}

// One printed atlas for all three sides. The short sides have their own
// two-row layout so the original game plates stay round on every face.
export async function printWrap(glb,sharp,assetDir) {
  const root=glb.getRoot();
  const cart=root.listNodes().find(n=>n.getName()==='RiceKitchen').getMesh();
  const prim=cart.listPrimitives().find(p=>p.getMaterial().getName()==='Printed vinyl');
  const pos=prim.getAttribute('POSITION');
  const uv=new Float32Array(pos.getCount()*2);
  const W=1120,H=256;
  for(let i=0;i<pos.getCount();i++){
    const [x,h,z]=pos.getElement(i,[]);
    const front=z>.309;
    uv[2*i]=(front?2+796*(.5+x/1.50):803+314*(.5-Math.sign(x)*z/.60))/W;
    uv[2*i+1]=(2+252*(.658-h)/.478)/H;
  }
  prim.setAttribute('TEXCOORD_0',glb.createAccessor().setType('VEC2').setArray(uv).setBuffer(root.listBuffers()[0]));
  const meals=[['pork','Sườn nướng','35.000'],['chicken','Gà chiên','30.000'],
    ['braised','Thịt kho trứng','30.000'],['egg','Trứng ốp la','20.000']];
  const text=(x,y,size,label)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-family="DejaVu Sans" font-weight="bold" font-size="'+size+'" fill="#fff9e9">'+label+'</text>';
  let art='<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="256">'+
    '<linearGradient id="ink" x2=".1" y2="1"><stop stop-color="#da3423"/><stop offset=".55" stop-color="#c52418"/><stop offset="1" stop-color="#a02117"/></linearGradient>'+
    '<rect width="1120" height="256" fill="url(#ink)"/>'+
    text(400,68,64,'CƠM BÌNH DÂN')+text(960,87,34,'CƠM BÌNH DÂN');
  for(const [i,[file,label,price]] of meals.entries()) {
    const bytes=await sharp(assetDir+'/'+file+'.webp').extract({left:40,top:14,width:240,height:216})
      .resize(164,130,{fit:'fill'}).png().toBuffer();
    const plate=(x,y,w,h)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+(w*.49)+'" ry="'+(h*.49)+'" fill="white"/>'+
      '<clipPath id="p'+x+'-'+y+'"><ellipse cx="'+x+'" cy="'+y+'" rx="'+(w*.48)+'" ry="'+(h*.48)+'"/></clipPath>'+
      '<image x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" clip-path="url(#p'+x+'-'+y+')" href="data:image/png;base64,'+bytes.toString('base64')+'"/>';
    const x=106+196*i;
    art+=plate(x,139,156,119)+text(x,220,19,label)+text(x,244,23,price)+plate(890+(i%2)*139,133+Math.floor(i/2)*77,100,76);
  }
  const atlas=await sharp(Buffer.from(art+'</svg>')).resize(1036,237).jpeg({quality:71}).toBuffer();
  prim.getMaterial().setBaseColorTexture(glb.createTexture('S06 menu').setMimeType('image/jpeg').setImage(atlas));
}
