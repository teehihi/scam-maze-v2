import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { disposeScene, material, mesh } from "./scene-kit";

// Same Cà phê sữa đá SKU as Phin Nhỏ's cartDeliveryVisual. Its textured
// lid has no straw: keep Tuấn's straw socket and lip constraint.
export const LANDLORD_COFFEE = {
  asset: "/assets/saigon/encounters/cart-drink-milk.glb",
  socket: "hand_r", height: .137307, radius: .039,
  straw: [.014, .188, -.034], grip: [0,.057,0],
  desktopOffset: [.099,0,-.020], duration: 5.8,
} as const;

/** Fit one private GLTFLoader instance, never the cart's shared geometry.
 * At a 78 mm lid diameter the paper wall runs from r=24.4 to 28.3 mm,
 * and the sleeve from 29.4 to 35.4 mm. Widen the foot and ease the
 * sleeve's taper to the approved grasp, preserving its raised edge and
 * the untouched cap. No per-frame vertex edits or hand/bone scaling. */
export function fitPhinNhoCoffee(model:T.Group) {
  const box=new T.Box3().setFromObject(model,true);
  const size=box.getSize(new T.Vector3()), center=box.getCenter(new T.Vector3());
  const scale=2*LANDLORD_COFFEE.radius/Math.max(size.x,size.z);
  center.y=box.min.y;
  const p=new T.Vector3(), inverse=new T.Matrix4();
  model.traverse(node=>{
    if(!(node instanceof T.Mesh))return;
    const geo=node.geometry, source=geo.getAttribute("position");
    // The imported positions are normalized shorts: widen in floating
    // point rather than saturating the outer ring on quantized writes.
    const fitted=new T.BufferAttribute(new Float32Array(source.count*3),3);
    inverse.copy(node.matrixWorld).invert();
    for(let i=0;i<source.count;i++){
      p.fromBufferAttribute(source,i).applyMatrix4(node.matrixWorld).sub(center).multiplyScalar(scale);
      const y=p.y;
      const foot=.00430-.0068*y;
      const sleeve=.00394-.019*y;
      const extra=T.MathUtils.lerp(foot,sleeve,T.MathUtils.smoothstep(y,.035,.0423))*
        (1-T.MathUtils.smoothstep(y,.099,.119));
      const radial=1+extra/(.0244+.095*y+.00093*T.MathUtils.smoothstep(y,.041,.0424));
      p.x*=radial; p.z*=radial;
      p.divideScalar(scale).add(center).applyMatrix4(inverse);
      fitted.setXYZ(i,p.x,p.y,p.z);
    }
    geo.setAttribute("position",fitted);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    node.castShadow=false;
  });
  model.scale.multiplyScalar(scale);
  model.position.sub(center.multiplyScalar(scale));
  const drink=new T.Group();
  drink.name="PhinNho_CaPheSuaDa";
  // The oval sip slot is 30 mm off centre at -45° in the imported
  // lid. Turn the cup, not the grip, to put the opening under the straw.
  const tip=new T.Vector3(...LANDLORD_COFFEE.straw);
  const sleeve=new T.Group();
  sleeve.rotation.y=Math.atan2(tip.x,tip.z)+Math.PI/4;
  sleeve.add(model);
  drink.add(sleeve);
  const start=new T.Vector3(tip.x,0,tip.z).setLength(.02925);
  start.y=.131;
  const axis=tip.clone().sub(start);
  const straw=mesh(drink,new T.CylinderGeometry(.0021,.0021,axis.length(),12,1,true),
    material(0x275746,.29),start.clone().lerp(tip,.5).toArray(),false);
  straw.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,axis.normalize());
  return drink;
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
// cup stays between the opposed thumb and four fingertips; while carried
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

/** Solve cup and hand from one shared transform rather than driving a
 * second path through independent wrist keyframes. The mouth constraint
 * follows the rotated straw, not the cup base. */
export function createLandlordCoffee(desk:T.Vector3, deskTop:number,loadAsset=typeof window!=="undefined") {
  const cup=new T.Group();
  cup.name="Tuan_CaPheSuaDa";
  cup.userData.binding=LANDLORD_COFFEE;
  let disposed=false,ready=!loadAsset;
  if(loadAsset){
    const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    void loader.loadAsync(LANDLORD_COFFEE.asset).then(({scene})=>{
      if(disposed){disposeScene(scene);return;}
      cup.add(fitPhinNhoCoffee(scene));
      ready=true;
    }).catch(()=>{ /* Leave the desk clear rather than mime an absent cup. */ });
  }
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
    get ready(){return ready;},
    dispose(){disposed=true;},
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
