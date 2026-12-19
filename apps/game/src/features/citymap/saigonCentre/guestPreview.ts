import { Frustum, Matrix4, Sphere } from 'three';
import type { Group, PerspectiveCamera } from 'three';
import type { Place } from './galleryPeople';

export function previewSeed(query: URLSearchParams) {
  if (query.get('debug') !== '1' || query.get('guestPreview') !== '1') return;
  return query.get('guestSeed') ?? (sessionSeed ??= crypto.getRandomValues(new Uint32Array(1))[0].toString());
}

let sessionSeed: string | undefined;

export function guestPreview(deck: string, places: Place[], seed?: string) {
  if (seed === undefined || (deck !== 'L1' && deck !== 'B2')) return;
  let state = 2166136261;
  for (const c of deck + seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  const pool = places.filter(p => p.stroll && !['student-mai', 'uncle-hai', 'aunt-lan'].includes(p.asset));
  const fixed = places.filter(p => !pool.includes(p));
  const used = new Set(fixed.map(p => p.asset));
  const slots = new Map<Place, { delay: number; stay: number; active: boolean; remaining: number }>();
  const cap = deck === 'L1' ? 5 : 3;
  while (pool.length && slots.size < cap) {
    const [p] = pool.splice(Math.floor(random() * pool.length), 1);
    if (used.has(p.asset)) continue;
    used.add(p.asset);
    const delay = 1 + random() * 5;
    slots.set(p, { delay, stay: 16 + random() * 12, active: false, remaining: delay });
  }
  const view = new Frustum(), matrix = new Matrix4(), body = new Sphere();
  function frame(camera: PerspectiveCamera) {
    camera.updateWorldMatrix(true, false);
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  }
  function gate(p: Place, root: Group, retiring: boolean) {
    const slot = slots.get(p)!;
    const atEdge = Math.hypot(root.position.x - p.x, root.position.z - p.z) < 0.05;
    if (!retiring && (!atEdge || slot.remaining > 0)) return;
    root.getWorldPosition(body.center);
    body.center.y += p.height / 2;
    body.radius = 1.45;
    if (view.intersectsSphere(body)) return;
    slot.active = !retiring && !slot.active;
    slot.remaining = slot.active ? slot.stay : slot.delay;
    root.visible = slot.active;
  }
  return { slots, pending: [...fixed, ...slots.keys()], frame, gate };
}
