import * as T from 'three';
function canvasTile(draw:(ctx:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d')!);
 const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map;
}
export const cafeLightMix={value:0};
function withLampTint(m:T.MeshStandardMaterial){
 m.customProgramCacheKey=()=> 'thi-nghe-cafe-tint-v1';
 m.onBeforeCompile=(shader)=>{
  shader.uniforms.uCafeLightMix=cafeLightMix;
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nattribute vec3 aCafeNight; uniform float uCafeLightMix;')
   .replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb=mix(vColor.rgb,aCafeNight,uCafeLightMix);\n#endif');
 };
 return m;
}
export function cafeFinishes(){
 // Small repeatable surface patterns, no borrowed photo pixels.
 const tile=canvasTile(ctx=>{
  ctx.fillStyle='#b5ac91';ctx.fillRect(0,0,256,256);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
   const x=64*c,y=64*r;ctx.fillStyle=['#676b59','#7b7968','#938a72'][(r*c+r+c*2)%3];ctx.fillRect(x+1,y+1,62,62);
   ctx.fillStyle='#9f987c';ctx.beginPath();ctx.moveTo(x+32,y+9);ctx.quadraticCurveTo(x+42,y+23,x+55,y+32);ctx.quadraticCurveTo(x+40,y+38,x+32,y+55);ctx.quadraticCurveTo(x+26,y+42,x+9,y+32);ctx.quadraticCurveTo(x+23,y+24,x+32,y+9);ctx.fill();
  }
  for(let j=0;j<2200;j++){const x=(j*113+(j*j)%113)%256,y=(211*j+Math.floor(j/7))%256;ctx.fillStyle=j%2?'#25231f13':'#eee4c415';ctx.fillRect(x,y,1+j%3,1);}
 });
 const grain=canvasTile(ctx=>{
  ctx.fillStyle='#85664a';ctx.fillRect(0,0,256,256);
  for(let i=0;i<320;i++){
   const x=(i*101+i*i*7)%256,y=(i*137+i*i)%256,l=14+i%45;
   ctx.strokeStyle=i%3?'#482b1632':'#d3ad7b36';ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+l*.46,y+Math.sin(i)*1.8,x+l,y);ctx.stroke();
  }
 });
 return {
  tile:withLampTint(new T.MeshStandardMaterial({map:tile,roughness:.94,vertexColors:true})),
  wood:withLampTint(new T.MeshStandardMaterial({map:grain,roughness:.84,vertexColors:true})),
  painted:withLampTint(new T.MeshStandardMaterial({color:'#8a887d',roughness:.94,vertexColors:true})),
 };
}
const ceilLamps=[[-1.1,2.56,1.32],[-.42,2.56,1.32],[.69,2.56,2.04]];
export const cafeShades=ceilLamps;
export function paintLight(g:T.BufferGeometry,dusk:boolean, roomSurface=false){
 const p=g.getAttribute('position'),n=g.getAttribute('normal'), colors=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i), nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  let dim=1;
  if(roomSurface && ny>.65){
   // Ambient contact under the counter and the banquette. Exact geometry positions.
   const shadow=(cx:number,cz:number,rx:number,rz:number)=>Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
   dim-=shadow(-.92,.83,.77,.50)*.33+shadow(1.70,1.27,.47,1.16)*.27;
  }
  let warm=0;
  for(const [lx,ly,lz] of ceilLamps){
   const dx=lx-x,dy=ly-y,dz=lz-z, d2=dx*dx+dy*dy+dz*dz+.02;
   if(dy<=0)continue;
   const inv=1/Math.sqrt(d2), cos=dy*inv;
   const receive=Math.max(0,(nx*dx+ny*dy+nz*dz)*inv);
   const cone=Math.max(0,Math.min(1,(cos-.62)/.28));
   warm+=receive*cone*cone*(dusk?1.5:.21)/(1+.34*d2);
  }
  if(dusk)dim*=.78;
  colors.set([dim+warm*.95,dim+warm*.49,dim+warm*.17],i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3));
}
export function revealGlass(base:T.MeshPhysicalMaterial){
 const m=base.clone();m.opacity=.12;m.roughness=.17;
 // Only the sky/ambient map reflects; opacity increases at a glancing angle.
 // No transmission target, second scene pass or scene-specific reflection camera.
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float viewAngle = max(0.0, dot(normal, normalize(vViewPosition)));
    float grazing = pow(1.0 - viewAngle, 3.0);
    diffuseColor.a = min(0.53, diffuseColor.a + 0.43 * grazing);
    #include <opaque_fragment>
  `);
 };
 m.customProgramCacheKey=()=>'cafe-view-angle-v1';
 return m;
}
