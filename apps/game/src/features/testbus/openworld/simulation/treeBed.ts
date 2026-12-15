import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, type Group, type Material } from "three";
import { mesh, random, rod } from "./scene-kit";

const X = .56, Z = .575;
const INSIDE = .083;

/** Reuse the former 1.12 × 1.15 m tree opening. All four rim faces, the
 * uneven earth, dry leaves and fragments of aggregate share one opaque batch.
 * Vertex colour includes small-scale contact that the street field cannot see. */
export function treeBedGeometry(x: number, z: number, scale: number) {
  const rand = random(Math.round(x*6581+z*11783));
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], triangles: number[] = [];
  const ink = new Color();
  function point(u: number, y: number, v: number, tint: number, strength: number) {
    const id = positions.length / 3;
    positions.push(u,y,v);
    ink.setHex(tint).multiplyScalar(strength);
    colors.push(ink.r,ink.g,ink.b);
    // The shared mineral grain must continue across adjacent joints.
    uv.push((x+u)*.54,(z+v)*.33+y*.36);
    return id;
  }
  // Rim winds around +Y. Give each course its own normals at the reveal.
  const course = (r: number, y: number, gain: number) => {
    const a = X-r, b = Z-r;
    return [[-a,-b],[-a,b],[a,b],[a,-b]].map(([u,v])=>point(u,y,v,0xb3aba1,gain*(.88+.2*rand())));
  };
  const band = (a: number[], b: number[]) => {
    for(let i=0; i<4; i++) {
      const j=(i+1)%4;
      triangles.push(a[i],a[j],b[i],a[j],b[j],b[i]);
    }
  };
  band(course(0,.147,.21),course(0,.182,.7));
  band(course(0,.182,.75),course(.011,.193,1));
  band(course(.011,.193,.98),course(INSIDE-.008,.193,.79));
  band(course(INSIDE-.008,.193,.74),course(INSIDE,.182,.52));
  band(course(INSIDE,.182,.42),course(INSIDE,.151,.16));

  const n = 9;
  const width = X-INSIDE, depth = Z-INSIDE;
  for(let j=0; j<=n; j++) for(let i=0;i<=n;i++) {
    const u = (2*i/n - 1)*width + (i===0||i===n ? 0 : (rand()-.5)*.049);
    const v = (2*j/n - 1)*depth + (j===0||j===n ? 0 : (rand()-.5)*.048);
    const edge = Math.min(width-Math.abs(u),depth-Math.abs(v));
    const radius = Math.hypot(u,v);
    const ao = (.41+.59*MathUtils.smoothstep(edge,0,.09))
      * (.22+.78*MathUtils.smoothstep(radius,.17*scale,.34*scale));
    const k = point(u,.175+.006*rand(),v,0x987353,ao*(.61+.82*rand()));
    if(i&&j) triangles.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k);
  }

  // Rounded gravel and folded litter at the scale of the paving joints.
  for(let i=0; i<34; i++) {
    const u = (rand()-.5)*.81, v = (rand()-.5)*.81;
    if (Math.hypot(u,v) < .19*scale) continue;
    const blade = i<10;
    const phi = rand()*Math.PI*2, dx=Math.cos(phi), dz=Math.sin(phi);
    const len = blade ? .038+.032*rand() : .009+.015*rand();
    const w = len*(blade ? .36 : .75);
    const tint = blade ? (rand()<.5 ? 0xac732d : 0x8b7832) : (rand()<.5 ? 0xa5957e : 0x674a34);
    const core = point(u,blade ? .188 : .181+w*.61,v,tint,.92);
    const edge = [
      point(u+dx*len,.180,v+dz*len,tint,.67),
      point(u+dz*w,.181,v-dx*w,tint,.41),
      point(u-dx*len,.182,v-dz*len,tint,.84),
      point(u-dz*w,.180,v+dx*w,tint,.52),
    ];
    for(let j=0;j<4;j++)triangles.push(core,edge[j],edge[(j+1)%4]);
  }
  const g = new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}

export function plantStreetTree(g: Group, x: number, z: number, scale: number, soil: Material, bark: Material) {
  const bed = mesh(g,treeBedGeometry(x,z,scale),soil,[x,0,z],false);
  bed.receiveShadow=true;
  // The planter occupies an opening in the sidewalk. Keep the paving
  // override from reapplying the tile atlas to the coloured earth.
  bed.userData.keepDraftNative=true;
  const rng = random(Math.round(z*389-x*577));
  for(let i=0; i<5; i++) {
    const a = 2*Math.PI*(i+.48*rng())/5;
    const dx=Math.cos(a), dz=Math.sin(a);
    const knee = .188*scale+.04;
    const tip = .339 + .088*rng();
    const from: [number,number,number] = [x+.112*scale*dx,.32+rng()*.205,z+.112*scale*dz];
    const to: [number,number,number] = [x+knee*dx,.216,z+knee*dz];
    rod(g,from,to,.083*scale,bark,.047*scale,7);
    rod(g,to,[x+tip*dx+.029*dz,.17,z+tip*dz-.029*dx],.047*scale,bark,.012,6);
  }
}
