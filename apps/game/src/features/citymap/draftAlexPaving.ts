import * as T from 'three';
import { installQ10PaverWeather } from '../testbus/openworld/simulation/q10PaverWeather';
import { SAIGON_SHADER_UNIFORMS } from '../testbus/openworld/world/pbrTextures';
import { originalQ10Apron } from '../testbus/openworld/simulation/q10-materials';

// The review's east-side pedestrian strip and alley landing only. The
// native kerb, exact draft polygons, driveway cuts and ground stay in place.
export const ALEX_DRAFT_WALK={x0:0,x1:13.5,z0:-70,z1:10.91} as const;
export const usesAlexPaving=(x:number,z:number)=>x>=ALEX_DRAFT_WALK.x0&&x<=ALEX_DRAFT_WALK.x1&&z>=ALEX_DRAFT_WALK.z0&&z<=ALEX_DRAFT_WALK.z1;
/** Same source as the original outside strip in cityLayer.ts, not a new scan. */
export function loadAlexDraftPaving(){
 const original=originalQ10Apron();
 const map=original.map!;
 original.dispose(); // Three's material disposal does not own its map
 return map;
}
export function paintAlexDraftWalk(m:T.Material,map:T.Texture){
 // A native fan apron already has the texture, UVs and weather treatment.
 if (m instanceof T.MeshStandardMaterial && m.map?.name === 'q10-fan-apron') return;
 const prev=m.onBeforeCompile, key=m.customProgramCacheKey.bind(m);
 m.onBeforeCompile=(s,r)=>{
  prev.call(m,s,r);
  s.uniforms.uAlexPaving={value:map};
  s.vertexShader='varying vec3 vAlexWalkPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
  vec4 alexLocal=vec4(transformed,1.0);
  #ifdef USE_INSTANCING
  alexLocal=instanceMatrix*alexLocal;
  #endif
  vAlexWalkPos=(modelMatrix*alexLocal).xyz;
  #include <project_vertex>`);
  const sidewalk=`vAlexWalkPos.x>=${ALEX_DRAFT_WALK.x0.toFixed(2)} && vAlexWalkPos.x<=${ALEX_DRAFT_WALK.x1.toFixed(2)} &&
     vAlexWalkPos.z>=${ALEX_DRAFT_WALK.z0.toFixed(2)} && vAlexWalkPos.z<=${ALEX_DRAFT_WALK.z1.toFixed(2)} &&
     vAlexWalkPos.y>0.085 && vAlexWalkPos.y<0.205`;
  // Match q10ApronUV and preserve the original color rather than tinting it.
  s.fragmentShader='varying vec3 vAlexWalkPos; uniform sampler2D uAlexPaving;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  bool alexWalk = ${sidewalk};
  if(alexWalk) diffuseColor.rgb=texture2D(uAlexPaving,vec2(vAlexWalkPos.x,-vAlexWalkPos.z)*0.66).rgb;`);
 };
 m.customProgramCacheKey=()=>key()+'|alex-original-fan-pavers-v2';
 installQ10PaverWeather(m, SAIGON_SHADER_UNIFORMS.uWetness, true, SAIGON_SHADER_UNIFORMS);
 m.needsUpdate=true;
}
