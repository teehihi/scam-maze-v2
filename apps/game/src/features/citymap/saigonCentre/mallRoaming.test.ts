import { readFileSync } from 'node:fs';
import { MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it } from 'vitest';
import { canRoamMall, createMallRoaming } from './mallRoaming';
import { includes } from './geometry';
import { furnishingAt } from './fit';
import { createCentreMotion } from './motion';
import { LEVELS } from './plan';
import { bindGuest, diningPlaces } from './b2Life';
import { galleryPlaces } from './galleryPeople';

function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('ambient mall roaming', () => {
  it('keeps staff, seats and staged staff previews on their existing behaviour', () => {
    const p = { x: 0, z: 0, yaw: 0, height: 1.7, asset: 'npc-example' };
    for (const role of ['attend', 'reader', 'bar', 'cook', 'service', 'seat', 'gogi-host', 'gogi-runner', 'gogi-server'] as const)
      expect(canRoamMall({ ...p, role })).toBe(false);
    expect(canRoamMall({ ...p, role: 'queue', asset: 'cashier-vy' })).toBe(false);
    expect(canRoamMall({ ...p, role: 'queue', asset: 'server-an' })).toBe(false);
    expect(canRoamMall({ ...p, role: 'browse' })).toBe(true);
  });

  it('chooses different next legs, pauses, and escapes a repeatedly blocked route', () => {
    const clear = (x: number, z: number) => Math.abs(x) < 12 && Math.abs(z) < 12 && !(x > 1 && x < 2 && z < 5);
    const actors = [createMallRoaming([0, 0], 0, clear, rng(12)), createMallRoaming([0, 0], 0, clear, rng(61))];
    const stops: string[][] = [[], []];
    for (const [i, actor] of actors.entries()) {
      let previous = [0, 0], id = 0, pauses = 0, moved = 0;
      for (let n = 0; n < 2000; n++) {
        const s = actor.tick(0.05, [50, 50], () => n < 140);
        const distance = Math.hypot(s.x - previous[0], s.z - previous[1]);
        expect(distance).toBeLessThanOrEqual(0.053);
        expect(clear(s.x, s.z)).toBe(true);
        if (n < 140) expect(distance).toBe(0);
        if (s.serial !== id) {
          id = s.serial;
          stops[i].push([s.x.toFixed(1), s.z.toFixed(1)].join(','));
        }
        if (!s.speed) pauses++;
        moved += distance;
        previous = [s.x, s.z];
      }
      expect(moved).toBeGreaterThan(16);
      expect(pauses).toBeGreaterThan(100);
      expect(new Set(stops[i]).size).toBeGreaterThan(5);
    }
    expect(stops[0]).not.toEqual(stops[1]);
  });

  it('samples collision-free legs at all seven levels of the real mall', () => {
    const world = createCentreMotion(furnishingAt);
    try {
      for (const deck of LEVELS) {
        const clear = (x: number, z: number) => includes(deck.outline, x, z) &&
          world.canStand(deck, x, z, deck.y, 0.265, true);
        const guests = (deck.label === 'B2' ? diningPlaces(deck) : galleryPlaces(deck))
          .filter(canRoamMall).filter(p => clear(p.x, p.z));
        expect(guests.length, deck.label).toBeGreaterThan(1);
        let movers = 0;
        for (const [i, p] of guests.entries()) {
          const actor = createMallRoaming([p.x, p.z], p.yaw, clear, rng(i * 125 + 150));
          let first = [p.x, p.z], length = 0;
          for (let n = 0; n < 650; n++) {
            const s = actor.tick(0.075, [1000, 1000], () => false);
            expect(clear(s.x, s.z), `${deck.label} ${p.asset}`).toBe(true);
            length += Math.hypot(s.x - first[0], s.z - first[1]);
            first = [s.x, s.z];
          }
          if (length > 4) movers++;
        }
        expect(movers, deck.label).toBeGreaterThan(1);
      }
    } finally {
      world.dispose();
    }
  });
  it('moves actual L1 guest rigs in two dimensions without the fixed back-and-forth path', async () => {
    const deck = LEVELS.find(d => d.label === 'L1')!;
    const motion = createCentreMotion(furnishingAt);
    const clear = (x: number, z: number) => includes(deck.outline, x, z) &&
      motion.canStand(deck, x, z, deck.y, 0.265, true);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    loader.register(() => ({ name: 'mall-roaming-test', loadMaterial: async () => new MeshStandardMaterial() }));
    try {
      for (const name of ['aunt-lan', 'manvn', 'npc-linmei']) {
        const p = galleryPlaces(deck).find(p => p.asset === name)!;
        expect(clear(p.x, p.z), name).toBe(true);
        const glb = Uint8Array.from(readFileSync('public/assets/testbus/ow/models/' + name + '.optimized.glb'));
        const { scene, animations } = await loader.parseAsync(glb.buffer, '');
        const guest = bindGuest(p, scene, animations, deck, undefined, undefined,
          { clear, occupied: () => false, random: rng(39) });
        let maxXOffset = 0, traveled = 0;
        try {
          for (let n = 0; n < 1050; n++) {
            const previous = guest.root.position.clone();
            guest.tick(0.05, guest.root.position.x + 2, guest.root.position.z + 2, []);
            const { x, y, z } = guest.root.position;
            expect(y).toBe(deck.y);
            expect(clear(x, z), name).toBe(true);
            expect(Number.isFinite(scene.position.y), name).toBe(true);
            const step = previous.distanceTo(guest.root.position);
            expect(step).toBeLessThanOrEqual(0.053);
            traveled += step;
            maxXOffset = Math.max(maxXOffset, Math.abs(x - p.x));
          }
          expect(maxXOffset, name).toBeGreaterThan(1.2);
          expect(traveled, name).toBeGreaterThan(4);
        } finally { guest.dispose(); }
      }
    } finally { motion.dispose(); }
  });

});
