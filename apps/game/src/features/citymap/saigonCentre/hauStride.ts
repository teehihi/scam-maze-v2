import * as T from 'three';
import { attachHumanGroundShadow } from '../../testbus/openworld/simulation/humanGroundShadow';
import type { Place } from './galleryPeople';
import { createHauSteps, type Foot, type HauStep } from './hauSteps';

const up = new T.Vector3(0, 1, 0);
const forward = new T.Vector3(0, 0, 1);
const pitchAxis = new T.Vector3(1, 0, 0);
const vector = () => new T.Vector3();
const rotation = () => new T.Quaternion();

// Calibrate in metres, after scaling the approved actor but before it joins
// the floor. All targets below are relative to the moving actor, not the city.
export function createHauStride(root: T.Group, model: T.Group, place: Place, idle: T.AnimationClip) {
  const bone = (name: string) => model.getObjectByName(name)!;
  const pelvis = bone('pelvis'), hips = pelvis.getWorldPosition(vector());
  const base = pelvis.position.clone(), rest = pelvis.quaternion.clone();
  const scale = model.scale.x;
  const offset = vector(), tilt = rotation(), change = rotation(), euler = new T.Euler();

  // Restore the mixer's exact input before the next sample. Three skips
  // writes for constant tracks, including the legs during the table gesture.
  const upperBody = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r',
    'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r'];
  const poses = [...upperBody, 'pelvis', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'].map(name => {
    const joint = bone(name);
    const track = idle.tracks.find(t => t.name === name + '.quaternion')!;
    const neutral = rotation().fromArray(track.values);
    const parent = joint.parent!.getWorldQuaternion(rotation());
    const inverse = parent.clone().invert();
    const saved = rotation();
    const rotate = (x: number, y: number, z: number) => {
      change.setFromEuler(euler.set(x, y, z, 'YXZ'));
      joint.quaternion.premultiply(change.premultiply(inverse).multiply(parent));
    };
    const eased = upperBody.includes(name) ? neutral.clone() : undefined;
    return { joint, neutral, saved, rotate, eased };
  });
  const spin = (name: string) => poses.find(p => p.joint.name === name)!.rotate;
  const chest = spin('spine_01'), head = spin('head');
  const arms = ['l', 'r'].map((id, i) => ({
    upper: spin('upperarm_' + id), lower: spin('lowerarm_' + id), sign: i ? -1 : 1,
  }));
  let posed = false;
  function restore() {
    if (!posed) return;
    pelvis.position.copy(base);
    for (const { joint, saved } of poses) joint.quaternion.copy(saved);
    posed = false;
  }

  function leg(id: string) {
    const thigh = bone('thigh_' + id), shin = bone('calf_' + id), foot = bone('foot_' + id);
    const hip = thigh.getWorldPosition(vector()), knee = shin.getWorldPosition(vector());
    const ankle = foot.getWorldPosition(vector());
    const upper = knee.clone().sub(hip), lower = ankle.clone().sub(knee);
    const a = upper.length(), b = lower.length();
    const thighQ = thigh.getWorldQuaternion(rotation()), shinQ = shin.getWorldQuaternion(rotation());
    const shoeQ = foot.getWorldQuaternion(rotation());
    const socket = hip.clone().sub(hips), target = vector(), direction = vector(), pole = vector();
    const axis = vector(), twist = rotation(), upperQ = rotation(), lowerQ = rotation(), footQ = rotation();
    upper.normalize();
    lower.normalize();

    function aim(step: HauStep, mark: Foot) {
      hip.copy(socket).applyQuaternion(tilt).add(hips);
      hip.x += step.sway;
      const yaw = mark.yaw - step.yaw;
      const pitch = mark.pitch;
      // Rotate the ankle about the measured forefoot or heel contact, not
      // about the ankle itself. A planted shoe has zero pitch and lift.
      const pivot = pitch > 0 ? .081 : -.116;
      target.set(0, ankle.y, ankle.z - pivot).applyAxisAngle(pitchAxis, pitch);
      target.y += mark.lift;
      target.z += pivot;
      target.applyAxisAngle(up, mark.yaw);
      target.x += mark.x - step.x;
      target.z += mark.z - step.z;
      target.applyAxisAngle(up, -step.yaw);
      footQ.setFromAxisAngle(up, yaw).multiply(change.setFromAxisAngle(pitchAxis, pitch)).multiply(shoeQ);
      twist.setFromAxisAngle(up, .63 * Math.atan2(Math.sin(yaw), Math.cos(yaw)));
      const horizontal = (hip.x - target.x) ** 2 + (hip.z - target.z) ** 2;
      return hip.y - target.y - Math.sqrt(Math.max(0, (a + b - .002 * step.weight) ** 2 - horizontal));
    }

    function solve(drop: number) {
      hip.y -= drop;
      direction.subVectors(target, hip);
      const reach = direction.length();
      direction.normalize();
      // Two-bone IK with a forward knee pole that follows the planted shoe.
      const along = (a * a - b * b + reach * reach) / (2 * reach);
      pole.copy(forward).applyQuaternion(twist);
      pole.addScaledVector(direction, -pole.dot(direction)).normalize();
      knee.copy(hip).addScaledVector(direction, along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
      upperQ.setFromUnitVectors(axis.copy(upper).applyQuaternion(twist), direction.subVectors(knee, hip).normalize())
        .multiply(twist).multiply(thighQ);
      lowerQ.setFromUnitVectors(axis.copy(lower).applyQuaternion(twist), direction.subVectors(target, knee).normalize())
        .multiply(twist).multiply(shinQ);
      thigh.quaternion.copy(pelvis.quaternion).invert().multiply(upperQ);
      shin.quaternion.copy(upperQ).invert().multiply(lowerQ);
      foot.quaternion.copy(lowerQ).invert().multiply(footQ);
    }
    return { width: Math.abs(ankle.x), aim, solve };
  }

  const left = leg('l'), right = leg('r');
  const motion = createHauSteps(place, left.width, right.width);
  // The restaurant tile in storeFront sits 12 mm above the deck. Keep
  // contact occlusion on that surface as the body moves past a fixed shoe.
  model.position.y += .012;
  const contacts = (['left', 'right'] as const).map(side => {
    const shadow = attachHumanGroundShadow(root, { sheltered: true, height: .017, width: .32, length: .48 });
    // Attenuate the tile underneath the sole without tinting dark grout.
    const { patch } = shadow;
    patch.material.blending = T.CustomBlending;
    patch.material.blendSrc = T.ZeroFactor;
    patch.material.blendDst = T.OneMinusSrcAlphaFactor;
    patch.material.blendDstAlpha = T.OneFactor;
    function update(step: HauStep) {
      const shoe = step[side];
      patch.position.set(shoe.x - step.x, .017, shoe.z - step.z).applyAxisAngle(up, -step.yaw);
      patch.rotation.y = shoe.yaw - step.yaw;
      patch.material.uniforms.uFade.value = 1 - .82 * T.MathUtils.smoothstep(shoe.lift, 0, .047);
    }
    return { update, dispose: shadow.dispose };
  });
  function apply(dt: number) {
    const step = motion.state;
    const { swing, sway, weight, lead } = step;
    for (const contact of contacts) contact.update(step);
    const walking = step.clip === 'walk';
    // The bow and pointing clips have just five linear keys. Round their
    // reversals locally, leaving the mouth, gaze and service clock alone.
    const blend = 1 - Math.exp(-dt / .055);
    posed = true;
    for (const { joint, neutral, saved, eased } of poses) {
      saved.copy(joint.quaternion);
      if (eased) joint.quaternion.copy(eased.slerp(walking ? neutral : saved, blend));
      else if (walking) joint.quaternion.copy(neutral);
    }
    if (!weight && !sway) return;
    tilt.setFromEuler(euler.set(0, -.078 * swing, .67 * sway, 'YXZ'));
    pelvis.quaternion.copy(tilt).multiply(rest);
    const drop = Math.max(step.drop, left.aim(step, step.left), right.aim(step, step.right));
    pelvis.position.copy(base).addScaledVector(offset.set(sway, -drop, 0), 1 / scale);
    left.solve(drop);
    right.solve(drop);
    // Counter-rotate chest and pelvis. Let the head lead the corner and
    // preserve the authored bow and open-hand gesture while stepping around.
    chest(walking ? .045 * weight : 0, .13 * swing + .36 * lead, -sway - .12 * lead);
    head(walking ? -.032 * weight : 0, .49 * lead - .04 * swing, .18 * sway);
    if (walking) for (const { upper, lower, sign } of arms) {
      // Let the forearm follow the shoulder a little later in the stride.
      upper(sign * (.288 * swing + 1.14 * sway), 0, -.023 * sign * weight);
      lower(-.089 * weight + sign * (.057 * swing + .86 * sway), 0, 0);
    }
  }
  function dispose() {
    for (const contact of contacts) contact.dispose();
  }
  return { ...motion, restore, apply, dispose };
}
