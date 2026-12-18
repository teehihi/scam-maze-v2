import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { createSpeechPose } from '../../testbus/openworld/simulation/visemeSampler';
import { bindGuest } from './b2Life';
import { galleryPlaces } from './galleryPeople';
import { GOGI_SERVICE_SECONDS, sampleGogiServiceSpeech } from './gogiSpeech';
import { LEVELS } from './plan';

it('authors two silent phrases with a closed-mouth listening beat', () => {
  const pose = createSpeechPose();
  const at = (elapsed: number, person = true) =>
    sampleGogiServiceSpeech(GOGI_SERVICE_SECONDS-elapsed,person,pose);
  for (const time of [-.18,0,.25,1.30,1.67,3.06,3.60]) expect(at(time)).toEqual(createSpeechPose());
  expect(at(.46).jawOpen).toBeGreaterThan(.76);
  expect(at(.60).mouthStretch).toBeGreaterThan(.4); // the wide E/Ê family
  expect(at(.674).mouthClose).toBeGreaterThan(.95);
  expect(at(.867).mouthFunnel).toBeGreaterThan(.65);
  expect(at(1.07).mouthStretch).toBeGreaterThan(.62); // wide, shallow I/Y
  expect(at(1.96).mouthPucker).toBe(0); // Ơ is not the rounded O
  expect(at(2.30).mouthPucker).toBeGreaterThan(.8);
  expect(at(2.453).mouthClose).toBeGreaterThan(.95); // B closes like M/P
  expect(at(2.28,false)).toEqual(createSpeechPose());
});

it('moves only the fitted runner mouth in the stopped service beat and stops when the customer leaves', async () => {
  const asset = readFileSync('public/assets/testbus/ow/models/npc-gogi-runner.optimized.glb');
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(() => ({name:'gogi-test-no-image-decoder',loadMaterial:async () => new T.MeshStandardMaterial()}))
    .parseAsync(Uint8Array.from(asset).buffer,'');
  const deck = LEVELS.find(item => item.label === 'L5')!;
  const place = galleryPlaces(deck).find(item => item.role === 'gogi-runner')!;
  const body = gltf.scene.getObjectByName('GoGi_fitted_uniform_and_skin001') as T.SkinnedMesh;
  const shoes = gltf.scene.getObjectByProperty('name','Asset_shoes_gogi_hy3d') as T.SkinnedMesh;
  const shoesMaterial = shoes.material;
  const actor = bindGuest(place,gltf.scene,gltf.animations,deck);
  const m = body.material as T.MeshStandardMaterial;
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <morphtarget_vertex>',
    fragmentShader: '#include <common>\n#include <map_fragment>',
  } as Parameters<T.Material['onBeforeCompile']>[0];
  try {
    m.onBeforeCompile(shader, {} as T.WebGLRenderer);
    expect(shader.vertexShader).toContain('gogiLipOrigin');
    expect(shader.vertexShader).toContain('if (position.y > .925)');
    expect(shader.vertexShader).toContain('transformed.y += .0116 * crownHeight * crownProfile;');
    expect(shader.fragmentShader).toContain('gogiOralAperture(diffuseColor.rgb)');
    expect(shoes.material).toBe(shoesMaterial);
    expect(shader.uniforms.gogiHasOralModel.value).toBe(true);
    expect(shader.fragmentShader).toContain('discard');
    const oral = gltf.scene.getObjectByName('GoGi oral anatomy')!;
    expect(oral.parent?.name).toBe('head');
    expect(oral.visible).toBe(false);
    const speech = shader.uniforms.gogiSpeech.value as T.Vector4;
    expect(speech.lengthSq()).toBe(0);
    const shape = shader.uniforms.gogiMouthShape.value as T.Vector4;
    expect(shape.lengthSq()).toBe(0);
    const stop = new T.Vector2(...place.staffStop!);
    const nearX = place.x + 2*Math.sin(place.yaw);
    const nearZ = place.z + 2*Math.cos(place.yaw);
    let peak = 0, count = 0;
    for (let i=0; i<200; i++) {
      actor.tick(1/36,nearX,nearZ,[]);
      if (speech.lengthSq() <= .007) continue;
      expect(stop.distanceTo(new T.Vector2(actor.root.position.x,actor.root.position.z))).toBeLessThan(.003);
      peak = Math.max(peak,speech.x);
      count += 1;
      if (speech.x > .25) break;
    }
    expect(peak).toBeGreaterThan(.25);
    expect(count).toBeGreaterThan(0);
    expect(oral.visible).toBe(true);
    actor.tick(1/36,nearX+15,nearZ,[]);
    expect(speech.lengthSq()).toBe(0);
    expect(shape.lengthSq()).toBe(0);
    expect(oral.visible).toBe(false);
    // Coming back mid-gesture is not a new customer conversation.
    for (let i=0;i<36;i++) {
      actor.tick(1/36,nearX,nearZ,[]);
      expect(speech.lengthSq()).toBe(0);
    }
  } finally {
    actor.dispose();
  }
});
