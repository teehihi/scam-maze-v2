import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, type Vector3 } from "three";

type Profile = [along: number, radius: number];

// Measured in the template's assembly frame, before scaling an approach.
// The scan folds through the centre of both tubes. Keep the original base,
// fixture collars and end hardware. The new rings terminate inside the collars.
const MAST: Profile[] = [
  [.456,0],[.456,.249],[.47,.249],[.49,.238],[.50,.221],
  [1.36,.210],[3.28,.196],[5.23,.178],[5.24,.19],[5.28,.195],[5.32,.195],[5.32,0],
];
const ARM: Profile[] = [
  [.44,0],[.44,.162],[.49,.162],[.51,.144],[3,.124],
  [6,.108],[8.25,.093],[8.26,.104],[8.30,.104],[8.30,0],
];

/** Repair only the cylindrical sections of the current optimised scan.
 * Retain the GLB transforms, footprint, authored joint detail and all
 * signal heads. The indexed result is shared by the entire traffic graph. */
export function restoreSignalSteel(source: BufferGeometry, origin: Vector3, scale: Vector3, mast: boolean) {
  const index = source.index;
  const {position,normal,uv} = source.attributes;
  if (!index || !position || !normal || !uv) return;
  const axis = mast ? 1 : 0;
  const factor = scale.getComponent(axis);
  // Never alter the simple fallback or a replacement model with a different
  // local frame. In this GLB each quantized node has uniform scale.
  if (Math.abs(factor - (mast ? 3.2982 : 4.1857)) > .001 ||
      scale.x !== scale.y || scale.y !== scale.z) return;
  const rings = mast ? MAST : ARM;
  const shift = origin.getComponent(axis);
  const lo = (rings[0][0] - shift) / factor;
  const hi = (rings[rings.length-1][0] - shift) / factor;
  const data: number[] = [], normals: number[] = [], tex: number[] = [], tris: number[] = [], finish: number[] = [];
  const remap = new Map<number,number>();
  function retained(i: number) {
    const mapped = remap.get(i);
    if (mapped !== undefined) return mapped;
    const j = data.length / 3;
    const coordinate = position.getComponent(i,axis);
    data.push(position.getX(i),position.getY(i),position.getZ(i));
    // Close the jagged end of every cut on the inside face of the weld.
    if (coordinate > lo && coordinate < hi) data[j*3+axis] = coordinate < (lo+hi)/2 ? lo : hi;
    normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    tex.push(uv.getX(i),uv.getY(i));
    finish.push(0);
    remap.set(i,j);
    return j;
  }
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
    const x = position.getComponent(a,axis), y = position.getComponent(b,axis), z = position.getComponent(c,axis);
    if (Math.min(x,y,z) < lo || Math.max(x,y,z) > hi) tris.push(retained(a),retained(b),retained(c));
  }
  if (!tris.length || tris.length >= index.count*.80) return;
  const sides = mast ? 18 : 12;
  for (let row = 0; row < rings.length; row++) {
    const [t,r] = rings[row];
    const [previous,inner] = rings[Math.max(0,row-1)];
    const [next,outer] = rings[Math.min(rings.length-1,row+1)];
    const slope = Math.atan2(inner-outer,next-previous);
    for (let j = 0; j <= sides; j++) {
      const u = j/sides;
      const cos = Math.cos(u*2*Math.PI), sin = Math.sin(u*2*Math.PI);
      const along = Math.sin(slope), radial = Math.cos(slope);
      const x = mast ? -.0086*t + r*cos : t;
      const y = mast ? t : 5.733+.005*t + r*cos;
      const z = mast ? -.009 + r*sin : .022-.005*t - r*sin;
      const v = data.length/3;
      data.push((x-origin.x)/factor,(y-origin.y)/factor,(z-origin.z)/factor);
      if (mast) normals.push(radial*cos,along,radial*sin);
      else normals.push(along,radial*cos,-radial*sin);
      tex.push(u,t);
      finish.push(1);
      if (j && row) {
        const a = v-sides-2;
        if (inner) tris.push(a,v-1,a+1);
        if (r) tris.push(a+1,v-1,v);
      }
    }
  }
  if (tris.length >= index.count) return;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(data,3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals,3));
  geometry.setAttribute("uv", new Float32BufferAttribute(tex,2));
  geometry.setAttribute("aSteel", new Float32BufferAttribute(finish,1));
  geometry.setIndex(tris);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** The old metallic atlas is still sampled on the hardware. UV islands
 * on the broken faces do not describe a continuous cylindrical finish. */
export function galvanizedSignal(source: MeshStandardMaterial) {
  const mat = source.clone();
  mat.name = "galvanized-signal";
  mat.customProgramCacheKey = () => "galvanized-signal-1";
  mat.onBeforeCompile = shader => {
    shader.vertexShader = "attribute float aSteel; varying vec3 vTube;\n" +
      shader.vertexShader.replace("#include <uv_vertex>", `
        #include <uv_vertex>
        vTube = vec3(uv,aSteel);
      `);
    shader.fragmentShader = "varying vec3 vTube;\n" + shader.fragmentShader
      .replace("#include <color_fragment>", /* glsl */ `
        #include <color_fragment>
        bool steel = vTube.z > .5;
        float clearGrain = 1.-smoothstep(.004,.016,max(fwidth(vTube.x),fwidth(vTube.y)));
        if (steel) {
          vec3 grain = fract(floor(vTube.xyx*vec3(162.,131.,162.))*vec3(.103,.109,.102));
          grain += dot(grain,grain.yzx+33.33);
          float spangle = fract((grain.x+grain.y)*grain.z)-.5;
          float oxide = .5+.5*sin(6.28318*vTube.x*4. + .5*sin(vTube.y*2.6));
          diffuseColor.rgb = vec3(.283,.304,.315)*(.95+.074*oxide+.24*spangle*clearGrain);
        }
      `).replace("#include <metalnessmap_fragment>", `
        #include <metalnessmap_fragment>
        if (steel) { metalnessFactor = .54; roughnessFactor = .61; }
      `).replace("#include <normal_fragment_maps>", `
        #include <normal_fragment_maps>
        if (steel) normal = nonPerturbedNormal;
      `);
  };
  return mat;
}
