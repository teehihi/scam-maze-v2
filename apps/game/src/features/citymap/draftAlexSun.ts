import * as T from 'three';

const SIZE=384;
export function wantsAlexSunPass(x:number,z:number,elevation:number){
 return x>-75&&x<75&&z>-102&&z<41&&elevation>.12;
}
export function movedAlexSun(previous:T.Vector3,current:T.Vector3){
 return previous.dot(current)<Math.cos(Math.PI/60);
}

// One small directional depth pass of this row, only when the sun moves
// enough and the player is nearby. Reuses static GLB geometry, never the city.
export function makeAlexSun(renderer:T.WebGLRenderer,sunDir:()=>T.Vector3,cloud:()=>number) {
 const scene=new T.Scene();
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide});
 scene.overrideMaterial=depth;
 const shadow=new T.DepthTexture(SIZE,SIZE,T.UnsignedIntType);
 shadow.minFilter=shadow.magFilter=T.NearestFilter;
 const rt=new T.WebGLRenderTarget(SIZE,SIZE,{depthTexture:shadow,depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const cam=new T.OrthographicCamera(-1,1,1,-1,.1,152);
 const bounds=new T.Box3(), tmp=new T.Box3(), center=new T.Vector3();
 const lastDir=new T.Vector3();
 const proj={value:new T.Matrix4()}, strength={value:0}, soft={value:0};
 const all: { mesh:T.Mesh; caster:T.Mesh }[]=[];
 let newCasters=true,last=-Infinity,draws=0,disposed=false,enabled=true;
 const register=(mesh:T.Mesh)=>{
  if(mesh instanceof T.SkinnedMesh||mesh instanceof T.InstancedMesh||!mesh.geometry.isBufferGeometry)return;
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  if(mats.every(m=>m.transparent&&m.opacity<.6))return;
  const caster=new T.Mesh(mesh.geometry,depth);
  caster.matrixAutoUpdate=false;
  scene.add(caster);
  all.push({mesh,caster});
  newCasters=true;
 };
 const install=(s:{uniforms:Record<string,T.IUniform>;vertexShader:string;fragmentShader:string})=>{
  s.uniforms.uAlexSunDepth={value:rt.depthTexture};s.uniforms.uAlexSunProj=proj;
  s.uniforms.uAlexSunStrength=strength;s.uniforms.uAlexBounce=soft;
  s.vertexShader='varying vec3 vAlexSunWorld;\n'+s.vertexShader.replace('#include <project_vertex>',
   'vAlexSunWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
  s.fragmentShader=`varying vec3 vAlexSunWorld;
uniform sampler2D uAlexSunDepth; uniform mat4 uAlexSunProj;
uniform float uAlexSunStrength; uniform float uAlexBounce;
float alexCourtyardShadow(){
 if(uAlexSunStrength<.001) return 0.;
 vec3 q=(uAlexSunProj*vec4(vAlexSunWorld,1.)).xyz*.5+.5;
 if(any(lessThan(q,vec3(.002)))||any(greaterThan(q,vec3(.998)))) return 0.;
 float blocked=0.;
 for(int ix=-1;ix<=1;ix++) for(int iy=-1;iy<=1;iy++){
   vec2 tap=vec2(float(ix),float(iy))*(1.45/${SIZE}.0);
   blocked+=step(texture2D(uAlexSunDepth,q.xy+tap).r+.00027,q.z);
 }
 return blocked/9.;
}
`+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 float alexDirectShade=alexCourtyardShadow()*uAlexSunStrength;
 reflectedLight.directDiffuse *= 1.-alexDirectShade;
 reflectedLight.directSpecular *= 1.-alexDirectShade;
 // A small warm component remains on patches in shade. No whole-scene gain.
 reflectedLight.indirectDiffuse += diffuseColor.rgb*vec3(.032,.023,.015)*uAlexBounce*(.3+.7*alexDirectShade);
 `);
 };
 const update=(x:number,z:number,t:number)=>{
  if(disposed)return;
  if(!enabled){strength.value=0;soft.value=0;return;}
  const dir=sunDir();
  const nearby=wantsAlexSunPass(x,z,dir.y);
  const hasNativeShadows=renderer.shadowMap.enabled;
  const day=nearby?T.MathUtils.smoothstep(dir.y,.12,.36)*(1-T.MathUtils.clamp(cloud(),0,1)*.67):0;
  soft.value=day;
  // Don't double up on the engine's real sun shadows in hardware Medium/High.
  if(!nearby||hasNativeShadows||!all.length){strength.value=0;return;}
  strength.value=draws?.65*day:0;
  if(t-last<5||(draws&&!newCasters&&!movedAlexSun(lastDir,dir)))return;
  bounds.makeEmpty();
  for(const {mesh,caster} of all){
   mesh.updateWorldMatrix(true,false);
   caster.matrix.copy(mesh.matrixWorld);
   caster.matrixWorldNeedsUpdate=true;
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   if(mesh.geometry.boundingBox)bounds.union(tmp.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld));
  }
  if(bounds.isEmpty())return;
  bounds.getCenter(center);
  cam.position.copy(center).addScaledVector(dir,74);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  let ax0=Infinity,ax1=-Infinity,ay0=Infinity,ay1=-Infinity;
  const point=new T.Vector3();
  for(const xx of [bounds.min.x,bounds.max.x])for(const yy of [bounds.min.y,bounds.max.y])for(const zz of [bounds.min.z,bounds.max.z]){
   point.set(xx,yy,zz).applyMatrix4(cam.matrixWorldInverse);
   ax0=Math.min(ax0,point.x);ax1=Math.max(ax1,point.x);ay0=Math.min(ay0,point.y);ay1=Math.max(ay1,point.y);
  }
  cam.left=ax0-1;cam.right=ax1+1;cam.bottom=ay0-1;cam.top=ay1+1;
  cam.updateProjectionMatrix();
  proj.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const prev=renderer.getRenderTarget();
  const faces=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
  try{
   renderer.setRenderTarget(rt);
   renderer.clear();
   renderer.render(scene,cam);
   draws++;newCasters=false;lastDir.copy(dir);last=t;strength.value=.65*day;
  }finally{renderer.setRenderTarget(prev,faces,level);}
 };
 return {register,install,update,setPreview(v:boolean){enabled=v;},stats:()=>({draws,casters:all.length,strength:strength.value}),dispose(){disposed=true;scene.clear();rt.dispose();depth.dispose();}};
}
export type AlexSun=ReturnType<typeof makeAlexSun>;
