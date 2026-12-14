import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const rng=(i:number)=>((Math.sin(i*127.1+61.71)*43758.5453)%1+1)%1;
const shadow=(m:T.Mesh)=>{m.castShadow=true;m.receiveShadow=true;return m;};
const mat=(color:number,roughness=.48,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export function brushedSteel(color=0x9faaa8,roughness=.44){
  const steel=mat(color,roughness,.72);
  steel.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vBrushedSteel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBrushedSteel=position;');
    s.fragmentShader='varying vec3 vBrushedSteel;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float grain=sin(vBrushedSteel.z*4970.+sin(vBrushedSteel.x*31.)*.5);
      float scoring=sin(vBrushedSteel.z*2010.+sin(vBrushedSteel.x*13.)*.35);
      roughnessFactor=clamp(roughnessFactor+.085*grain+.037*scoring,.30,.68);
      diffuseColor.rgb*=.97+.035*scoring;`);
  };
  steel.customProgramCacheKey=()=> 'rice-stainless-v1';
  return steel;
}
const cylinder=(r1:number,r2:number,h:number,material:T.Material,n=28)=>shadow(new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),material));
function lathe(profile:readonly (readonly [number,number])[],material:T.Material,segs=32){
  return shadow(new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segs),material));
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
  const pos:number[]=[], indices:number[]=[], normals:number[]=[];
  const point=(x:number,y:number,rr:number,facing:number)=>{
    const a=x/r,i=pos.length/3;
    pos.push(Math.sin(a)*rr,y,Math.cos(a)*rr);normals.push(Math.sin(a)*facing,0,Math.cos(a)*facing);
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
  const steel=brushedSteel(0xb2bcbd,.49),dark=brushedSteel(0x899495,.53);
  steel.metalness=.56;
  steel.side=T.DoubleSide;
  const caddy=new T.Group();caddy.name='Ống đũa inox · lỗ xuyên';
  caddy.add(shadow(new T.Mesh(mesh,steel)),ring(r-.0004,.0021,h,steel),ring(r-.001,.0021,.003,steel));
  const base=cylinder(r-.001,r-.003,.003,dark);base.position.y=.006;caddy.add(base);
  const wood=[mat(0xbc864d,.74),mat(0xcfa366,.70),mat(0x8b6038,.7)];
  // Two separate compartments in the packing layout, not geometry through
  // geometry. Negative Z holds staggered pairs; positive Z has three thin
  // spoon slots with clearance through the rolled rim and above it.
  const stickSlots=[
    [-.018,-.034],[-.006,-.035],[.006,-.035],[.018,-.033],
    [-.025,-.022],[-.012,-.023],[.001,-.023],[.014,-.023],[.026,-.021],
    [.002,-.011],
  ];
  for(const [i,[x,z]] of stickSlots.entries()){
    const length=.181+rng(i+81)*.032, stalk=cylinder(.00235,.0014,length,wood[i%3],7);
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
function cutleryReflections() {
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
    envMap:cutleryReflections(),envMapIntensity:.95,
  });
  // Pressed oval bowl: open basin, curved outside and a rolled lip, not a
  // solid ellipsoid. The head points up and its length is about 5 cm.
  const press=new T.LatheGeometry([
    [.0001,.0014],[.005,.00165],[.010,.0028],[.0145,.0054],[.0172,.0089],
    [.0181,.00945],[.0189,.0091],[.0181,.0073],[.015,.0040],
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
  const handle=new T.ExtrudeGeometry(shape,{depth:.0011,bevelSize:.00045,
    bevelThickness:.00035,bevelSegments:2,curveSegments:8});
  const p=handle.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    p.setZ(i,p.getZ(i)+.003*Math.sin((y-.017)*Math.PI/.12)-p.getX(i)**2*15);
  }
  handle.computeVertexNormals();
  return {material,bowl,handle};
}

function rounded(w:number,h:number,r:number){
  const x=-w/2,y=-h/2,s=new T.Shape();
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function tissueBox(){
  const group=new T.Group();group.name='Hộp khăn giấy có khe rút';
  const shell=new T.ExtrudeGeometry(rounded(.153,.102,.012),{depth:.058,bevelEnabled:true,bevelSegments:3,bevelSize:.004,bevelThickness:.003,curveSegments:6});
  shell.rotateX(-Math.PI/2);
  const box=shadow(new T.Mesh(shell,mat(0x78282c,.58)));
  group.add(box);
  const topShape=rounded(.153,.102,.012),slot=rounded(.088,.018,.008);
  topShape.holes.push(slot);
  const top=new T.ExtrudeGeometry(topShape,{depth:.002,bevelEnabled:true,bevelSize:.002,bevelThickness:.001,bevelSegments:2,curveSegments:6});
  top.rotateX(-Math.PI/2);
  const cap=shadow(new T.Mesh(top,mat(0x9b3d38,.58)));cap.position.y=.065;group.add(cap);
  const white=mat(0xefebe3,.95);white.side=T.DoubleSide;
  for(let j=0;j<2;j++){
    const sheet=new T.PlaneGeometry(.081,.075,16,9);
    const a=sheet.getAttribute('position');
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),v=a.getY(i)/.075+.5;
      a.setXYZ(i,x*(.89+.19*v),.065+v*.046-.012*v*v+
        v*(.006*Math.sin(x*170+v*3+j)+.002*Math.sin(x*470+v*9)),.001+j*.004+v*.031*(j?1:-1)+v*.009*Math.cos(x*89));
    }
    sheet.computeVertexNormals();group.add(shadow(new T.Mesh(sheet,white)));
  }
  return group;
}
function brand(label:string,accent:string){
  if(typeof document==='undefined')return undefined;
  const cvs=document.createElement('canvas');cvs.width=256;cvs.height=128;
  const c=cvs.getContext('2d');if(!c)return undefined;
  c.fillStyle='#eee1bf';c.fillRect(0,0,256,128);
  c.fillStyle=accent;c.fillRect(0,5,256,16);c.fillRect(0,97,256,25);
  c.fillStyle='#422b26';c.textAlign='center';
  c.font='bold 18px sans-serif';c.fillText('BẾP NHÀ',128,48);
  c.font='bold 26px sans-serif';c.fillText(label,128,78);
  c.font='14px sans-serif';c.fillText('GIA VỊ BÀN ĂN',128,95);
  const map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;
  return map;
}
function bottle(kind:number){
  const g=new T.Group();
  const [label,color,cap,accent]=[
    ['NƯỚC TƯƠNG',0x351c17,0xb33430,'#783d2b'],
    ['TƯƠNG ỚT',0xa93222,0xb92825,'#a8382e'],
    ['NƯỚC MẮM',0x9c5625,0xd9a246,'#8c5c2c'],
  ][kind] as [string,number,number,string];
  g.name=label;
  const scale=[1,.91,.86][kind];g.scale.setScalar(scale);
  const liquid=mat(color,.41);
  const plastic=mat(kind===1?0xad4130:0xb99478,.29);
  plastic.transparent=kind!==1;plastic.opacity=kind===1?1:.70;plastic.depthWrite=kind===1;
  g.add(lathe([[0,.004],[.021,.004],[.024,.011],[.023,.037],[.023,.092],
    [.020,.112],[.015,.13],[.012,.135],[0,.135]],plastic));
  if(kind!==1)g.add(lathe([[0,.008],[.020,.008],[.022,.014],[.0219,.102+kind*.005],[0,.102+kind*.005]],liquid));
  const nozzle=mat(cap,.46);
  g.add(lathe([[.011,.13],[.016,.132],[.016,.142],[.014,.145],[.010,.148],
    [.005,.165],[.0035,.171],[.0028,.172],[0,.172]],nozzle,28));
  for(let i=0;i<20;i++){
    const rib=cylinder(.00068,.00068,.009,nozzle,5);
    const a=i*Math.PI/10;rib.position.set(.0156*Math.sin(a),.138,.0156*Math.cos(a));g.add(rib);
  }
  const labelMat=mat(0xffffff,.71);const map=brand(label,accent);if(map)labelMat.map=map;
  const band=new T.Mesh(new T.CylinderGeometry(.0235,.0235,.033,32,1,true),labelMat);
  band.position.y=.054;band.receiveShadow=true;g.add(band);
  return g;
}
// Static mugs, rods and bottle-cap ribs share material and draw group. Keep
// the entire set removable by proximity without a draw call per chopstick/rib.
function batchStatic(group:T.Group){
  group.updateMatrixWorld(true);
  const inverse=group.matrixWorld.clone().invert();
  const slots=new Map<T.Material,T.Mesh[]>();
  group.traverse(part=>{
    if(!(part instanceof T.Mesh)||Array.isArray(part.material))return;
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
  const tissues=tissueBox();tissues.position.set(.008,height,-.300);tissues.rotation.y=.15;
  set.add(caddy,tissues);
  for(let i=0;i<3;i++){
    const b=bottle(i);b.position.set(-.228+(i%2)*.021,height,-.209-i*.077);
    b.rotation.y=.29+i*.39;set.add(b);
  }
  set.children.forEach(o=>{if(o instanceof T.Group)batchStatic(o);});
  set.traverse(o=>{if(o instanceof T.Mesh){o.receiveShadow=true;}});
  return set;
}
