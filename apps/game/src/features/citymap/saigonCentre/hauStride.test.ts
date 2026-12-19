// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { bindGuest } from './b2Life';
import { furnishingAt } from './fit';
import { galleryPlaces } from './galleryPeople';
import { createHauSteps } from './hauSteps';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';

const deck = LEVELS.find(d => d.label === 'L5')!;
const place = galleryPlaces(deck).find(p => p.role === 'gogi-runner')!;
const [x, z] = place.staffStop!;

it('shortens the steps through the corner without an idle or a stop', () => {
  const { tick, state } = createHauSteps(place, .107, .106);
  let straight = 0, slowest = Infinity, fastest = 0, bend = 0;
  for (let i = 0; i < 6 * 60; i++) {
    const before = { ...state };
    tick(1 / 60, x - 2, z);
    const speed = 60 * Math.hypot(state.x - before.x, state.z - before.z);
    if (state.yaw === 0) straight = Math.max(straight, speed);
    if (state.yaw < -.15 && state.yaw > -1.42) {
      expect(state.clip).toBe('walk');
      expect(state.yaw).toBeLessThan(before.yaw);
      slowest = Math.min(slowest, speed);
      fastest = Math.max(fastest, speed);
      bend++;
    }
  }
  expect(bend).toBeGreaterThan(50);
  expect(slowest).toBeGreaterThan(.75);
  expect(fastest).toBeLessThan(straight * .95);
  expect(state.x).toBeCloseTo(x, 6);
  expect(state.z).toBeCloseTo(z, 6);
  expect(state.yaw).toBeCloseTo(-Math.PI / 2, 6);
  expect(state.service).toBeGreaterThan(0);
});

it('settles both feet when the aisle is blocked and resumes the same run', () => {
  const { state, tick } = createHauSteps(place, .107, .106);
  const playerZ = place.z + 1.91;
  for (let i = 0; i < 120; i++) {
    tick(1 / 30, place.x, playerZ);
    expect(playerZ - state.z).toBeGreaterThanOrEqual(.71);
  }
  expect(state.z).toBeGreaterThan(place.z + .8);
  expect(state.clip).toBe('idle');
  expect(state.left.lift + state.right.lift).toBe(0);
  for (let i = 0; i < 120; i++) tick(1 / 30, x - 2, z);
  expect(state.service).toBeGreaterThan(0);
});

it.each([24, 30])('plants a real shoe through the run, table pivot and return at %i Hz', async fps => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'test', loadMaterial: async () => new T.MeshStandardMaterial() }));
  const load = (id: string) => loader.parseAsync(Uint8Array.from(
    readFileSync('public/assets/testbus/ow/models/npc-gogi-' + id + '.glb'),
  ).buffer, '');
  const model = await load('runner.optimized');
  const actor = bindGuest(place, model.scene, model.animations, deck, undefined, await load('hau-oral'));
  const world = createCentreMotion(furnishingAt);
  const bone = (name: string) => model.scene.getObjectByName(name)!;
  const body = bone('GoGi_fitted_uniform_and_skin001') as T.SkinnedMesh;
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <morphtarget_vertex>',
    fragmentShader: '#include <common>\n#include <map_fragment>',
  } as Parameters<T.Material['onBeforeCompile']>[0];
  (body.material as T.MeshStandardMaterial).onBeforeCompile(shader, {} as T.WebGLRenderer);
  const { hauGaze, hauBlink, hauJawAngle } = shader.uniforms;
  const shoes = bone('Asset_shoes_gogi_hy3d') as T.SkinnedMesh;
  const point = new T.Vector3();
  const vertex = (i: number) => shoes.getVertexPosition(i, point).applyMatrix4(shoes.matrixWorld);
  actor.root.updateMatrixWorld(true);
  const feet = ['l', 'r'].map((id, side) => {
    const ankle = bone('foot_' + id), toe = bone('ball_' + id);
    let index = -1, low = Infinity;
    for (let i = 0; i < shoes.geometry.attributes.position.count; i++) {
      const v = vertex(i);
      if ((v.x > place.x) === (side === 0) && v.y < low) { low = v.y; index = i; }
    }
    const a = new T.Vector3(), b = new T.Vector3();
    return () => {
      const nextA = ankle.getWorldPosition(new T.Vector3()), nextB = toe.getWorldPosition(new T.Vector3());
      const drift = Math.max(a.distanceTo(nextA), b.distanceTo(nextB));
      a.copy(nextA);
      b.copy(nextB);
      return { drift, height: vertex(index).y - deck.y - .012 };
    };
  });
  const arms = ['upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r'].map(name => ({
    joint: bone(name), previous: new T.Quaternion(),
  }));
  let turned = 0, liftedLeft = 0, liftedRight = 0, returned = false;
  let blink = 0, gaze = 0, greeting = 0, invitation = 0;
  try {
    for (let i = 0; i < fps * 20; i++) {
      const before = actor.root.quaternion.clone();
      actor.tick(1 / fps, x - 2, z + .5, []);
      actor.root.updateMatrixWorld(true);
      const p = actor.root.position;
      expect(world.canStand(deck, p.x, p.z, deck.y, .32, true)).toBe(true);
      const [left, right] = feet.map(read => read());
      expect(Math.abs(Math.min(left.height, right.height))).toBeLessThan(.001);
      if (i) {
        const planted = [left, right].filter(foot => foot.height < .001);
        expect(Math.min(...planted.map(foot => foot.drift))).toBeLessThan(.001);
      }
      for (const { joint, previous } of arms) {
        const q = joint.getWorldQuaternion(new T.Quaternion());
        if (i) expect(q.angleTo(previous) * fps).toBeLessThan(4.2);
        previous.copy(q);
      }
      blink = Math.max(blink, hauBlink.value);
      gaze = Math.max(gaze, Math.abs(hauGaze.value.x));
      if (Math.hypot(p.x - x, p.z - z) < .00001 && i / fps < 9) {
        if (i / fps < 6.5) greeting = Math.max(greeting, hauJawAngle.value);
        else invitation = Math.max(invitation, hauJawAngle.value);
        turned += actor.root.quaternion.angleTo(before);
        liftedLeft = Math.max(liftedLeft, left.height);
        liftedRight = Math.max(liftedRight, right.height);
      } else expect(hauJawAngle.value).toBeLessThan(.001);
      if (i / fps > 12 && Math.hypot(p.x - place.x, p.z - place.z) < .00001) returned = true;
    }
    expect(turned).toBeGreaterThan(1);
    expect(Math.min(liftedLeft, liftedRight)).toBeGreaterThan(.025);
    expect(returned).toBe(true);
    expect(blink).toBeGreaterThan(.3);
    expect(gaze).toBeGreaterThan(.3);
    expect(Math.min(greeting, invitation)).toBeGreaterThan(.08);
  } finally {
    actor.dispose();
    world.dispose();
  }
});
