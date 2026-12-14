import {
  ClampToEdgeWrapping, LinearFilter, Mesh, MeshStandardMaterial, NoColorSpace,
  ShaderChunk, type Group, type Texture,
} from "three";
import { binhTayRainRoofs } from "./binhTayRainShelter";

// A 4x4 grid of horizontal slices. Leave space around the shell so
// outward-facing walls sample the exterior side of the masonry.
export const HALL_VOLUME = {
  x: -52, y: 0, z: -153, width: 34, height: 7, depth: 47,
  side: 128, slices: 16,
} as const;
export const HALL_FIELD_FILE = "hall-light.png";

const worldPoint = /* glsl */ `
  #include <project_vertex>
  vec4 hallPoint = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    hallPoint = instanceMatrix * hallPoint;
  #endif
  vHallPoint = (modelMatrix * hallPoint).xyz;
`;

const volume = HALL_VOLUME;
const declarations = /* glsl */ `
  varying vec3 vHallPoint;
  uniform sampler2D uHallField;
  uniform float uHallReady;

  vec2 hallLayer(vec2 p, float layer) {
    vec2 tile = vec2(mod(layer, 4.), floor(layer*.25));
    return (tile + clamp(p, vec2(.5 / ${volume.side}.), vec2(1.-.5 / ${volume.side}.))) * .25;
  }
  vec3 hallLight(vec3 p) {
    float y = clamp(p.y*${volume.slices}. - .5, 0., ${volume.slices-1}.);
    float i = floor(y);
    vec3 a = texture2D(uHallField, hallLayer(p.xz, i)).rgb;
    vec3 b = texture2D(uHallField, hallLayer(p.xz, min(${volume.slices-1}., i+1.))).rgb;
    return mix(a,b,fract(y));
  }
`;

// Project the directional light through the same open sky court used by
// rain. This fallback only applies where there is no shadow-map receiver.
// Keep the point and spot contributions from the counters intact.
const eaves = binhTayRainRoofs().map(r => /* glsl */ `
  shade = max(shade, hallRoof(p, slope, ${r.eave.toFixed(2)},
    vec4(${[r.x0, r.z0, r.x1, r.z1].map(n => n.toFixed(3)).join(", ")})));
`).join("");
const roofShade = /* glsl */ `
  float hallRoof(vec3 p, vec2 slope, float height, vec4 edges) {
    vec2 q = p.xz + slope*(height-p.y);
    vec2 d = min(q-edges.xy, edges.zw-q);
    return smoothstep(-.16, .16, min(d.x, d.y)) * smoothstep(0., .24, height-p.y);
  }
  float hallSun(vec3 p, vec3 sun) {
    if (p.y > 4.87 || sun.y < .02) return 1.;
    vec2 slope = sun.xz / max(.08, sun.y);
    float shade = 0.;
    ${eaves}
    return 1. - .94 * shade * smoothstep(.02, .18, sun.y);
  }
`;
const directCall = "getDirectionalLightInfo( directionalLight, directLight );";
const directLighting = ShaderChunk.lights_fragment_begin.replace(directCall, /* glsl */ `
  ${directCall}
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  if (!receiveShadow)
  #endif
  {
    directLight.color *= hallSun(vHallPoint, inverseTransformDirection(directLight.direction, viewMatrix));
  }
`);

const indirect = (floor: boolean) => /* glsl */ `
  #include <aomap_fragment>
  if (uHallReady > .5) {
    // Move the sample out of the occupied voxel, towards the visible face.
    vec3 face = inverseTransformDirection(normal, viewMatrix);
    vec3 probe = vHallPoint + .16 * face;
    vec3 q = (probe - vec3(${volume.x}.,${volume.y}.,${volume.z}.))
      / vec3(${volume.width}.,${volume.height}.,${volume.depth}.);
    vec2 rim = min(q.xz, vec2(1.)-q.xz);
    float w = smoothstep(.0,.022,min(rim.x,rim.y)) * (1.-smoothstep(.89,1.,q.y));
    if (w > 0.) {
      float access = w * ${floor ? ".46" : "1."};
      vec3 field = hallLight(q);
      float sky = smoothstep(.015,.91,field.r);
      float contact = mix(.45, 1., smoothstep(.18,.89,field.g));
      // Filtered skylight gives way to secondary light from the red tile
      // soffits and cream plaster. The floor already has baked aisle tint.
      vec3 ambient = mix(vec3(.46,.40,.34), vec3(1.), sky);
      reflectedLight.indirectDiffuse *= mix(vec3(1.), ambient * contact, access);
      reflectedLight.indirectSpecular *= mix(1., (.25+.75*sky)*contact,access);
      // The nine fixed tubes stay visible beyond the live light pool.
      // Their irradiance at a horizontal floor probe is about 7% of the
      // near-fixture value. A vertical face receives the softer return.
      float strip = field.b * w * (.39 + .61 * max(0.,face.y));
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.98,.91,.79) * strip;
    }
  }
`;

export function lightBinhTayHall(root: Group, owner: MeshStandardMaterial) {
  const field = { value: null as Texture | null };
  const ready = { value: 0 };
  // Late packs may share materials across several meshes. Patch once without
  // retaining them after their streaming owner releases a pack.
  const receivers = new WeakSet<MeshStandardMaterial>();
  let disposed = false;
  function receive(group: Group) {
    if (disposed) return;
    group.traverse(mesh => {
      if (!(mesh instanceof Mesh)) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (m instanceof MeshStandardMaterial && !m.transparent && !receivers.has(m)) patch(m);
      }
    });
  }
  function patch(mat: MeshStandardMaterial) {
    receivers.add(mat);
    const previous = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    const floor = !!mat.userData.saigonGround;
    mat.customProgramCacheKey = () => key + (floor ? "-hall-floor-v1" : "-hall-v1");
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer);
      shader.uniforms.uHallField = field;
      shader.uniforms.uHallReady = ready;
      shader.vertexShader = "varying vec3 vHallPoint;\n"
        + shader.vertexShader.replace("#include <project_vertex>", worldPoint);
      shader.fragmentShader = declarations + (floor ? "" : roofShade) + shader.fragmentShader
        .replace("#include <aomap_fragment>", indirect(floor));
      if (!floor) shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_begin>", directLighting);
    };
    mat.needsUpdate = true;
  }
  receive(root);
  owner.addEventListener("dispose", () => {
    disposed = true;
    field.value?.dispose();
    field.value = null;
    ready.value = 0;
  });
  function setField(map: Texture) {
    if (disposed) {
      map.dispose();
      return;
    }
    map.wrapS = map.wrapT = ClampToEdgeWrapping;
    map.flipY = map.generateMipmaps = false;
    map.colorSpace = NoColorSpace;
    map.minFilter = map.magFilter = LinearFilter;
    map.anisotropy = 1;
    map.needsUpdate = true;
    if (field.value !== map) field.value?.dispose();
    field.value = map;
    ready.value = 1;
  }
  return { setField, receive };
}
