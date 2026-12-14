import { DataTexture, LinearFilter, RedFormat, Vector4 } from "three";
import type { CityRect } from "./cityGen";

type Mass = CityRect & {heightM: number; walkable?: boolean};

/** One static channel for the skyline of the approved plan. A dark border
 * leaves rays outside the city open. Streaming, the sun and the viewer never
 * invalidate this field. Return the tallest roof where parcels overlap. */
export function buildCityRoofline(frame: CityRect, lots: readonly Mass[]) {
  const dx=frame.x1-frame.x0, dz=frame.z1-frame.z0;
  const cell=Math.max(1,dx/1278,dz/1278);
  const width=Math.min(1280,Math.ceil(dx/cell)+2);
  const height=Math.min(1280,Math.ceil(dz/cell)+2);
  const pixels=new Uint8Array(width*height);
  const col=(x:number)=>Math.ceil((x-frame.x0)/cell + .5);
  const row=(z:number)=>Math.ceil((z-frame.z0)/cell + .5);
  for (const lot of lots) {
    if (lot.walkable || lot.heightM < 2.4 || Math.min(lot.x1-lot.x0,lot.z1-lot.z0) < 1.2) continue;
    const roof=Math.min(255,Math.round(lot.heightM));
    const i0=Math.max(1,col(lot.x0)), i1=Math.min(width-1,col(lot.x1));
    const j0=Math.max(1,row(lot.z0)), j1=Math.min(height-1,row(lot.z1));
    for(let j=j0;j<j1;j++) for(let i=i0;i<i1;i++) {
      const k=j*width+i;
      pixels[k]=Math.max(pixels[k],roof);
    }
  }
  const texture=new DataTexture(pixels,width,height,RedFormat);
  texture.name="saigon-parcel-heights";
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return {
    uLotHeights:{value:texture},
    uLotGrid:{value:new Vector4(frame.x0-cell,frame.z0-cell,1/(width*cell),1/(height*cell))},
  };
}
export type Roofline = ReturnType<typeof buildCityRoofline>;
export const noRoofline = { uLotHeights:{value:null}, uLotGrid:{value:new Vector4(0,0,0,0)} };

/** Use the same neighbouring buildings for blocked skylight, soft far shade
 * and reflected silhouettes. At grazing angles these are only massing cues.
 * They fade before the distant LOD. No camera texture or second scene draw. */
export const rooflineGLSL = /* glsl */ `
  uniform sampler2D uLotHeights;
  uniform vec4 uLotGrid;
  float roofAt(vec2 p) {
    return texture2D(uLotHeights,(p-uLotGrid.xy)*uLotGrid.zw).r*255.;
  }
  float skylineSlope(vec3 point,vec2 axis) {
    // Angular elevation of the highest obstruction across a lane, a
    // two-way street and the far frontage of the wider boulevards.
    vec3 heights = vec3(roofAt(point.xz+axis*5.),roofAt(point.xz+axis*13.),roofAt(point.xz+axis*29.));
    vec3 slope = (heights-point.y)/vec3(5.,13.,29.);
    return max(0.,max(slope.x,max(slope.y,slope.z)));
  }
  vec3 urbanReflection(vec3 probe,vec3 point,vec3 ray,float night,float weight) {
    float reach = length(ray.xz);
    if (weight<.01 || reach<.10 || ray.y<-.32) return probe;
    float elevation = skylineSlope(point,ray.xz/reach);
    float blocked = smoothstep(-.056,.056,elevation-ray.y/reach)*smoothstep(.0,.20,elevation);
    // Bright parapets at street level and dimmer lower windows in shade.
    vec3 mass = mix(vec3(.074,.067,.061),vec3(.18,.18,.16),smoothstep(.0,.8,ray.y));
    mass = mix(mass,vec3(.010,.009,.008),night);
    return mix(probe,mass,.80*weight*blocked);
  }
`;

/** The physical materials already own a time-of-day probe. Sample its
 * reflected direction for the glazing coat, keeping the diffuse wall dry. */
export const reflectedSkyGLSL = /* glsl */ `
  #if defined(STANDARD) && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
    if (roofWeight>.01) {
      vec3 liveSky=textureCubeUV(envMap,envMapRotation*direction,.19).rgb*envMapIntensity;
      horizon=mix(horizon,liveSky,roofWeight);
    }
  #endif
  horizon=urbanReflection(horizon,roofPoint,direction,roofNight,roofWeight);
`;

/** Keep the real shadow map when available. In the compatibility pass,
 * filter the distant cut by roof height instead of painting a dark base
 * around all buildings, including open river and park frontages. */
export function shadeFacade(night: string) {
  return /* glsl */ `
    #include <aomap_fragment>
    vec3 roofPoint = cameraPosition - (vec4(vViewPosition,0.)*viewMatrix).xyz;
    float roofNight = ${night};
    float roofWeight = (1.-smoothstep(33.,78.,length(vViewPosition))) * step(.000001,uLotGrid.z);
    if (roofWeight>.01) {
      vec3 facing = inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      if(abs(facing.y)<.40) {
        float slope = skylineSlope(roofPoint,normalize(facing.xz));
        float blocked = (1.-inversesqrt(1.+slope*slope))*roofWeight;
        reflectedLight.indirectDiffuse *= 1.-vec3(.47,.53,.58)*blocked;
        reflectedLight.indirectSpecular *= 1.-.54*blocked;
        #if NUM_DIR_LIGHTS > 0 && !defined(USE_SHADOWMAP)
          vec3 sun = inverseTransformDirection(directionalLights[0].direction,viewMatrix);
          float sunReach = length(sun.xz);
          if (dot(sun,facing)>.01 && sunReach>.10 && sun.y>.02 && roofNight<.90) {
            float angle = skylineSlope(roofPoint,sun.xz/sunReach);
            float shade = smoothstep(-.085,.085,angle-sun.y/sunReach);
            float access = 1.-.84*shade*roofWeight*(1.-roofNight);
            reflectedLight.directDiffuse *= access;
            reflectedLight.directSpecular *= access;
          }
        #endif
      }
    }
  `;
}
