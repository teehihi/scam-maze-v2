import type {Material} from 'three';

type Surface='asphalt'|'sidewalk'|'kerb';

/** A small look test on the reviewed north-bank lane. Routes, geometry, kerb
 * height and collisions use the original mesh; only albedo in this strip changes. */
export function addThiNgheAlleyFinish(material: Material, kind: Surface) {
 const previous=material.onBeforeCompile.bind(material);
 const key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+':thi-nghe-alley-v1:'+kind;
 material.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer);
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
    // Small aggregate and low-contrast remnants from the original local road scan.
    vec3 worn=texture2D(map,vMapUv*2.1+vec2(.17,.32)).rgb;
    float l=dot(worn,vec3(.2126,.7152,.0722));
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
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 th=vThiNgheAlleyW.xz;
   float strip=(1.-smoothstep(3.15,4.7,abs(th.x-433.05)))
                  *smoothstep(-393.,-389.,th.y)*(1.-smoothstep(-329.,-327.,th.y));
   if(strip>.001){
    float thiWear=tnaNoise(th*vec2(1.24,.48))*.72+tnaNoise(th*vec2(.35,.14))*.28;
    ${apply}
   }
  `);
 };
 return material;
}
