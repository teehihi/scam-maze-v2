// From apps/game, SCAMMAZE_BAKE_FACADES=1 pnpm exec vitest run streetVisibility.test.ts
// No WebGL or external assets. Rasterise the original mesh triangles into
// directional depth maps and integrate sky and lower hemisphere separately.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { HOUSES } from "../src/features/map-editor/houses.ts";
import { writeLightAtlas } from "./writeLightAtlas.ts";

export const houses = ["old","modern","breeze","photo-villa","glass","hy3d-row","modern-villa"] as const;
export const texturePath = "public/assets/saigon/residences/street-visibility.png";
export const layoutPath = "src/features/citymap/streetVisibility.json";
export const SIZE=1024;
const WIDTH=SIZE/4, HEIGHT=SIZE/2, RES=768, SAMPLES=96;
type House = typeof houses[number] | "garden";
type Point = [number,number,number];
interface DataViewInfo { bufferView:number; byteOffset?:number; componentType:number; count:number }
interface Template {
  nodes:{mesh:number; scale?:number[]; rotation?:number[]; matrix?:number[]; translation?:number[]}[];
  meshes:{primitives:{attributes:{POSITION:number};material:number;indices:number;mode?:number}[]}[];
  materials:{alphaMode?:string}[];
  accessors:DataViewInfo[];
  bufferViews:{byteOffset?:number;byteStride?:number}[];
}

export function reference() {
  const hash=createHash("sha256");
  hash.update(JSON.stringify([SIZE,WIDTH,HEIGHT,RES,SAMPLES]));
  for(const key of houses) {
    const {w,h,d}=HOUSES[key];
    hash.update(JSON.stringify([key,w,h,d]));
    hash.update(readFileSync("map-editor-assets/houses/"+key+".glb"));
  }
  return hash.digest("hex");
}

/** The approved row uses one untransformed node per template. Fail the
 * bake on an authoring change instead of silently misregistering the UVs. */
function load(key: House) {
  const bytes=readFileSync("map-editor-assets/houses/"+key+".glb");
  const len=bytes.readUInt32LE(12);
  const doc:Template=JSON.parse(bytes.toString("utf8",20,len+20));
  const node=doc.nodes[0];
  if(doc.nodes.length!==1||node.scale||node.rotation||node.matrix||node.translation)
    throw Error("Revisit facade coordinates for "+key);
  const offset=(a:DataViewInfo)=>{
    const b=doc.bufferViews[a.bufferView];
    if(b.byteStride)throw Error("Unexpected interleaved attributes in "+key);
    return bytes.byteOffset+28+len+(b.byteOffset??0)+(a.byteOffset??0);
  };
  const out:number[]=[];
  const min:Point=[Infinity,Infinity,Infinity],max:Point=[-Infinity,-Infinity,-Infinity];
  for(const p of doc.meshes[node.mesh].primitives) {
    const v=doc.accessors[p.attributes.POSITION], i=doc.accessors[p.indices];
    if((p.mode??4)!==4||v.componentType!==5126||i.componentType!==5123)
      throw Error("Unsupported geometry in "+key);
    const positions=new Float32Array(bytes.buffer,offset(v),v.count*3);
    const indices=new Uint16Array(bytes.buffer,offset(i),i.count);
    for(let j=0;j<positions.length;j++) {
      const c=j%3;
      min[c]=Math.min(min[c],positions[j]);
      max[c]=Math.max(max[c],positions[j]);
    }
    if(doc.materials[p.material].alphaMode==="BLEND")continue;
    for(const j of indices)out.push(positions[j*3],positions[j*3+1],positions[j*3+2]);
  }
  const {w,h,d}=HOUSES[key], span:Point=[w,h,d];
  const geometry=Float32Array.from(out,(v,j)=>{
    const c=j%3;
    return ((v-min[c])/(max[c]-min[c])-.5)*span[c];
  });
  return {geometry,span,min,max};
}

type Transform = [number,number,number,number,number,number,number,number,number];
function project(p:Float32Array, m:Transform, target:Float32Array, w:number, h:number) {
  target.fill(-Infinity);
  const [a,b,c,d,e,f,g,h1,k]=m;
  for(let j=0;j<p.length;j+=9) {
    const x=p[j], y=p[j+1], z=p[j+2];
    const x0=a*x+b*y+c*z+w*.5-.5, y0=d*x+e*y+f*z+h*.5-.5, z0=g*x+h1*y+k*z;
    const ax=p[j+3]-x, ay=p[j+4]-y, az=p[j+5]-z;
    const bx=p[j+6]-x, by=p[j+7]-y, bz=p[j+8]-z;
    const ux=a*ax+b*ay+c*az, uy=d*ax+e*ay+f*az, uz=g*ax+h1*ay+k*az;
    const vx=a*bx+b*by+c*bz, vy=d*bx+e*by+f*bz, vz=g*bx+h1*by+k*bz;
    const determinant=ux*vy-uy*vx;
    if(Math.abs(determinant)<1e-8)continue;
    const i0=Math.max(0,Math.ceil(x0+Math.min(0,ux,vx)));
    const i1=Math.min(w-1,Math.floor(x0+Math.max(0,ux,vx)));
    const j0=Math.max(0,Math.ceil(y0+Math.min(0,uy,vy)));
    const j1=Math.min(h-1,Math.floor(y0+Math.max(0,uy,vy)));
    for(let r=j0;r<=j1;r++) for(let i=i0;i<=i1;i++) {
      const u=((i-x0)*vy-(r-y0)*vx)/determinant;
      if(u< -1e-6 || u>1.000001)continue;
      const v=((r-y0)*ux-(i-x0)*uy)/determinant;
      if(v< -1e-6 || u+v>1.000001)continue;
      target[r*w+i]=Math.max(target[r*w+i],z0+u*uz+v*vz);
    }
  }
}

function direction(span:Point, j:number, hemisphere:number):Transform {
  const t=(j+.5)/SAMPLES;
  const azimuth=Math.PI*((j*.61803398875+.5)%1);
  const radius=Math.sqrt(t), z=Math.sqrt(1-t);
  const x=Math.cos(azimuth), y=hemisphere*Math.sin(azimuth);
  const u=(RES-2)/(Math.abs(y)*span[0]+Math.abs(x)*span[1]);
  const v=(RES-2)/(Math.abs(z*x)*span[0]+Math.abs(z*y)*span[1]+radius*span[2]);
  return [-y*u,x*u,0, z*x*v,z*y*v,-radius*v, radius*x,radius*y,z];
}

function bakeTile(key:House,index:number,pixels:Buffer) {
  const {geometry,span,min,max}=load(key);
  const [width,height,depth]=span;
  const position=new Float32Array(WIDTH*HEIGHT);
  project(geometry,[WIDTH/width,0,0,0,HEIGHT/height,0,0,0,1],position,WIDTH,HEIGHT);
  const access=[new Uint8Array(position.length),new Uint8Array(position.length)];
  const depthMap=new Float32Array(RES*RES);
  for(let j=0;j<SAMPLES;j++) for(let hemi=0;hemi<2;hemi++) {
    const m=direction(span,j,hemi ? -1 : 1);
    project(geometry,m,depthMap,RES,RES);
    const [a,b,c,d,e,f,g,h,k]=m;
    const sums=access[hemi];
    // Receiver bias includes the projection of a depth texel at grazing angles.
    const bias=.006+.012/k;
    for(let p=0;p<position.length;p++) {
      const z=position[p];
      if(z===-Infinity)continue;
      const x=((p%WIDTH+.5)/WIDTH-.5)*width, y=((Math.floor(p/WIDTH)+.5)/HEIGHT-.5)*height;
      const u=Math.floor(a*x+b*y+c*z+RES*.5);
      const v=Math.floor(d*x+e*y+f*z+RES*.5);
      if(depthMap[u+v*RES]<=g*x+h*y+k*z+bias)sums[p]++;
    }
  }
  const left=index%4*WIDTH, bottom=Math.floor(index/4)*HEIGHT;
  for(let p=0;p<position.length;p++) {
    const z=position[p];
    if(z===-Infinity)continue;
    const x=p%WIDTH,y=Math.floor(p/WIDTH);
    const dst=3*((SIZE-1-bottom-y)*SIZE+left+x);
    let sky=0,floor=0,total=0;
    // Smooth sampling noise without bleeding over a recessed sill.
    for(let j=Math.max(y-1,0);j<=Math.min(y+1,HEIGHT-1);j++)
    for(let i=Math.max(x-1,0);i<=Math.min(x+1,WIDTH-1);i++) {
      const q=j*WIDTH+i;
      if(Math.abs(z-position[q])>.033)continue;
      const w=(i===x?2:1)*(j===y?2:1);
      sky+=access[0][q]*w; floor+=access[1][q]*w; total+=w;
    }
    pixels[dst]=Math.round(255*sky/(total*SAMPLES));
    pixels[dst+1]=Math.round(255*floor/(total*SAMPLES));
    pixels[dst+2]=Math.round(255*(.5+z/depth));
  }
  return {min,max,left,bottom,depth};
}

export function bakeStreetVisibility() {
  const pixels=Buffer.alloc(SIZE*SIZE*3);
  const sources=reference();
  const tiles=Object.fromEntries(houses.map((key,index)=>[key,bakeTile(key,index,pixels)]));
  writeLightAtlas(texturePath,pixels,SIZE,sources);
  writeFileSync(layoutPath,JSON.stringify({sources,size:SIZE,width:WIDTH,height:HEIGHT,tiles},null,2)+"\n");
}

/** Top-down opaque elevations in local metres. Row zero is the back wall. */
export function roofRaster(key:House,w:number,h:number) {
  const {geometry,span}=load(key);
  const heights=new Float32Array(w*h);
  project(geometry,[w/span[0],0,0, 0,0,h/span[2], 0,1,0],heights,w,h);
  for(let i=0;i<heights.length;i++) heights[i]=Math.max(0,heights[i]+span[1]*.5);
  return heights;
}
