import * as T from "three";

type Arm = { upper: T.Bone; fore: T.Bone; hand: T.Bone };
const safeUnit = (v: T.Vector3) => v.lengthSq() > 1e-10 ? v.normalize() : v.set(0, -1, 0);
const rad = T.MathUtils.degToRad;

/** A bone's longitudinal axis is its child's bind translation, not a GLB
 * convention. A hand is longitudinally defined by its wrist and metacarpal. */
function bindFrame(joint: T.Bone, longitudinal: T.Vector3, palmInWorld: T.Vector3) {
  const f = safeUnit(longitudinal.clone());
  const n = palmInWorld.clone().applyQuaternion(joint.getWorldQuaternion(new T.Quaternion()).invert());
  const b = safeUnit(new T.Vector3().crossVectors(f, n));
  n.crossVectors(b, f);
  const bind = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f, n, b));
  return { f, n, inverse: bind.invert(), rest: joint.quaternion.clone() };
}

/** Capture before the seated clip writes any tracks. Runtime uses the chair's
 * frame for the pole, grip and glass targets, so root yaw and translation have
 * no bearing on joint limits. No bone scale or rest distance is modified. */
export function createLandlordArmPose(actor: T.Object3D, arm: Arm, side: "l" | "r") {
  const { upper, fore, hand } = arm;
  const sgn = side === "l" ? 1 : -1;
  const fingerAxis = hand.getObjectByName(`tuan_middle_01_${side}`)?.position
    ?? new T.Vector3(sgn, 0, 0);
  // The Tuấn graft is dorsum-up in the original T bind. Its local -Y
  // points into the palm. Transfer it through world into the other joints.
  const bindHandQ = hand.getWorldQuaternion(new T.Quaternion());
  const palmInWorld = new T.Vector3(0, -1, 0).applyQuaternion(bindHandQ);
  const U = bindFrame(upper, fore.position, palmInWorld);
  const F = bindFrame(fore, hand.position, palmInWorld);
  const H = bindFrame(hand, fingerAxis, palmInWorld);
  const rolls = (side === "r" ? [.48, .79, 1] : [.40, .74, 1]).flatMap((at, i) => {
    const joint = fore.getObjectByName(`tuan_fore_twist_${i+1}_${side}`);
    if (!(joint instanceof T.Bone)) return [];
    return [{ joint, at, frame: bindFrame(joint, hand.position, palmInWorld) }];
  });
  const shoulder = new T.Vector3(), elbow = new T.Vector3(), wrist = new T.Vector3();
  const aim = new T.Vector3(), pole = new T.Vector3(), upperDir = new T.Vector3();
  const foreDir = new T.Vector3(), handDir = new T.Vector3(), normal = new T.Vector3(), axis = new T.Vector3();
  const f = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3(), twistRest = new T.Vector3();
  const q = new T.Quaternion(), iq = new T.Quaternion(), aq = new T.Quaternion(), angleQ = new T.Quaternion();
  const m = new T.Matrix4();
  const elbowPole = new T.Vector3(sgn * (side === "l" ? .25 : .43), -1, side === "l" ? .08 : .30);
  const defaultPole = elbowPole.clone();
  const upperPalm = new T.Vector3(), rolled = new T.Vector3(), fit = new T.Quaternion();
  const neutralPalm = new T.Vector3(-sgn, -.08, -.27);
  const orient = (joint: T.Bone, frame: ReturnType<typeof bindFrame>, forward: T.Vector3, palm: T.Vector3) => {
    f.copy(forward);
    b.crossVectors(f, palm);
    if (b.lengthSq() < 1e-8) b.crossVectors(f, Math.abs(f.y) < .9 ? T.Object3D.DEFAULT_UP : spare);
    b.normalize();
    n.crossVectors(b, f);
    q.setFromRotationMatrix(m.makeBasis(f, n, b)).multiply(frame.inverse);
    joint.parent!.getWorldQuaternion(iq).invert();
    joint.quaternion.copy(iq.multiply(aq).multiply(q)).normalize();
    joint.updateWorldMatrix(false, true);
  };
  const spare = new T.Vector3(0, 0, 1);
  const relaxPalm = new T.Vector3(0, -.52, .85);
  const restore = () => {
    upper.quaternion.copy(U.rest);
    fore.quaternion.copy(F.rest);
    hand.quaternion.copy(H.rest);
    for (const { joint, frame } of rolls) joint.quaternion.copy(frame.rest);
    upper.updateWorldMatrix(true, true);
  };
  return {
    hand,
    restore,
    // The two-bone solve already owns translation, pole and twist. A
    // contact prop can additionally constrain the final hand orientation.
    orientGrip(rotation: T.Quaternion, weight: number) {
      actor.getWorldQuaternion(aq);
      hand.parent!.getWorldQuaternion(iq).invert();
      hand.quaternion.slerp(iq.multiply(aq).multiply(rotation),weight);
      hand.updateWorldMatrix(false,true);
    },
    /** Wrist/axis are actor-local. The elbow bends toward a downward pole,
     * retaining a comfortable flex range without clipping through the torso. */
    solve(target: T.Vector3, palmar: T.Vector3, knuckles?: T.Vector3, reach = 0, browseBend = 11, tablePole?: T.Vector3, tableSupport = 0) {
      restore();
      actor.getWorldQuaternion(aq);
      actor.worldToLocal(upper.getWorldPosition(shoulder));
      actor.worldToLocal(fore.getWorldPosition(elbow));
      actor.worldToLocal(hand.getWorldPosition(wrist));
      const a = shoulder.distanceTo(elbow), c = elbow.distanceTo(wrist);
      if (a < .005 || c < .005) return;
      aim.copy(target).sub(shoulder);
      // Elbow interior angle (not the supplement) ∈ [36°, 158°].
      const span = (degrees: number) => Math.sqrt(a*a + c*c - 2*a*c*Math.cos(rad(degrees)));
      const distance = T.MathUtils.clamp(aim.length(), span(36), span(158));
      safeUnit(aim);
      pole.copy(defaultPole).lerp(elbowPole.set(sgn*.52, -1, .10), reach);
      if(tablePole) pole.lerp(tablePole, tableSupport * (1-reach));
      pole.addScaledVector(aim, -pole.dot(aim));
      safeUnit(pole);
      const along = (a*a - c*c + distance*distance)/(2*distance);
      elbow.copy(shoulder).addScaledVector(aim, along).addScaledVector(pole, Math.sqrt(Math.max(0, a*a - along*along)));
      wrist.copy(shoulder).addScaledVector(aim, distance);
      safeUnit(upperDir.copy(elbow).sub(shoulder));
      safeUnit(foreDir.copy(wrist).sub(elbow));
      handDir.copy(foreDir);
      if (knuckles) {
        // A modest wrist deviation is okay; gross rotation belongs to the
        // radius/ulna. Clamp even furniture/smoking transitions.
        axis.crossVectors(handDir, knuckles);
        const bend = Math.min(handDir.angleTo(knuckles), rad(T.MathUtils.lerp(browseBend, 18, T.MathUtils.smoothstep(reach, .015, .65))));
        if (axis.lengthSq() > 1e-8) handDir.applyAxisAngle(axis.normalize(), bend);
      }
      // Retain the humeral roll from bind rather than rotating the entire
      // sleeve with the hand. Bend the elbow via the world-space pole.
      iq.copy(aq).invert();
      upper.getWorldQuaternion(q).premultiply(iq);
      n.copy(U.f).applyQuaternion(q);
      upperPalm.copy(U.n).applyQuaternion(q).applyQuaternion(fit.setFromUnitVectors(n, upperDir));
      orient(upper, U, upperDir, upperPalm);
      // Neutral pronation: thumb up, palm across the torso. Relate this to
      // the solved radius/ulna axis, not an arbitrary world-space hand Euler.
      twistRest.copy(neutralPalm).addScaledVector(foreDir, -neutralPalm.dot(foreDir));
      if (twistRest.lengthSq() < 1e-8) twistRest.copy(relaxPalm).addScaledVector(foreDir, -relaxPalm.dot(foreDir));
      safeUnit(twistRest);
      normal.copy(palmar).addScaledVector(foreDir, -palmar.dot(foreDir));
      if (normal.lengthSq() < 1e-8) normal.copy(twistRest);
      normal.normalize();
      const signed = Math.atan2(axis.crossVectors(twistRest, normal).dot(foreDir), twistRest.dot(normal));
      const usableRoll = T.MathUtils.clamp(signed, -rad(79), rad(79));
      const palmarAt = (part: number) => rolled.copy(twistRest).applyQuaternion(angleQ.setFromAxisAngle(foreDir, usableRoll * part));
      orient(fore, F, foreDir, palmarAt(rolls.length ? (side === "r" ? .23 : .15) : 1));
      for (const { joint, frame, at } of rolls) orient(joint, frame, foreDir, palmarAt(at));
      orient(hand, H, handDir, palmarAt(1));
    },
  };
}
