import { LinearFilter, TextureLoader, Vector3, Vector4, type MeshStandardMaterial, type Texture } from "three";
import atlas from "./streetVisibility.json";

export function facadeTile(name?: string) {
  if (!name || !Object.hasOwn(atlas.tiles,name)) return;
  const {left,bottom,min,max} = atlas.tiles[name as keyof typeof atlas.tiles];
  const origin=new Vector3().fromArray(min);
  const size=new Vector3().fromArray(max).sub(origin);
  return {
    uSectionOrigin:{value:origin},
    uSectionScale:{value:new Vector3(1/size.x,1/size.y,1/size.z)},
    uSectionTile:{value:new Vector4(left+.5,bottom+.5,atlas.width-1,atlas.height-1).divideScalar(atlas.size)},
  };
}

/**
 * One shared linear RGB field for the original street-facing (+Z) facades.
 * R is cosine-weighted visible sky, G is open lower hemisphere and B is
 * normalised depth. A balcony cannot imprint its own response on the glass
 * behind it. Unrecognised replacements keep the normal dynamic lighting.
 */
export class StreetVisibility {
  private texture?: Texture;
  private ready={value:0};
  private disposed=false;

  apply(material: MeshStandardMaterial, name?: string) {
    const tile=facadeTile(name);
    if(!tile || this.disposed)return;
    if(!this.texture) {
      this.texture=new TextureLoader().load(import.meta.env.BASE_URL+"assets/saigon/residences/street-visibility.png",()=>{
        if(!this.disposed)this.ready.value=1;
      });
      this.texture.name="street-sky-and-pavement";
      this.texture.minFilter=this.texture.magFilter=LinearFilter;
      this.texture.generateMipmaps=false;
    }
    const previous=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    const closure=/^(Oxidized brown shutter|Dark brown sectional garage)$/i.test(material.name);
    material.customProgramCacheKey=()=>key+"-street-section-v1";
    material.onBeforeCompile=(s,r)=>{
      previous.call(material,s,r);
      Object.assign(s.uniforms,tile,{
        uSectionLight:{value:this.texture},
        uSectionReady:this.ready,
        uSectionRibs:{value:closure?1:0},
      });
      s.vertexShader=`
        uniform vec3 uSectionOrigin, uSectionScale;
        varying vec4 vSectionPoint;
        varying vec3 vSectionFront;
      `+s.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        vSectionPoint = vec4((position-uSectionOrigin)*uSectionScale,normal.z);
        vSectionFront = normalMatrix * vec3(0.,0.,1.);
      `);
      s.fragmentShader=`
        uniform float uSectionReady,uSectionRibs;
        uniform sampler2D uSectionLight;
        uniform vec4 uSectionTile;
        varying vec4 vSectionPoint;
        varying vec3 vSectionFront;
      `+s.fragmentShader.replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        // At grazing angles a single sample on a horizontal 22 mm lip
        // would flicker between sky and ground. Filter its normal toward
        // the local shutter plane as its projected width approaches zero.
        if (uSectionRibs > .5) {
          float incidence = abs(dot(normal, normalize(vViewPosition)));
          float horizontal = smoothstep(.72,.97,abs(inverseTransformDirection(normal,viewMatrix).y));
          float unresolved = 1.-smoothstep(.1,.68,incidence);
          normal = normalize(mix(normal,normalize(vSectionFront),.97*horizontal*unresolved));
        }
      `).replace("#include <lights_fragment_end>",`
        #include <lights_fragment_end>
        float sectionWeight = (1.-smoothstep(41.,75.,length(vViewPosition))) * uSectionReady;
        if (sectionWeight > .001) {
          vec2 sectionUV = uSectionTile.xy + clamp(vSectionPoint.xy,0.,1.) * uSectionTile.zw;
          vec3 access = texture2D(uSectionLight,sectionUV).rgb;
          float gap = access.b - vSectionPoint.z;
          float front = smoothstep(.28,.92,abs(vSectionPoint.w));
          float valid = front * (1.-smoothstep(.009,.037,abs(gap))) * smoothstep(.02,.05,access.b);
          float behind = smoothstep(.012,.058,gap);
          vec2 deficit = mix(vec2(.43,.22)*behind,1.-access.rg,valid) * sectionWeight;
          vec3 skyLoss = vec3(.48,.55,.63) * deficit.x;
          vec3 floorLoss = vec3(.235,.20,.16) * deficit.y;
          reflectedLight.indirectDiffuse *= 1. - skyLoss - floorLoss;
          reflectedLight.indirectSpecular *= 1.-dot(deficit,vec2(.51,.25));
        }
      `);
    };
  }

  dispose() {
    if(this.disposed)return;
    this.disposed=true;
    this.ready.value=0;
    this.texture?.dispose();
  }
}
