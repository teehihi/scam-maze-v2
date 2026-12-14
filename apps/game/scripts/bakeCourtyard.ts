// From apps/game, SCAMMAZE_BAKE_COURTYARD=1 pnpm exec vitest run courtyardLight.test.ts
// The test supplies production geometry before batching. No network or WebGL.
import { Box3, Matrix3, Vector3, Mesh, type Group, type MeshStandardMaterial } from "three";
import { createHash } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

export const texturePath = "public/assets/saigon/residences/courtyard-visibility.png";
export const layoutPath = "src/features/testbus/openworld/world/courtyardAtlas.json";

interface Face {
  key:string; i:number; o:Vector3; a:Vector3; b:Vector3; n:Vector3;
  x:number; y:number; w:number; h:number;
}
type OrientedBounds = { inverse:number[]; lo:number[]; hi:number[] };
type Box = { bounds:Box3; emits:boolean; local?:OrientedBounds };
type Sheet = { origin:Vector3; tilt:number; halfWidth:number; halfDepth:number };
type Lamp = {x:number; y:number; z:number; distance:number; intensity:number};
type Ray = { x:number; y:number; z:number; X:number; Y:number; Z:number };
type Node = Ray & { leaf:boolean; emits:boolean; next:number; local?:OrientedBounds };
type Model = { faces: Face[]; boxes:Box[]; sheet:Sheet };

function chunk(name:string, data:Buffer) {
  const body = Buffer.concat([Buffer.from(name),data]);
  const size = Buffer.alloc(4), checksum = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([size,body,checksum]);
}

// One-pixel gutter plus texel-centre sampling. A single linear RGB PNG
// stores local openness, sky visibility and the window view factor.
function writeAtlas(pixels:Buffer, size:number, fingerprint:string) {
  const stride = size*3;
  const rows = Buffer.alloc((stride+1)*size);
  for (let j=0;j<size;j++) pixels.copy(rows,j*(stride+1)+1,j*stride,(j+1)*stride);
  const header = Buffer.from([0,0,0,0,0,0,0,0,8,2,0,0,0]);
  header.writeUInt32BE(size);
  header.writeUInt32BE(size,4);
  writeFileSync(texturePath, Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),
    chunk("IDAT",deflateSync(rows,{level:9})),chunk("tEXt",Buffer.from("scene\0"+fingerprint)),chunk("IEND",Buffer.alloc(0)),
  ]));
}

export function collectCourtyard(root:Group, materials:MeshStandardMaterial[], getKey:(mesh:Mesh)=>string|undefined): Model {
  const faces:Face[] = [], boxes:Box[] = [];
  let sheet;
  const point = new Vector3(), normalMatrix = new Matrix3();
  for (const item of root.children) {
    if (!(item instanceof Mesh) || item.material.transparent) continue;
    const geo = item.geometry;
    const pos = geo.getAttribute("position");
    const p = (i:number) => point.fromBufferAttribute(pos,i).applyMatrix4(item.matrix).clone();
    item.updateMatrix();
    const key = getKey(item);
    if (geo.type === "PlaneGeometry" && pos.count > 2000) {
      sheet = {origin: item.position.clone(), tilt: Math.tan(item.rotation.x), halfWidth: geo.parameters.width/2,
        halfDepth: geo.parameters.height*Math.cos(item.rotation.x)/2};
    }
    if (geo.type === "BoxGeometry" || geo.type === "RoundedBoxGeometry") {
      geo.computeBoundingBox();
      const bounds = geo.boundingBox.clone().applyMatrix4(item.matrix);
      if (bounds.max.x < 13.1 || bounds.max.y < .10) continue;
      // The world AABB only bounds the search. Treating a sloped
      // stringer's AABB as solid buries the treads and risers inside it.
      const local = item.quaternion.w === 1 ? undefined : {
        inverse:item.matrix.clone().invert().elements,
        lo:geo.boundingBox.min.toArray(), hi:geo.boundingBox.max.toArray(),
      };
      boxes.push({bounds, emits:item.material.userData.courtyardWindow === true, local});
    }
    if (!key || !materials.includes(item.material) || pos.count !== (key.startsWith("p")?4:24)) continue;
    if (item.position.x < 13.38) continue; // The gate aperture is editable.
    normalMatrix.getNormalMatrix(item.matrix);
    for (let i=0;i<pos.count;i+=4) {
      const o = p(i), a = p(i+1).sub(o), b = p(i+2).sub(o);
      if (a.length()*b.length() < .013) continue;
      const n = new Vector3().fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normalMatrix);
      faces.push({key,i,o,a,b,n,x:0,y:0,w:0,h:0});
    }
  }
  if (!sheet) throw new Error("Cannot locate corrugated roof");
  return {faces,boxes,sheet};
}

export function pack(faces:Face[],size:number) {
  const ordered = faces.slice().sort((a,b)=>b.b.length()-a.b.length());
  for(let scale=30;scale>=12;scale--) {
    const result:Record<string,number[]> = {};
    let x=2,y=1,line=0;
    for (const f of ordered) {
      f.w=Math.ceil(f.a.length()*scale)+1;
      f.h=Math.ceil(f.b.length()*scale)+1;
      if (x+f.w>=size) { x=1;y+=line+2;line=0; }
      f.x=x;f.y=y;
      const coords = (result[f.key] ??= []);
      while (coords.length<f.i) coords.push(0);
      coords.splice(f.i,4,x,y,f.w,f.h);
      x+=f.w+2;line=Math.max(line,f.h);
    }
    if(y+line<size) return {layout:result,scale};
  }
  throw new Error("Courtyard visibility atlas exceeded");
}

// Stackless hierarchy. An unhit parent skips all its descendants.
function tree(boxes:Box[]) {
  const nodes:Node[]=[];
  function append(group:Box[]) {
    const bounds=new Box3();
    for(const b of group) bounds.union(b.bounds);
    const {min,max}=bounds;
    const node={x:min.x,y:min.y,z:min.z,X:max.x,Y:max.y,Z:max.z,
      leaf:group.length===1,emits:group[0].emits, next:0,local:group.length===1 ? group[0].local : undefined};
    nodes.push(node);
    if(!node.leaf) {
      const dims=bounds.getSize(new Vector3());
      const axis=dims.x>dims.y && dims.x>dims.z ? "x" : dims.y>dims.z?"y":"z";
      const center=(b:Box)=>b.bounds.min[axis]+b.bounds.max[axis];
      group.sort((a,b)=>center(a)-center(b));
      const mid=group.length>>1;
      append(group.slice(0,mid));
      append(group.slice(mid));
    }
    node.next=nodes.length;
  }
  append(boxes.slice());
  return nodes;
}

// Cosine-weighted golden-angle samples, stratified in projected area.
function hemisphere(face:Face, count:number) {
  const a=face.a.clone().normalize(), b=face.b.clone().normalize();
  const rays=[];
  for(let i=0;i<count;i++) {
    const r=Math.sqrt((i+.5)/count), phi=i*2.399963229728653;
    const v=face.n.clone().multiplyScalar(Math.sqrt(1-r*r))
      .addScaledVector(a,r*Math.cos(phi)).addScaledVector(b,r*Math.sin(phi));
    rays.push({x:v.x,y:v.y,z:v.z,X:1/(v.x||1e-10),Y:1/(v.y||1e-10),Z:1/(v.z||1e-10)});
  }
  return rays;
}

// Transform the ray to the box frame, leaving the local direction
// unnormalised so the hit distance remains in world metres.
function orientedHit(x:number,y:number,z:number,dir:Ray,box:OrientedBounds,limit:number) {
  const m=box.inverse;
  let near=0,far=limit;
  for (let k=0;k<3;k++) {
    const origin=m[k]*x+m[k+4]*y+m[k+8]*z+m[k+12];
    const velocity=m[k]*dir.x+m[k+4]*dir.y+m[k+8]*dir.z;
    if (Math.abs(velocity)<1e-12) {
      if (origin<box.lo[k] || origin>box.hi[k]) return limit;
      continue;
    }
    const a=(box.lo[k]-origin)/velocity, b=(box.hi[k]-origin)/velocity;
    near=Math.max(near,Math.min(a,b));
    far=Math.min(far,Math.max(a,b));
    if (near>=far) return limit;
  }
  return near;
}

function trace(x:number,y:number,z:number,dir:Ray,nodes:Node[],sheet:Sheet) {
  let hit=20,lit=false;
  const o=sheet.origin;
  const t=((o.y-y)+(o.z-z)*sheet.tilt)/(dir.y+dir.z*sheet.tilt);
  if(t>0 && t<hit && Math.abs(x+t*dir.x-o.x)<sheet.halfWidth && Math.abs(z+t*dir.z-o.z)<sheet.halfDepth) hit=t;
  for(let i=0;i<nodes.length;) {
    const b=nodes[i];
    const ax=(b.x-x)*dir.X, bx=(b.X-x)*dir.X;
    const ay=(b.y-y)*dir.Y, by=(b.Y-y)*dir.Y;
    const az=(b.z-z)*dir.Z, bz=(b.Z-z)*dir.Z;
    const near=Math.max(0,Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz));
    const far=Math.min(hit,Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz));
    if(near>=far) {i=b.next;continue;}
    if(b.leaf) {
      const distance=b.local ? orientedHit(x,y,z,dir,b.local,hit) : near;
      if(distance>=hit) {i++;continue;}
      hit=distance;
      lit=b.emits && dir.z<0 && z>b.Z;
      if(hit===0) break;
    }
    i++;
  }
  return lit?-hit:hit;
}

/** Only fixed, authored luminaires. Approximate a local diffuse return
 * from the actual lamp, cut both by the casing and by intervening walls.
 * The direct term still belongs to the live point-light pool. */
function lampReturn(p:Vector3,n:Vector3,lamps:Lamp[],nodes:Node[],sheet:Sheet) {
  let total=0;
  for(const lamp of lamps) {
    const dx=lamp.x-p.x,dy=lamp.y-p.y,dz=lamp.z-p.z;
    const cosine=dx*n.x+dy*n.y+dz*n.z;
    const distSq=dx*dx+dy*dy+dz*dz;
    const rangeSq=lamp.distance*lamp.distance;
    if(cosine<=0 || distSq>=rangeSq) continue;
    const dist=Math.sqrt(distSq);
    const ray={x:dx/dist,y:dy/dist,z:dz/dist,X:dist/(dx||1e-10),Y:dist/(dy||1e-10),Z:dist/(dz||1e-10)};
    if(Math.abs(trace(p.x,p.y,p.z,ray,nodes,sheet))<dist-.04) continue;
    total+=lamp.intensity*(cosine/dist)*(1-(distSq/rangeSq)**2)**2/(distSq+.45);
  }
  return .29 * total / (1+.36*total);
}

export function sceneKey(model:Model,lamps:Lamp[]) {
  const fields={boxes:model.boxes,sheet:model.sheet,lights:lamps.map(l=>[l.x,l.y,l.z,l.intensity,l.distance])};
  const raw=JSON.stringify(fields,(_k,v)=>typeof v==="number"?Math.round(v*1000):v);
  return createHash("sha256").update(raw).digest("hex");
}

export function bake(courtyard:Model, size:number, lamps:Lamp[]) {
  const {faces,boxes,sheet}=courtyard;
  const {layout,scale}=pack(faces,size);
  const nodes=tree(boxes);
  const pixels=Buffer.alloc(3*size*size);
  for(let i=0;i<pixels.length;i+=3) pixels[i]=pixels[i+1]=255;
  const count=128;
  const p=new Vector3();
  let texels=0;
  for(const f of faces) {
    const rays=hemisphere(f,count);
    for(let j=0;j<f.h;j++) for(let i=0;i<f.w;i++) {
      const u=(i+.20)/(f.w-.60), v=(j+.20)/(f.h-.60);
      p.copy(f.o).addScaledVector(f.a,u).addScaledVector(f.b,v).addScaledVector(f.n,.002);
      let clear=0, sky=0, light=0;
      for(const dir of rays) {
        const t=trace(p.x,p.y,p.z,dir,nodes,sheet);
        const d=Math.abs(t);
        clear+=d/(d+.28);
        if(t===20 && dir.y>0) sky++;
        if(t<0) light++;
      }
      const idx=3*((f.y+j)*size+f.x+i);
      pixels[idx]=Math.round(255*(.18+.82*clear/count));
      pixels[idx+1]=Math.round(255*sky/count);
      pixels[idx+2]=Math.round(255*Math.min(1,light/count+lampReturn(p,f.n,lamps,nodes,sheet)));
      texels++;
    }
    for(let j=-1;j<=f.h;j++) for(let i=-1;i<=f.w;i++) {
      if(j>=0 && j<f.h && i>=0 && i<f.w) continue;
      const from=(f.y+Math.min(f.h-1,Math.max(0,j)))*size+f.x+Math.min(f.w-1,Math.max(0,i));
      pixels.copy(pixels,3*((f.y+j)*size+f.x+i),3*from,3*from+3);
    }
  }
  writeAtlas(pixels,size,sceneKey(courtyard,lamps));
  const lines=Object.entries(layout).map(([key,chart])=>"  "+JSON.stringify(key)+": "+JSON.stringify(chart));
  writeFileSync(layoutPath,"{\n"+lines.join(",\n")+"\n}\n");
  console.log({surfaces:faces.length,texels,scale,blockers:boxes.length,rays:texels*count});
}
