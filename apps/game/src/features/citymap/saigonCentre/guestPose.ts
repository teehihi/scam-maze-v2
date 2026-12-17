import * as T from 'three';
import { Atelier, axis, brass, discardBatch, Finish, paint, type Studio, type V3 } from './atelier';
import type { Place } from './galleryPeople';

const X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0);
export function humanRig(model: T.Group) {
  const bone = (name: string) => {
    const joint = model.getObjectByName(name);
    if (!joint) throw Error('Missing joint ' + name);
    return joint;
  };
  const pos = (name: string) => bone(name).getWorldPosition(new T.Vector3());
  // Work in metres, with the model facing +Z before it joins its floor.
  function aim(from: string, to: string, x: number, y: number, z: number) {
    const joint = bone(from),
      axis = pos(to).sub(pos(from)).normalize();
    const world = joint.getWorldQuaternion(new T.Quaternion());
    const change = new T.Quaternion().setFromUnitVectors(axis, new T.Vector3(x, y, z).normalize());
    joint.quaternion.multiply(world.clone().invert().multiply(change).multiply(world));
  }
  function pivot(name: string) {
    const joint = bone(name),
      rest = joint.quaternion.clone(),
      inverse = joint.parent!.getWorldQuaternion(new T.Quaternion()).invert();
    const vertical = Y.clone().applyQuaternion(inverse),
      horizontal = X.clone().applyQuaternion(inverse);
    const nod = new T.Quaternion(),
      turn = new T.Quaternion();
    return (pitch: number, yaw = 0) => {
      joint.quaternion
        .copy(turn.setFromAxisAngle(vertical, yaw))
        .multiply(nod.setFromAxisAngle(horizontal, pitch))
        .multiply(rest);
    };
  }
  return { bone, pos, aim, pivot };
}

const cream = 0xe9d5ae;
function carryBag(a: Atelier, dye: number) {
  // Raised rope handles meet the fingers. The paper gussets fold inward.
  const sides = axis(0, 0, Math.PI * 0.5);
  for (const s of [-1, 1]) {
    a.block(sides, 0, -0.348, s * 0.066, 0.309, 0.29, 0.006, dye);
    a.block(sides, 0, -0.216, s * 0.066, 0.31, 0.027, 0.009, cream);
    a.block(sides, 0, -0.411, s * 0.07, 0.063, 0.031, 0.003, brass);
    a.block(sides, 0, -0.442, s * 0.07, 0.101, 0.005, 0.003, cream);
    for (const end of [-1, 1]) {
      const z = end * 0.148;
      a.quad([0, -0.492, z], [s * 0.066, -0.492, z], [s * 0.066, -0.204, z], [0, -0.204, z - end * 0.032], dye);
      const endPoint: V3 = [s * 0.066, -0.215, end * 0.075];
      a.tube(endPoint, [s * 0.017, -0.083, end * 0.044], 0.005, cream, 6);
      a.tube([s * 0.017, -0.083, end * 0.044], [s * 0.014, -0.077, 0], 0.005, cream, 6);
    }
  }
  a.box(0, -0.491, 0, 0.132, 0.007, 0.3, dye);
}

function book(a: Atelier) {
  for (const side of [-1, 1]) {
    const b = axis(0, 0);
    a.block(b, side * 0.078, -0.002, 0, 0.157, 0.008, 0.224, 0x255046);
    a.block(b, side * 0.076, 0.009, 0, 0.147, 0.018, 0.216, 0xf3e3c8);
    a.block(b, side * 0.079, 0.019, 0.052, 0.102, 0.003, 0.044, side === 1 ? 0x649887 : 0xd39862);
    for (let i = 0; i < 6; i++) a.block(b, side * 0.078, 0.019, 0.012 - i * 0.013, 0.096, 0.002, 0.003, 0x866343);
  }
  a.tube([0, 0, -0.113], [0, 0, 0.113], 0.009, 0xb68d5a, 7);
}

function apron(a: Atelier, h: number, top: T.Vector3, waist: T.Vector3, chef: boolean) {
  // The apron wraps the hips and rolls toward the sides at the lower hem.
  const cloth = paint(chef ? 0x173848 : 0x275042, Finish.textile, 0.86);
  const rings = [
    [-0.315, 0.192, 0.152],
    [-0.123, 0.195, 0.154],
    [0.09, 0.185, 0.151],
    [0.243, 0.137, 0.168],
    [0.35, 0.13, 0.158],
  ];
  const at = (j: number, k: number): V3 => {
    const [dy, width, depth] = rings[j],
      t = k / 5;
    return [t * width * h, waist.y + dy * h, waist.z + (depth - 0.106 * t * t + Math.cos(t * 11) * 0.004) * h];
  };
  for (let j = 0; j < rings.length - 1; j++)
    for (let k = -5; k < 5; k++) {
      a.quad(at(j, k), at(j, k + 1), at(j + 1, k + 1), at(j + 1, k), cloth);
    }
  for (const k of [-1, 1]) {
    a.beam(at(4, k * 4), [k * 0.083 * h, top.y + 0.044, top.z], 0.023, 0.016, cloth);
    a.beam(
      [k * 0.187 * h, waist.y + 0.079, waist.z + 0.028],
      [k * 0.17 * h, waist.y + 0.09, waist.z - 0.09],
      0.027,
      0.016,
      cloth,
    );
    a.oval(...at(4, k * 4), 0.008, 0.008, 0.008, brass);
  }
  a.box(0, waist.y + 0.289 * h, waist.z + 0.174 * h, 0.072, 0.024, 0.006, cream);
}

// The accessories use the floor's material and live in joint space.
// Retire their private geometry before disposing of the GLB textures.
export function standingPose(model: T.Group, p: Place, studio?: Studio) {
  const role = p.role;
  if (role === 'walk' || role === 'service' || role === 'queue' || role === 'seat' ||
      role === 'gogi-host' || role === 'gogi-server' || role === 'gogi-runner') return;
  const rig = humanRig(model);
  const read = role === 'reader',
    counter = role === 'attend' || role === 'bar' || role === 'cook';
  const talk = role === 'talk' || role === 'chat',
    browse = role === 'browse',
    cook = role === 'cook';
  const h = p.height / 1.71;
  // The rest spines have different curves. Use the entire vector to the
  // head for a small forward lean without straightening the lower back.
  rig.aim('spine_01', 'head', 0, 1, read ? 0.192 : browse ? 0.128 : counter ? 0.096 : 0.042);
  const hips = rig.pos('pelvis');
  model.position.x -= hips.x;
  model.position.z -= hips.z;
  // One character was exported mid-stride. Plant both boots, then
  // align the standing figure with the floor by its actual sole.
  if (Math.abs(rig.pos('foot_l').z - rig.pos('foot_r').z) > 0.29) {
    for (const s of ['l', 'r']) {
      const k = s === 'l' ? 1 : -1;
      rig.aim('thigh_' + s, 'calf_' + s, k * 0.078, -1, 0.091 + k * 0.094);
      rig.aim('calf_' + s, 'foot_' + s, k * 0.072, -1, -0.099 + k * 0.017);
      rig.aim('foot_' + s, 'ball_' + s, k * 0.139, -0.38, 1);
    }
    model.updateMatrixWorld(true);
    model.position.y -= new T.Box3().setFromObject(model, true).min.y;
  }
  for (const s of ['l', 'r']) {
    const side = s === 'l' ? 1 : -1;
    const hold = browse && s === 'l';
    const relaxed = (talk && s === 'l') || hold;
    rig.aim(
      'upperarm_' + s,
      'lowerarm_' + s,
      side * (hold ? 0.224 : 0.136),
      -1,
      read ? 0.327 : counter ? 0.28 : relaxed ? 0.03 : 0.103,
    );
    const reach = relaxed
      ? [side * 0.045, -1, 0.172]
      : read
        ? [-side * 0.402, 0.42, 1]
        : counter
          ? [-side * 0.399, 0.189, 1]
          : [-side * 0.483, -0.056, 1];
    rig.aim('lowerarm_' + s, 'hand_' + s, reach[0], reach[1], reach[2]);
    if (model.getObjectByName('middle_01_' + s)) {
      rig.aim('hand_' + s, 'middle_01_' + s, -side * 0.083, relaxed ? -1 : -0.227, relaxed ? 0.112 : 1);
      for (const finger of ['index', 'middle', 'ring', 'pinky']) {
        const name = finger + '_01_' + s;
        if (model.getObjectByName(name)) rig.pivot(name)(hold ? 0.74 : 0.24);
      }
    }
  }
  const pieces: T.Group[] = [];
  function attach(joint: string, origin: T.Vector3, draw: (a: Atelier) => void, pitch = 0) {
    if (!studio) return;
    const a = new Atelier(),
      slot = new T.Group();
    draw(a);
    const g = a.emit(slot, studio, role + ' accessory');
    g.position.copy(origin);
    g.rotation.x = pitch;
    rig.bone(joint).attach(g);
    pieces.push(g);
  }
  if (browse) {
    const hand = rig.pos('hand_l');
    const tint = [0x973927, 0x23473c, 0xc49c72, 0x3b4e78][Math.floor(Math.abs(p.x) * 3) % 4];
    attach('hand_l', hand, (a) => carryBag(a, tint));
  } else if (read) {
    const centre = rig.pos('hand_r').lerp(rig.pos('hand_l'), 0.5);
    centre.z += 0.061;
    attach('hand_l', centre, book, -0.509);
  } else if (cook || role === 'bar') {
    const shoulder = rig.pos('upperarm_l'),
      waist = rig.pos('pelvis');
    attach('spine_01', new T.Vector3(), (a) => apron(a, h, shoulder, waist, cook));
    if (cook) {
      const top = rig.pos('head');
      top.y = p.height - 0.039 * h;
      attach('head', top, (a) => {
        a.round(0, 0, -0.023, 0.108 * h, 0.08 * h, 0xf5f2e8, 16, 0.119 * h);
        a.round(0, -0.024 * h, -0.023, 0.114 * h, 0.013 * h, 0x23455c, 16);
        a.oval(0, 0.035 * h, -0.023, 0.12 * h, 0.041 * h, 0.119 * h, 0xfffbf2, 14, 5);
      });
    }
  }
  const head = rig.pivot('head'),
    spine = rig.pivot('spine_03');
  const left = rig.pivot('lowerarm_l'),
    right = rig.pivot('lowerarm_r');
  const phase = p.x * 0.74 + p.z * 0.67;
  let eye = 0;
  return {
    tick(t: number, dt: number, dx: number, dz: number) {
      const time = t + phase;
      const facing = Math.atan2(dx, dz) - p.yaw,
        bearing = Math.atan2(Math.sin(facing), Math.cos(facing));
      const near = counter && !cook && Math.abs(bearing) < 1.28 && dx * dx + dz * dz < 14;
      eye += ((near ? bearing * 0.51 : 0) - eye) * (1 - Math.exp(-dt * 4.1));
      const sentence = Math.max(0, Math.sin(t * 1.178 + (role === 'chat' ? Math.PI : 0)));
      const beat = Math.sin(time * 3.24),
        breath = Math.sin(time * 1.78);
      const pitch = read ? 0.47 : cook ? 0.31 : browse ? 0.218 : near ? 0.021 : counter ? 0.163 : 0.049;
      head(
        pitch + 0.029 * breath + 0.067 * (talk ? sentence : 1) * Math.sin(time * 2.81),
        eye + (near ? 0.052 : 0.162) * Math.sin(time * 0.783),
      );
      spine(0.012 * breath + (cook ? 0.034 * beat : 0), 0.061 * Math.sin(time * 0.98) + eye * 0.27);
      if (read) return;
      if (counter) {
        const reach = cook ? 0.206 : 0.115;
        left(-reach * (0.5 + 0.5 * beat) + 0.067, 0.076 * breath);
        right(
          -0.101 + reach * Math.sin(time * (cook ? 3.72 : 1.34)) - (near ? 0.145 : 0),
          -0.116 * Math.cos(time * 1.44),
        );
      } else if (talk) {
        right(-0.091 - sentence * (0.53 + 0.28 * beat), sentence * 0.18 * breath);
        left(0.043 * breath);
      } else right(-0.268 - 0.236 * Math.sin(time * 1.128), -0.146 * breath);
    },
    dispose() {
      for (const g of pieces) discardBatch(g);
    },
  };
}
