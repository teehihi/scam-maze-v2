import { Finish, paint, type Atelier, type Skin, type V3 } from '../atelier';
import type { Point } from '../geometry';

const tau = 2 * Math.PI;
const pearl = paint(0xe3d8be, Finish.ceramic, .311);
const thread = paint(0xefe2d1, Finish.textile, .689);
type Sample = (angle: number, length: number) => V3;

function difference(a: V3, b: V3): V3 {
  return [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
}

/** A shaped panel wrapped around its form. The seam shares normals at either end
 * of its UV run. Length along the roll and circumference are in metres. */
function shell(a: Atelier, skin: Skin, point: Sample, width: number, length: number,
  count: number, rows: number) {
  const pos: V3[] = [], normals: V3[] = [], uv: Point[] = [], faces: number[] = [];
  for (let j=0;j<=rows;j++) {
    const t=j/rows;
    for (let i=0;i<=count;i++) {
      const phi=tau*(i/count+.25);
      const [u,v,w]=difference(point(phi,Math.min(1,t+.001)),point(phi,Math.max(0,t-.001)));
      const [l,m,n]=difference(point(phi+.005,t),point(phi-.005,t));
      const x=v*n-w*m, y=w*l-u*n, z=u*m-v*l, d=Math.hypot(x,y,z);
      normals.push([x/d,y/d,z/d]);
      uv.push([width*i/count,length*t]);
      pos.push(point(phi,t));
      if(i>0 && j>0) {
        const c=pos.length-1,k=c-count-1;
        faces.push(k-1,c-1,c, k-1,c,k);
      }
    }
  }
  a.retailMesh(pos,normals,faces,skin,[0,0,0],0,uv);
}

// Circumferences sampled on the existing form. The new loose cloth never
// moves the brass hook, the mannequin displays or the rail spacing.
const torso = [
  [-.729,.182,.039],[-.691,.176,.052],[-.480,.164,.056],
  [-.335,.177,.052],[-.243,.175,.051],[-.172,.080,.035],
];
function section(y: number) {
  for (let i=1;i<torso.length;i++) {
    const [lo,a,b]=torso[i-1], [hi,c,d]=torso[i];
    if(y<=hi){
      const t=(y-lo)/(hi-lo);
      return [a+(c-a)*t,b+(d-b)*t];
    }
  }
  return torso[torso.length-1].slice(1);
}

/** Shape the two foreparts, continuous back, yoke and long sleeves over
 * the original block. The cuff and hanger stay on their authored datums. */
export function cottonOxford(a: Atelier, hue: number, variant: number) {
  const twill = paint(hue,Finish.textile,.713);
  const phase = variant * 1.91;
  const body: Sample = (phi,t)=>{
    const y=-.729+.557*t;
    const [rw,rd]=section(y);
    const cx=Math.cos(phi), cz=Math.sin(phi);
    const limit=(Math.abs(cx)**3.93+Math.abs(cz)**3.93)**(-1/3.93);
    const x=limit*cx, z=limit*cz;
    const hem=1-Math.min(1,t*8);
    const folded=.5+.5*Math.sin(x*21.6+Math.sin(5*t+phase)*.85+phase);
    const side=Math.min(1,Math.abs(x)*3.1);
    const tuck=.0019*(1+Math.cos(7*x+6*t+phase));
    const hollow=(.0013+.0073*folded*tuck/.0038)*side*Math.sin(t*2.62);
    // Leave room for the inset seams and the original button faces.
    // The extra clearance is on the front only, tapering to the side seams.
    const clearance=.010*Math.max(0,-z)**2;
    const drape=.003+clearance+.008*hem*hem+Math.abs(hollow);
    return [(rw+.0022+side*.0018*folded)*x,
      y-hem*(.002+.006*Math.abs(z)+.002*folded),(rd+drape)*z];
  };
  shell(a,twill,body,.85,.557,68,44);

  for (const side of [-1,1]) {
    const sleeve: Sample = (phi,t)=>{
      const dart=Math.sin(12*t+phase+side*.72);
      const around=Math.sin(4*phi+phase+.56*dart);
      const elbow=Math.exp(-((t-.51)**2)/.026);
      const radius=.0355+.0101*t+.00145*around+.00125*dart
        +elbow*(.0021+.002*Math.sin(41*t+phi*2));
      const r=radius*Math.cos(phi);
      return [side*(.24-.094*t)+.964*r, -.549+.337*t+.266*r*side,
        .009*(1-t)+radius*Math.sin(phi)];
    };
    // Join the cuff inside its upper edge, with no second button or
    // strip of sleeve fabric crossing the outer turned face.
    const fitted: Sample = (angle,t)=>sleeve(angle,.084+.916*t);
    shell(a,twill,fitted,.258,.322,28,25);
    const stitch = (t:number) => fitted(-.695,t);
    for(let j=0;j<18;j++)a.tube(stitch(j/18),stitch((j+1)/18),.00068,twill,6);
  }

  // Centre button stand follows the curved front, including the turnover at its foot.
  const placket=(t:number,x:number,d:number):V3=>{
    const [,y,z]=body(-Math.PI/2,t);
    return [x,y,z-d-.001];
  };
  for(let i=0;i<20;i++){
    const s=.051+i*.044,t=s+.044;
    const q=(f:number,x:number,d=.00165)=>placket(f,x,d);
    a.quad(q(s,.012),q(s,-.012),q(t,-.012),q(t,.012),twill);
    for(const side of [-1,1]) {
      a.tube(q(s,side*.011,.0019),q(t,side*.011,.0019),.0008,twill,7);
      a.tube(q(s,side*.008,.0022),q(s+.019,side*.008,.0022),.00039,thread,6);
    }
  }
  for(let i=0;i<6;i++){
    const t=.153+i*.131, [,h,v]=placket(t,0,.00353);
    a.oval(0,h,v,.0049,.0049,.00159,pearl,14,6);
    for(const sign of [-1,1])a.oval(sign*.0014,h,v-.00157,.00076,.00076,.00035,twill,8,4);
  }
  // Follow the front rather than bridging the ripples with a flat pocket.
  const pocket=(i:number,j:number):V3=>{
    const x=.056+i*.00875;
    const h=-.381+j*.009+.007*(1-j/8)*Math.abs(i/4-1);
    const q=Math.min(.87,x/(section(h)[0]+.0028));
    const phi=Math.atan2(-Math.pow(1-q**3.93,1/3.93),q);
    const [u,y,v]=body(phi,(h+.729)/.557);
    return [u,y,v-.0023-(j===8?.0015:0)];
  };
  for(let i=0;i<8;i++){
    for(let j=0;j<8;j++){
      a.quad(pocket(i+1,j),pocket(i,j),pocket(i,j+1),pocket(i+1,j+1),twill);
    }
    for(const edge of [0,8]){
      a.tube(pocket(i,edge),pocket(i+1,edge),.00086,twill,6);
      a.tube(pocket(edge,i),pocket(edge,i+1),.00086,twill,6);
    }
    a.tube(pocket(i,7),pocket(i+1,7),.00043,thread,6);
  }
}
