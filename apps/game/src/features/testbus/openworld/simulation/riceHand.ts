import * as T from 'three';
import { CharacterAssetCache } from '../../../player/runtime/CharacterAssetCache';
import type { BiteFrame } from './riceRestaurant';
import { pinch } from './riceSpoon';

const V = T.Vector3, Q = T.Quaternion, M = T.Matrix4;
type Joint = { name: string; bone: T.Bone; rest: T.Matrix4; segment: 'upper' | 'forearm' | 'hand' };
function basis(z: T.Vector3, top: T.Vector3) {
  z.normalize();
  const x = new V().crossVectors(top, z).normalize();
  const y = new V().crossVectors(z, x);
  return new Q().setFromRotationMatrix(new M().makeBasis(x, y, z));
}

// Only copy the weighted right-side chains from Alex's real first-person asset.
// Keep the original inverse bind matrices, UVs, skin weights and texture maps.
// Do not render its other arm, idle clip, face controls or the 1,000 unused bones.
function isolateArm(source: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>) {
  const joints: Joint[] = [], lookup = new Map<number, number>();
  const inverses: T.Matrix4[] = [];
  for (const [index, sourceBone] of source.skeleton.bones.entries()) {
    const { name } = sourceBone;
    if (!/^DEF-(?:upper_arm|forearm|hand|palm\d+|thumb\d+|f_\w+\d+)R(?:001)?_\d+$/.test(name)) continue;
    const bone = new T.Bone();
    bone.name = name;
    bone.matrixAutoUpdate = false;
    lookup.set(index, joints.length);
    joints.push({
      name, bone, rest: sourceBone.matrixWorld.clone(),
      segment: name.startsWith('DEF-upper') ? 'upper' : name.startsWith('DEF-forearm') ? 'forearm' : 'hand',
    });
    inverses.push(source.skeleton.boneInverses[index].clone());
  }
  const geo = source.geometry.clone();
  const ids = geo.attributes.skinIndex, weights = geo.attributes.skinWeight;
  const mask = new Uint8Array(weights.count);
  for (let i = 0; i < mask.length; i++) {
    let right = 0;
    for (let j = 0; j < 4; j++) {
      const id = lookup.get(ids.getComponent(i, j));
      if (id !== undefined) right += weights.getComponent(i, j);
      ids.setComponent(i, j, id ?? 0);
    }
    mask[i] = right > .99 ? 1 : 0;
  }
  const indices: number[] = [], src = source.geometry.index!;
  for (let i = 0; i < src.count; i += 3) {
    const a = src.getX(i), b = src.getX(i + 1), c = src.getX(i + 2);
    if (mask[a] && mask[b] && mask[c]) indices.push(a, b, c);
  }
  if (!indices.length) throw Error('No vertices in right arm');
  geo.setIndex(indices);
  const skin = source.material.clone();
  skin.roughness = .77;
  skin.metalness = 0;
  const arm = new T.SkinnedMesh(geo, skin);
  arm.name = 'alex-dining-arm';
  arm.frustumCulled = false;
  arm.visible = false;
  arm.receiveShadow = true;
  const bones = joints.map(j => j.bone);
  arm.add(...bones);
  arm.bind(new T.Skeleton(bones, inverses), new M());
  return { arm, joints };
}

export async function loadRiceHand() {
  const { scene } = await CharacterAssetCache.loadArmsModel();
  scene.updateMatrixWorld(true);
  let mesh: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  scene.traverse(node => {
    if (node instanceof T.SkinnedMesh && node.geometry.index && node.material instanceof T.MeshStandardMaterial)
      mesh = node;
  });
  if (!mesh) throw Error('Missing Alex arms');
  return rigRiceHand(mesh);
}

export function rigRiceHand(source: T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>) {
  const { arm, joints } = isolateArm(source);
  function at(name: string) {
    const joint = joints.find(j => j.name.startsWith('DEF-' + name + 'R_'));
    if (!joint) throw Error('Missing Alex joint ' + name);
    return new V().setFromMatrixPosition(joint.rest);
  }
  const shoulderBind = at('upper_arm'), elbowBind = at('forearm'), wristBind = at('hand');
  const upperBind = elbowBind.clone().sub(shoulderBind), lowerBind = wristBind.clone().sub(elbowBind);
  const upperLength = upperBind.length(), lowerLength = lowerBind.length();
  upperBind.normalize(); lowerBind.normalize();
  // Canonical right-hand frame: fingers point down -Z; the palm faces down -Y.
  const z = wristBind.clone().sub(at('f_middle01'));
  const palm = basis(z, new V().crossVectors(z, at('f_pinky01').sub(at('f_index01'))));
  const localPalm = new M().makeRotationFromQuaternion(palm.clone().invert())
    .multiply(new M().makeTranslation(-wristBind.x, -wristBind.y, -wristBind.z));
  // Two measured contact frames in spoon space. The low tray requires an
  // overhand pinch; rolling to a supported grip too early buries the little
  // finger in the tray. Bend each phalanx about its bind pivot in palm space.
  const overhand = basis(new V(.319, -.034, .947), new V(-.245, .962, .117));
  const hold = basis(new V(-.273, -.185, .944), new V(.923, .225, .311));
  const pickPad = new V(-.0152, -.04585, -.11582);
  const holdPad = new V(-.01061, -.04115, -.11124);
  const digits = [
    ['thumb', [[.095, .027, -.092], [0, -.036, 0], [0, 0, 0]],
              [[-.087, .020, -.004], [0, -.041, 0], [0, 0, 0]]],
    ['f_index', [[.020, -.275, 0], [-.053, 0, 0], [-.034, 0, 0]],
                [[-.245, -.014, 0], [.049, 0, 0], [.158, 0, 0]]],
    ['f_middle', [[-.453, -.020, 0], [-.311, 0, 0], [-.208, 0, 0]],
                 [[-.475, .275, 0], [-.50, 0, 0], [-.21, 0, 0]]],
    ['f_ring', [[-.64, 0, 0], [-.44, 0, 0], [-.1, 0, 0]],
               [[-.55, .094, -.115], [-.82, 0, -.072], [-.35, 0, 0]]],
    ['f_pinky', [[-.63, 0, 0], [-.59, 0, 0], [-.24, 0, 0]],
                [[-.689, .18, -.125], [-.88, 0, -.045], [-.36, 0, 0]]],
  ] as const;
  for (const joint of joints) if (joint.segment === 'hand') joint.rest.premultiply(localPalm);
  const chains = digits.map(([digit, pick, carry]) => pick.map((angles, i) => {
    const joint = joints.find(j => j.name.startsWith('DEF-' + digit + '0' + (i + 1) + 'R_'))!;
    const pivot = new V().setFromMatrixPosition(joint.rest);
    function turn(a: readonly [number, number, number]) {
      const axis = new V(...a);
      return new Q().setFromAxisAngle(axis.clone().normalize(), axis.length());
    }
    return { joint, origin: joint.rest.clone(), pick: turn(angles), hold: turn(carry[i]),
      toPivot: new M().makeTranslation(pivot), fromPivot: new M().makeTranslation(pivot.negate()) };
  }));
  const parent = new M(), local = new M(), jointTurn = new Q();
  let previousBlend = -1;
  function fingers(blend: number) {
    if (blend === previousBlend) return;
    previousBlend = blend;
    for (const chain of chains) {
      parent.identity();
      for (const j of chain) {
        local.makeRotationFromQuaternion(jointTurn.slerpQuaternions(j.pick, j.hold, blend));
        parent.multiply(j.toPivot).multiply(local).multiply(j.fromPivot);
        j.joint.rest.multiplyMatrices(parent, j.origin);
      }
    }
  }
  const shoulder = new V(.181, .211, .47);
  const elbow = new V(), wrist = new V(), pole = new V(), v = new V(), dir = new V();
  const qHand = new Q(), qArm = new Q(), qUpper = new Q();
  const frames = { upper: new M(), forearm: new M(), hand: new M() };
  const offset = new M();
  const toHand = palm.clone().invert();
  function segment(matrix: T.Matrix4, from: T.Vector3, q: T.Quaternion, to: T.Vector3) {
    matrix.makeRotationFromQuaternion(q).setPosition(to).multiply(offset.makeTranslation(-from.x,-from.y,-from.z));
  }
  function animate(frame: BiteFrame | null, spoon: T.Object3D) {
    arm.visible = !!frame;
    if (!frame) return;
    const { phase, progress } = frame;
    const smooth = T.MathUtils.smoothstep;
    const withdraw = phase === 'grasp' ? 1 - smooth(progress, 0, .47)
      : phase === 'return' ? smooth(progress, .72, 1) : 0;
    const grip = phase === 'grasp' ? smooth(progress, .55, 1)
      : phase === 'return' ? 1 - smooth(progress, .10, .55) : 1;
    fingers(grip);
    qHand.copy(spoon.quaternion).multiply(jointTurn.slerpQuaternions(overhand, hold, grip));
    wrist.copy(pinch).applyQuaternion(spoon.quaternion).add(spoon.position)
      .sub(v.lerpVectors(pickPad, holdPad, grip).applyQuaternion(qHand));

    // Clear the rim and approach from the lap, then lock the measured pinch to
    // the handle. The elbow follows an anatomical two-link solve, never scaling.
    wrist.addScaledVector(v.set(.168, .04, .197), withdraw);
    if (withdraw) qHand.premultiply(jointTurn.setFromAxisAngle(v.set(0,1,0), -.62 * withdraw));
    dir.subVectors(wrist, shoulder);
    const d = dir.length();
    dir.normalize();
    const reach = T.MathUtils.clamp(d, Math.abs(upperLength - lowerLength) + .001, upperLength + lowerLength - .001);
    const a = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach);
    const h = Math.sqrt(Math.max(0, upperLength ** 2 - a * a));
    elbow.copy(shoulder).addScaledVector(dir, a);
    pole.set(.365, -.094, .39).sub(elbow);
    pole.addScaledVector(dir, -dir.dot(pole)).normalize();
    v.set(0, 0, lowerLength).applyQuaternion(qHand).add(wrist).sub(elbow);
    v.addScaledVector(dir, -dir.dot(v));
    pole.lerp(v.normalize(), .56).normalize();
    elbow.addScaledVector(pole, h);
    const lower = dir.subVectors(wrist, elbow).normalize();
    qArm.copy(qHand).multiply(toHand);
    qArm.premultiply(qUpper.setFromUnitVectors(v.copy(lowerBind).applyQuaternion(qArm), lower));
    qUpper.setFromUnitVectors(v.copy(upperBind).applyQuaternion(qArm), dir.subVectors(elbow, shoulder).normalize()).multiply(qArm);
    segment(frames.upper, shoulderBind, qUpper, shoulder);
    segment(frames.forearm, elbowBind, qArm, elbow);
    frames.hand.makeRotationFromQuaternion(qHand).setPosition(wrist);
    for (const joint of joints) {
      joint.bone.matrix.multiplyMatrices(frames[joint.segment], joint.rest);
      joint.bone.matrixWorldNeedsUpdate = true;
    }
  }
  return {
    arm, animate,
    dispose() {
      arm.removeFromParent();
      arm.skeleton.dispose();
      arm.geometry.dispose();
      arm.material.dispose(); // The texture maps belong to CharacterAssetCache.
    },
  };
}
