import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, MathUtils, type Group, type Material } from "three";
import { mesh, random } from "./scene-kit";

const X = .56, Z = .575;
const INSIDE = .083;

/** The earth and bark share a polar profile, so contact follows the
 * actual root shoulders and opens up between buttresses. */
function streetRoots(x: number,z: number,scale: number) {
  const rng=random(Math.round(z*389-x*577));
  const count=4+Math.floor(3*rng());
  const u0=rng(), v0=rng();
  const fingers=Array.from({length:count},(_,i)=>({
    angle: 2*Math.PI*(u0+(i+.74*rng())/count),
    sweep: .77*(rng()-.5),
    height: (.27+.46*rng())*scale,
    reach: .059+.16*rng()**1.6,
    profile: 5+7*rng(),
  }));
  const flare=(a: number,h: number)=>{
    let root=0;
    for(const {angle,reach,height,sweep,profile} of fingers) {
      if(h>=height)continue;
      const f=1-h/height;
      const alignment=Math.max(0,Math.cos(a-angle-sweep*f));
      root=Math.max(root,reach*f**2.55*alignment**(profile+4*f));
    }
    return root+(.046+.013*Math.cos(5*a-u0))*Math.max(0,1-h/(.52*scale))**2;
  };
  return {flare,u0,v0};
}

/** Reuse the former 1.12 × 1.15 m tree opening. All four rim faces, the
 * uneven earth, dry leaves and fragments of aggregate share one opaque batch.
 * Vertex colour includes small-scale contact that the street field cannot see. */
export function treeBedGeometry(x: number, z: number, scale: number, lawn = false) {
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
  if (!lawn) {
    band(course(0,.147,.21),course(0,.182,.7));
    band(course(0,.182,.75),course(.011,.193,1));
    band(course(.011,.193,.98),course(INSIDE-.008,.193,.79));
    band(course(INSIDE-.008,.193,.74),course(INSIDE,.182,.52));
    band(course(INSIDE,.182,.42),course(INSIDE,.151,.16));
  }

  const n = 13;
  const {flare}=streetRoots(x,z,scale);
  const width = X-INSIDE, depth = Z-INSIDE;
  for(let j=0; j<=n; j++) for(let i=0;i<=n;i++) {
    const u = (2*i/n - 1)*width + (i===0||i===n ? 0 : (rand()-.5)*.049);
    const v = (2*j/n - 1)*depth + (j===0||j===n ? 0 : (rand()-.5)*.048);
    const edge = Math.min(width-Math.abs(u),depth-Math.abs(v));
    const radius = Math.hypot(u,v);
    const contact = .195*scale+flare(Math.atan2(u,v),.017);
    const ao = (.41+.59*MathUtils.smoothstep(edge,0,.09))
      * (.11+.89*MathUtils.smoothstep(radius-contact,-.036,.145));
    // A soft, irregular transition below the grass plane replaces the
    // raised stone reveal of a pavement opening.
    const fall = lawn ? .058 * MathUtils.smoothstep(radius + .075*rand(),.31,.51) : 0;
    const k = point(u,.175+.006*rand()-fall,v,0x987353,ao*(.61+.82*rand()));
    if(i&&j) triangles.push(k-n-2,k-1,k-n-1,k-n-1,k-1,k);
  }

  // Rounded gravel and folded litter at the scale of the paving joints.
  for(let i=0; i<34; i++) {
    const u = (rand()-.5)*.81, v = (rand()-.5)*.81;
    if (Math.hypot(u,v) < .19*scale || (lawn && Math.hypot(u,v) > .29)) continue;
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

export function plantStreetTree(g: Group, x: number, z: number, scale: number, soil: Material, bark: Material, stemGroup = g) {
  const bed = mesh(g,treeBedGeometry(x,z,scale),soil,[x,0,z],false);
  bed.receiveShadow=true;
  // The planter occupies an opening in the sidewalk. Keep the paving
  // override from reapplying the tile atlas to the coloured earth.
  bed.userData.keepDraftNative=true;
  mesh(stemGroup,treeStemGeometry(x,z,scale),bark,[x,0,z]);
}

/** Build the root flare and both leaning sections as one tapered surface.
 * The centre follows the same two segments as the lighting and wind proxies.
 * Each buttress widens into the soil without piercing the surrounding rim.
 */
export function treeStemGeometry(x: number, z: number, scale: number) {
  const {u0,v0,flare}=streetRoots(x,z,scale);
  const theta=Math.PI*2;
  const points: number[]=[], uv: number[]=[], faces: number[]=[];
  const sectors = 36;
  const rise = 1.57*scale-.16, crown = 4.65*scale;
  const rows = [-.015,.022,.06,.126,.24,.41,.71].map(d=>.16+d*rise/1.41);
  rows.push(1.57*scale,2.84*scale,crown);
  for(let j=0; j<rows.length; j++) {
    const y=rows[j],h=Math.max(0,y-.16);
    const lower=Math.min(1,h/rise),upper=Math.max(0,(y-1.57*scale)/(crown-1.57*scale));
    const cx=-.08*lower+.25*upper,cz=.2*upper;
    const core=(.195-.066*lower-.066*upper)*scale;
    for(let i=0; i<=sectors; i++) {
      const a=theta*(i%sectors)/sectors;
      const root=flare(a,h);
      const ribs=.034*Math.sin(3*a+.68*y+u0*theta)+.027*Math.cos(7*a-.29*y+v0*theta);
      const r=Math.min(.451,core*(1+ribs)+root);
      const k=points.length/3;
      points.push(cx+r*Math.sin(a),y,cz+r*Math.cos(a));
      uv.push(u0+i/sectors+.012*Math.sin(y*3.1),v0+(y-.63*root)/2.1);
      if(i&&j)faces.push(k-sectors-2,k-sectors-1,k-1,k-1,k-sectors-1,k);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(points,3));
  g.setAttribute("uv",new Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  joinSeam(g,sectors,rows.length);
  return g;
}

function joinSeam(g: BufferGeometry, sectors: number, rows: number) {
  // The first and last column wrap in texture space and share one normal.
  const n=g.getAttribute("normal");
  for(let i=0;i<rows*(sectors+1);i+=sectors+1) {
    const k=i+sectors;
    const dx=n.getX(i)+n.getX(k), dy=n.getY(i)+n.getY(k), dz=n.getZ(i)+n.getZ(k);
    const length=Math.hypot(dx,dy,dz);
    n.setXYZ(i,dx/length,dy/length,dz/length);
    n.setXYZ(k,dx/length,dy/length,dz/length);
  }
}

/** The instanced fork has a straight centreline. Keep the original taper
 * above the roots and concentrate the new rings at the soil line. The
 * placement matrix rotates and scales this surface together with the fork. */
export function shadeStock() {
  const sectors = 20, rows = [3.4, 1.2, .57, .29, .125, .055, 0];
  const g = new CylinderGeometry(.14,.24,3.4,sectors,rows.length-1);
  g.translate(0,1.7,0);
  const p = g.getAttribute("position"), uv = g.getAttribute("uv");
  const {flare} = streetRoots(0,0,1);
  for (let j=0; j<rows.length; j++) {
    const y = rows[j];
    for (let i=0; i<=sectors; i++) {
      const a = 2*Math.PI*(i%sectors)/sectors;
      const swelling = flare(a,y);
      const radius = Math.min(.44,.24-.10*y/3.4+swelling);
      const index = j*(sectors+1)+i;
      p.setXYZ(index,radius*Math.sin(a),y,radius*Math.cos(a));
      uv.setY(index,(y-.38*swelling)/3.4);
    }
  }
  g.computeVertexNormals();
  joinSeam(g,sectors,rows.length);
  return g;
}
