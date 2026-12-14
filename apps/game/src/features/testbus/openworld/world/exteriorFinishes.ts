import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from "three";
import { injectTropicalWeathering } from "./pbrTextures";

/** Five vertical boards in the original 512 px oak scan. One 1.1 m
 * repeat keeps their widths stable on doors and shallow cabinets. */
export function stainedOak() {
  const oak = new TextureLoader().load(import.meta.env.BASE_URL + "assets/saigon/residences/natural-oak.webp");
  oak.colorSpace = SRGBColorSpace;
  oak.wrapS = oak.wrapT = RepeatWrapping;
  oak.anisotropy = 4;
  const mat = new MeshStandardMaterial({
    map: oak, bumpMap: oak, bumpScale: .0017, color: 0xa59389, roughness: .58,
  });
  injectTropicalWeathering(mat, "wall", .3, 1.1);
  return mat;
}

/** Painted steel is dielectric until a chip exposes metal. Concentrate
 * oxidation at wet feet and on unprotected upward-facing ledges. */
export function enamelledSteel(mat: MeshStandardMaterial) {
  mat.metalness = .04;
  injectTropicalWeathering(mat, "wall", .38);
  const weather = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => "saigon-steel-enamel-v1";
  mat.onBeforeCompile = (shader, renderer) => {
    weather.call(mat, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <metalnessmap_fragment>", /* glsl */ `
      #include <metalnessmap_fragment>
      float resolveChips = 1. - smoothstep(.006,.032,length(fwidth(vSaigonWorld)));
      if (resolveChips > .001) {
        vec3 point = vSaigonWorld;
        float facingUp = max(vSaigonNorm.y,0.);
        float shelf = facingUp * groundExposure(point + vec3(0., .08, 0.));
        float splashZone = (1.-smoothstep(.19,.56,point.y)) * microN;
        vec2 place = vec2(point.x + point.z,point.y - .4*point.z);
        float flake = sNoise(place * vec2(23.,44.)) * .37 + sNoise(place * 6.4) * .63;
        float wear = flake + .17 * shelf + .23 * splashZone;
        float edge = smoothstep(.81,.92,wear) * resolveChips;
        float oxide = smoothstep(.87,1.03,wear);
        vec3 exposedSteel = mix(vec3(.165,.159,.141),vec3(.158,.047,.016),oxide);
        diffuseColor.rgb = mix(diffuseColor.rgb,exposedSteel,edge);
        metalnessFactor = mix(metalnessFactor,.77 * (1.-oxide),edge);
        roughnessFactor = mix(roughnessFactor,.50 + oxide*.39,edge);
        roughnessFactor = mix(roughnessFactor,.24,shelf*uSaigonFilm);
      }
    `);
  };
  return mat;
}
