import * as T from "three";
import { sitClip } from "../../../khupho/world/retarget";
import { batch, box, disposeScene, material, mesh, rod, rounded } from "./scene-kit";

const SEAT_HEIGHT = 0.43;

/** Keep static details batched within each moving prop, outside the cached sun map. */
function finishProp(group: T.Group) {
  batch(group);
  group.traverse((node) => {
    if (node instanceof T.Mesh) node.castShadow = false;
  });
  return group;
}

function plasticChair() {
  const chair = new T.Group();
  chair.name = "Tuan_CourtyardChair";
  const jade = material(0x237369, 0.52);
  const feet = material(0x243e3d, 0.8);
  const y = SEAT_HEIGHT;
  rounded(chair, [0, y - 0.022, 0], [0.474, 0.044, 0.426], 0.018, jade);
  rounded(chair, [0, y - 0.054, 0], [0.448, 0.045, 0.396], 0.012, jade);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const x = side * 0.222, z = end * 0.202;
      rod(chair, [x, 0.009, z], [side * 0.19, y - 0.035, end * 0.161], 0.018, jade, 0.031);
      rod(chair, [x, 0, z], [x, 0.016, z], 0.019, feet);
    }
    rod(chair, [side * 0.19, y - 0.03, -0.173], [side * 0.21, y + 0.403, -0.242], 0.022, jade);
  }
  // The cut-outs in the backrest leave the notice board visible around his shoulders.
  for (const h of [0.18, 0.247, 0.314, 0.387]) {
    rounded(chair, [0, y + h, -0.176 - 0.16 * h], [0.443, 0.052, 0.031], 0.014, jade).rotation.x = -0.16;
  }
  return finishProp(chair);
}

function rentLedger() {
  const book = new T.Group();
  book.name = "Tuan_RentLedger";
  const cover = material(0x683120);
  const paper = material(0xfff1cf);
  const ink = material(0x315778);
  const ruling = material(0xb9b19e);
  rounded(book, [0, -0.009, 0], [0.306, 0.012, 0.207], 0.005, cover);
  rod(book, [0, -0.009, -0.104], [0, -0.009, 0.104], 0.009, cover);
  for (const side of [-1, 1]) {
    const x = side * 0.075;
    rounded(book, [x, 0, 0], [0.145, 0.01, 0.197], 0.003, paper);
    box(book, [x, 0.006, 0.077], [0.125, 0.001, 0.004], cover);
    box(book, [x - 0.02, 0.006, 0], [0.001, 0.001, 0.158], ruling);
    for (let row = 0; row < 8; row++) {
      const z = 0.057 - 0.019 * row;
      box(book, [x, 0.006, z], [0.125, 0.001, 0.001], ruling);
      if (row === 3 || (side > 0 && row > 4)) continue;
      box(book, [x - 0.046, 0.006, z + 0.006], [0.022, 0.001, 0.003], ink);
      box(book, [x + 0.017, 0.006, z + 0.006], [0.034 + 0.015 * (row % 3), 0.001, 0.002], ink);
    }
  }
  return finishProp(book);
}

function keyRing() {
  const keys = new T.Group();
  keys.name = "Tuan_RoomKeys";
  const steel = material(0xcdcfd0, 0.3, 0.58);
  const brass = material(0xe0ad53, 0.34, 0.48);
  mesh(keys, new T.TorusGeometry(0.026, 0.0024, 6, 24), steel, [0, -0.026, 0]);
  for (let i = -1; i <= 1; i++) {
    const key = new T.Group();
    key.position.set(i * 0.011, -0.05, i * 0.003);
    key.rotation.set(i * 0.19, -i * 0.4, i * 0.37 + 0.07);
    keys.add(key);
    const metal = i ? brass : steel;
    mesh(key, new T.TorusGeometry(0.009, 0.003, 5, 12), metal, [0, -0.008, 0]);
    box(key, [0, -0.038, 0], [0.008, 0.045, 0.004], metal);
    for (const h of [0.043, 0.055]) box(key, [0.005, -h, 0], [0.009, 0.006, 0.004], metal);
  }
  rounded(keys, [0.031, -0.058, -0.01], [0.025, 0.059, 0.006], 0.003, material(0x299d99)).rotation.z = 0.48;
  return finishProp(keys);
}

/** The rig is scaled to metres before this is called. Seat it in actor space, independent
 * of the courtyard's translation and yaw. No standing idle may overwrite the leg pose. */
export function createLandlordCourtyard(root: T.Group, model: T.Object3D) {
  root.remove(model);
  const clip = sitClip(model, SEAT_HEIGHT);
  root.add(model);
  if (!clip) return null;
  const pose = new T.AnimationMixer(model);
  pose.clipAction(clip).play();
  pose.update(0);
  root.updateWorldMatrix(true, true);

  const local = (node: T.Object3D, out: T.Vector3) => root.worldToLocal(node.getWorldPosition(out));
  const bone = (name: string) => model.getObjectByName(name)!;
  const hip = local(bone("thigh_l"), new T.Vector3()).lerp(local(bone("thigh_r"), new T.Vector3()), 0.5);
  const chair = plasticChair(), ledger = rentLedger(), keys = keyRing();
  chair.position.set(hip.x, 0, hip.z + 0.039);
  root.add(chair, ledger, keys);
  const head = bone("head"), neck = bone("neck_01"), chest = bone("spine_03");
  const eyeHeight = head ? local(head, new T.Vector3()).y + 0.046 : 1.18;
  const delta = new T.Quaternion(), rotation = new T.Euler(0, 0, 0, "YXZ");
  const actor = root.getWorldQuaternion(new T.Quaternion());

  // Rotate in actor axes rather than assuming that forearm-local X is horizontal.
  function swivel(joint: T.Object3D) {
    const rest = joint.quaternion.clone();
    const axes = joint.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(actor);
    const inverse = axes.clone().invert();
    return (pitch: number, yaw: number, roll = 0) => {
      delta.setFromEuler(rotation.set(pitch, yaw, roll));
      joint.quaternion.copy(axes).multiply(delta).multiply(inverse).multiply(rest);
    };
  }
  const look = head && swivel(head), incline = neck && swivel(neck), turn = chest && swivel(chest);
  // On the full street skeleton the fingers can close around the steel ring
  // and support the edge of the book. Reduced rigs have wrists only.
  const fingertip = model.getObjectByName("index_03_r");
  for (const side of ["l", "r"]) {
    const index = bone(`index_01_${side}`), pinky = bone(`pinky_01_${side}`);
    if (!index || !pinky) continue;
    const across = index.getWorldPosition(new T.Vector3()).sub(pinky.getWorldPosition(new T.Vector3())).normalize();
    const angles = side === "r" ? [0.7, 0.95, 0.52] : [-0.22, -0.21, -0.18];
    for (const finger of ["index", "middle", "ring", "pinky"]) {
      // Distal first, so the curl axis is measured before the knuckles move.
      for (let joint = 3; joint >= 1; joint--) {
        const node = model.getObjectByName(`${finger}_0${joint}_${side}`);
        if (!node?.parent) continue;
        const axis = across.clone().applyQuaternion(node.parent.getWorldQuaternion(new T.Quaternion()).invert());
        node.quaternion.premultiply(delta.setFromAxisAngle(axis, angles[joint - 1]));
      }
    }
  }

  function grip(side: "l" | "r", prop: T.Group) {
    const arm = bone(`upperarm_${side}`), elbow = bone(`lowerarm_${side}`), hand = bone(`hand_${side}`);
    // The scanned Tuấn rig ends at both wrists. These sockets are measured
    // against its actual skinned palm and thumb, in metres in the wrist frame.
    const tilt = swivel(hand);
    const socket = side === "l" ? new T.Vector3(0.1752, -0.0479, -0.0248) : new T.Vector3(-0.0844, -0.027, 0.0452);
    const pageAngle = new T.Quaternion(0.473, -0.10356, 0.87372, -0.04626).normalize();
    const actorInverse = new T.Quaternion();
    const lift = swivel(elbow), upperRest = arm.quaternion.clone();
    const forearm = new T.Vector3();
    const wristDir = new T.Vector3(), scratch = new T.Vector3();
    const parentInverse = new T.Quaternion();
    function twist(joint: T.Object3D, radians: number) {
      hand.getWorldPosition(wristDir).sub(elbow.getWorldPosition(scratch)).normalize();
      wristDir.applyQuaternion(joint.parent!.getWorldQuaternion(parentInverse).invert());
      joint.quaternion.premultiply(delta.setFromAxisAngle(wristDir, radians));
    }
    return (pitch: number, yaw: number) => {
      arm.quaternion.copy(upperRest);
      lift(pitch, yaw);
      if (!fingertip) {
        if (side === "l") {
          // Split supination across the forearm and wrist rather than folding
          // the entire scan at one joint to put his palm under the ledger.
          tilt(0.31 - (pitch + 0.21) * 1.4, 0.12, 0.09);
          twist(elbow, -1.46);
          twist(hand, -1.38);
          // The ledger rests on his palm as he turns; the keys still hang
          // under gravity, so only their contact point follows the wrist.
          root.getWorldQuaternion(actorInverse).invert();
          hand.getWorldQuaternion(prop.quaternion).premultiply(actorInverse).multiply(pageAngle);
        }
        root.worldToLocal(hand.localToWorld(prop.position.copy(socket)));
        return;
      }
      if (side === "r" && fingertip) {
        local(fingertip, prop.position);
        return;
      }
      // Full finger rigs hold the spine in the palm.
      local(hand, prop.position);
      local(elbow, forearm).sub(prop.position).normalize();
      prop.position.addScaledVector(forearm, -0.072);
    };
  }
  const holdBook = grip("l", ledger), holdKeys = grip("r", keys);
  const target = new T.Vector3();
  let attention = 0, speech = 0, bearing = 0;
  function update(dt: number, time: number, speaking: boolean, engaged = speaking, playerPos?: T.Vector3) {
    if (dt <= 0) return;
    if (playerPos) root.worldToLocal(target.copy(playerPos));
    const distance = Math.hypot(target.x, target.z);
    const noticesAlex = engaged || speaking || (playerPos && distance < 2.8 && target.z > 0);
    attention = T.MathUtils.damp(attention, noticesAlex ? 1 : 0, 5, dt);
    speech = T.MathUtils.damp(speech, speaking ? 1 : 0, 8, dt);
    bearing = T.MathUtils.damp(bearing, T.MathUtils.clamp(Math.atan2(target.x, target.z), -1.24, 1.24), 5, dt);
    // Check the key tag against the record, then lower both hands to address Alex.
    const reading = 1 - attention;
    const check = reading * T.MathUtils.smoothstep(Math.sin(1.37 * time), -0.4, 0.85);
    const gesture = speech * (0.5 + 0.5 * Math.sin(3.55 * time));
    const nod = speech * (0.048 * Math.sin(3.1 * time) + 0.018 * Math.sin(7.4 * time));
    const yaw = bearing * attention;
    const pitch = reading * (0.72 - 0.22 * check) - attention * Math.atan2(0.42, Math.max(1, distance)) + nod;
    turn?.(0.11 * reading, yaw * 0.19);
    incline?.(pitch * 0.32, yaw * 0.26);
    look?.(pitch * 0.68, yaw * 0.55 + 0.09 * reading - 0.32 * check, -gesture * 0.044);
    holdBook(-0.21 - reading * 0.12 - Math.sin(time * 1.5) * 0.023, -0.05);
    if (fingertip) {
      ledger.position.x -= 0.131;
      ledger.position.y += 0.006;
      ledger.rotation.set(-0.095 - reading * 0.2, yaw * 0.15, 0.035);
    }
    holdKeys(-0.37 - check * 0.58 - gesture * 0.24, -0.24 + check * 0.2);
    keys.rotation.set(0.12 * Math.sin(time * 4.1), yaw * 0.25, (0.05 + check * 0.1 + gesture * 0.08) * Math.sin(time * 5.3));
  }
  update(1 / 60, 0, false);

  return {
    update,
    eyeHeight,
    dispose() {
      for (const prop of [chair, ledger, keys]) {
        prop.removeFromParent();
        disposeScene(prop);
      }
    },
  };
}
