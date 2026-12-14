import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const grainNoise=(x:number,y:number)=>Math.sin(x*4.4+Math.sin(y*.086)*2.1)*.51+
  Math.sin(x*9.8+Math.sin(y*.224+x*.62))*.30+Math.cos(x*1.21+y*.08)*.19;
function bambooMaterials(){
  const size=64, length=128, base=new Uint8Array(size*length*4), normal=new Uint8Array(base.length);
  const rough=new Uint8Array(base.length);
  for(let y=0;y<length;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4, g=grainNoise(x*.35,y*.51);
    const long=grainNoise(x*.13,y*.071), highlight=1+.23*g+.12*long;
    base.set([151*highlight,102*highlight,53*highlight,255],i);
    normal.set([128+21*(g-grainNoise((x+1)*.35,y*.51)),128+9*(g-grainNoise(x*.35,(y+1)*.51)),251,255],i);
    const r=177+31*g;rough.set([r,r,r,255],i);
  }
  function map(pixels:Uint8Array,color=false){
    const texture=new T.DataTexture(pixels,size,length);
    texture.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
    texture.generateMipmaps=true;
    texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.needsUpdate=true;
    return texture;
  }
  const albedo=map(base,true), details=map(normal), tooth=map(rough);
  return [0xf5daaa,0xc19b6d,0xdfc09d].map(color=>new T.MeshStandardMaterial({
    name:'bamboo-grain',color,map:albedo,normalMap:details,normalScale:new T.Vector2(.35,.35),
    roughness:.92,roughnessMap:tooth,
  }));
}
function bambooStick(length:number,material:T.Material){
  const rings=[[0,.00118],[.006,.00132],[.024,.00147],[.72,.00203],[.965,.00219],[.988,.00206],[1,.00165]] as const;
  const p:number[]=[],uv:number[]=[],idx:number[]=[];
  for(const [fraction,r] of rings)for(let n=0;n<=16;n++){
    const a=n/16*2*Math.PI, exponent=.70+.26*(1-fraction);
    const c=Math.cos(a),s=Math.sin(a);
    p.push(Math.sign(c)*Math.abs(c)**exponent*r,(fraction-.5)*length,Math.sign(s)*Math.abs(s)**exponent*r);
    uv.push(n/16,fraction);
  }
  for(let j=0;j<rings.length-1;j++)for(let n=0;n<16;n++){
    const a=j*17+n,b=a+17;idx.push(a,b,a+1,b,b+1,a+1);
  }
  for(let n=1;n<15;n++){const top=(rings.length-1)*17;idx.push(0,n,n+1,top,top+n+1,top+n);}
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return shadow(new T.Mesh(g,material));
}
const shadow=(m:T.Mesh)=>{m.castShadow=true;m.receiveShadow=true;return m;};
export function brushedSteel(color=0x9faaa8,roughness=.44){
  const steel=new T.MeshPhysicalMaterial({
    name:'satin-inox-directional',color,roughness,metalness:.94,anisotropy:.27,
  });
  steel.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vBrushedSteel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrushedSteel=position;');
    s.fragmentShader='varying vec3 vBrushedSteel;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec2 detail=vec2(atan(vBrushedSteel.x,vBrushedSteel.z)*.048,vBrushedSteel.y);
      float footprint=max(fwidth(detail.x),fwidth(detail.y));
      float filterGrain=1.-smoothstep(.00020,.0012,footprint);
      float grind=sin(detail.x*7150.+1.8*sin(detail.x*1930.))*filterGrain;
      float fineScuffs=pow(.5+.5*sin(detail.x*1720.+2.*sin(detail.y*65.)),8.)*filterGrain;
      vec2 printCoord=(detail-vec2(-.035,.076))*vec2(138.,184.);
      float ridges=.5+.5*sin(42.*length(printCoord+vec2(.28*sin(printCoord.y*2.),0.)));
      float prints=(1.-smoothstep(.65,1.30,length(printCoord)))*ridges*filterGrain;
      vec2 stain = (detail-vec2(.065,.043))*vec2(111.,202.);
      float waterMark=(smoothstep(.57,.76,length(stain))-smoothstep(.93,1.13,length(stain)))*.58;
      roughnessFactor=clamp(roughnessFactor+.043*grind+.031*fineScuffs+.062*prints+.068*waterMark,.26,.64);
      diffuseColor.rgb*=.972+.025*grind-.046*waterMark-.019*prints;`);
  };
  steel.customProgramCacheKey=()=> 'rice-satin-inox-physical-v2';
  return steel;
}
function ring(r:number,width:number,y:number,material:T.Material){
  const obj=shadow(new T.Mesh(new T.TorusGeometry(r,width,8,40),material));
  obj.rotation.x=-Math.PI/2;obj.position.y=y;
  return obj;
}
// Two concentric steel skins, with per-cell perforations and 0.9 mm
// return faces along each opening. The mouths and rims remain hollow.
export function perforatedCaddy(){
  const r=.048,h=.119,thick=.0009,w=2*Math.PI*r;
  const pos:number[]=[], indices:number[]=[], normals:number[]=[], uv:number[]=[];
  const point=(x:number,y:number,rr:number,facing:number)=>{
    const a=x/r,i=pos.length/3;
    pos.push(Math.sin(a)*rr,y,Math.cos(a)*rr);normals.push(Math.sin(a)*facing,0,Math.cos(a)*facing);uv.push(x/w,y/h);
    return i;
  };
  const width=w/18,cell=.0166,lower=.008,pr=.00325,n=18*5;
  const side=(a:number,b:number,c:number,d:number,rev:boolean)=>{
    if(rev)indices.push(a,c,b,c,d,b);else indices.push(a,b,c,c,b,d);
  };
  for(const rr of [r,r-thick]){
    const facing=rr===r?1:-1;
    // Each cell has a single round hole and skins that follow the actual
    // barrel radius. Never span the whole unwrapped sheet with a triangle.
    for(let row=0;row<6;row++)for(let col=0;col<18;col++){
      const cx=(col+.5)*width,cy=lower+(row+.5)*cell;
      const edge=Math.atan2(cell,width);
      const angles=[...Array.from({length:16},(_,i)=>i*Math.PI/8),edge,Math.PI-edge,Math.PI+edge,2*Math.PI-edge]
        .sort((a,b)=>a-b);
      const layer=angles.map(a=>{
        const dx=Math.cos(a),dy=Math.sin(a);
        const scale=Math.min(width*.5/Math.max(.00001,Math.abs(dx)),cell*.5/Math.max(.00001,Math.abs(dy)));
        return [point(cx+dx*scale,cy+dy*scale,rr,facing),point(cx+dx*pr,cy+dy*pr,rr,facing)];
      });
      for(let j=0;j<layer.length;j++){
        const [a,b]=layer[j], [c,d]=layer[(j+1)%layer.length];
        side(a,b,c,d,facing===1);
      }
      if(facing>0){
        const hole=angles.map(a=>{
          const x=cx+Math.cos(a)*pr,y=cy+Math.sin(a)*pr;
          const u=point(x,y,r,0),v=point(x,y,r-thick,0);
          const theta=x/r,xn=-Math.cos(a),yn=-Math.sin(a);
          normals.splice(u*3,3,Math.cos(theta)*xn,yn,-Math.sin(theta)*xn);
          normals.splice(v*3,3,Math.cos(theta)*xn,yn,-Math.sin(theta)*xn);
          return [u,v];
        });
        for(let j=0;j<hole.length;j++){
          const [a,b]=hole[j],[c,d]=hole[(j+1)%hole.length];side(a,b,c,d,false);
        }
      }
    }
    for(const [lo,hi] of [[0,lower],[lower+6*cell,h]]) for(let i=0;i<n;i++){
      const a=point(w*i/n,lo,rr,facing),b=point(w*i/n,hi,rr,facing);
      const c=point(w*(i+1)/n,lo,rr,facing),d=point(w*(i+1)/n,hi,rr,facing);
      side(a,b,c,d,facing===1);
    }
  }
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));mesh.setIndex(indices);
  mesh.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const steel=brushedSteel(0xc3c7c6,.34),dark=brushedSteel(0x929998,.47);
  steel.side=T.DoubleSide;
  steel.envMapIntensity=.86;
  const caddy=new T.Group();caddy.name='Ống đũa inox · lỗ xuyên';
  caddy.add(shadow(new T.Mesh(mesh,steel)),ring(r-.0004,.0021,h,steel),ring(r-.001,.0021,.003,steel));
  // Stamped bottom insert with an elevated seating ring and rounded seam.
  const baseProfile=[
    [0,.002],[.037,.002],[.042,.0025],[.045,.003],[.0465,.0041],
    [.0468,.006],[.0464,.0071],[.043,.0073],[.041,.0075],[0,.0075],
  ].map(([rr,y])=>new T.Vector2(rr,y));
  caddy.add(shadow(new T.Mesh(new T.LatheGeometry(baseProfile,72),dark)));
  const divider=new T.Mesh(new T.BoxGeometry(.0836,.065,.0016),steel);
  divider.position.set(0,.040,-.004);divider.name='Low satin inner separator';
  caddy.add(shadow(divider));
  const wood=bambooMaterials();
  // Two separate compartments in the packing layout, not geometry through
  // geometry. Negative Z holds staggered pairs; positive Z has three thin
  // spoon slots with clearance through the rolled rim and above it.
  const stickSlots=[
    [-.018,-.034],[-.006,-.035],[.006,-.035],[.018,-.033],
    [-.025,-.022],[-.012,-.023],[.001,-.023],[.014,-.023],[.026,-.021],
    [.002,-.011],
  ];
  for(const [i,[x,z]] of stickSlots.entries()){
    const length=[.191,.204,.194,.216,.189,.201,.208,.196,.212,.199][i], stalk=bambooStick(length,wood[i%3]);
    stalk.name='caddy-chopstick-'+i;
    stalk.position.set(x,.0075+length/2,z);
    // Tiny variations rather than randomly crossing the utensil lanes.
    stalk.rotation.set((i%2?.007:-.006),i*.55,(i%3-1)*.008);
    caddy.add(stalk);
  }
  const cutlery=caddyCutlery();
  for(let i=0;i<3;i++){
    const spoon=new T.Group();
    spoon.name='caddy-spoon-'+i;
    spoon.add(shadow(new T.Mesh(cutlery.handle.clone(),cutlery.material)),
      shadow(new T.Mesh(cutlery.bowl.clone(),cutlery.material)));
    spoon.position.set([-.006,.006,-.004][i],-.008,.004+.017*i);
    spoon.rotation.set(.018,0,(i%2?.011:-.011));
    spoon.scale.y=[1.01,.99,1.04][i];
    caddy.add(spoon);
  }
  cutlery.bowl.dispose();
  cutlery.handle.dispose();
  return caddy;
}
// A local, low-resolution reflection fill keeps polished metal readable under
// the awning without requiring a second scene render or a static highlight.
export function smallTableReflection() {
  const width = 64, height = 32;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const up = -Math.cos(Math.PI * (y + .5) / height);
    for (let x = 0; x < width; x++) {
      const angle = Math.PI * 2 * (x + .5) / width;
      const sky = T.MathUtils.smoothstep(up, -.12, .64);
      const opening = T.MathUtils.smoothstep(Math.cos(angle - 1.8), .10, .91);
      const shade = T.MathUtils.smoothstep(Math.cos(angle + .8), -.18, .84);
      const softSpecular = opening * T.MathUtils.smoothstep(up, -.24, .16) * (1 - T.MathUtils.smoothstep(up, .45, .90));
      const light = .095 + .18 * sky + .12 * sky * shade + .53 * softSpecular;
      const i = (y * width + x) * 4;
      pixels[i] = Math.round(light * 251);
      pixels[i + 1] = Math.round(light * 253);
      pixels[i + 2] = Math.round(light * 255);
      pixels[i + 3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, width, height);
  map.mapping = T.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.colorSpace = T.LinearSRGBColorSpace;
  map.needsUpdate = true;
  return map;
}


function caddyCutlery(){
  const material=new T.MeshStandardMaterial({
    name:'inox-caddy-spoons',color:0xd9dfe1,metalness:.85,roughness:.24,
    envMapIntensity:.94,
  });
  // Pressed oval bowl: open basin, curved outside and a rolled lip, not a
  // solid ellipsoid. The head points up and its length is about 5 cm.
  const press=new T.LatheGeometry([
    [.0001,.0014],[.005,.00165],[.010,.0028],[.0145,.0054],[.0172,.0089],
    [.0182,.00913],[.01875,.00899],[.01804,.00795],[.015,.0040],
    [.010,.0017],[.005,.00035],[.0001,0],
  ].map(([x,y])=>new T.Vector2(x,y)),28);
  press.scale(1,1,1.40);
  press.rotateX(Math.PI/2);
  press.translate(0,.160,.0017);
  const bowl=press.toNonIndexed();
  press.dispose();
  const shape=new T.Shape();
  shape.moveTo(-.005,.149);
  shape.bezierCurveTo(-.0029,.104,-.0041,.061,-.007,.026);
  shape.bezierCurveTo(-.008,.014,.008,.014,.007,.026);
  shape.bezierCurveTo(.0041,.061,.0029,.104,.005,.149);
  shape.closePath();
  const handle=new T.ExtrudeGeometry(shape,{depth:.00088,bevelSize:.00040,
    bevelThickness:.00025,bevelSegments:2,curveSegments:8});
  const p=handle.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    p.setZ(i,p.getZ(i)+.003*Math.sin((y-.017)*Math.PI/.12)-p.getX(i)**2*15);
  }
  handle.computeVertexNormals();
  return {material,bowl,handle};
}

// Static mugs, rods and bottle-cap ribs share material and draw group. Keep
// the entire set removable by proximity without a draw call per chopstick/rib.
function batchStatic(group:T.Group){
  group.updateMatrixWorld(true);
  const inverse=group.matrixWorld.clone().invert();
  const slots=new Map<T.Material,T.Mesh[]>();
  group.traverse(part=>{
    if(!(part instanceof T.Mesh)||Array.isArray(part.material)||/^caddy-(chopstick|spoon)-/.test(part.name)||/^caddy-spoon-/.test(part.parent?.name??''))return;
    const bucket=slots.get(part.material)??[];bucket.push(part);slots.set(part.material,bucket);
  });
  for(const [material,parts] of slots){
    if(parts.length<2)continue;
    const local=parts.map(part=>{
      const geometry=part.geometry.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld));
      if(!geometry.hasAttribute('uv'))geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(2*geometry.getAttribute('position').count),2));
      return geometry;
    });
    const batch=mergeGeometries(local);
    local.forEach(geometry=>geometry.dispose());
    if(!batch)continue;
    for(const part of parts){part.removeFromParent();part.geometry.dispose();}
    group.add(shadow(new T.Mesh(batch,material)));
  }
}

export function riceTableware(height:number){
  const set=new T.Group();set.name='Quán cơm · vật dụng bàn cố định';
  const caddy=perforatedCaddy();caddy.position.set(.168,height,-.312);
  set.add(caddy);
  set.children.forEach(o=>{if(o instanceof T.Group)batchStatic(o);});
  set.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;}});
  return set;
}
