import * as T from "three";

/**
 * One bind-space corrective for the *mounted* copy only. This GLB has
 * terminal hand bones, not phalanges. Wrap the distal fan around the rubber
 * tube without moving the wrist, thumb or changing the standing actor.
 * Measurements below are in metres from the wrist, from the scan's inverse
 * bind projection. Both hands share the same axis orientation, not origin.
 */
export function wrapCubGrip(person:T.Object3D) {
  const mesh = person.getObjectByProperty("isSkinnedMesh",true);
  if (!(mesh instanceof T.SkinnedMesh)) return;
  const g = mesh.geometry;
  const {position, normal, skinIndex, skinWeight} = g.attributes;
  if (position.count !== 35984 || !skinIndex || !skinWeight || !normal || g.userData.cubGrip) return;
  const units=.844885;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i), sign=Math.sign(x);
    const wrist=sign>0 ? .536235 : -.541945;
    const along=sign*(units*x-wrist);
    if (along<=.047) continue;
    let hand=0;
    for (let j=0;j<4;j++){
      if(mesh.skeleton.bones[skinIndex.getComponent(i,j)]?.name===(sign>0?"hand_l":"hand_r"))
        hand+=skinWeight.getComponent(i,j);
    }
    const across=units*position.getZ(i)-.01683;
    const blend=T.MathUtils.smoothstep(hand,.64,.95)*(1-T.MathUtils.smoothstep(across,.043,.064));
    if (blend<=0) continue;
    const y=position.getY(i);
    const radius=Math.max(.02185,units*y-.400803+.054);
    const angle=(along-.047)/.029, s=Math.sin(angle), c=Math.cos(angle);
    const tx=(wrist+sign*(.047+radius*s))/units, ty=(.400803-.054+radius*c)/units;
    position.setXY(i,T.MathUtils.lerp(x,tx,blend),T.MathUtils.lerp(y,ty,blend));
    const nx=normal.getX(i),ny=normal.getY(i);
    const a=sign*angle*blend;
    normal.setXY(i,nx*Math.cos(a)+ny*Math.sin(a),ny*Math.cos(a)-nx*Math.sin(a));
  }
  g.userData.cubGrip=true;
  position.needsUpdate=normal.needsUpdate=true;
}
