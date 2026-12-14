// @vitest-environment node
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { galleryPlaces } from './galleryPeople';
import { diningPlaces, bindGuest, galleryLife } from './b2Life';

it('keeps waiting, conversation and walking positions off fixtures, stairs and entrances', () => {
  const m = createCentreMotion(furnishingAt);
  try {
    expect(galleryPlaces(LEVELS[0])).toEqual([]);
    for (const d of LEVELS.slice(1)) {
      const places = galleryPlaces(d);
      expect(places.some((p) => p.role === 'walk')).toBe(true);
      for (const p of places) {
        const id = [d.label, p.role, p.asset].join(' ');
        if (p.role === 'seat') {
          const t = floorPlan(d)
            .rooms.flatMap((r) => r.items)
            .find((i) => insideBlock(i, p.x, p.z));
          expect(t, id).toBeDefined();
          expect(['pod', 'table']).toContain(t!.kind);
          const dx = t!.b.x - p.x,
            dz = t!.b.z - p.z;
          expect((Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / Math.hypot(dx, dz), id).toBeGreaterThan(0.78);
          continue;
        }
        const end = p.endZ ?? p.z;
        const count = Math.max(1, Math.ceil(Math.abs(end - p.z) / 0.065));
        for (let k = 0; k <= count; k++) {
          const z = p.z + ((end - p.z) * k) / count;
          expect(m.canStand(d, p.x, z, d.y, 0.32, true), id).toBe(true);
          const other = places.filter((q) => q !== p);
          expect(Math.min(...other.map((q) => Math.hypot(q.x - p.x, q.z - z))), id).toBeGreaterThan(0.78);
        }
      }
      const scene = new T.Group(),
        life = galleryLife(scene, d);
      life.update(0.05, 0, 5, false, true);
      expect(life.count()).toBe(0);
      expect(life.visible()).toBe(0);
      life.dispose();
      expect(scene.children).toHaveLength(0);
    }
  } finally {
    m.dispose();
  }
});

it('grounds the shipped rigs and frees joint accessories without retiring the floor shader', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // Use the original compressed geometry, bones and animation tracks.
  // No DOM image decode or GPU is needed to measure the skinned vertices.
  loader.register(() => ({ name: 'pose-measurement', loadMaterial: async () => new T.MeshStandardMaterial() }));
  const shader = new T.ShaderMaterial(),
    studio = { solid: shader, clear: shader, shadow: shader };
  let disposals = 0;
  shader.addEventListener('dispose', () => disposals++);
  const checked = new Set<string>();
  for (const d of LEVELS) {
    for (const p of [...diningPlaces(d), ...galleryPlaces(d)]) {
      const id = [p.asset, p.role, p.seatHeight].join(' ');
      if (checked.has(id)) continue;
      checked.add(id);
      const bytes = readFileSync('public/assets/testbus/ow/models/' + p.asset + '.optimized.glb');
      const gltf = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
      const guest = bindGuest(p, gltf.scene, gltf.animations, d, studio);
      try {
        guest.tick(0.05, p.x + 1, p.z + 2, []);
        expect(guest.root.visible, id).toBe(true);
        if (p.role === 'walk') {
          const start = guest.root.position.z;
          guest.tick(0.09, p.x, start - 0.68, []);
          expect(guest.root.position.z, id).toBeCloseTo(start);
          guest.tick(0.09, p.x + 1, start + 0.21, []);
          expect(guest.root.position.z, id).toBeLessThan(start);
        } else if (p.asset.startsWith('npc-')) {
          guest.root.updateMatrixWorld(true);
          const grounded = new T.Box3().setFromObject(gltf.scene, true).min.y - d.y;
          expect(grounded, id).toBeGreaterThan(-0.009);
          expect(grounded, id).toBeLessThan(0.024);
          const position = (id: string) => gltf.scene.getObjectByName(id)!.getWorldPosition(new T.Vector3());
          expect(position('head').y - position('pelvis').y, id).toBeGreaterThan(0.51);
        }
      } finally {
        guest.dispose();
      }
      expect(disposals, id).toBe(0);
    }
  }
  shader.dispose();
  expect(disposals).toBe(1);
}, 30000);
