import * as T from 'three';
import { expect, it } from 'vitest';
import { sampleLibrary } from './assemblies';
import { Atelier, discardBatch } from './atelier';
import { casework, proxyCase } from './casework';
import { floorPlan, furnishingAt } from './fit';
import { point, project } from './geometry';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

it('keeps the vanity, fittings and pulls in their plan envelopes in both detail tiers', () => {
  const library = sampleLibrary();
  const studio = { solid: new T.ShaderMaterial(), shadow: new T.ShaderMaterial(), clear: new T.ShaderMaterial() };
  let rooms = 0;
  for (const deck of LEVELS) {
    for (const room of floorPlan(deck).rooms.filter((r) => r.s.use === 'wc')) {
      rooms++;
      const { s } = room, st = interiorScheme(s);
      const stall = room.items.find((i) => i.kind === 'cubicle')!;
      const front = project(s.front, stall.b.x, stall.b.z)[1] - stall.depth / 2;
      for (const item of room.items) for (const detailed of [false, true]) {
        const a = new Atelier(), batch = library.batch(studio);
        if (detailed) {
          casework({ a, y: deck.y, soffit: deck.soffit, s, st, put: batch.put, mill: {} as Mill }, room, item);
        } else proxyCase(a, item, deck.y, st, room);
        const group = a.emit(new T.Group(), studio, s.id);
        batch.emit(group);
        let margin = Infinity, basins = 0, high = 0;
        const p = new T.Vector3(), mat = new T.Matrix4();
        for (const mesh of group.children) {
          if (!(mesh instanceof T.Mesh) || mesh.material === studio.shadow) continue;
          const pos = mesh.geometry.getAttribute('position');
          for (let i = 0; i < (mesh instanceof T.InstancedMesh ? mesh.count : 1); i++) {
            if (mesh instanceof T.InstancedMesh) {
              mesh.getMatrixAt(i, mat);
              p.setFromMatrixPosition(mat);
              const [u] = project(item.b, p.x, p.z);
              const [x, z] = point(item.b, u, -0.86);
              expect(furnishingAt(deck, x, z, 0.3), s.id + ' basin approach').toBe(false);
              basins++;
            } else mat.identity();
            for (let j = 0; j < pos.count; j++) {
              p.fromBufferAttribute(pos, j).applyMatrix4(mat);
              const [u, v] = project(item.b, p.x, p.z);
              margin = Math.min(margin, item.b.width / 2 - Math.abs(u), item.depth / 2 - Math.abs(v), p.y - deck.y);
              if (item.kind === 'wash') margin = Math.min(margin, front - project(s.front, p.x, p.z)[1] - 0.04);
              high = Math.max(high, p.y - deck.y);
            }
          }
        }
        expect(margin, s.id + ' ' + item.kind).toBeGreaterThan(-0.0001);
        expect(high, s.id).toBeCloseTo(item.kind === 'wash' ? 2.353 : 2.03, 3);
        if (detailed && item.kind === 'wash') expect(basins, s.id).toBeGreaterThanOrEqual(2);
        else expect(basins).toBe(0);
        discardBatch(group);
        expect(library.size).toBe(0);
      }
    }
  }
  expect(rooms).toBe(15);
  for (const material of Object.values(studio)) material.dispose();
});
