import * as T from 'three';
import type { CityBuilding, CityProp, CityRect } from './cityGen';
import { StreetVisibility } from "./streetVisibility";
import { injectTropicalWeathering } from "../testbus/openworld/world/pbrTextures";
import type { StreetIrradiance } from "./streetIrradiance";
import type { AlexSun } from './draftAlexSun';

// Local, baked directional probe for the edited row. Approximate nearby
// massing, sky and canopies; not a realtime mirror or an extra scene render.
type RGB=[number,number,number];
type Proxy=CityRect&{y0:number;y1:number;tint:RGB;canopy?:boolean};
const ORIGIN = { x: 6.6, y: 4.3, z: -27 };
const ZONES = [-54,-27,-4] as const;
const SAMPLE_OFFSETS = [[.25,.25],[.75,.25],[.25,.75],[.75,.75]] as const;
export function alexReflectionZone(z:number) {
 return Number.isFinite(z)&&z< -40.5 ? ZONES[0] : Number.isFinite(z)&&z> -15.5 ? ZONES[2] : ZONES[1];
}
const trim=(v:number)=>Math.max(0,Math.min(1,v));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const glassNames=new Set(['tinted glazing','deep petroleum blue insulated glazing','clear warm-gray glazing','clear balcony safety panels','shop glass']);
export const isDraftFacadeGlass=(name:string)=>glassNames.has(name.trim().toLowerCase());
export const isAlexDraftStreetFrontage=(x:number,z:number)=>x>=6&&x<=20&&z>=-66&&z<=8;

function distance(lo:RGB,hi:RGB,inv:RGB) {
 let t0=.15,t1=95;
 for(let j=0;j<3;j++){
  if(!Number.isFinite(inv[j])){if(lo[j]>0||hi[j]<0)return Infinity;continue;}
  const a=lo[j]*inv[j],b=hi[j]*inv[j];
  t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));
  if(t0>t1)return Infinity;
 }
 return t0;
}
export function sampleDraftStreetReflection(buildings:readonly CityBuilding[],props:readonly CityProp[],w=128,h=64,originZ=ORIGIN.z) {
 const shapes:Proxy[]=buildings.filter(p=>!p.walkable&&p.x1<6.4&&p.x1>-80&&p.z0<37&&p.z1>-103&&p.heightM>2).map(p=>({
  x0:p.x0,x1:p.x1,z0:p.z0,z1:p.z1,y0:0,y1:p.heightM,
  tint:p.heightM>18?[.28,.31,.34]:[.38,.36,.33],
 }));
 for(const p of props){
  if(!p.kind.startsWith('tree')||p.x>=6.45||p.x<-45||p.z< -88||p.z>30)continue;
  shapes.push({x0:p.x-1.8,x1:p.x+1.8,z0:p.z-1.65,z1:p.z+1.65,y0:3.1,y1:7.2,tint:[.16,.211,.153],canopy:true});
 }
 const local=shapes.map(shape=>({
  shape,
  lo:[shape.x0-ORIGIN.x,shape.y0-ORIGIN.y,shape.z0-originZ] as RGB,
  hi:[shape.x1-ORIGIN.x,shape.y1-ORIGIN.y,shape.z1-originZ] as RGB,
 }));
 const bytes=new Uint8Array(w*h*4);
 // Four subpixel samples keep a slightly softened silhouette in the glazing.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const sum:RGB=[0,0,0];
  for(const [dx,dy] of SAMPLE_OFFSETS){
   const az=((x+dx)/w-.5)*2*Math.PI,el=((y+dy)/h-.5)*Math.PI;
   const yy=Math.sin(el),c=Math.cos(el),d=[Math.cos(az)*c,yy,Math.sin(az)*c];
   const inv=d.map(v=>Math.abs(v)<1e-7?Infinity:1/v) as RGB;
   const lift=trim(yy*1.55), below=trim(-yy*2);
   const sky:RGB=yy>=0?[mix(.63,.35,lift),mix(.70,.54,lift),mix(.73,.76,lift)]:[mix(.39,.28,below),mix(.38,.28,below),mix(.36,.27,below)];
   let best=Infinity,hit:Proxy|undefined;
   for(const {lo,hi,shape} of local){const t=distance(lo,hi,inv);if(t<best){best=t;hit=shape;}}
   for(let i=0;i<3;i++){
    const softened=hit?mix(hit.tint[i],sky[i],trim(best/165)+(hit.canopy?.08:0)):sky[i];
    sum[i]+=softened*.25;
   }
  }
  const i=(y*w+x)*4;
  bytes[i]=Math.round(sum[0]*255);bytes[i+1]=Math.round(sum[1]*255);bytes[i+2]=Math.round(sum[2]*255);bytes[i+3]=255;
 }
 return bytes;
}
export function makeDraftStreetFinish(buildings:readonly CityBuilding[],props:readonly CityProp[],night:()=>number, light?:AlexSun, useStreetZones=true) {
 const section=new StreetVisibility();
 const releases:(()=>void)[]=[];
 const materials=new Set<T.MeshStandardMaterial>();
 // The map, street layer and GLB uploads may become ready in any order.
 // Rebinding the street must not replace the local visibility and probe hooks.
 let street: Pick<StreetIrradiance,"receiveFacade"> | undefined;
 const receive=(m:T.MeshStandardMaterial)=>{
  if(street && !m.transparent)releases.push(street.receiveFacade(m,false));
 };
 const bindStreet=(next:typeof street)=>{
  if(next===street)return;
  for(const release of releases)release();
  releases.length=0;
  street=next;
  if(street)for(const m of materials)receive(m);
 };
 const probes=new Map<number,T.DataTexture>();
 const getProbe=(z:number)=>{
  const key=useStreetZones?alexReflectionZone(z):ORIGIN.z;
  const existing=probes.get(key);
  if(existing)return existing;
  const w=useStreetZones?96:128,h=w/2;
  const probe=new T.DataTexture(sampleDraftStreetReflection(buildings,props,w,h,key),w,h);
  probe.mapping=T.EquirectangularReflectionMapping;probe.colorSpace=T.SRGBColorSpace;
  probe.minFilter=T.LinearFilter;probe.magFilter=T.LinearFilter;probe.needsUpdate=true;
  probes.set(key,probe);
  return probe;
 };
 const apply=(mesh:T.Mesh,ground:number,z=ORIGIN.z,house?:string)=>{
  // The authored section and its depth pass own the architecture. Only
  // borrow tree projection from the surrounding street, never old lot eaves.
  const illuminate=(m:T.MeshStandardMaterial)=>{
   section.apply(m,house);
   receive(m);
   return m;
  };
  let localProbe:T.DataTexture|undefined;
  light?.register(mesh);
  const clone=(source:T.Material)=>{
   if(!(source instanceof T.MeshStandardMaterial))return source;
   const m=source.clone();materials.add(m);
   if(isDraftFacadeGlass(m.name)){
    // Respect original alpha/transmission; never turn painted render or a
    // mixed, photo-textured façade into reflective material.
    m.roughness=Math.max(.20,Math.min(.31,m.roughness));
    m.metalness=.025;
    m.color.lerp(new T.Color('#829397'),.22).multiplyScalar(.77);
    m.envMap=localProbe??=getProbe(z);m.envMapIntensity=1.06;
    if(light){m.onBeforeCompile=light.install;m.customProgramCacheKey=()=> 'alex-draft-glass-sun-v2';}
    return illuminate(m);
   }
   // Mild contact darkening driven by actual ground height; no overlay planes.
   // Keep the scanned base texture, UVs and original material roughness maps.
   const exposed=/cement|plaster|shutter|sectional garage|mineral render|worn concrete|powder coat/i.test(m.name);
   if(exposed)injectTropicalWeathering(m,"wall",.61);
   const weather=m.onBeforeCompile;
   m.onBeforeCompile=(s,r)=>{
    if(exposed)weather.call(m,s,r);
    s.uniforms.draftFacadeGround={value:ground};
    s.vertexShader='varying float vDraftFacadeY;\n'+s.vertexShader.replace(
     '#include <project_vertex>','vDraftFacadeY = (modelMatrix * vec4(transformed, 1.0)).y;\n#include <project_vertex>');
    s.fragmentShader='uniform float draftFacadeGround;\nvarying float vDraftFacadeY;\n'+s.fragmentShader.replace(
     '#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb *= 0.80 + 0.20 * smoothstep(0.02, 0.62, vDraftFacadeY-draftFacadeGround);');
    light?.install(s);
   };
   m.customProgramCacheKey=()=>(light?'alex-draft-contact-sun-v2':'alex-draft-contact-v1')+(exposed?'-weather':'');
   return illuminate(m);
  };
  const src=mesh.material;
  mesh.material=Array.isArray(src)?src.map(clone):clone(src);
  const update=(mat:T.Material)=>{
   if(mat instanceof T.MeshStandardMaterial&&mat.envMap&&mat.envMap===localProbe)mat.envMapIntensity=1.06*(1-.88*trim(night()));
  };
  const patched=mesh.material;
  // Update only the current material (including individual geometry groups).
  if((Array.isArray(patched)?patched:[patched]).some(m=>m instanceof T.MeshStandardMaterial&&m.envMap&&m.envMap===localProbe))
   mesh.onBeforeRender=(_r,_s,_c,_g,m)=>{update(m);};
 };
 return {apply,bindStreet,dispose:()=>{bindStreet(undefined);section.dispose();for(const m of materials)m.dispose();materials.clear();for(const probe of probes.values())probe.dispose();probes.clear();}};
}
