// @vitest-environment node
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { floorPlan, furnishingAt, insideBlock } from './fit';
import { barChair, barSetting, stoneRise } from './chairPlan';
import { barCurve } from './sushiPlan';
import { point, project } from './geometry';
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
          if (p.barSeat !== undefined) {
            expect(t!.kind).toBe('counter');
            const chair = barChair(p.barSeat);
            expect([p.x, p.z]).toEqual(point(t!.b, chair.u, chair.v));
            expect(barSetting(p.barSeat)).toBe(true);
            const [x, z] = point(t!.b, chair.u, barCurve(chair.u) - 0.084);
            const look = Math.sin(p.yaw) * (x - p.x) + Math.cos(p.yaw) * (z - p.z);
            expect(look / Math.hypot(x - p.x, z - p.z)).toBeGreaterThan(0.96);
            for (const q of places) if (q !== p) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(0.747);
            continue;
          }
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
  const sampled = new Set<number>();
  for (const d of LEVELS) {
    for (const p of [...diningPlaces(d), ...galleryPlaces(d)]) {
      const id = [p.asset, p.role, p.seatHeight, p.barSeat].join(' ');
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
          const rise = p.barSeat === undefined ? 0 : stoneRise;
          expect(grounded - rise, id).toBeGreaterThan(-0.009);
          expect(grounded - rise, id).toBeLessThan(p.barSeat === undefined ? 0.024 : 0.012);
          const position = (id: string) => gltf.scene.getObjectByName(id)!.getWorldPosition(new T.Vector3());
          expect(position('head').y - position('pelvis').y, id).toBeGreaterThan(0.51);
          if (p.barSeat !== undefined) {
            sampled.add(p.barSeat);
            const counter = floorPlan(d)
              .rooms.find((r) => r.s.id === 'L5-14')!
              .items.find((i) => i.kind === 'counter')!;
            let handMin = Infinity,
              kneeMax = -Infinity,
              reachMax = -Infinity,
              overlap = -Infinity,
              cushion = Infinity,
              longest = 0,
              back = -Infinity;
            const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
            for (let n = 0; n < 90; n++) {
              guest.tick(0.1, p.x + 1, p.z + 2, []);
              guest.root.updateMatrixWorld(true);
              // Test actual deformed vertices periodically. Joint centres
              // alone can miss a sleeve or the toe of a shoe in the fascia.
              if (n % 2 === 0) {
                const vertex = new T.Vector3();
                gltf.scene.traverse((o) => {
                  if (!(o instanceof T.Mesh)) return;
                  const positions = o.geometry.getAttribute('position');
                  // A hem can be pulled to chin level by one bad leg weight
                  // without violating any external fixture clearance.
                  const points = n === 0 ? new Float32Array(positions.count * 3) : null;
                  for (let j = 0; j < positions.count; j++) {
                    o.getVertexPosition(j, vertex).applyMatrix4(o.matrixWorld);
                    if (points) vertex.toArray(points, 3 * j);
                    const h = vertex.y - d.y;
                    const behind = (p.x - vertex.x) * sin + (p.z - vertex.z) * cos;
                    const across = (vertex.x - p.x) * cos - (vertex.z - p.z) * sin;
                    if (h > 0.524 && h < 0.91) back = Math.max(back, behind);
                    if (h > 0.32 && Math.abs(behind) < 0.145 && Math.abs(across) < 0.175)
                      cushion = Math.min(cushion, h - p.seatHeight!);
                    if (h > 1.105 || h < stoneRise) continue;
                    const [u, v] = project(counter.b, vertex.x, vertex.z);
                    const reach = v - barCurve(u);
                    if (h > 0.763 && h < 0.816) overlap = Math.max(overlap, reach + 0.291);
                    else overlap = Math.max(overlap, reach - (h > 1.053 ? 0.089 : 0.125));
                  }
                  if (!points) return;
                  const ix = o.geometry.index;
                  const at = (j: number) => (ix ? ix.getX(j) : j) * 3;
                  const next = new T.Vector3();
                  for (let j = 0; j < (ix ? ix.count : positions.count); j += 3) {
                    for (let k = 0; k < 3; k++) {
                      vertex.fromArray(points, at(j + k));
                      next.fromArray(points, at(j + ((k + 1) % 3)));
                      longest = Math.max(longest, vertex.distanceTo(next));
                    }
                  }
                });
              }
              for (const side of ['l', 'r']) {
                kneeMax = Math.max(kneeMax, position('calf_' + side).y - d.y);
                for (const bone of ['hand_', 'middle_01_']) {
                  const { x, y, z } = position(bone + side);
                  const [u, v] = project(counter.b, x, z);
                  const reach = v - barCurve(u);
                  reachMax = Math.max(reachMax, reach);
                  if (reach > -0.34) handMin = Math.min(handMin, y - d.y);
                }
              }
            }
            if (process.env.SC_REPORT_FIT)
              console.log('Bar clearance', id, grounded - rise, handMin, kneeMax, reachMax, overlap, back, cushion, longest);
            expect(Number.isFinite(handMin), id).toBe(true);
            expect.soft(overlap, id).toBeLessThan(0);
            // The inner face of the upholstered arch begins at 188 - 44 mm.
            expect.soft(back, id).toBeLessThan(0.144);
            // Allow the soft cushion to compress by up to 25 mm. A skirt
            // passing through its core and out the bottom must fail.
            expect.soft(cushion, id).toBeGreaterThan(-0.025);
            expect.soft(cushion, id).toBeLessThan(0.006);
            expect.soft(longest, id).toBeLessThan(0.29);
            expect(handMin, id).toBeGreaterThan(0.853);
            expect(kneeMax, id).toBeLessThan(0.688);
            expect(reachMax, id).toBeLessThan(0.081);
          }
        }
      } finally {
        guest.dispose();
      }
      expect(disposals, id).toBe(0);
    }
  }
  expect([...sampled].sort((a, b) => a - b)).toEqual([4, 11, 12]);
  shader.dispose();
  expect(disposals).toBe(1);
}, 30000);

it('lets one neighbor browse the display before walking back along the same aisle', async () => {
  const visits = LEVELS.flatMap(galleryPlaces).filter((p) => p.asset === 'aunt-lan');
  expect(visits).toHaveLength(1);
  const place = visits[0];
  const d = LEVELS.find((level) => level.label === 'L1')!;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'gait', loadMaterial: async () => new T.MeshStandardMaterial() }));
  const bytes = readFileSync('public/assets/testbus/ow/models/aunt-lan.optimized.glb');
  const { scene, animations } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
  const guest = bindGuest(place, scene, animations, d);
  const advance = (frames: number) => {
    for (let i = 0; i < frames; i++) guest.tick(0.05, place.x + 2, place.z, []);
  };
  try {
    // Sample the shipped skin, including the first exchange of support
    // and the pivot at the display. Compare feet in floor coordinates.
    const foot = (name: string) => scene.getObjectByName(name)!.getWorldPosition(new T.Vector3());
    const grip = scene.getObjectByName('ToteGrip')!;
    const skin = scene.getObjectByName('skin')!.children[0] as T.SkinnedMesh;
    const vertex = new T.Vector3();
    const up = new T.Vector3(0, 1, 0);
    let planted = new T.Vector3();
    for (let i = 0; i < 160; i++) {
      advance(1);
      guest.root.updateMatrixWorld(true);
      const handle = grip.getWorldPosition(new T.Vector3());
      expect(up.clone().transformDirection(grip.matrixWorld).dot(up)).toBeGreaterThan(0.999);
      // The handle has a 9 mm radius. Check the deformed hand, not just the joint.
      let gap = Infinity;
      for (let j = 0; j < skin.geometry.attributes.position.count; j++) {
        skin.getVertexPosition(j, vertex).applyMatrix4(skin.matrixWorld);
        gap = Math.min(gap, vertex.distanceTo(handle));
      }
      expect(gap).toBeLessThan(0.009);
      if (i >= 30 && i < 128) continue;
      const floorGap = new T.Box3().setFromObject(scene, true).min.y - d.y;
      expect(Math.abs(floorGap)).toBeLessThan(0.004);
      if (i === 9) planted = foot('rFoot');
      if (i >= 10 && i <= 17) expect(foot('rFoot').distanceTo(planted)).toBeLessThan(0.002);
      if (i === 12) expect(foot('lFoot').y - planted.y).toBeGreaterThan(0.04);
      if (i === 139) expect(guest.root.rotation.y).toBeGreaterThan(Math.PI / 2);
    }
    expect(guest.root.position.z).toBeCloseTo(place.endZ!);
    expect(guest.root.rotation.y).toBeCloseTo(Math.PI / 2);
    advance(50);
    expect(guest.root.position.z).toBeCloseTo(place.endZ!);
    advance(50);
    expect(guest.root.position.z).toBeGreaterThan(place.endZ!);
    expect(guest.root.rotation.y).toBeCloseTo(0);
  } finally {
    guest.dispose();
  }
});

it('keeps complete strolls clear of fixtures and other guests even at different phases', () => {
  const motion = createCentreMotion(furnishingAt);
  try {
    for (const d of LEVELS.filter((deck) => ['L1', 'B2'].includes(deck.label))) {
      const people = [...galleryPlaces(d), ...diningPlaces(d)];
      expect(people.filter((p) => p.stroll)).toHaveLength(d.label === 'L1' ? 9 : 5);
      for (const p of people) {
        if (!p.stroll) continue;
        for (let i = 0; i <= 120; i++) {
          const x = T.MathUtils.lerp(p.x, p.stroll.x, i / 120);
          const z = T.MathUtils.lerp(p.z, p.stroll.z, i / 120);
          expect(motion.canStand(d, x, z, d.y, 0.34, true), p.asset + ' ' + i).toBe(true);
          for (const other of people) {
            if (other === p) continue;
            const endX = other.stroll?.x ?? other.x;
            const endZ = other.stroll?.z ?? other.endZ ?? (other.role === 'walk' ? -4.5 : other.z);
            const gap = Math.hypot(
              x - T.MathUtils.clamp(x, Math.min(other.x, endX), Math.max(other.x, endX)),
              z - T.MathUtils.clamp(z, Math.min(other.z, endZ), Math.max(other.z, endZ)),
            );
            expect(gap, p.asset + ' / ' + other.asset).toBeGreaterThan(0.9);
          }
        }
      }
    }
  } finally {
    motion.dispose();
  }
});

it('yields to Alex, plants alternating feet and returns to each browsing spot', async () => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({ name: 'stroll', loadMaterial: async () => new T.MeshStandardMaterial() }));
  for (const d of LEVELS.filter((deck) => ['L1', 'B2'].includes(deck.label))) {
    for (const p of [...galleryPlaces(d), ...diningPlaces(d)]) {
      if (!p.stroll) continue;
      const bytes = readFileSync('public/assets/testbus/ow/models/' + p.asset + '.optimized.glb');
      const gltf = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
      const guest = bindGuest(p, gltf.scene, gltf.animations, d);
      const pos = guest.root.position;
      const origin = pos.clone();
      const target = new T.Vector3(p.stroll.x, d.y, p.stroll.z);
      const alex = target.clone().sub(origin).setLength(0.8).add(origin);
      try {
        for (let i = 0; i < 150; i++) guest.tick(0.05, alex.x, alex.z, []);
        expect(pos.distanceTo(origin), p.asset).toBeLessThan(0.001);
        const feet = (gltf.scene.getObjectByName('RootHip') ? ['lFoot', 'rFoot'] : ['foot_l', 'foot_r']).map(
          (name) => gltf.scene.getObjectByName(name),
        );
        let previous: T.Vector3[] = [];
        let paused = 0;
        for (let i = 0; i < 1320; i++) {
          guest.tick(1 / 60, p.x + 8, p.z, []);
          if (pos.distanceTo(target) < 0.001) paused++;
          if (paused && pos.distanceTo(origin) < 0.001) break;
          if (!feet[0] || paused) continue;
          const sample = feet.map((foot) => foot!.getWorldPosition(new T.Vector3()));
          if (previous.length) {
            const drift = Math.min(...sample.map((foot, j) => foot.distanceTo(previous[j])));
            expect(drift, p.asset + ' step ' + i).toBeLessThan(0.004);
          }
          previous = sample;
        }
        expect(paused, p.asset).toBeGreaterThan(50);
        expect(pos.distanceTo(origin), p.asset).toBeLessThan(0.001);
      } finally {
        guest.dispose();
      }
    }
  }
});
