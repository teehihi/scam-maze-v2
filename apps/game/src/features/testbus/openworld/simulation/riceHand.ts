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
  // Contact-fitted to the tapered 54–63 mm tumbler, distal & proximal
  // phalanges measured against the authored outward wall. Hand attachment is
  // rigid in cup space; the elbow re-solves from the advancing shoulder.
  const tea = [
    [[-.86698,.21548,.15086],[-.03297,-.70482,.17874],[-.06068,0,0]],
    [[-.22577,-.05665,.08462],[.02007,0,0],[.13365,0,0]],
    [[-.07726,-.01454,.04005],[-.02201,0,0],[.09868,0,0]],
    [[-.03625,.00281,.0087],[-.03695,0,0],[.09323,0,0]],
    [[-.08306,.01267,.00211],[.02088,0,0],[.21971,0,0]],
  ] as const;
  // Separate overhand grip fitted against the 66 mm porcelain bowl. Thumb
  // opposes index and middle; the two trailing fingers stay above the plate.
  const sauce = [
    [[-0.074993,0.452404,-0.07067],[-0.230807,0.037771,0.010564],[-0.239867,-0.098517,0.020362]],
    [[-0.411618,-0.32677,-0.072394],[0.253807,0.021828,-0.031992],[0.267265,0.008105,-0.031481]],
    [[-0.302301,-0.249002,0.048587],[0.057384,0.009303,0.019464],[0.092524,0.017136,0.006605]],
    [[0.008729,0.034969,-0.034434],[-0.60823,-0.01052,-0.022866],[-0.232019,-0.009709,-0.020459]],
    [[-0.338689,0.096624,-0.0529],[-0.695139,0.000764,-0.028492],[-0.329954,0.00127,-0.019775]],
  ] as const;
  const bowlYaw = new Q().setFromAxisAngle(new V(0,1,0),.82);
  const bowlWrist = new V(.00895135,.07407582,.10499326).applyQuaternion(bowlYaw);
  const rot = new V(.02918,.00373,.06265);
  const bowlGrip = new Q().setFromAxisAngle(rot.clone().normalize(),rot.length()).premultiply(bowlYaw);
  const glassGrip = basis(new V(-.006755,.053631,.998538),new V(.982633,-.184817,.016574));
  const glassWrist = new V(.051649,.017721,.095682);
  const reachOffset = new V(.094,.101,.338);
  for (const joint of joints) if (joint.segment === 'hand') joint.rest.premultiply(localPalm);
  const chains = digits.map(([digit, pick, carry], finger) => pick.map((angles, i) => {
    const joint = joints.find(j => j.name.startsWith('DEF-' + digit + '0' + (i + 1) + 'R_'))!;
    const pivot = new V().setFromMatrixPosition(joint.rest);
    function turn(a: readonly [number, number, number]) {
      const axis = new V(...a);
      return new Q().setFromAxisAngle(axis.clone().normalize(), axis.length());
    }
    // Lead with the outside of the hand and splay before closing, so the
    // thumb clears the near wall while the other fingers pass behind it.
    const opened = new V(...tea[finger][i]);
    if (i === 0) opened.x += finger === 0 ? -.32 : .22;
    else if (i === 1) opened.x += finger === 0 ? -.2 : .18;
    const wrap = sauce[finger][i];
    const spread = new V(...wrap);
    if (!i) spread.y += finger === 0 ? .18 : -.15;
    return { joint, bowl:turn(wrap), splay:turn([spread.x,spread.y,spread.z]), open:turn([opened.x,opened.y,opened.z]), origin: joint.rest.clone(), pick: turn(angles), hold: turn(carry[i]), glass: turn(tea[finger][i]),
      toPivot: new M().makeTranslation(pivot), fromPivot: new M().makeTranslation(pivot.negate()) };
  }));
  const parent = new M(), local = new M(), jointTurn = new Q();
  let previousBlend = -1;
  let holding: 'glass' | 'bowl' | 'spoon' = 'spoon';
  function fingers(blend: number, grip: typeof holding = 'spoon') {
    if (blend === previousBlend && grip === holding) return;
    previousBlend = blend;
    holding = grip;
    for (const chain of chains) {
      parent.identity();
      for (const j of chain) {
        local.makeRotationFromQuaternion(grip === 'bowl'
          ? jointTurn.slerpQuaternions(j.bowl, j.splay, blend)
          : grip === 'glass'
          ? jointTurn.slerpQuaternions(j.glass, j.open, blend)
          : jointTurn.slerpQuaternions(j.pick, j.hold, blend));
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
    solve();
  }
  function pour(bowl: T.Object3D, withdraw: number) {
    arm.visible = true;
    const smooth = T.MathUtils.smoothstep;
    fingers(smooth(withdraw,0,.18),'bowl');
    qHand.copy(bowl.quaternion).multiply(bowlGrip);
    wrist.copy(bowlWrist).applyQuaternion(bowl.quaternion).add(bowl.position);
    wrist.y += .082 * smooth(withdraw,.08,.49);
    wrist.addScaledVector(v.set(.29,-.09,.28),smooth(withdraw,.41,1));
    solve(true,true);
  }
  function drink(glass: T.Object3D, withdraw: number) {
    arm.visible = true;
    fingers(T.MathUtils.smoothstep(withdraw,0,.045), 'glass');
    qHand.copy(glass.quaternion).multiply(glassGrip);
    wrist.copy(glassWrist).applyQuaternion(glass.quaternion).add(glass.position);
    wrist.addScaledVector(reachOffset,T.MathUtils.smoothstep(withdraw,.26,1));
    wrist.x += .049 * T.MathUtils.smoothstep(withdraw,0,.27);
    solve(true);
  }
  function solve(liftingGlass = false, liftingBowl = false) {
    shoulder.set(.181,.211,.47);
    // Lean forward for a glass on the far side of the tray. Do not scale
    // either segment or push the wrist beyond the two-link reach limit.
    const lean = liftingGlass
      ? T.MathUtils.smoothstep(shoulder.distanceTo(wrist), .39, .51) : 0;
    shoulder.z -= .126 * lean;
    shoulder.y -= .015 * lean;
    dir.subVectors(wrist, shoulder);
    const d = dir.length();
    dir.normalize();
    const reach = T.MathUtils.clamp(d, Math.abs(upperLength - lowerLength) + .001, upperLength + lowerLength - .001);
    const a = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach);
    const h = Math.sqrt(Math.max(0, upperLength ** 2 - a * a));
    elbow.copy(shoulder).addScaledVector(dir, a);
    // Higher outward pole at the far corner avoids pressing the forearm
    // into the tabletop. Let the elbow settle as the drink lifts.
    const clearance = liftingGlass ? .355 * T.MathUtils.smoothstep(.15-wrist.y, 0, .11) : 0;
    pole.set(.365, -.094 + clearance + (liftingBowl ? .27 : 0), .39).sub(elbow);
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
    arm, animate, drink, pour,
    dispose() {
      arm.removeFromParent();
      arm.skeleton.dispose();
      arm.geometry.dispose();
      arm.material.dispose(); // The texture maps belong to CharacterAssetCache.
    },
  };
}
