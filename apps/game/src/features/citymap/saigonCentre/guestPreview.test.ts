import { Group, PerspectiveCamera } from 'three';
import { expect, it } from 'vitest';
import { guestPreview, previewSeed } from './guestPreview';
import { diningPlaces } from './b2Life';
import { galleryPlaces } from './galleryPeople';
import { LEVELS } from './plan';

it('requires both flags and restricts the preview to two floors', () => {
  for (const q of ['', 'debug=1', 'guestPreview=1', 'guestSeed=1']) {
    expect(previewSeed(new URLSearchParams(q))).toBeUndefined();
  }
  const params = new URLSearchParams('debug=1&guestPreview=1');
  expect(previewSeed(params)).toBe(previewSeed(params));
  expect(guestPreview('L2', [], '1')).toBeUndefined();
});

it('reproduces selections, timings and caps without replacing regulars', () => {
  for (const d of LEVELS.filter(d => ['L1', 'B2'].includes(d.label))) {
    const places = [...galleryPlaces(d), ...diningPlaces(d)];
    const make = (seed: string) => guestPreview(d.label, places, seed)!;
    const layout = (seed: string) => [...make(seed).slots.keys()].map(p => p.asset);
    expect(make('1').slots).toEqual(make('1').slots);
    expect(layout('1')).not.toEqual(layout('2'));
    for (let i = 0; i < 100; i++) {
      const { slots, pending } = make(String(i));
      expect(slots.size).toBe(d.label === 'L1' ? 5 : 3);
      for (const p of slots.keys()) {
        expect(p.stroll).toBeDefined();
        expect(pending.filter(other => other.asset === p.asset)).toHaveLength(1);
      }
      for (const p of places.filter(p => !p.stroll || ['student-mai', 'uncle-hai'].includes(p.asset))) {
        expect(pending).toContain(p);
        expect(slots.has(p)).toBe(false);
      }
    }
  }
});

it('holds arrivals and departures until the route edge is outside the camera', () => {
  const preview = guestPreview('B2', diningPlaces(LEVELS[0]), '1')!;
  const [[p, slot]] = preview.slots;
  const camera = new PerspectiveCamera(70, 1, 0.1, 100);
  const root = new Group();
  root.visible = false;
  root.position.set(p.x, 0, p.z);
  camera.position.set(p.x, 1, p.z + 6);
  const frame = (yaw: number) => {
    camera.rotation.y = yaw;
    preview.frame(camera);
    preview.gate(p, root, false);
    return root.visible;
  };
  expect(frame(Math.PI)).toBe(false);
  slot.remaining = 0;
  expect(frame(0)).toBe(false);
  expect(frame(Math.PI)).toBe(true);
  slot.remaining = 0;
  expect(frame(0)).toBe(true);
  root.position.x += 1;
  expect(frame(Math.PI)).toBe(true);
  root.position.x = p.x;
  expect(frame(Math.PI)).toBe(false);
});
