// @vitest-environment node
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { ARMS_MODEL_PATH } from '../../../player/runtime/CharacterAssetCache';
import { mouthfuls } from '../../../../game/narrative/chapter1/riceMeal';
import { rigRiceHand } from './riceHand';
import { makeRiceDish, RICE_MODELS } from './riceDish';
import { makeRiceSpoon } from './riceSpoon';
import { riceSeat, setLunchTable } from './riceTable';
import { fitRouteProp, ROUTE_PROP_URL } from '../world/saigonRouteProps';
import { disposeScene } from './scene-kit';

// Decode the shipped vertices, armature, inverse binds and skin indices. Only
// browser texture decoding is skipped; the WebGL lab checks real materials.
async function disk(url: string) {
  const d = readFileSync('public' + url);
  const end = 20 + d.readUInt32LE(12);
  const asset = JSON.parse(d.toString('utf8',20,end));
  asset.materials = asset.materials.map(() => ({}));
  d.fill(32,20,end);
  Buffer.from(JSON.stringify(asset)).copy(d,20);
  const {scene} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(d).buffer,'');
  scene.updateMatrixWorld(true);
  return scene;
}

describe('S06 physical meal rig', () => {
  it('clears both 36 cm trays on the unchanged surface and keeps the server path open', async () => {
    const slot = { id: 'mission03-rice-counter', kind:'lunch-table', x:-18.61, y:.182, z:-132.5,
      yaw:Math.PI/2, maxScale:.92, maxWidth:1.44, maxDepth:1.74, maxHeight:1.01 } as const;
    const root = fitRouteProp(await disk(ROUTE_PROP_URL + 'lunch-table.glb'), slot)!;
    setLunchTable(root,slot);
    const surface = new T.Group();
    surface.position.set(slot.x, slot.y+.735, slot.z);
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0,-1,0));
    for (const seat of [1,2]) {
      const {table, view} = riceSeat(surface,seat);
      const eye = table.worldToLocal(view.eye.clone());
      expect(eye.y).toBeCloseTo(.391,4);
      expect(eye.z).toBeCloseTo(.343,4);
      for (const x of [-.205,0,.155]) for (const z of [-.16,0,.14]) {
        ray.ray.origin.copy(table.localToWorld(new T.Vector3(x,1,z)));
        expect(ray.intersectObject(root)[0]?.point.y).toBeCloseTo(slot.y+.734,3);
      }
    }
    ray.ray.origin.set(slot.x, 1.8, slot.z+.68);
    expect(ray.intersectObject(root)).toHaveLength(0);
    disposeScene(root);
  });

  it('keeps Alex’s original bone lengths, limits wrist folding and lifts two matching portions per bite', async () => {
    const source = await disk(ARMS_MODEL_PATH);
    let skin!: T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>;
    source.traverse(node => { if (node instanceof T.SkinnedMesh) skin = node; });
    const hand = rigRiceHand(skin);
    const dish = makeRiceDish('pork', name => disk(RICE_MODELS+name+'.glb'));
    expect(await dish.ready).toBe(true);
    const spoon = makeRiceSpoon(dish.portions);
    dish.plate.add(spoon.spoon);
    const {arm} = hand;
    const load = spoon.spoon.getObjectByName('alex-lifted-mouthful')!;
    const joint = (name:string) => arm.skeleton.bones.find(b=>b.name.startsWith('DEF-'+name+'R_'))!;
    const elbow = joint('forearm'), wrist = joint('hand'), mid = joint('f_middle01');
    const mouth = new T.Vector3(.008,.298,.368);
    const unique = [...new Set(arm.geometry.index!.array)];
    const p = new T.Vector3();
    const wristPosition = new T.Vector3(), forearm = new T.Vector3(), palm = new T.Vector3();
    let minimum = Infinity, maximum = -Infinity, tableClearance = Infinity, wristBend = 0;
    for (const [index, names] of mouthfuls.entries()) {
      const rice = dish.portions.get(names[0])!;
      for (const phase of ['grasp','lower','scoop','lift','eat','chew','swallow','return'] as const) {
        for (const progress of [0,.25,.5,.75,1]) {
          const frame = { index, phase, progress };
          spoon.animate(frame,mouth);
          hand.animate(frame,spoon.spoon);
          arm.updateMatrixWorld(true);
          wrist.getWorldPosition(wristPosition);
          elbow.getWorldPosition(forearm).sub(wristPosition).negate();
          mid.getWorldPosition(palm).sub(wristPosition);
          wristBend = Math.max(wristBend,forearm.angleTo(palm));
          minimum = Math.min(minimum,forearm.length());
          maximum = Math.max(maximum,forearm.length());
          for (const vertex of unique) {
            arm.getVertexPosition(vertex,p);
            if (p.z < .17 && Math.abs(p.x) < .49) tableClearance = Math.min(tableClearance,p.y);
          }
          if (phase === 'scoop' && progress === 1) {
            expect(spoon.spoon.position.x).toBeCloseTo(rice.position.x,5);
            expect(spoon.spoon.position.z).toBeCloseTo(rice.position.z,5);
          }
          if (phase === 'lift') {
            expect(load.visible).toBe(true);
            expect(load.children.map(child=>child.name)).toEqual(names);
          }
          if (phase === 'eat' && progress === 1) {
            expect(spoon.spoon.position.distanceTo(mouth)).toBeLessThan(.001);
            expect(load.visible).toBe(false);
          }
        }
      }
    }
    expect(maximum - minimum).toBeLessThan(.0001);
    expect(minimum).toBeGreaterThan(.23);
    expect(tableClearance).toBeGreaterThan(0);
    expect(T.MathUtils.radToDeg(wristBend)).toBeLessThan(36);
    hand.animate(null,spoon.spoon);
    expect(arm.visible).toBe(false);
    hand.dispose(); spoon.dispose(); dish.dispose();
    disposeScene(source); disposeScene(dish.plate);
  }, 12000);
});
