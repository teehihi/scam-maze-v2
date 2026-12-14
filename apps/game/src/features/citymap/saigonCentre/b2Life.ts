import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { fleetTextureLOD } from '../../testbus/openworld/simulation/streetFleetTexture';
import { attachHumanGroundShadow } from '../../testbus/openworld/simulation/humanGroundShadow';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import { GALLERY_LAYER, locate } from './atelier';
import { facesVoid, floorPlan } from './fit';
import { entryReturn } from './arcade';
import type { Bay } from './geometry';
import type { Deck } from './plan';

type Place = {
  asset: string;
  x: number;
  z: number;
  yaw: number;
  height: number;
  role: 'service' | 'seat' | 'queue' | 'walk';
};
export function diningPlaces(d: Deck): Place[] {
  if (d.label !== 'B2') return [];
  const places: Place[] = [
    { asset: 'manvn', role: 'walk', x: -24.1, z: 9.8, yaw: Math.PI, height: 1.72 },
    { asset: 'banhmi-vendor', role: 'service', x: -19.22, z: -5.68, yaw: 0, height: 1.62 },
    { asset: 'juno3', role: 'queue', x: -19.04, z: -2.76, yaw: Math.PI + 0.06, height: 1.65 },
    { asset: 'rowan', role: 'queue', x: -20.01, z: -2.03, yaw: 2.62, height: 1.76 },
  ];
  const rooms = floorPlan(d).rooms;
  function seat(asset: string, id: number, side: number, column: number, height: number) {
    const tables = rooms.find((r) => r.s.name === (column === 0 ? 'ĐÁ' : 'LA MIE'))!.items;
    const t = tables.find((i) => i.kind === 'table' && i.number === id)!;
    const [x, , z] = locate(t.b, column * 0.3495, 0, side * Math.min(0.765, t.depth / 2 - 0.242));
    places.push({ asset, role: 'seat', x, z, yaw: Math.atan2(t.b.dz * side, -t.b.dx * side), height });
  }
  seat('npc-alice', 5, 1, -1, 1.61);
  seat('npc-yoshida', 5, -1, -1, 1.74);
  seat('npc-minh', 3, 1, 1, 1.68);
  seat('npc-arthur', 5, 1, 0, 1.74);
  seat('npc-linh', 5, -1, 0, 1.62);
  return places;
}
/** Only the full-height, opaque returns. A glass frontage must never hide a guest. */
export function diningWalls(d: Deck) {
  return floorPlan(d).rooms.flatMap(({ s, walls }) =>
    walls
      .filter(({ kind, b }) => (kind === 'side' || kind === 'back') && !entryReturn(s, b) && !facesVoid(b))
      .map(({ b }) => b),
  );
}
// In wall coordinates, test both edge rays against a disc enclosing the actor.
// A centre ray alone would make shoulders pop at corners.
export function screened(walls: Bay[], px: number, pz: number, x: number, z: number, r = 0.52) {
  for (const b of walls) {
    const eye = (px - b.x) * b.dz - (pz - b.z) * b.dx;
    const guest = (x - b.x) * b.dz - (z - b.z) * b.dx;
    if (eye * guest >= 0 || Math.abs(guest) < r) continue;
    const along = (px - b.x) * b.dx + (pz - b.z) * b.dz;
    const offset = (x - px) * b.dx + (z - pz) * b.dz;
    const depth = Math.abs(eye - guest);
    const left = along + b.width * 0.5,
      right = b.width * 0.5 - along;
    const span = offset * Math.abs(eye);
    if (left * depth + span > r * Math.hypot(left, eye) && right * depth - span > r * Math.hypot(right, eye))
      return true;
  }
  return false;
}
const up = new T.Vector3(0, 1, 0);
function sit(model: T.Group, phase: number) {
  const bone = (name: string) => model.getObjectByName(name)!;
  const pos = (name: string) => bone(name).getWorldPosition(new T.Vector3());
  // Solve limb directions in metres before the dining chair's yaw is applied.
  function aim(from: string, to: string, x: number, y: number, z: number) {
    const joint = bone(from),
      axis = pos(to).sub(pos(from)).normalize();
    const world = joint.getWorldQuaternion(new T.Quaternion());
    const change = new T.Quaternion().setFromUnitVectors(axis, new T.Vector3(x, y, z).normalize());
    joint.quaternion.multiply(world.clone().invert().multiply(change).multiply(world));
  }
  model.position.add(new T.Vector3(0, 0.583, -0.04).sub(pos('pelvis')));
  aim('spine_01', 'spine_02', 0, 1, 0.13);
  for (const s of ['l', 'r']) {
    const side = s === 'l' ? 1 : -1;
    aim('thigh_' + s, 'calf_' + s, side * 0.09, -0.12, 1);
    aim('calf_' + s, 'foot_' + s, 0, -1, -0.15);
    aim('foot_' + s, 'ball_' + s, 0, -0.39, 1);
    aim('upperarm_' + s, 'lowerarm_' + s, side * 0.19, -1, 0.35);
    aim('lowerarm_' + s, 'hand_' + s, -side * 0.24, 0.38, 1);
  }
  // A listener keeps one hand near the saucer while the speaker raises the other.
  const arms = ['l', 'r'].map((side, i) => {
    const forearm = bone('lowerarm_' + side);
    const axis = new T.Vector3(1, 0, 0).applyQuaternion(
      forearm.parent!.getWorldQuaternion(new T.Quaternion()).invert(),
    );
    const rest = forearm.quaternion.clone(),
      bend = new T.Quaternion();
    for (const digit of ['index', 'middle', 'ring', 'pinky']) {
      const knuckle = bone(digit + '_01_' + side);
      if (knuckle) {
        const curl = new T.Vector3(1, 0, 0).applyQuaternion(
          knuckle.parent!.getWorldQuaternion(new T.Quaternion()).invert(),
        );
        knuckle.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(curl, 0.36));
      }
    }
    return (t: number) => {
      const wave = 0.5 + 0.5 * Math.sin(1.8 * t + phase + i * 0.54);
      const emphasis = Math.max(0, Math.sin(t * 0.87 + phase * 2 + i * 2.1));
      forearm.quaternion
        .copy(bend.setFromAxisAngle(axis, 0.15 - 0.09 * wave - 0.36 * emphasis * wave))
        .multiply(rest);
    };
  });
  const head = bone('head'),
    rest = head.quaternion.clone();
  const nod = new T.Quaternion(),
    turn = new T.Quaternion();
  const parent = head.parent!.getWorldQuaternion(new T.Quaternion());
  const vertical = up.clone().applyQuaternion(parent.invert()),
    horizontal = new T.Vector3(1, 0, 0).applyQuaternion(parent);
  return (t: number) => {
    const a = t + phase;
    for (const gesture of arms) gesture(t);
    head.quaternion
      .copy(turn.setFromAxisAngle(vertical, 0.12 * Math.sin(a * 0.87)))
      .multiply(nod.setFromAxisAngle(horizontal, 0.15 + 0.12 * Math.sin(a * 1.4) + 0.032 * Math.cos(a * 5)))
      .multiply(rest);
  };
}
function release(model: T.Group) {
  model.traverse((o) => {
    if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
  });
  disposeScene(model);
}
function diner(place: Place, model: T.Group, clips: T.AnimationClip[], y: number) {
  const root = new T.Group(),
    mixer = new T.AnimationMixer(model);
  const { role, x, z, yaw, height } = place;
  root.name = 'B2 ' + role + ' ' + place.asset;
  const bounds = new T.Box3().setFromObject(model, true),
    center = bounds.getCenter(new T.Vector3()),
    scale = height / (bounds.max.y - bounds.min.y);
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  const pose = role === 'seat' ? sit(model, x) : null;
  const shadow = attachHumanGroundShadow(root, { sheltered: true });
  root.add(model);
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  root.traverse((o) => {
    o.layers.enable(GALLERY_LAYER);
    if (o instanceof T.SkinnedMesh) {
      // Use a conservative full-body bound instead of recomputing a skinned box every frame.
      const p = root.localToWorld(new T.Vector3(0, height * 0.49, 0));
      o.boundingSphere = new T.Sphere(o.worldToLocal(p), 1.21 / o.getWorldScale(new T.Vector3()).x);
    }
  });
  let current: T.AnimationAction | undefined,
    time = 0;
  function play(name: string) {
    const clip = clips.find((c) => c.name.toLowerCase() === name);
    if (!clip) return;
    const action = mixer.clipAction(clip);
    if (current === action) return;
    if (current) current.fadeOut(0.25);
    action
      .reset()
      .fadeIn(current ? 0.25 : 0)
      .play();
    current = action;
  }
  const service = [
    'preparebread',
    'vendoridle',
    'lookforcustomer',
    'servebread',
    'receivepayment',
    'thankcustomer',
  ];
  let destination = -4.5,
    wait = 0;
  function tick(dt: number, px: number, pz: number, walls: Bay[]) {
    const dist = Math.hypot(root.position.x - px, root.position.z - pz);
    root.visible = dist < 22 && (role === 'walk' || !screened(walls, px, pz, root.position.x, root.position.z));

    if (!root.visible) return;
    time += dt;
    if (role === 'walk') {
      const dz = destination - root.position.z,
        step = Math.sign(dz) * Math.min(Math.abs(dz), dt * 1.19);
      const clear =
        Math.hypot(x - px, root.position.z + step - pz) > 0.86 ||
        (Math.abs(dz) > 0.001 && dz * (pz - root.position.z) < 0);
      if (Math.abs(dz) < 0.001) {
        destination = destination < 0 ? z : -4.5;
        wait = 1.45;
      }
      wait = Math.max(0, wait - dt);
      const moving = clear && wait === 0 && Math.abs(dz) > 0.001;
      if (moving) root.position.z += step;
      else if (wait > 0)
        root.rotation.y =
          (destination < 0 ? 1 : 0) * Math.PI +
          (destination < 0 ? -1 : 1) * Math.PI * T.MathUtils.smoothstep(wait, 0, 1.35);
      play(moving ? 'walk' : 'idle');
    } else if (role === 'service') play(service[Math.floor(time / 3.4) % service.length]);
    else if (role === 'queue') {
      play('idle');
      root.rotation.y = yaw + 0.15 * Math.sin(time * 1.1 + x);
    }
    pose?.(time);
    mixer.update(dt);
  }
  return {
    root,
    tick,
    dispose() {
      root.removeFromParent();
      shadow.dispose();
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      release(model);
    },
  };
}
export function diningLife(parent: T.Group, d: Deck) {
  const walls = diningWalls(d);
  const pending = diningPlaces(d),
    people: ReturnType<typeof diner>[] = [];
  const group = new T.Group();
  const ambient = new T.HemisphereLight(0xffedd7, 0xd4bea9, 1.75),
    key = new T.DirectionalLight(0xfff4dd, 1.48);
  key.position.set(-3, 6, 4);
  ambient.layers.set(GALLERY_LAYER);
  key.layers.set(GALLERY_LAYER);
  group.add(ambient, key, key.target);
  parent.add(group);
  let loading = 0,
    dead = false;
  async function load(p: Place, compact: boolean) {
    loading++;
    let scene: T.Group | undefined;
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      if (compact) loader.register(fleetTextureLOD);
      const gltf = await loader.loadAsync('/assets/testbus/ow/models/' + p.asset + '.optimized.glb');
      scene = gltf.scene;
      if (dead) return;
      const actor = diner(p, scene, gltf.animations, d.y);
      actor.root.visible = false;
      group.add(actor.root);
      people.push(actor);
      scene = undefined;
    } catch (error) {
      console.warn('B2 dining', p.asset, error);
    } finally {
      if (scene) release(scene);
      loading--;
    }
  }
  return {
    update(dt: number, x: number, z: number, active: boolean, compact: boolean) {
      group.visible = active;
      if (!active) return;
      if (loading < 2 && typeof WebGL2RenderingContext !== 'undefined') {
        const i = pending.findIndex((p) => Math.hypot(p.x - x, p.z - z) < 21);
        if (i >= 0) void load(pending.splice(i, 1)[0], compact);
      }
      for (const actor of people) {
        if (!actor.root.visible && Math.hypot(actor.root.position.x - x, actor.root.position.z - z) < 0.68)
          continue;
        actor.tick(Math.min(dt, 0.1), x, z, walls);
      }
    },
    count() {
      return people.length;
    },
    blocked(x: number, z: number, r: number) {
      return (
        group.visible &&
        people.some(({ root }) => root.visible && Math.hypot(x - root.position.x, z - root.position.z) < r + 0.235)
      );
    },
    dispose() {
      dead = true;
      group.removeFromParent();
      for (const p of people) p.dispose();
      people.length = 0;
    },
  };
}
