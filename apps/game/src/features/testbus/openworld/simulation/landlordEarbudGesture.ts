import * as T from "three";
import type { createLandlordArmPose } from "./landlordArmPose";
import type { landlordFingers } from "./landlordFingers";

type RightArm = ReturnType<typeof createLandlordArmPose> & { fingers: ReturnType<typeof landlordFingers> };
const ease = T.MathUtils.smoothstep;

/**
 * Refit just the right earpiece during the listening interval. Its partner
 * stays in, and both tap windows on the phone retain the original wrist IK.
 * All animation time comes from the saved call, not from the scene clock.
 */
export function createLandlordEarbudGesture(root: T.Object3D, head: T.Object3D, arm: RightArm) {
  const pair = head.getObjectByName("Tuan_InEarPair");
  if (!(pair instanceof T.SkinnedMesh) || !arm.fingers) return;
  const span = pair.userData.rightEar as {start:number; count:number; a:number; b:number} | undefined;
  if (!span || !pair.geometry.index) return;
  const { hand, fingers } = arm;
  // Three caches a skinned bound at first draw. Tuấn's detached hand
  // primitives are only 8 cm in radius at the desk: in an ear close-up the
  // whole raised hand disappears. Cull all his skin parts as one actor.
  const chest = pair.skeleton.bones.find((b:T.Bone)=>b.name==="spine_02");
  const bounds = new Map<T.SkinnedMesh,T.SkinnedMesh["boundingSphere"]>();
  if (chest) root.traverse(node=>{
    // SkeletonUtils.clone gives each skinned primitive its own skeleton
    // wrapper. The actual spine joint is shared, even by the separate hands.
    if (!(node instanceof T.SkinnedMesh) || node===pair || !node.skeleton.bones.includes(chest)) return;
    const center=node.worldToLocal(chest.getWorldPosition(new T.Vector3()));
    bounds.set(node,node.boundingSphere);
    node.boundingSphere=new T.Sphere(center,1.36);
  });
  const joint = (digit: string, segment: number) => hand.getObjectByName(`tuan_${digit}_0${segment}_r`)!;
  const thumb = joint("thumb",1);
  const curls = ["index","middle","ring","pinky"].flatMap((name,i) =>
    [[.105,1.09,.137],[.04,.66,.24],[.055,.69,.22],[.09,.65,.18]][i]
      .map((angle,j) => ({bone:joint(name,j+1),angle})));

  // Only the right triangles transfer to the hand. Bake them at the
  // actual skinned contact pose, even on a mid-gesture checkpoint load.
  const geometry = new T.BufferGeometry();
  const source = pair.geometry.index;
  const ids = Array.from({length:span.count},(_,i)=>source.getX(span.start+i));
  const vertices = [...new Set(ids)];
  const map = new Map(vertices.map((v,i)=>[v,i]));
  geometry.setIndex(ids.map(i=>map.get(i)!));
  const pos = new T.BufferAttribute(new Float32Array(vertices.length*3),3);
  const color = new T.BufferAttribute(new Float32Array(vertices.length*3),3);
  for (let i=0;i<vertices.length;i++) color.copyAt(i,pair.geometry.attributes.color,vertices[i]);
  geometry.setAttribute("position",pos); geometry.setAttribute("color",color);
  const held = new T.Mesh(geometry,pair.material);
  held.name="Tuan_RightEarbud_InGrip";
  held.visible=false;
  held.receiveShadow=true;
  hand.add(held);
  const bind = new T.Matrix4(), point = new T.Vector3();
  const transfer = () => {
    bind.copy(hand.matrixWorld).invert().multiply(pair.matrixWorld);
    for (let i=0;i<vertices.length;i++) {
      pair.getVertexPosition(vertices[i],point).applyMatrix4(bind);
      pos.setXYZ(i,point.x,point.y,point.z);
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    held.visible=true;
    pair.geometry.setDrawRange(0,span.start);
  };
  const dock = () => {
    if (!held.visible) return;
    held.visible=false;
    pair.geometry.setDrawRange(0,source.count);
  };

  // Measured on the C mesh: the 5.6 mm stem sits between the pads at this
  // hand-local point. Keep a fixed pinch throughout extraction and return.
  const socket = new T.Vector3(-.076,-.041,.048);
  const palm = new T.Vector3(.824,-.549,.140).normalize();
  const axis = new T.Vector3(-.169,.749,.641).normalize();
  const grip = new T.Vector3(), wrist = new T.Vector3(), err = new T.Vector3();
  let phase=0, returning=false;
  return {
    update(dt:number,callSeconds:number|undefined,interrupted:boolean) {
      if (callSeconds!==undefined && !interrupted) {
        const desired=Math.max(0,Math.min(callSeconds-2.35,7.25-callSeconds));
        // A passer-by can pause the call. Rejoin smoothly rather than
        // jumping from a desk rest to a fully raised arm on resume.
        phase=returning ? Math.min(desired,phase+dt*1.45) : desired;
        if (phase>=desired) returning=false;
      } else {
        // Reinsert before releasing if Alex interrupts the call.
        if(phase>0) returning=true;
        phase=Math.max(0,Math.min(phase,1.81)-dt*2.15);
      }
      if (!phase) dock();
      return ease(phase,0,.91);
    },
    apply(reach:number,baseWrist:T.Vector3,basePalm:T.Vector3,baseAxis:T.Vector3,deskElbow:T.Vector3) {
      if (!reach) return;
      pair.updateWorldMatrix(true,false);
      pair.updateMatrixWorld(true); // refresh the attached skin's bind inverse
      pair.getVertexPosition(span.a,grip).lerp(pair.getVertexPosition(span.b,point),.5);
      root.worldToLocal(grip.applyMatrix4(pair.matrixWorld));
      wrist.copy(grip);
      wrist.x-=.078; wrist.y-=.060; wrist.z+=.015;
      for (let i=0;i<7;i++) {
        arm.solve(wrist,palm,axis,1);
        root.worldToLocal(hand.localToWorld(err.copy(socket)));
        err.subVectors(grip,err);
        if (err.lengthSq()<1e-8) break;
        wrist.addScaledVector(err,.74);
      }
      const lift=ease(phase,1.14,1.81);
      if (lift>0 && !held.visible) transfer();
      if (!lift) dock();

      // Clear the pinna laterally before lowering the hand to one side.
      wrist.x-=.108*lift;
      wrist.y-=.074*lift*lift;
      wrist.z+=.077*lift*lift;
      baseWrist.lerp(wrist,reach);
      baseWrist.x-=.064*Math.sin(Math.PI*reach);
      basePalm.lerp(palm,reach).normalize();
      baseAxis.lerp(axis,reach).normalize();
      arm.solve(baseWrist,basePalm,baseAxis,reach,5,deskElbow,1-reach);
      const pinch=ease(phase,.57,1.08);
      fingers.apply(.654*pinch,0,0,1-reach);
      for (const {bone,angle} of curls) bone.rotateZ(angle*pinch);
      thumb.rotateX(-.047*pinch).rotateY(-.034*pinch);
      hand.updateWorldMatrix(true,true);
    },
    reset(){phase=0;returning=false;dock();},
    dispose(){
      dock();held.removeFromParent();geometry.dispose();
      bounds.forEach((original,mesh)=>{mesh.boundingSphere=original;});
    },
  };
}
