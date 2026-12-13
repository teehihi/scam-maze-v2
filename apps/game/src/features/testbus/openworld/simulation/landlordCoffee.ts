import * as T from "three";
import { batch, material, mesh, random, rounded } from "./scene-kit";

// Short 350 ml takeaway cà phê sữa đá. Local origin is the base centre;
// +Z points away from seated Tuấn. The straw leans back toward the lips.
export const LANDLORD_COFFEE = {
  socket: "hand_r", height: .109, radius: .038,
  straw: [.014, .188, -.034], grip: [0,.057,0],
  desktopOffset: [.099,0,-.020], duration: 5.8,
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

/** The authored head helper is not the surface: Tuấn's skinned lip line
 * moves relative to it when he bows his head. Bind a single barycentric
 * socket to the front face at (x=0,y=1539mm), like landlordFace.ts. */
export function createSipTarget(model:T.Object3D, head:T.Object3D) {
  const face=model.getObjectByName("Mesh_0_1");
  const fallback=(out:T.Vector3)=>head.localToWorld(out.set(0,.0085,.094));
  if(!(face instanceof T.SkinnedMesh) || face.geometry.attributes.position.count!==19485) return fallback;
  const p=face.geometry.attributes.position, index=face.geometry.index;
  if(!index) return fallback;
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), weights=new T.Vector3();
  const bind=(out:T.Vector3,i:number)=>out.set(p.getX(i)*875,p.getY(i)*875+875,0);
  const lip=new T.Vector3(0,1539,0);
  for(let i=0;i<index.count;i+=3){
    const u=index.getX(i), v=index.getX(i+1), w=index.getX(i+2);
    if(p.getZ(u)<.10 || Math.abs(p.getX(u))>.03 || Math.abs(p.getY(u)-.759)>.03) continue;
    if(!T.Triangle.getBarycoord(lip,bind(a,u),bind(b,v),bind(c,w),weights) ||
       weights.x<0 || weights.y<0 || weights.z<0) continue;
    return (out:T.Vector3)=>{
      head.updateWorldMatrix(true,false);
      face.updateWorldMatrix(true,false);
      face.getVertexPosition(u,a); face.getVertexPosition(v,b); face.getVertexPosition(w,c);
      return out.copy(a).multiplyScalar(weights.x).addScaledVector(b,weights.y)
        .addScaledVector(c,weights.z).applyMatrix4(face.matrixWorld);
    };
  }
  return fallback;
}


// A rigid full-hand socket measured in the +10% hand bind frame. The
// glass stays between the opposed thumb and four fingertips; while carried
// it never slides relative to the palm. All dimensions are in actor metres.
const graspFrame = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,0,-1), new T.Vector3(-1,0,0), new T.Vector3(0,1,0),
));
const gripYaw = new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP,.20);
const graspOrientation = gripYaw.clone()
  .multiply(new T.Quaternion().setFromEuler(new T.Euler(-.08781,0,-.07411,"ZXY")))
  .multiply(graspFrame);
const wristFromGrip = new T.Vector3(-.04683,.04231-LANDLORD_COFFEE.grip[1],-.06846)
  .applyQuaternion(gripYaw);

/** Solve glass and hand from one shared transform rather than driving a
 * second path through independent wrist keyframes. The mouth constraint
 * follows the rotated straw, not the cup base. */
export function createLandlordCoffee(desk:T.Vector3, deskTop:number) {
  const cup=icedCoffee();
  const home=new T.Vector3(...LANDLORD_COFFEE.desktopOffset).add(desk);
  home.y=deskTop;
  const tip=new T.Vector3(...LANDLORD_COFFEE.straw);
  const grip=new T.Vector3(...LANDLORD_COFFEE.grip);
  const sip=new T.Vector3(), turn=new T.Euler();
  const pose={reach:0,align:0,open:0,grip:0,lift:0,rotation:new T.Quaternion(),wrist:new T.Vector3(),palm:new T.Vector3(),direction:new T.Vector3()};
  let phase=0;
  function reset(){
    phase=pose.reach=pose.align=pose.open=pose.grip=pose.lift=0;
    cup.position.copy(home);
    cup.rotation.set(0,0,0);
  }
  reset();
  return {cup,reset,
    get returning(){return phase>0 && phase<LANDLORD_COFFEE.duration;},
    update(dt:number,kind:string|undefined,seconds:number,interrupted:boolean,mouth:T.Vector3){
      if(kind==="coffee" && !interrupted && Number.isFinite(seconds)){
        phase=T.MathUtils.clamp(seconds,0,LANDLORD_COFFEE.duration);
      } else if(phase>0) {
        // Finish an interrupted sip by reversing the pickup, never dropping
        // the cup instantly or keeping the right hand attached after release.
        phase=Math.max(0,Math.min(phase,LANDLORD_COFFEE.duration-phase,2.34)-Math.max(0,dt)*2.4);
      }
      const t=Math.min(phase,LANDLORD_COFFEE.duration-phase);
      // First clear the desk, then turn the hand as a unit. Peak aperture
      // precedes contact. Settle the full grasp on the table for 130 ms;
      // this same interval on return lets the base land before release.
      pose.reach=ramp(t,.08,.69);
      pose.align=ramp(t,.19,.66);
      pose.open=ramp(t,.19,.64);
      pose.grip=ramp(t,.68,1.03);
      pose.lift=ramp(t,1.16,2.34);
      const lift=pose.lift;
      // Turn the hand inward, tilting the straw toward the lips only
      // once the cup has cleared the tabletop.
      cup.quaternion.setFromEuler(turn.set(-.26*lift,.64*lift,0,"ZXY"));
      sip.copy(tip).applyQuaternion(cup.quaternion).negate().add(mouth);
      cup.position.copy(home).lerp(sip,lift);
      const arc=4*lift*(1-lift);
      cup.position.y+=.038*arc;
      cup.position.x-=.033*arc;
      pose.rotation.copy(cup.quaternion).multiply(graspOrientation);
      pose.palm.set(0,-1,0).applyQuaternion(pose.rotation);
      pose.direction.set(-1,0,0).applyQuaternion(pose.rotation);
      pose.wrist.copy(grip).add(wristFromGrip).applyQuaternion(cup.quaternion).add(cup.position);
      // Thread the open hand in from the side. Clear both the tabletop
      // and the lid before the fingertips close, reversing on release.
      const approach=1-ramp(t,.42,.97);
      // Start outside the cup on the grip's own lateral axis, not a
      // diagonal sweep over its lid. Reach side-wall height first.
      pose.wrist.x-=.062*approach+.087*(1-pose.reach);
      pose.wrist.y+=.048*(1-pose.reach)+.024*(1-ramp(t,.44,.79));
      pose.wrist.z+=.0125*approach;
      return pose;
    }
  };
}
