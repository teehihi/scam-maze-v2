import * as T from 'three';
import { pavingCoverageTexture } from './pavingCoverageTexture';
import type { DraftCityPlan } from './draftCityPlan';
import { ALEX_DRAFT_WALK, loadAlexDraftPaving, paintAlexDraftWalk } from './draftAlexPaving';

/** Only shallow native meshes get masked. The procedural surface is generated
 * directly from the same revised polygons; original buildings and gameplay anchors
 * are not touched by this visual mask. */
export function maskDraftNativePaving(roots:T.Object3D[],plan:DraftCityPlan){
 const patches=plan.edits.flatMap(e=>{
  const fc=e.before;
  if(fc?.geometry==='polygon'&&e.id.startsWith('base:')){
   if(fc.kind==='road'||fc.kind==='sidewalk')return [fc.points];
  }
  if(e.after?.sidewalkErase)return [e.after.points];
  return [];
 });
 if(!patches.length)return {count:0,dispose:()=>{}};
 const all=patches.flat(),x0=Math.floor(Math.min(...all.map(p=>p[0])))-1,z0=Math.floor(Math.min(...all.map(p=>p[1])))-1;
 const w=Math.ceil(Math.max(...all.map(p=>p[0])))-x0+1,h=Math.ceil(Math.max(...all.map(p=>p[1])))-z0+1;
 const canvas=document.createElement('canvas');canvas.width=Math.min(4096,Math.ceil(w*5));canvas.height=Math.min(4096,Math.ceil(h*5));
 const ctx=canvas.getContext('2d');if(!ctx)return {count:0,dispose:()=>{}};
 // Capture coordinates, not live editor arrays: a restored context must
 // reproduce the uploaded mask even if the draft has since been edited.
 const paths=patches.map(poly=>poly.map(([x,z])=>[
  (x-x0)*canvas.width/w,(z-z0)*canvas.height/h,
 ] as const));
 const paint=()=>{
  ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#fff';
  for(const path of paths){
   ctx.beginPath();path.forEach(([px,py],i)=>{
    if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
   });ctx.closePath();ctx.fill();
  }
 };
 paint();
 const texture=pavingCoverageTexture(canvas,paint);
 const originalPaving=loadAlexDraftPaving();
 const worldRect=new T.Vector4(x0,z0,w,h),materials=new Map<T.Material,[T.Material?,T.Material?]>();
 function withMask(source:T.Material, nearAlex:boolean){
  const eligible=nearAlex&&source instanceof T.MeshStandardMaterial&&Boolean(source.map)&&!source.transparent;
  const slot=eligible?1:0, variants=materials.get(source)??[];
  let m=variants[slot];if(m)return m;
  m=source.clone();
  m.onBeforeCompile=(shader,renderer)=>{
   source.onBeforeCompile.call(m,shader,renderer);
   shader.uniforms.uDraftPavingMask={value:texture};
   shader.uniforms.uDraftPavingRect={value:worldRect};
   shader.vertexShader='varying vec2 vDraftPavingXZ;\n'+shader.vertexShader
    .replace('#include <project_vertex>',`vec4 draftWorld = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
    draftWorld = instanceMatrix * draftWorld;
    #endif
    vDraftPavingXZ = (modelMatrix * draftWorld).xz;
    #include <project_vertex>`);
   shader.fragmentShader='varying vec2 vDraftPavingXZ; uniform vec4 uDraftPavingRect; uniform sampler2D uDraftPavingMask;\n'+shader.fragmentShader
    .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec2 draftMaskUv = (vDraftPavingXZ - uDraftPavingRect.xy) / uDraftPavingRect.zw;
    if (all(greaterThanEqual(draftMaskUv, vec2(0.0))) && all(lessThanEqual(draftMaskUv, vec2(1.0))) &&
      texture2D(uDraftPavingMask, draftMaskUv).r > 0.5) discard;`);
  };
  m.customProgramCacheKey=()=>source.customProgramCacheKey()+'|draft-paving-mask';
  if(eligible)paintAlexDraftWalk(m,originalPaving);
  variants[slot]=m;materials.set(source,variants);return m;
 }
 const restores:(()=>void)[]=[];
 const box=new T.Box3();
 for(const root of roots)root.traverse(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.userData.keepDraftNative)return;
  box.setFromObject(o);if(box.min.y<-.4||box.max.y>.24||box.max.y-box.min.y>.3||box.max.x-box.min.x<.18||box.max.z-box.min.z<.18)return;
  if(box.max.x<x0||box.min.x>x0+w||box.max.z<z0||box.min.z>z0+h)return;
  const nearAlex=box.max.x>=ALEX_DRAFT_WALK.x0&&box.min.x<=ALEX_DRAFT_WALK.x1&&box.max.z>=ALEX_DRAFT_WALK.z0&&box.min.z<=ALEX_DRAFT_WALK.z1;
  const m=o.material;o.material=Array.isArray(m)?m.map(src=>withMask(src,nearAlex)):withMask(m,nearAlex);
  restores.push(()=>{o.material=m;});
 });
 return {count:restores.length,dispose(){restores.forEach(fn=>fn());materials.forEach(list=>list.forEach(m=>m?.dispose()));texture.dispose();originalPaving.dispose();}};
}
