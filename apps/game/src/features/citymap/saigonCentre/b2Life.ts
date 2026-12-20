import { restoreLegacyNpcIrises } from "../../testbus/openworld/simulation/legacyNpcIris";
import { guestPreview, previewSeed } from './guestPreview';
import { createGuestWalkPose, guestStroll } from './guestStroll';
import { canRoamMall, createMallRoaming } from './mallRoaming';
import { createCentreMotion } from './motion';
import { browseSeconds, pivotSeconds, shopperGait } from './shopperGait';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { fleetTextureLOD } from '../../testbus/openworld/simulation/streetFleetTexture';
import { attachHumanGroundShadow } from '../../testbus/openworld/simulation/humanGroundShadow';
import { disposeScene } from '../../testbus/openworld/simulation/scene-kit';
import { GALLERY_LAYER, locate, type Studio } from './atelier';
import { galleryPlaces, type Place } from './galleryPeople';
import { stoneRise } from './chairPlan';
import { humanRig, standingPose } from './guestPose';
import { createGogiMouth } from './gogiSpeech';
import { createHauStride } from './hauStride';
import { createHauNativePilot, type HauNativeDonor } from './hauNativeOral';
import { lowlandsUnit } from './lowlands';
import { facesVoid, floorPlan, furnishingAt } from './fit';
import { entryReturn } from './arcade';
import { includes, type Bay } from './geometry';
import type { Deck } from './plan';

export function diningPlaces(d: Deck): Place[] {
  if (d.label !== 'B2') return [];
  const places: Place[] = [
    {
      asset: 'npc-linmei',
      stroll: { x: -25.67, z: 5, pace: 0.91, delay: 2.3, dwell: 5.2 },
      role: 'browse',
      x: -25.67,
      z: 10.56,
      yaw: -1.5,
      height: 1.64,
    },
    {
      asset: 'npc-alan',
      stroll: { x: -21.1, z: 3, pace: 1.12, delay: 1, dwell: 3.7 },
      role: 'browse',
      x: -21.1,
      z: -1.48,
      yaw: 2.7,
      height: 1.76,
    },
    { asset: 'manvn', role: 'walk', x: -24.1, z: 9.8, yaw: Math.PI, height: 1.72 },
    { asset: 'banhmi-vendor', role: 'service', x: -19.22, z: -5.68, yaw: 0, height: 1.62 },
    {
      asset: 'juno3',
      stroll: { x: -15.8, z: -2.76, pace: 1.08, delay: 4.4, dwell: 5 },
      role: 'queue',
      x: -19.04,
      z: -2.76,
      yaw: Math.PI + 0.06,
      height: 1.65,
    },
    {
      asset: 'rowan',
      stroll: { x: -20.01, z: 0.85, pace: 1.01, delay: 3.1, dwell: 6.2 },
      role: 'queue',
      x: -20.01,
      z: -2.03,
      yaw: 2.62,
      height: 1.76,
    },
    {
      asset: 'visitor-loc',
      role: 'queue',
      shopping: true,
      x: -22.4,
      z: 6,
      yaw: 1.45,
      height: 1.81,
      stroll: { x: -22.4, z: 1.7, pace: 1.16, delay: 1.7, dwell: 3.5 },
    },
  ];
  const rooms = floorPlan(d).rooms;
  function seat(asset: string, id: number, side: number, column: number, height: number) {
    const tables = rooms.find((r) => r.s.id === (column === 0 ? lowlandsUnit : 'B2-29'))!.items;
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
// Pelvis-to-cushion and ankle-to-sole offsets as fractions of standing
// height, measured on the actual skinned models in these shoes.
const seatedFit: Record<string, [number, number]> = {
  'npc-alice': [0.049, 0.041],
  'npc-yoshida': [0.069, 0.049],
  'npc-arthur': [0.073, 0.038],
  'npc-minh': [0.066, 0.068],
  'npc-linh': [0.052, 0.088],
};
// A bar seat is higher and its curved back reaches farther forward.
// Record pelvis/ankle fractions and the seat-local pelvic advance in metres.
// Fixtures elsewhere retain their own measured offsets.
const counterFit: Record<string, [number, number, number]> = {
  'npc-arthur': [0.084, 0.038, 0.012],
  'npc-archetype': [0.077, 0.050, 0.028],
  'npc-freya': [0.081, 0.053, 0.017],
};
function seatedPose(model: T.Group, place: Place) {
  const { bone, pos, aim } = humanRig(model);
  const { x: phase, height, seatHeight = 0.487 } = place;
  const bar = place.barSeat !== undefined;
  const [hip, sole, forward = sole > 0.06 ? 0.028 : -0.043] =
    bar ? counterFit[place.asset] : seatedFit[place.asset];
  model.position.add(new T.Vector3(0, seatHeight + hip * height, forward).sub(pos('pelvis')));
  aim('spine_01', 'head', 0, 1, 0.118);
  for (const s of ['l', 'r']) {
    const side = s === 'l' ? 1 : -1;
    // Keep the shins nearly vertical. Solve the thigh inclination from
    // the measured lengths so shorter legs reach the same floor.
    const thigh = pos('thigh_' + s),
      knee = pos('calf_' + s),
      ankle = pos('foot_' + s);
    const kneeY = (bar ? stoneRise + 0.002 : 0.014) + height * sole + ankle.distanceTo(knee) / Math.hypot(1, 0.15);
    const dy = T.MathUtils.clamp((kneeY - thigh.y) / thigh.distanceTo(knee), -0.72, 0.13);
    const reach = Math.sqrt(1 - dy * dy) / Math.hypot(1, 0.09);
    aim('thigh_' + s, 'calf_' + s, side * 0.09 * reach, dy, reach);
    aim('calf_' + s, 'foot_' + s, 0, -1, -0.15);
    aim('foot_' + s, 'ball_' + s, 0, -0.39, 1);
    aim('upperarm_' + s, 'lowerarm_' + s, side * 0.19, -1, bar ? 0.276 : 0.35);
    aim('lowerarm_' + s, 'hand_' + s, -side * 0.24, bar ? 0.51 : 0.38, 1);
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
      const knuckle = model.getObjectByName(digit + '_01_' + side);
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
    const glance = bar && place.barSeat !== 4 ? (place.barSeat === 11 ? 1 : -1) * Math.max(0, Math.sin(0.59 * t)) : 0;
    for (const gesture of arms) gesture(t);
    head.quaternion
      .copy(turn.setFromAxisAngle(vertical, 0.12 * Math.sin(a * 0.87) + 0.47 * glance))
      .multiply(
        nod.setFromAxisAngle(
          horizontal,
          (bar ? 0.31 - 0.2 * Math.abs(glance) : 0.15) + 0.12 * Math.sin(a * 1.4) + 0.032 * Math.cos(a * 5),
        ),
      )
      .multiply(rest);
  };
}
function release(model: T.Group) {
  model.traverse((o) => {
    if (o instanceof T.SkinnedMesh) o.skeleton.dispose();
  });
  disposeScene(model);
}
type RoamSpace = {
  clear(x: number, z: number): boolean;
  occupied(root: T.Group, x: number, z: number, fromX: number, fromZ: number): boolean;
  random?: () => number;
};

export function bindGuest(place: Place, model: T.Group, clips: T.AnimationClip[], d: Deck, studio?: Studio, hauOralDonor?: HauNativeDonor, roamSpace?: RoamSpace) {
  const root = new T.Group(),
    mixer = new T.AnimationMixer(model);
  const { role, x, z, yaw, height } = place;
  root.name = d.label + ' ' + role + ' ' + place.asset;
  const bounds = new T.Box3().setFromObject(model, true),
    center = bounds.getCenter(new T.Vector3()),
    scale = height / (bounds.max.y - bounds.min.y);
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  const pose = role === 'seat' ? seatedPose(model, place) : null;
  const gesture = standingPose(model, place, studio);
  const nativeMouth = role === 'gogi-runner' && place.asset === 'npc-gogi-runner' && hauOralDonor
    ? createHauNativePilot(model, hauOralDonor) : undefined;
  if (hauOralDonor && !nativeMouth) release(hauOralDonor.scene);
  const runnerMouth = role === 'gogi-runner' ? nativeMouth ?? createGogiMouth(model) : undefined;
  const hau = d.label === 'L5' && role === 'gogi-runner' && place.asset === 'npc-gogi-runner'
    && place.staffCorner && place.staffStop
    ? createHauStride(root, model, place, clips.find(c => c.name === 'idle')!) : undefined;
  const shadow = attachHumanGroundShadow(root, { sheltered: true, height: 0.031, width: 0.836, length: 0.65 });
  const roamWalkClip = clips.some(c => c.name.toLowerCase() === 'walk');
  const proceduralJoints = model.getObjectByName('RootHip')
    ? ['lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot', 'lArm', 'rArm']
    : ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'upperarm_l', 'upperarm_r'];
  const roam = roamSpace && canRoamMall(place) && roamSpace.clear(x, z) &&
    (roamWalkClip || proceduralJoints.every(joint => model.getObjectByName(joint)))
    ? createMallRoaming([x, z], yaw, roamSpace.clear, roamSpace.random) : undefined;
  const roamBag = roam && place.asset === 'aunt-lan' ? shopperGait(model, scale, 0.88) : undefined;
  const roamPose = roam && !roamBag && !roamWalkClip ? createGuestWalkPose(model, place, 2) : undefined;
  let roamSerial = 0;
  const stroll = !roam && place.stroll && guestStroll(root, model, place, place.stroll);
  root.add(model);
  if (place.asset === 'cashier-vy') {
    // This small counter only appears with the isolated staff preview.
    const box = (size: [number, number, number], y: number, z: number, color: number) => {
      const part = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color }));
      part.position.set(y > 0.95 ? -0.18 : 0, y, z);
      root.add(part);
      return part;
    };
    box([1.06, 0.86, 0.42], 0.43, 0.55, 0x643b31);
    box([1.12, 0.06, 0.47], 0.89, 0.55, 0x262127);
    box([0.12, 0.14, 0.08], 0.99, 0.54, 0x302e32);
    box([0.39, 0.24, 0.04], 1.11, 0.53, 0x212027).rotation.x = 0.32;
    box([0.35, 0.20, 0.01], 1.12, 0.503, 0x6da59e).rotation.x = 0.32;
  }
  root.position.set(x, d.y, z);
  root.rotation.y = hau?.state.yaw ?? yaw;
  root.traverse((o) => {
    o.layers.enable(GALLERY_LAYER);
    if (o instanceof T.SkinnedMesh) {
      // Use a conservative full-body bound instead of recomputing a skinned box every frame.
      const p = root.localToWorld(new T.Vector3(0, height * 0.49, 0));
      o.boundingSphere = new T.Sphere(o.worldToLocal(p), 1.21 / o.getWorldScale(new T.Vector3()).x);
    }
  });
  const staff = role === 'gogi-host' || role === 'gogi-server' || role === 'gogi-runner';
  const shoes:T.SkinnedMesh[]=[];
  if (staff && !hau) model.traverse((o) => {
    // An's existing rig labels its skinned footwear differently from the GoGi rigs.
    if (o instanceof T.SkinnedMesh && [o.name, o.parent?.name ?? ''].some(
      (name) => /^Asset_shoes/.test(name) || (place.asset === 'server-an' && name === 'shoes'),
    )) shoes.push(o);
  });
  const shoeBounds=new T.Box3(),shoeVertex=new T.Vector3(),baseY=model.position.y;
  let current: T.AnimationAction | undefined,time=0,blendFloor=0;
  function play(name: string, speed = 1) {
    const clip = clips.find((c) => c.name.toLowerCase() === name);
    if (!clip) return;
    const action = mixer.clipAction(clip);
    if (current === action) { action.setEffectiveTimeScale(speed);return; }
    if (current) {current.fadeOut(0.25);if(staff)blendFloor=.26;}
    action.reset().setEffectiveTimeScale(speed);
    if (name === 'welcome' || name === 'pointtable') {
      action.setLoop(T.LoopOnce,1);
      action.clampWhenFinished=true;
    }
    action.fadeIn(current ? 0.25 : 0).play();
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
  const end = place.endZ ?? -4.5;
  const gait = place.asset === 'aunt-lan' ? shopperGait(model, scale, Math.abs(end - z)) : undefined;
  const pair = d.label === 'L1' && role === 'walk' && ['juno3', 'manvn'].includes(place.asset);
  const pace = gait ? 0.97 : pair ? 0.94 : 1.19;
  let speed = gait ? 0 : pace;
  let destination = end,
    wait = 0;
  let atEnd = false, staffWait = role === 'gogi-host' ? 2.75 : 1.2;
  let greeting = 0, welcomeAgain = 0, guestWasNear = false;

  const gazeTarget=new T.Vector3(), gazeLocal=new T.Vector3();
  const gazeHead=nativeMouth?.skin.skeleton.bones.find(b=>b.name==='head');
  const easeYaw = (target:number,dt:number) => {
    const delta=target-root.rotation.y;
    const shortest=Math.atan2(Math.sin(delta),Math.cos(delta));
    root.rotation.y+=T.MathUtils.clamp(shortest,-dt*5.1,dt*5.1);
  };
  function staffTick(dt:number,px:number,pz:number) {
    const vx=px-root.position.x,vz=pz-root.position.z;
    const look=Math.atan2(vx,vz), relative=look-yaw;
    const near=role==='gogi-host' && vx*vx+vz*vz<3.15**2 && Math.cos(relative)>.42;
    welcomeAgain=Math.max(0,welcomeAgain-dt);
    if (near&&!guestWasNear&&welcomeAgain===0) {
      greeting=1.28;welcomeAgain=7.4;
      // Finish the turn before taking the next staff-only crossing.
      staffWait=Math.max(staffWait,2.4);
    }
    guestWasNear=near;
    if (greeting>0) {
      greeting=Math.max(0,greeting-dt);
      easeYaw(yaw+T.MathUtils.clamp(Math.atan2(Math.sin(relative),Math.cos(relative)),-.46,.46),dt);
      play('welcome');return;
    }
    staffWait=Math.max(0,staffWait-dt);
    if (staffWait>0 || !place.staffStop) {
      easeYaw(yaw,dt);play('idle');return;
    }
    const target=atEnd ? [x,z] : place.staffStop;
    const dx=target[0]-root.position.x,dz=target[1]-root.position.z;
    const length=Math.hypot(dx,dz);
    if(length<.002){
      atEnd=!atEnd;staffWait=role==='gogi-host'?4.8:2.2;
      play('idle');return;
    }
    const angle=Math.atan2(dx,dz);
    easeYaw(angle,dt);
    if (Math.cos(angle-root.rotation.y)<.91) {play('idle');return;}
    const speed=role==='gogi-host'?.84:.98;
    const step=Math.min(length,dt*speed);
    const nextX=root.position.x+step*dx/length,nextZ=root.position.z+step*dz/length;
    if (Math.hypot(px-nextX,pz-nextZ)<.71 && vx*dx+vz*dz>0) {play('idle');return;}
    root.position.x=nextX;root.position.z=nextZ;
    play('walk',speed/(1.359*height/1.7));
  }
  function tick(dt: number, px: number, pz: number, walls: Bay[]) {
    const dist = Math.hypot(root.position.x - px, root.position.z - pz);
    root.visible = dist < 22 && (role === 'walk' || !screened(walls, px, pz, root.position.x, root.position.z));

    if (!root.visible && !stroll) {
      if (hau) hau.state.customer = false;
      runnerMouth?.tick(0,false,dt);
      nativeMouth?.gaze(0,0,dt);
      return;
    }
    time += dt;
    if (hau) {
      hau.restore();
      const step = hau.tick(dt, px, pz);
      root.position.set(step.x, d.y, step.z);
      root.rotation.y = step.yaw;
      if (step.clip === 'walk') {
        // Footfalls drive the whole stride instead of crossfading through
        // the in-place walk clip, whose feet travel at a fixed speed.
        if (current) {
          mixer.stopAllAction();
          current = undefined;
        }
      } else play(step.clip);
    } else if (staff) staffTick(dt,px,pz);
    else if (roam && roamSpace) {
      const step = roam.tick(dt, [px, pz], (nx, nz, a, b) => roamSpace.occupied(root, nx, nz, a, b));
      root.position.set(step.x, d.y, step.z);
      root.rotation.y = step.yaw;
      if (roamBag) roamBag(step.idle ? 0 : step.travel % 0.88, 0, true, time, step.speed > 0, dt);
      else if (roamPose) {
        if (step.distance !== undefined && (step.serial !== roamSerial)) {
          roamSerial = step.serial;
          roamPose.setDistance(step.distance);
        }
        roamPose.tick(step.idle ? 0 : step.travel, time);
      } else if (roamWalkClip) {
        const clipSpeed = place.asset === 'manvn' ? 0.53 : place.asset === 'juno3' ? 1.34 : 1.39;
        play(step.speed > 0 ? 'walk' : 'idle', step.speed > 0 ? step.speed / clipSpeed : 1);
      }
    } else if (stroll) {
      const speed = stroll.tick(dt, px, pz, time);
      if (stroll.clipSpeed) {
        play(speed ? 'walk' : 'idle');
        if (speed && current) current.timeScale = speed / stroll.clipSpeed;
      }
    } else if (role === 'walk') {
      const dz = destination - root.position.z;
      if (gait) speed = Math.min(pace, speed + dt * 3.2, Math.sqrt(6.4 * Math.abs(dz)));
      const step = Math.sign(dz) * Math.min(Math.abs(dz), dt * speed);
      const clear =
        Math.hypot(x - px, root.position.z + step - pz) > 0.86 ||
        (Math.abs(dz) > 0.001 && dz * (pz - root.position.z) < 0);
      if (Math.abs(dz) < 0.001) {
        if (gait) root.position.z = destination;
        destination = destination === end ? z : end;
        wait = gait ? browseSeconds : 1.45;
      }
      wait = Math.max(0, wait - dt);
      const moving = clear && wait === 0 && Math.abs(dz) > 0.001;
      if (moving) root.position.z += step;
      else if (gait && wait > 0) {
        // Turn to the display, browse, then face back down the aisle.
        const turn = T.MathUtils.smoothstep(browseSeconds - wait, 0, pivotSeconds) +
          (1 - T.MathUtils.smoothstep(wait, 0, pivotSeconds));
        root.rotation.y = (destination === end ? turn : 2 - turn) * Math.PI / 2;
      } else if (wait > 0)
        root.rotation.y =
          (destination === end ? 1 : 0) * Math.PI +
          (destination === end ? -1 : 1) * Math.PI * T.MathUtils.smoothstep(wait, 0, 1.35);
      if (gait) {
        if (!moving) speed = 0;
        const origin = destination === end ? z : end;
        gait(Math.abs(root.position.z - origin), wait, destination === end, time, moving, dt);
      } else {
        play(moving ? 'walk' : 'idle');
        // Grounded foot speeds measured on the two L1 rigs at their display heights.
        if (pair && moving && current) current.timeScale = pace / (place.asset === 'juno3' ? 1.34 : 0.53);
      }
    } else if (role === 'service') play(service[Math.floor(time / 3.4) % service.length]);
    else if (role === 'queue') {
      play('idle');
      if (place.asset !== 'cashier-vy') root.rotation.y = yaw + 0.15 * Math.sin(time * 1.1 + x);
    }
    const runnerService = hau?.state.service ?? 0;
    const runnerHasCustomer = hau?.state.customer ?? false;
    runnerMouth?.tick(runnerService,runnerHasCustomer,dt);
    pose?.(time);
    if (!roam) gesture?.tick(time, dt, px - x, pz - z);
    mixer.update(dt);
    hau?.apply(dt);
    if (nativeMouth && gazeHead) {
      if (runnerHasCustomer && runnerService>0) {
        const towardTable=runnerService<1.61 && place.staffTable;
        // Estimate customer eye level at the service position; the table
        // cue directs a short downward glance as the pointing clip starts.
        gazeTarget.set(towardTable?towardTable[0]:px,d.y+(towardTable?1.15:1.61),towardTable?towardTable[1]:pz);
        gazeLocal.copy(gazeTarget);
        root.worldToLocal(gazeLocal);
        const forward=Math.max(.45,gazeLocal.z);
        nativeMouth.gaze(gazeLocal.z>0 ? gazeLocal.x/forward*2.8 : 0,
          towardTable?-.65:T.MathUtils.clamp((gazeLocal.y-1.60)/forward*2,-.36,.36),dt);
      } else nativeMouth.gaze(0,0,dt);
    }
    if(staff && !hau){
      model.position.y=baseY;
      // Clip height is baked offline. Only a short crossfade can lift both
      // feet: ground the blended pose from the actual skinned shoe soles.
      if(blendFloor>0&&shoes.length){
        root.updateMatrixWorld(true);
        let low=Infinity;
        for(const shoe of shoes){
          shoeBounds.makeEmpty();
          const vertices=shoe.geometry.attributes.position.count;
          for(let j=0;j<vertices;j+=2){
            shoe.getVertexPosition(j,shoeVertex).applyMatrix4(shoe.matrixWorld);
            shoeBounds.expandByPoint(shoeVertex);
          }
          low=Math.min(low,shoeBounds.min.y);
        }
        model.position.y+=T.MathUtils.clamp(d.y-low,-.073,.073);
        blendFloor=Math.max(0,blendFloor-dt);
      }
    }
  }
  return {
    root,
    place,
    tick,
    dispose() {
      root.removeFromParent();
      shadow.dispose();
      hau?.dispose();
      gesture?.dispose();
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      release(model);
    },
  };
}
// Use the same footprint and fixture collision tests as Alex without
// advancing doors, lifts or escalators from the pedestrian simulation.
const mallWalkSurface = createCentreMotion(furnishingAt);
export function galleryLife(parent: T.Group, d: Deck, studio?: Studio) {
  const walls = diningWalls(d);
  const places = d.label === 'B2' ? diningPlaces(d) : galleryPlaces(d);
  const preview = guestPreview(d.label, places,
    typeof location === 'undefined' ? undefined : previewSeed(new URLSearchParams(location.search)));
  const retiring = new Set<Place>();
  const pending = preview?.pending ?? places,
    people: ReturnType<typeof bindGuest>[] = [];
  const roamSpace: RoamSpace = {
    clear: (x, z) => includes(d.outline, x, z) && mallWalkSurface.canStand(d, x, z, d.y, 0.265, true),
    occupied(root, x, z, fromX, fromZ) {
      return people.some(({ root: other }) => {
        if (other === root || !other.visible) return false;
        const dx = x - other.position.x, dz = z - other.position.z;
        const gap = dx * dx + dz * dz;
        return gap < 0.69 ** 2 && gap < (fromX - other.position.x) ** 2 + (fromZ - other.position.z) ** 2;
      });
    },
  };
  const group = new T.Group();
  group.name = 'Visitors ' + d.label;
  group.visible = false;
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
    let scene: T.Group | undefined, hauDonor: HauNativeDonor | undefined;
    try {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      // That shared 512 px budget makes the photographed face and name tag
      // unreadable at conversation distance. Preserve this one 2K atlas.
      if (compact && p.role !== 'gogi-runner') loader.register(fleetTextureLOD);
      const gltf = await loader.loadAsync('/assets/testbus/ow/models/' + p.asset + '.optimized.glb');
      scene = gltf.scene;
      if (dead) return;
      if (p.role === 'gogi-runner') scene.traverse((o) => {
        if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial && o.material.map)
          o.material.map.anisotropy = 4;
      });
      restoreLegacyNpcIrises(scene);
      // Hậu is the only gallery actor using the fitted oral rig.
      // If its separate asset fails to load, retain the existing mouth path.
      if (p.role === 'gogi-runner' && p.asset === 'npc-gogi-runner') {
        hauDonor = await loader.loadAsync('/assets/testbus/ow/models/npc-gogi-hau-oral.glb').catch(() => undefined);
        if (dead) {
          if (hauDonor) release(hauDonor.scene);
          return;
        }
      }
      // The opt-in arrival/retirement lab intentionally retains its authored
      // entry paths; live guests independently choose where to go next.
      const actor = bindGuest(p, scene, gltf.animations, d, studio, hauDonor, preview ? undefined : roamSpace);
      actor.root.visible = false;
      group.add(actor.root);
      people.push(actor);
      scene = undefined;
    } catch (error) {
      console.warn('Saigon Centre', d.label, p.asset, error);
    } finally {
      if (scene) release(scene);
      loading--;
    }
  }
  return {
    previewFrame(camera: T.PerspectiveCamera) {
      if (!preview || !group.visible) return;
      preview.frame(camera);
      for (const { place, root } of people) {
        if (preview.slots.has(place)) preview.gate(place, root, retiring.has(place));
      }
    },
    update(dt: number, x: number, z: number, active: boolean, compact: boolean, hour = 13) {
      group.visible = active;
      if (!active) return;
      const shoppingHours = hour >= 9 && hour < 22;
      // Give first load to the closest visible guests. The outer ring keeps
      // actors warm across a camera turn but releases distant cafe tables.
      for (let j = people.length - 1; j >= 0; j--) {
        const { place, root } = people[j];
        if ((place.shopping && !shoppingHours) || Math.hypot(x - root.position.x, z - root.position.z) > 33) {
          const slot = preview?.slots.get(place);
          if (slot?.active) {
            retiring.add(place);
            continue;
          }
          retiring.delete(place);
          if (slot) slot.remaining = slot.delay;
          pending.push(place);
          people.splice(j, 1)[0].dispose();
        } else {
          retiring.delete(place);
        }
      }
      if (loading < 2 && typeof WebGL2RenderingContext !== 'undefined') {
        let best = -1,
          distance = 21;
        for (let j = 0; j < pending.length; j++) {
          const p = pending[j],
            gap = Math.hypot(p.x - x, p.z - z);
          if ((p.shopping && !shoppingHours) || gap >= distance || screened(walls, x, z, p.x, p.z)) continue;
          best = j;
          distance = gap;
        }
        if (best >= 0) void load(pending.splice(best, 1)[0], compact);
      }
      for (const actor of people) {
        const slot = preview?.slots.get(actor.place);
        if (slot) {
          slot.remaining -= dt;
          if (!slot.active) {
            if (Math.hypot(actor.place.x - x, actor.place.z - z) < 2) slot.remaining = slot.delay;
            continue;
          }
        }
        if (!actor.root.visible && Math.hypot(actor.root.position.x - x, actor.root.position.z - z) < 0.68)
          continue;
        actor.tick(Math.min(dt, 0.1), x, z, walls);
        if (slot) actor.root.visible = true;
      }
    },
    count() {
      return people.length;
    },
    visible() {
      let n = 0;
      if (group.visible) for (const actor of people) if (actor.root.visible) n++;
      return n;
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
