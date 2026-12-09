import type {Material} from 'three';

type Surface='asphalt'|'sidewalk'|'kerb';
type FinishStrength = { value: number };

/** Bounded activation: stay on for nearby street views and fade out before
 * crossing back into the rest of the city. Use the same strip as the shader. */
export function thiNgheAlleyFinishStrength(x: number, z: number, enabled: boolean): number {
  if (!enabled) return 0;
  const dx = Math.max(0, Math.abs(x - 433.05) - 4.7);
  const dz = Math.max(0, -393 - z, z + 327);
  const distanceSq = dx * dx + dz * dz;
  if (distanceSq <= 55 ** 2) return 1;
  if (distanceSq >= 80 ** 2) return 0;
  const t = (distanceSq - 55 ** 2) / (80 ** 2 - 55 ** 2);
  return 1 - t * t * (3 - 2 * t);
}

/** A small look test on the reviewed north-bank lane. Routes, geometry, kerb
 * height and collisions use the original mesh; only albedo in this strip changes. */
export function addThiNgheAlleyFinish(material: Material, kind: Surface, strength: FinishStrength = { value: 1 }) {
 const previous=material.onBeforeCompile.bind(material);
 const key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+':thi-nghe-alley-v2:'+kind;
 material.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer);
  shader.uniforms.uThiNgheFinish = strength;
  shader.vertexShader=shader.vertexShader
   .replace('#include <common>','#include <common>\nvarying vec3 vThiNgheAlleyW;')
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 thiAlleyP=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      thiAlleyP=instanceMatrix*thiAlleyP;
    #endif
    vThiNgheAlleyW=(modelMatrix*thiAlleyP).xyz;
   `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
    #include <common>
    varying vec3 vThiNgheAlleyW;
    uniform float uThiNgheFinish;
    float tnaHash(vec2 p){return fract(52.9829189 * fract(dot(p,vec2(.06711056,.00583715))));}
    float tnaNoise(vec2 p){
     vec2 f=fract(p),i=floor(p);
     vec2 w=f*f*(3.-2.*f);
     return mix(mix(tnaHash(i),tnaHash(i+vec2(1.,0.)),w.x),
                mix(tnaHash(i+vec2(0.,1.)),tnaHash(i+vec2(1.,1.)),w.x),w.y);
    }
   `);
  const apply=kind==='asphalt'?`
    #ifdef USE_MAP
    // Reuse already-sampled road color instead of fetching the atlas a second time.
    float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    vec3 fine=vec3(.125,.122,.115)+vec3((l-.18)*.20 + (thiWear-.5)*.019);
    diffuseColor.rgb=mix(diffuseColor.rgb,fine,strip*.84);
    #endif
  `:kind==='sidewalk'?`
    // Preserve a hint of the existing pavers but take out the orange sheen.
    float oldGrey=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    vec3 mortar=vec3(.145,.141,.130)+vec3((oldGrey-.23)*.25+(thiWear-.5)*.051);
    diffuseColor.rgb=mix(diffuseColor.rgb,mortar,strip*.78);
  `:`
    // Weathering along the existing curb base without shifting its height.
    float wetFoot=1.-smoothstep(.005,.155,vThiNgheAlleyW.y);
    vec3 concrete=vec3(.239,.226,.204)*(1.-wetFoot*.19)+vec3((thiWear-.5)*.037);
    diffuseColor.rgb=mix(diffuseColor.rgb,concrete,strip*.72);
  `;
  // Insert the asphalt tint BEFORE the remaining wet-road material code appended
  // after map_fragment. That preserves wet darkening, pooled roughness and ripples.
  const anchor=kind==='asphalt'?'#include <map_fragment>':'#include <color_fragment>';
  shader.fragmentShader=shader.fragmentShader.replace(anchor,`
   ${anchor}
   if (uThiNgheFinish > .001) {
    vec2 th=vThiNgheAlleyW.xz;
    float strip=uThiNgheFinish*(1.-smoothstep(3.15,4.7,abs(th.x-433.05)))
                   *smoothstep(-393.,-389.,th.y)*(1.-smoothstep(-329.,-327.,th.y));
    if(strip>.001){
     float thiWear=tnaNoise(th*vec2(1.24,.48))*.72+tnaNoise(th*vec2(.35,.14))*.28;
     ${apply}
    }
   }
  `);
 };
 return material;
}
