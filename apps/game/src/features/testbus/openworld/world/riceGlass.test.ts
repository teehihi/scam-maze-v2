// @vitest-environment node
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { assembleKitchen, kitchenOffset } from './riceKitchen';
import { riceMenu, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { sampleRiceService } from '../simulation/riceVendorMotion';

it('retains the surveyed footprint and opens either real pane without crossing the tool path', async () => {
  const bytes = readFileSync('public/assets/chapter1/rice/kitchen.glb');
  const end = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8',20,end));
  const vinyl = gltf.materials.find((m:{name:string}) => m.name==='Printed vinyl');
  expect(vinyl.pbrMetallicRoughness.baseColorTexture.index).toBeTypeOf('number');
  const steel = gltf.materials.find((m:{name:string})=>m.name==='Folded steel').pbrMetallicRoughness;
  const rim = gltf.materials.find((m:{name:string})=>m.name==='Rolled rim').pbrMetallicRoughness;
  expect(steel.baseColorTexture.index).toBe(rim.baseColorTexture.index);
  expect(steel.metallicRoughnessTexture.index).toBe(rim.metallicRoughnessTexture.index);
  // Read the shipping geometry without needing a browser image decoder.
  gltf.materials = gltf.materials.map(() => ({}));
  bytes.fill(32,20,end);
  Buffer.from(JSON.stringify(gltf)).copy(bytes,20);
  const scene = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer,'')).scene;
  const rig = assembleKitchen(scene)!;
  const bounds = new Box3().setFromObject(rig.root,true);
  expect(bounds.min.x).toBeGreaterThan(-1.31);
  expect(bounds.max.x).toBeLessThan(.80);
  expect(Math.max(-bounds.min.z,bounds.max.z)).toBeLessThan(.34);
  expect(Math.abs(bounds.min.y)).toBeLessThan(.003);
  // Probe only the fixed cabinet, not separately decoded rice stock or tools.
  // The scoop needs an open well, with the lid parked below the work surface.
  const cabinet = scene.getObjectByName('RiceKitchen')!;
  function below(x:number,y:number,z:number) {
    const ray = new Raycaster(new Vector3(x,y,z),new Vector3(0,-1,0));
    return ray.intersectObject(cabinet,true)[0].point.y;
  }
  for (const offset of [-.024,.024]) expect(below(-.497+offset,1.26,-.042)).toBeCloseTo(.945,3);
  expect(below(-.464,.74,-.041)).toBeCloseTo(.611,3);
  expect(below(-.364,.74,-.041)).toBeGreaterThan(.55);
  const leaf = scene.getObjectByName('RiceServiceLeaf')!;
  const parked = new Box3().setFromObject(leaf,true);
  expect(parked.min.x).toBeGreaterThan(.766);
  expect(parked.max.y).toBeLessThan(kitchenOffset.top);
  expect(bounds.max.y).toBeLessThan(1.50);
  const left = scene.getObjectByName('RiceGlassLeft')!;
  const right = scene.getObjectByName('RiceGlassRight')!;
  const closed = left.position.x;
  const rightClosed = right.position.x;
  for (const side of ['left','right'] as const) {
    for (let step=0;step<=20;step++) {
      rig.slideGlass(side,step/20);
      const a = new Box3().setFromObject(left,true);
      const b = new Box3().setFromObject(right,true);
      expect(a.max.z).toBeLessThan(b.min.z);
      expect(a.min.x).toBeGreaterThan(-.25);
      expect(b.max.x).toBeLessThan(.72);
    }
    expect(left.position.x-closed+rightClosed-right.position.x).toBeCloseTo(.434);
    rig.park();
    expect(left.position.x).toBe(closed);
    expect(right.position.x).toBe(rightClosed);
  }
  let highest = 0;
  for (const side of [-1,1]) for (const dish of Object.keys(riceMenu) as RiceDish[]) {
    const table = {x:side===1 ? .110 : -.176,height:.737,z:0,yaw:side*Math.PI/2,dish};
    for (let frame=0;frame<=345;frame++) {
      const { work } = sampleRiceService(frame/60,table);
      for (const tool of [work.tongs,work.paddle]) {
        // Shelf starts at x=-.252; the high rice scoop is in the separate open bay.
        if (kitchenOffset.z-tool.grip.z >= -.252) highest=Math.max(highest,tool.grip.y);
      }
    }
  }
  expect(highest).toBeLessThan(1.185);
});
