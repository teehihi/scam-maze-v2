import * as T from "three";
import { batch, material, mesh, random, rounded } from "./scene-kit";

// Short 350 ml takeaway cà phê sữa đá. Local origin is the base centre;
// +Z points away from seated Tuấn. The straw leans back toward the lips.
export const LANDLORD_COFFEE = {
  socket: "hand_r", height: .109, radius: .038,
  straw: [.014, .188, -.034], grip: [0,.057,0],
  desktopOffset: [.096,0,.008], duration: 5.8,
} as const;

function icedCoffee() {
  const cup=new T.Group();
  cup.name="Tuan_CaPheSuaDa";
  cup.userData.binding=LANDLORD_COFFEE;
  const shell=new T.MeshStandardMaterial({color:0xe3eff1, transparent:true,
    opacity:.17,roughness:.18,depthWrite:false});
  const coffee=material(0xffffff,.27);
  coffee.vertexColors=true;
  const liquid=new T.CylinderGeometry(.036,.0274,.086,32,14);
  const colors=new T.BufferAttribute(new Float32Array(liquid.attributes.position.count*3),3);
  const dark=new T.Color(0x431d0e), condensed=new T.Color(0xd49760);
  const q=new T.Vector3(), color=new T.Color();
  for(let i=0;i<colors.count;i++){
    q.fromBufferAttribute(liquid.attributes.position,i);
    const depth=(q.y+.043)/.086;
    const swirl=.035*Math.sin(q.x*161+depth*8)+.056*Math.cos(q.z*86-depth*5);
    const crema=.25*T.MathUtils.smoothstep(depth,.92,1);
    const ribbon=.14*Math.exp(-Math.pow((depth+.6*swirl-.18)/.043,2));
    color.copy(dark).lerp(condensed,.047+crema+ribbon+.65*(1-T.MathUtils.smoothstep(depth+swirl,-.28,.56)));
    colors.setXYZ(i,color.r,color.g,color.b);
  }
  liquid.setAttribute("color",colors);
  mesh(cup,liquid,coffee,[0,.046,0]);
  const frost=material(0xdaa77a,.15);
  const rng=random(1451);
  for(let i=0;i<7;i++){
    const a=Math.PI*i/3;
    const ice=rounded(cup,[i===6?0:.021*Math.cos(a),.089+rng()*.003,i===6?0:.021*Math.sin(a)],
      [.016,.013,.015],.003,frost);
    ice.rotation.set(rng()*.43,a+.13,rng()*.37);
  }
  // Mocha tint in the immersed base, pale fractured highlights at the top.
  frost.vertexColors=true;
  const cubeColor=new T.Color(), melted=new T.Color(0x855232), light=new T.Color(0xe7dfcb);
  frost.color.set(0xffffff);
  cup.traverse(node=>{
    if(!(node instanceof T.Mesh) || node.material!==frost) return;
    const {position:p}=node.geometry.attributes;
    const tints=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const tint=.62+.36*rng();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      cubeColor.copy(melted).lerp(light,tint*T.MathUtils.smoothstep(y+x*.22-z*.24,-.003,.008));
      tints.setXYZ(i,cubeColor.r,cubeColor.g,cubeColor.b);
    }
    node.geometry.setAttribute("color",tints);
  });
  const profile=[[.0285,0],[.029,.002],[.0378,.101],[.039,.102],[.039,.105],
    [.037,.106],[.033,.106],[.032,.109],[.003,.109]];
  const vessel=mesh(cup,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),36),
    shell,[0,0,0],false);
  vessel.name="PET_skin_lid";
  const rim=material(0xc9c4b4,.31);
  // Raised snap ring, base and a small punched socket in the flat lid.
  for(const [r,y] of [[.038,.104],[.028,.001],[.0315,.109],[.0037,.109]]) {
    mesh(cup,new T.TorusGeometry(r,.00092,5,32),rim,[0,y,0]).rotation.x=Math.PI/2;
  }
  const straw=material(0x275746,.29);
  const tip=new T.Vector3(...LANDLORD_COFFEE.straw);
  const start=new T.Vector3(-tip.x*.024/.079,.085,-tip.z*.024/.079);
  const axis=tip.clone().sub(start);
  const strawMesh=mesh(cup,new T.CylinderGeometry(.0028,.0028,axis.length(),12,1,true),
    straw,start.clone().lerp(tip,.5).toArray());
  strawMesh.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.normalize());
  // Small specular beads catch the practical light. Batch all drops, no
  // transmission pass, glass framebuffer or per-frame texture generation.
  const dew=material(0xc8a885,.12);
  for(let i=0;i<57;i++){
    const angle=rng()*Math.PI*2,r=.029+rng()*.0058;
    const bubble=mesh(cup,new T.IcosahedronGeometry(.00039+.00065*rng(),0),dew,
      [r*Math.sin(angle),.0891,r*Math.cos(angle)]);
    bubble.scale.y=.44;
  }
  for(let i=0;i<38;i++){
    const angle=rng()*Math.PI*2, y=.016+rng()*.069, r=.02865+y*.089;
    const droplet=mesh(cup,new T.IcosahedronGeometry(.00048+.00063*rng(),0),dew,
      [r*Math.sin(angle),y,r*Math.cos(angle)]);
    droplet.scale.y=1+rng()*.7;
  }
  batch(cup);
  cup.traverse(node=>{if(node instanceof T.Mesh) node.castShadow=false;});
  return cup;
}

const ramp=T.MathUtils.smoothstep;

// Cup-local wrist socket through pickup, the lift around the edge of the
// plastic lid, and drinking. Sample the same path backwards on set-down.
// Time (seconds), then wrist offsets from the grasp centre (metres).
const gripKeys = [
  [.65, -.113, -.005, -.072],
  [.89, -.106, -.010, -.094],
  [1.17, -.105, -.010, -.093],
  [1.37, -.115, 0, -.089],
  [1.50, -.116, .027, -.072],
  [1.63, -.109, .018, -.058],
  [1.75, -.109, .014, -.046],
  [1.96, -.113, .013, -.025],
  [2.14, -.132, .007, -.015],
  [2.34, -.134, .007, -.014],
] as const;

/** One pose driver owns both the cup path and right-hand approach. Do not
 * parent the cup to the wrist after IK: that would reapply wrist rotation,
 * tilt the liquid and move the straw off its lip target. All values are local
 * to the seated actor; use the fixed fixture group while he is away. */
export function createLandlordCoffee(desk:T.Vector3, deskTop:number) {
  const cup=icedCoffee();
  const home=new T.Vector3(...LANDLORD_COFFEE.desktopOffset).add(desk);
  home.y=deskTop;
  const tip=new T.Vector3(...LANDLORD_COFFEE.straw);
  const grip=new T.Vector3(...LANDLORD_COFFEE.grip);
  const sip=new T.Vector3(), gripOffset=new T.Vector3();
  const pose={reach:0,grip:0,lift:0,wrist:new T.Vector3(),palm:new T.Vector3(),direction:new T.Vector3()};
  let phase=0;
  function reset(){
    phase=pose.reach=pose.grip=pose.lift=0;
    cup.position.copy(home);
    cup.rotation.set(0,0,0);
  }
  reset();
  return {cup,reset,
    update(dt:number,kind:string|undefined,seconds:number,interrupted:boolean,mouth:T.Vector3){
      if(kind==="coffee" && !interrupted && Number.isFinite(seconds)){
        phase=T.MathUtils.clamp(seconds,0,LANDLORD_COFFEE.duration);
      } else if(phase>0) {
        // Finish an interrupted sip by reversing the pickup, never dropping
        // the cup instantly or keeping the right hand attached after release.
        phase=Math.max(0,Math.min(phase,LANDLORD_COFFEE.duration-phase)-Math.max(0,dt)*2.8);
      }
      const t=Math.min(phase,LANDLORD_COFFEE.duration-phase);
      pose.reach=ramp(t,.08,.87);
      pose.grip=ramp(t,.76,1.13);
      pose.lift=ramp(t,1.16,2.34);
      const lift=pose.lift;
      sip.copy(mouth).sub(tip);
      cup.position.copy(home).lerp(sip,lift);
      // Lift clear of the front edge before bringing it toward his face.
      const arc=4*lift*(1-lift);
      cup.position.y+=.038*arc;
      cup.position.x-=.033*arc;
      pose.direction.set(.17+.45*lift,.03+.47*lift,.96-.41*lift).normalize();
      pose.palm.set(.97-.18*lift,-.05-.31*lift,-.23-.26*lift).normalize();
      let i=1;
      while (i<gripKeys.length-1 && t>gripKeys[i][0]) i++;
      const a=gripKeys[i-1], b=gripKeys[i], p=ramp(t,a[0],b[0]);
      gripOffset.set(a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p,a[3]+(b[3]-a[3])*p);
      pose.wrist.copy(cup.position).add(grip).add(gripOffset);
      return pose;
    }
  };
}
