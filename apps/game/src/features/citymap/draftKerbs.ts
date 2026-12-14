import { BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, type IUniform } from "three";
import type { SurfacePoint, SurfaceTile } from "./citySurface";

type Span = [from: number, to: number];
type Edge = { tx: number; tz: number; offset: number; start: number; end: number; key: string };
const precision = 1e5;

// Surface polygons are counter-clockwise in XZ. The road meets the paving
// in the opposite direction. Match overlapping intervals, including where
// one polygon has been clipped into many small pieces in adjacent cells.
function edge(a: SurfacePoint, b: SurfacePoint): Edge | undefined {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx,dz);
  if (length < .002) return;
  const tx = dx / length, tz = dz / length;
  const offset = a[0]*tz - a[1]*tx;
  const start = a[0]*tx + a[1]*tz;
  const key = [tx,tz,offset].map(v => Math.round(v*precision)).join("/");
  return {tx,tz,offset,start,end:start + length,key};
}

export function indexAsphaltEdges(tiles: Iterable<SurfaceTile>) {
  const lines = new Map<string,Span[]>();
  for (const tile of tiles) for (const poly of tile.asphalt) for (let i=0; i<poly.length; i++) {
    const e = edge(poly[(i+1)%poly.length],poly[i]);
    if (!e) continue;
    let line = lines.get(e.key);
    if (!line) lines.set(e.key,line=[]);
    line.push([e.start,e.end]);
  }
  for (const line of lines.values()) line.sort((a,b)=>a[0]-b[0]);
  return lines;
}

type Height = (x:number,z:number) => number;

/** Add only the missing edge to the approved pavement. Neither the ground
 * function, the solid footprint nor the crosswalk ramps are changed. */
export class DraftKerbs {
  private readonly position: number[] = [];
  private readonly uv: number[] = [];
  private readonly indices: number[] = [];
  private readonly lines: ReturnType<typeof indexAsphaltEdges>;

  constructor(tiles: Iterable<SurfaceTile>) {
    this.lines = indexAsphaltEdges(tiles);
  }

  append(poly: readonly SurfacePoint[], surfaceY: Height, grade?: (z:number)=>number) {
    for (let i=0; i<poly.length; i++) {
      const e = edge(poly[i],poly[(i+1)%poly.length]);
      if (!e) continue;
      const parts = this.lines.get(e.key);
      if (!parts) continue;
      for (const [lo,hi] of parts) {
        if (lo >= e.end) break;
        const a = Math.max(lo,e.start), b = Math.min(hi,e.end);
        if (b-a < .002) continue;
        this.ribbon(e,a,b,surfaceY,grade);
      }
    }
  }

  private ribbon(e: Edge, from: number, to: number, surfaceY: Height, grade?: (z:number)=>number) {
    const {tx,tz,offset} = e;
    const first = this.position.length / 3;
    for (const t of [from,to]) {
      const x = tx*t + tz*offset, z = tz*t - tx*offset;
      const h = surfaceY(x,z);
      const base = grade?.(z) ?? 0;
      // Taper the edge courses to zero at a flush crossing. The small
      // underlap covers the join with aggregate below the asphalt.
      const width = Math.max(0,Math.min(1,(h-.004)/.11));
      const vertex = (inset: number, y: number, v: number) => {
        this.position.push(x-tz*inset*width, base+y, z+tx*inset*width);
        this.uv.push(t,v);
      };
      vertex(-.009,-.003,0);
      vertex(-.009,h-.013*width,.14);
      vertex(.001,h+.002*width,.16);
      vertex(.131,h+.002*width,.29);
    }
    for (let row=0; row<3; row++) {
      const i = first+row;
      this.indices.push(i,i+1,i+4, i+4,i+1,i+5);
    }
  }

  build() {
    if (!this.indices.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.position,3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv,2));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

/** A continuous metre coordinate across cell cuts keeps the stone joints
 * in place. Wetting starts at the gutter and lingers in the mortar. */
export function graniteKerb(wet: IUniform<number>) {
  const mat = new MeshStandardMaterial({ color: 0xa49d90, roughness: .86 });
  mat.customProgramCacheKey = () => "saigon-cut-granite-v1";
  mat.onBeforeCompile = shader => {
    shader.uniforms.uKerbWet = wet;
    shader.vertexShader = "varying vec2 vKerb;\n" + shader.vertexShader.replace("#include <uv_vertex>", `
      #include <uv_vertex>
      vKerb = uv;
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec2 vKerb;
      uniform float uKerbWet;
      float kerbHash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
        q += dot(q,q.yzx + 33.33);
        return fract((q.x+q.y)*q.z);
      }
    ` + shader.fragmentShader.replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      float run = vKerb.x / .78;
      float pixel = max(.001,fwidth(run));
      float joint = 1.-smoothstep(.002,.009+pixel,abs(fract(run+.5)-.5));
      joint *= min(1.,.009/pixel);
      float variation = kerbHash(vec2(floor(run),11.));
      float flake = kerbHash(floor(vKerb*157.))-.5;
      float stone = .87+.25*variation + .42*flake*(1.-smoothstep(.004,.015,pixel));
      float gutter = 1.-smoothstep(.015,.116,vKerb.y);
      float water = clamp(uKerbWet*(.67+.44*gutter+.36*joint),0.,1.);
      diffuseColor.rgb *= stone*(1.-.46*joint-.38*gutter)*(1.-.31*water);
    `).replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      roughnessFactor = .87-.43*water;
    `);
  };
  return mat;
}
