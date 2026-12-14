import { BufferAttribute, LinearFilter, Mesh, TextureLoader, type Group, type MeshStandardMaterial } from "three";
import atlas from "./courtyardAtlas.json";
import { SAIGON_SHADER_UNIFORMS } from "./pbrTextures";

export const ATLAS_SIZE = 1024;
type Layout = Record<string, number[]>;

/** Only authored boxes and planes enter the secondary UV set. Key the baked
 * rectangles by transform rather than child order. Moving an entrance in the
 * map editor must never give its light to a different surface. */
export function courtyardKey(mesh: Mesh) {
  mesh.updateMatrix();
  const m = mesh.matrix.elements;
  const position = [m[12],m[13],m[14]];
  if (mesh.geometry.type === "PlaneGeometry") return "p" + position.concat(m.slice(0,3),m.slice(4,7)).map(x => Math.round(x*1000)).join(",");
  if (mesh.geometry.type !== "BoxGeometry" || mesh.quaternion.w !== 1) return;
  return position.concat(m[0],m[5],m[10]).map(x => Math.round(x*1000)).join(",");
}

/** Keep the original photographic UVs. Three's box and plane primitives
 * share the same four-vertex order on each face. Uncharted fragments sample
 * the neutral corner. Do not modify scene-kit's shared unit geometry. */
export function applyCourtyardUV(mesh: Mesh, layout: Layout = atlas) {
  const key = courtyardKey(mesh);
  const charts = key ? layout[key] : undefined;
  if (!charts) return false;
  const geo = mesh.geometry.clone();
  const count = geo.getAttribute("position").count;
  const uv = new BufferAttribute(new Float32Array(2 * count), 2);
  for (let i=0; i<count; i+=4) {
    if (!charts[i+2]) continue;
    const u = (charts[i]+.5)/ATLAS_SIZE, v = (charts[i+1]+.5)/ATLAS_SIZE;
    const right = u + (charts[i+2]-1)/ATLAS_SIZE;
    const bottom = v + (charts[i+3]-1)/ATLAS_SIZE;
    uv.setXY(i, u, v);
    uv.setXY(i+1, right, v);
    uv.setXY(i+2, u, bottom);
    uv.setXY(i+3, right, bottom);
  }
  geo.setAttribute("uv1",uv);
  mesh.geometry = geo;
  return true;
}

const courtyardKeyLight = /* glsl */ `
  // In compatibility mode there is no shadow camera. Intersect
  // the directional ray with the sloped sheet and balcony deck.
  #if NUM_DIR_LIGHTS > 0 && !defined(USE_SHADOWMAP)
    vec3 L = inverseTransformDirection(directionalLights[0].direction,viewMatrix);
    float roofD = (6.42 - .0852*(P.z+15.65) - P.y) / max(.03,L.y + L.z*.0852);
    vec2 roof = abs(P.xz + L.xz * roofD - vec2(22.5,-15.65)) - vec2(9.60,3.786);
    float penumbra = .012 + max(0.,roofD)*.006;
    float openSun = roofD > .0 ? smoothstep(-penumbra,penumbra,max(roof.x,roof.y)) : 1.;
    float deckD = (3.09 - P.y) / max(.03,L.y);
    vec2 deck = abs(P.xz + L.xz * deckD - vec2(25.4,-13.55)) - vec2(6.3,1.15);
    openSun = min(openSun,deckD > .13 ? smoothstep(-.035,.035,max(deck.x,deck.y)) : 1.);
    // A low eastern ray can miss the sheet yet still strike the
    // 6.25 m party wall. The courtyard boundary to the south is lower.
    // Test through the inside face. A centimetre of bias towards the
    // viewer left a sunlit hairline on the adjoining deck and plaster.
    if (L.x > .01 && P.x <= 31.5801) {
      vec2 edge = P.yz + L.yz * ((31.58-P.x)/L.x);
      float gap = max(edge.x-6.25,abs(edge.y+12.9)-6.3);
      openSun = min(openSun,smoothstep(-.06,.06,gap));
    }
    if (L.z > .01 && P.z <= -6.7599) {
      vec2 edge = P.xy + L.xy * ((-6.76-P.z)/L.z);
      float gap = max(edge.y-3.10,abs(edge.x-22.5)-9.3);
      openSun = min(openSun,smoothstep(-.06,.06,gap));
    }
    float direct = mix(1., .055 + .945*openSun,day*smoothstep(.04,.18,L.y));
    reflectedLight.directDiffuse *= direct;
    reflectedLight.directSpecular *= direct;
  #endif
`;

/** Small fittings share architectural shade without occupying atlas charts. */
export function shelterFixtures(fixtures: MeshStandardMaterial[]) {
  for (const mat of fixtures) {
    const previous = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + "-sheltered-v1";
    mat.onBeforeCompile = (shader,renderer) => {
      previous.call(mat,shader,renderer);
      shader.uniforms.uCourtyardNight = SAIGON_SHADER_UNIFORMS.uNight;
      const position = "varying vec3 vFixture;\n";
      shader.vertexShader = position + shader.vertexShader.replace("#include <project_vertex>", `
        #include <project_vertex>
        vec4 fitting = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          fitting = instanceMatrix*fitting;
        #endif
        vFixture = (modelMatrix*fitting).xyz;
      `);
      shader.fragmentShader = position + "uniform float uCourtyardNight;\n" + shader.fragmentShader.replace(
        "#include <aomap_fragment>", /* glsl */ `
          #include <aomap_fragment>
          {
            vec3 P = vFixture;
            float day = 1.-smoothstep(.10,.72,uCourtyardNight);
            float shelter = (1.-smoothstep(-14.5,-11.8,P.z)) * smoothstep(-15.2,-14.7,P.z)
                          * (1.-smoothstep(6.1,6.4,P.y)) * smoothstep(13.1,13.5,P.x);
            reflectedLight.indirectDiffuse *= 1.-.47*shelter;
            reflectedLight.indirectSpecular *= 1.-.55*shelter;
            ${courtyardKeyLight}
          }
        `);
    };
  }
}

/** Visibility is baked once from the actual fixed architecture. Dynamic
 * shadows, albedo, sky, room lamps and wetness remain live in the game. */
export function lightCourtyard(root: Group, receivers: MeshStandardMaterial[]) {
  if (typeof document === "undefined") return;
  const texture = new TextureLoader().load(import.meta.env.BASE_URL+"assets/saigon/residences/courtyard-visibility.png", () => {
    for (const mat of receivers) mat.aoMapIntensity = 1;
  });
  texture.flipY = false;
  texture.channel = 1;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = LinearFilter;
  for (const child of root.children) {
    if (child instanceof Mesh && receivers.includes(child.material)) applyCourtyardUV(child);
  }
  for (const mat of receivers) {
    const previous = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.aoMap = texture;
    mat.aoMapIntensity = 0;
    mat.customProgramCacheKey = () => key + "-courtyard-v1";
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat,shader,renderer);
      shader.uniforms.uCourtyardNight = SAIGON_SHADER_UNIFORMS.uNight;
      shader.fragmentShader = "uniform float uCourtyardNight;\n" + shader.fragmentShader.replace(
        "#include <aomap_fragment>", /* glsl */ `
        #ifdef USE_AOMAP
          if (aoMapIntensity > 0. && vAoMapUv.x > 0.) {
            // R gives short-range openness. G gives the fraction of the
            // cosine-weighted hemisphere with a path to the sky. B includes
            // reflected lamp light and the view factor of the lit blinds.
            vec3 field = texture2D(aoMap,vAoMapUv).rgb;
            float day = 1.-smoothstep(.10,.72,uCourtyardNight);
            float sky = clamp(field.g / max(.32,.5 + .5*vSaigonNorm.y), 0., 1.);
            // Three applies R below, including specular occlusion.
            vec3 escape = mix(vec3(.49,.43,.37),vec3(1.),sky);
            reflectedLight.indirectDiffuse *= mix(vec3(.75),escape,day);
            reflectedLight.indirectSpecular *= mix(.32,1.,sky);
            reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.67,.42,.24) * field.b * (1.-day);
            vec3 P = vSaigonWorld;
            ${courtyardKeyLight}
          }
        #endif
        #include <aomap_fragment>`);
    };
  }
  return texture;
}
