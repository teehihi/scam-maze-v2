import { Euler, MathUtils, Quaternion, SkinnedMesh, Vector3, type Object3D } from "three";

// Absolute seconds on alex_thesis_start_vi. Angles are relative to the listener,
// in degrees right and down. Short changes of fixation surround the breath.
const looks = [
  [0, 0, 0], [.11, 0, 0], [.186, -1.35, -.48], [.72, -1.35, -.48],
  [.84, 1.8, .85], [1.279, 1.8, .85], [1.369, .2, -.32],
  [2.035, .2, -.32], [2.109, -1.23, .19], [2.561, -1.23, .19],
  [2.678, 9.2, 5.15], [2.994, 9.2, 5.15], [3.075, 8.45, 4.72],
  [3.201, 8.45, 4.72], [3.322, -.91, -.46], [4.138, -.91, -.46],
  [4.213, .91, -.1], [4.546, .91, -.1], [4.73, 0, 0],
] as const;

function blink(time: number, start: number, shut: number, lift: number, end: number) {
  return MathUtils.smoothstep(time, start, shut) * (1 - MathUtils.smoothstep(time, lift, end));
}

/** Alex has a paired eye mesh attached to the head, without ocular joints.
 * Rotate each globe about its own fitted centre in bind space. Resample the
 * unmodified mesh on every change so reverse seeks never accumulate rotation. */
export function createAlexSpeechGaze(actor: Object3D) {
  const eyes = actor.getObjectByName("Eyes");
  if (!(eyes instanceof SkinnedMesh)) return;
  const lids: { weights: number[]; index: number; rest: number }[] = [];
  for (const name of ["Body", "Lashes"]) {
    const mesh = actor.getObjectByName(name);
    if (!(mesh instanceof SkinnedMesh)) continue;
    const index = mesh.morphTargetDictionary?.EyesClosed;
    const weights = mesh.morphTargetInfluences;
    if (weights && index !== undefined) lids.push({ weights, index, rest: weights[index] });
  }

  const original = eyes.geometry;
  const turned = original.clone();
  const { position, normal } = original.attributes;
  const rotation = new Quaternion(), angles = new Euler(0, 0, 0, "YXZ");
  const v = new Vector3(), centre = new Vector3(0, 1.6203, .1279);
  let active = false, lastYaw = 0, lastPitch = 0;

  const aim = (yaw: number, pitch: number) => {
    if (lastYaw === yaw && lastPitch === pitch) return;
    lastYaw = yaw;
    lastPitch = pitch;
    if (!yaw && !pitch) {
      eyes.geometry = original;
      return;
    }
    rotation.setFromEuler(angles.set(MathUtils.degToRad(pitch), MathUtils.degToRad(yaw), 0));
    const { position: p, normal: n } = turned.attributes;
    for (let i = 0; i < position.count; ++i) {
      centre.x = position.getX(i) < 0 ? -.02952 : .02952;
      v.fromBufferAttribute(position, i).sub(centre).applyQuaternion(rotation).add(centre);
      p.setXYZ(i, v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyQuaternion(rotation);
      n.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = n.needsUpdate = true;
    eyes.geometry = turned;
  };

  function reset() {
    if (!active) return;
    active = false;
    aim(0, 0);
    for (const lid of lids) lid.weights[lid.index] = lid.rest;
  }
  return {
    sample(t: number) {
      if (!active) for (const lid of lids) lid.rest = lid.weights[lid.index];
      active = true;
      let i = 1;
      while (i < looks.length - 1 && t > looks[i][0]) ++i;
      const from = looks[i - 1], to = looks[i];
      const weight = MathUtils.smoothstep(t, from[0], to[0]);
      const down = MathUtils.lerp(from[2], to[2], weight);
      aim(MathUtils.lerp(from[1], to[1], weight), down);
      // Faster close than release. The lids also follow a downward glance.
      const closure = Math.max(blink(t, .727, .791, .821, .945),
        blink(t, 3.173, 3.246, 3.288, 3.435), .11 * MathUtils.smoothstep(down, .9, 5.15));
      for (const lid of lids) lid.weights[lid.index] = closure;
    },
    reset,
    dispose() {
      reset();
      turned.dispose();
    },
  };
}
