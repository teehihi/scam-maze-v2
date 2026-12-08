import * as T from 'three';
/**
 * Appearance study for the real generated alley. This adds no lamps or geometry.
 * Warm spill is estimated from sunlit ground found by a handful of CPU rays.
 * It is not full dynamic GI. Existing directional shadow map handles direct light.
 */
export function fitAlleyLighting(scene:T.Scene,sun:T.DirectionalLight){
 const x0=429.0,z0=-392,dx=8,dz=65,W=13,H=81;
 const midX=433.05;
 const name=/^saigon-(?:asphalt|sidewalk(?:-landing)?)$/;
 const shadowReceivers:T.Mesh[]=[];
 const solids:T.Mesh[]=[];
 const candidates=new Set<T.MeshStandardMaterial|T.MeshLambertMaterial>();
 const box=new T.Box3(), instanceBox=new T.Box3(), mat=new T.Matrix4(), hitPoint=new T.Vector3();
 const blockers:T.Box3[]=[];
 scene.updateMatrixWorld(true);
 scene.traverseVisible(obj=>{
  if(!(obj instanceof T.Mesh))return;
  obj.geometry.computeBoundingBox();
  if(!obj.geometry.boundingBox)return;
  if(obj instanceof T.InstancedMesh&&obj.castShadow){
    for(let i=0;i<obj.count;i++){
     obj.getMatrixAt(i,mat);
     instanceBox.copy(obj.geometry.boundingBox).applyMatrix4(mat).applyMatrix4(obj.matrixWorld);
     if(instanceBox.max.x>=x0-12&&instanceBox.min.x<=x0+dx+12&&
        instanceBox.max.z>=z0-40&&instanceBox.min.z<=z0+dz+47&&
        instanceBox.max.y>2.2&&instanceBox.max.y-instanceBox.min.y>1.3)blockers.push(instanceBox.clone());
    }
  }
  box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
  if(box.max.x<x0-2||box.min.x>x0+dx+2||box.max.z<z0-4||box.min.z>z0+dz+4)return;
  const byName=name.test(obj.name);
  let group:T.Object3D|null=obj;
  let frontage=false;
  while(group){frontage||=group.name.startsWith('thi-nghe-art-');group=group.parent;}
  if(byName){shadowReceivers.push(obj);obj.receiveShadow=true;}
  if(!obj.isInstancedMesh && obj.castShadow && !byName)solids.push(obj);
  if(byName||frontage||obj.castShadow)for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
   if((m instanceof T.MeshStandardMaterial||m instanceof T.MeshLambertMaterial)&&!m.transparent)candidates.add(m);
  }
 });
 const ray=new T.Raycaster();
 const heading=sun.position.clone().sub(sun.target.position).normalize();
 const data=new Uint8Array(W*H*4);
 // A sun probe texture for this fixed hour. Store a few probes on the road only;
 // shadows used in the final render remain the shadow map, not the ray test.
 let donors=0, samples=0;
 for(let row=0;row<H;row++){
  const z=z0+dz*row/(H-1);
  for(let col=0;col<W;col++){
   const x=x0+dx*col/(W-1);
   const i=(row*W+col)*4;
   const nearAsphalt=Math.abs(x-midX)<1.8;
   if(!nearAsphalt||heading.y<.12){data[i+3]=255;continue;}
   ray.set(new T.Vector3(x,.04,z),heading);ray.far=90; samples++;
   const safe=!blockers.some(b=>ray.ray.intersectBox(b,hitPoint)!==null&&hitPoint.distanceTo(ray.ray.origin)<ray.far)&&ray.intersectObjects(solids,false).length===0;
   data[i]=safe?255:0;data[i+3]=255;if(safe)donors++;
  }
 }
 const donor=new T.DataTexture(data,W,H);donor.magFilter=T.LinearFilter;donor.minFilter=T.LinearFilter;donor.needsUpdate=true;
 for(const m of candidates){
   if(m.userData.thiAlleyLight)continue;
   m.userData.thiAlleyLight=true;
   const before=m.onBeforeCompile.bind(m), key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+':thi-nghe-occlusion-v1';
   m.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    shader.uniforms.uThiAlleyDonor={value:donor};
    shader.uniforms.uThiAlleySun={value:heading.y};
    shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nvarying vec3 vThiLightingWP; varying vec3 vThiLightingWN;')
     .replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 thiL=vec4(transformed,1.);
       #ifdef USE_INSTANCING
        thiL=instanceMatrix*thiL;
       #endif
       vThiLightingWP=(modelMatrix*thiL).xyz;
       vThiLightingWN=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz);
     `);
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\nvarying vec3 vThiLightingWP; varying vec3 vThiLightingWN; uniform sampler2D uThiAlleyDonor; uniform float uThiAlleySun;')
     .replace('#include <opaque_fragment>',`
       float thiScope = (1.-smoothstep(2.8,4.10,abs(vThiLightingWP.x-433.05))) *
        smoothstep(-392.,-385.,vThiLightingWP.z)*(1.-smoothstep(-333.,-327.,vThiLightingWP.z));
       if(thiScope>.001){
        float thiVertical=1.-abs(normalize(vThiLightingWN).y);
        float thiLow=1.-smoothstep(.25,3.1,vThiLightingWP.y);
        float thiHigh=smoothstep(1.5,8.,vThiLightingWP.y);
        // Cool view of the open sky, less occlusion facing upwards, and contact under the end walls.
        vec3 thiShade=mix(vec3(.83,.90,.96),vec3(.96,.99,1.02),thiHigh);
        outgoingLight*=mix(vec3(1.),thiShade,thiScope*thiVertical*.66);
        outgoingLight+=vec3(.014,.024,.038)*thiScope*(.24+.59*thiHigh)*thiVertical*diffuseColor.rgb;
        float thiZ=(vThiLightingWP.z+392.)/65.;
        float thiOpen=texture2D(uThiAlleyDonor,vec2(.50,thiZ)).r*.46+
            (texture2D(uThiAlleyDonor,vec2(.44,thiZ+.017)).r+
            texture2D(uThiAlleyDonor,vec2(.57,thiZ-.017)).r)*.27;
        // Contact falloff only for vertical surfaces close to the road; daylight only.
        outgoingLight+=diffuseColor.rgb*vec3(.092,.054,.027)*thiScope*thiLow*thiVertical*thiOpen*smoothstep(.10,.34,uThiAlleySun);
       }
       #include <opaque_fragment>
     `);
   };
   m.needsUpdate=true;
 }
 return {receivers:shadowReceivers.length,donors,samples,materials:candidates.size,occluderMeshes:solids.length,occluderInstances:blockers.length};
}
