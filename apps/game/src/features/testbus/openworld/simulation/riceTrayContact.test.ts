// @vitest-environment node
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { riceMenu, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { putDown, sampleRiceService } from './riceVendorMotion';

async function trayMesh() {
  // Decode the actual quantised mesh. No browser texture decode is required
  // to raycast the serving lips in this geometry-only acceptance test.
  const bytes = readFileSync('public/assets/chapter1/rice/setting.glb');
  const end = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, end));
  gltf.materials = gltf.materials.map(() => ({ doubleSided: true }));
  bytes.fill(32, 20, end);
  Buffer.from(JSON.stringify(gltf)).copy(bytes, 20);
  const root = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '')).scene;
  root.updateMatrixWorld(true);
  return root.getObjectByName('tray')!;
}

it('plants both grips on the rolled tray rim before lift, through touchdown and before release', async () => {
  const mesh = await trayMesh();
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  let misses = 0, maxGap = 0, minClearance = Infinity, toolGap = 0;
  for (const side of [-1, 1]) for (const dish of Object.keys(riceMenu) as RiceDish[]) {
    const table = { x: side === 1 ? .110 : -.176, height: .737, z: 0, yaw: side * Math.PI / 2, dish };
    for (let frame = 0; frame < 10 * 60; frame++) {
      const t = frame / 60;
      const pose = sampleRiceService(t, table);
      if (t >= .41 && t <= .99)
        toolGap = Math.max(toolGap, pose.left.arm.end.distanceTo(pose.work.plateRim));
      if (t >= .84 && t <= 3.36)
        toolGap = Math.max(toolGap, pose.right.arm.end.distanceTo(pose.work.paddle.grip));
      if (t >= 3.69 && t <= 5.37)
        toolGap = Math.max(toolGap, pose.left.arm.end.distanceTo(pose.work.tongs.grip));
      if (t < 5.37) continue;
      const inverse = pose.tray.quaternion.clone().invert();
      for (const arm of [pose.left.arm, pose.right.arm]) {
        // Check the actual solved IK anchor, not just its requested target.
        const grip = arm.end.clone().sub(pose.tray.position).applyQuaternion(inverse);
        if (t >= 5.75 && t <= putDown + .05) {
          ray.ray.origin.set(grip.x, .08, grip.z);
          const hit = ray.intersectObject(mesh)[0];
          if (!hit || hit.point.y < .014) misses++;
          else maxGap = Math.max(maxGap, hit.point.distanceTo(grip));
        }
        // Cover the approach and withdrawal, not only frames under load.
        if (Math.abs(grip.x + .025) <= .1805 && Math.abs(grip.z + .01) <= .1505)
          minClearance = Math.min(minClearance, grip.y - .015);
        if (t >= putDown && Math.abs(arm.end.x + .033) <= .32 && Math.abs(arm.end.z) < .498)
          minClearance = Math.min(minClearance, arm.end.y - table.height);
      }
    }
  }
  expect(misses).toBe(0);
  expect(maxGap).toBeLessThan(.0005);
  expect(toolGap).toBeLessThan(.0005);
  expect(minClearance).toBeGreaterThan(-.0005);
});
