import * as T from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { AddKit } from './assemblies';
import { familyCase } from './familyFloor';
import { hangingRange } from './apparel';
import { Atelier, discardBatch, Finish, locate, yawOf } from './atelier';
import { casework } from './casework';
import { interiorScheme } from './shopStyles';
import { teaCeiling, teaItem } from './teaShop';
import { campaignLibrary } from './campaigns';
import { floorPlan, furnishingAt, rotated } from './fit';
import { bindings, botanical, drinkCard, jacket, phucCupBadge, printFolio, volumes } from './folio';
import { storeFront } from './storeFront';
import { bookItem, distantBooks } from './bookShop';
import { makeShoe } from './footwear';
import { brackets, galleryPlants } from './galleryPlants';
import { includes, point, project } from './geometry';
import { hallLightField, hasShowroomLighting, makeHallLighting } from './hallLighting';
import { watchTray } from './horology';
import { leatherGoods } from './leather';
import { createCentreMotion } from './motion';
import { frameTray } from './optics';
import { ATRIUM, GROUND, LEVELS, ORIGIN_X, ORIGIN_Z, type Deck } from './plan';
import { makeStudio } from './studio';
import { hasVanity, shadeRange } from './vanity';

const b1 = LEVELS[1],
  l2 = LEVELS[3];
const signed = [b1, l2].flatMap((d) => floorPlan(d).rooms.filter((r) => hasVanity(r.s)));
function boxOf(build: (a: Atelier) => void) {
  const a = new Atelier(),
    mat = new T.ShaderMaterial();
  build(a);
  const scene = a.emit(new T.Group(), { solid: mat, clear: mat, shadow: mat }, 'gallery product');
  const box = new T.Box3().setFromObject(scene, true);
  discardBatch(scene);
  mat.dispose();
  return box;
}
function canvasStub() {
  const ctx = new Proxy(
    {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      measureText: (s: string) => ({ width: s.length * 14 }),
    },
    { get: (t, key) => Reflect.get(t, key) ?? (() => {}) },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation((() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext);
}

it('keeps L4 book runs inside the atlas and clear of the shelf or rail above', () => {
  for (let n = 0; n < 64; n++) {
    const { crop, height } = bindings(n);
    const row = volumes(Math.floor(n / 16));
    expect(crop[0] >= row[0] && crop[2] <= row[2]).toBe(true);
    expect(crop[1] === row[1] && crop[3] < row[3]).toBe(true);
    expect(height).toBeLessThan(0.248);
    if (n % 16) expect(crop[0]).toBeGreaterThan(bindings(n - 1).crop[2]);
  }
  const stub = canvasStub(), mill = makeStudio(), d = LEVELS[5];
  const { s, items } = floorPlan(d).rooms.find((r) => r.s.id === 'L4-14')!;
  const parent = new T.Group();
  try {
    for (const kind of ['wall', 'cabinet']) {
      const item = items.find((i) => i.kind === kind)!;
      const a = new Atelier();
      const distant = boxOf((parts) => distantBooks(parts, item, d.y));
      expect(distant.min.y).toBeCloseTo(d.y, 4);
      expect(distant.max.y - d.y).toBeLessThanOrEqual(kind === 'wall' ? 2.461 : 1.27);
      bookItem({ a, s, y: d.y, soffit: d.soffit, mill, st: interiorScheme(s), put: () => {} }, item);
      const group = a.emit(parent, mill.floor(d), 'printed stock');
      const solid = group.children.find((o) => o instanceof T.Mesh && o.material === mill.floor(d).solid) as T.Mesh;
      const { position, traits } = solid.geometry.attributes;
      const wall = kind === 'wall';
      const depths = new Set<number>();
      let clearance = Infinity;
      for (let i = 0; i < position.count; i++) {
        if (traits.getX(i) !== Finish.insert) continue;
        const y = position.getY(i) - d.y;
        if (y > (wall ? 2.4 : 0.77)) continue;
        const pitch = wall ? 0.318 : 0.292;
        const bottom = wall ? 0.343 : 0.174;
        const row = Math.floor((y - bottom) / pitch);
        const underside = wall && row === 5 ? 2.219 : bottom + (row + 1) * pitch - (wall ? 0.02 : 0.0175);
        clearance = Math.min(clearance, underside - y);
        if (row === 0) {
          const [, z] = project(item.b, position.getX(i), position.getZ(i));
          depths.add(Math.round(Math.abs(z) * 1000));
        }
      }
      expect(depths.size).toBeGreaterThan(3);
      expect(clearance).toBeGreaterThan(0.006);
    }
  } finally {
    discardBatch(parent);
    mill.dispose();
    stub.mockRestore();
  }
});

it('keeps the L4 cup fallback and retires late badge uploads with their own atlas', () => {
  const pending: { onload?: (() => void) | null }[] = [];
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null;
    constructor() { pending.push(this); }
  });
  const fillText = vi.fn(), drawImage = vi.fn();
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    (function (this: HTMLCanvasElement) {
      return new Proxy({
        canvas: this, fillText, drawImage, createLinearGradient: () => ({ addColorStop: () => {} }),
      }, { get: (t, key) => Reflect.get(t, key) ?? (() => {}) });
    }) as unknown as typeof HTMLCanvasElement.prototype.getContext,
  );
  const library = campaignLibrary(printFolio);
  try {
    const release = library.acquire(), last = library.acquire();
    const map = library.sampler.value!, oldVersion = map.version;
    const words = fillText.mock.calls.map(([s]) => s);
    for (const word of ['PHÚC', 'LƯỜI', 'P H Ú C   L Ư Ờ I']) expect(words.filter((s) => s === word)).toHaveLength(4);
    for (const drink of ['Trà sen', 'Trà đào', 'Bạc xỉu', 'Trà xanh']) expect(words).toContain(drink);
    expect(words).not.toContain('MỘC');
    expect(drawImage).not.toHaveBeenCalled();
    const late = pending[0].onload!;
    release();
    expect(pending[0].onload).toBe(late);
    last();
    expect(pending[0].onload).toBeNull();
    const leave = library.acquire(), current = library.sampler.value!, initial = current.version;
    late();
    expect(drawImage).not.toHaveBeenCalled();
    expect(map.version).toBe(oldVersion);
    expect(current.version).toBe(initial);
    pending[1].onload!();
    expect(current.version).toBe(initial + 1);
    expect(drawImage).toHaveBeenCalledTimes(4);
    for (const [i, call] of drawImage.mock.calls.entries()) {
      const [, , , , , x, y, w, h] = call;
      const [l, bottom, r, top] = drinkCard(i);
      expect(x >= l * 1024 && x + w <= r * 1024).toBe(true);
      expect(y >= (1 - top) * 1024 && y + h <= (1 - bottom) * 1024).toBe(true);
      if (i === 0) {
        const [u, v, endU, endV] = phucCupBadge;
        expect(x >= u * 1024 && x + w <= endU * 1024).toBe(true);
        expect(y >= (1 - endV) * 1024 && y + h <= (1 - v) * 1024).toBe(true);
      }
    }
    leave();
  } finally {
    library.dispose();
    canvas.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('hangs the approved pair just below the middle L4 lintel with headroom', () => {
  const stub = canvasStub(), mill = makeStudio(), d = LEVELS[5];
  const garment = vi.spyOn(mill.print, 'unicoolGarment'), mark = vi.spyOn(mill.print, 'unicool');
  try {
    // The mock font measures three glyphs as 42 pixels. The old 2048-square
    // sheet added six pixels of padding and inset each UV edge by one pixel.
    const sign = new Atelier(), face = vi.spyOn(sign, 'face');
    mill.print.sign(sign, floorPlan(d).rooms[0].s.front, 0, 1, 0, 4, 0.5, 'NẾP');
    expect(face.mock.calls[0][4]).toBeCloseTo(0.5 * 1.35 * (46 / 36), 6);

    const portals = floorPlan(d).rooms.filter(({ s }) => s.form === 'portal');
    expect(portals.map(({ s }) => s.id)).toEqual(['L4-09', 'L4-10', 'L4-11']);
    for (const close of [false, true]) {
      for (const room of portals) storeFront(new Atelier(), d, room, mill, close);
      for (const method of [garment, mark]) {
        expect(method).toHaveBeenCalledTimes(1);
        const [, b, u, y, v, h] = method.mock.calls[0];
        expect(b).toBe(portals[1].s.front);
        expect(u).toBe(method === garment ? 0.27 : -0.27);
        const lintel = Math.min(d.soffit - d.y - 0.71, 3.24);
        expect(y - h / 2 - d.y).toBeGreaterThan(2.69);
        expect(y + h / 2 - d.y).toBeLessThan(lintel - 0.04);
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(0.2);
        method.mockClear();
      }
    }
  } finally {
    mill.dispose();
    stub.mockRestore();
  }
});

it('keeps the two L4 gift displays inside each existing fitting and on their supports', () => {
  const stub = canvasStub(), mill = makeStudio(), d = LEVELS[5];
  const studio = mill.floor(d);
  const bounds = new Map<string, T.Box3>();
  const styles = new Set<number>();
  const posters = vi.spyOn(mill.print, 'poster');
  const signs = vi.spyOn(mill.print, 'suppliedSign');
  try {
    for (const id of ['L4-12', 'L4-13']) {
      const room = floorPlan(d).rooms.find((r) => r.s.id === id)!;
      const { s } = room, st = interiorScheme(s);
      for (const item of room.items) {
        if (item.kind !== 'wall' && item.kind !== 'plinth' && item.kind !== 'cash') continue;
        const a = new Atelier();
        const supports: T.Vector3[] = [];
        const put: AddKit = (key, build, b, u, at, v, w = 1, h = 1, depth = 1, turn = 0) => {
          if (!bounds.has(key)) bounds.set(key, boxOf(build));
          const pos = locate(b, u, at, v);
          const mat = new T.Matrix4().makeRotationY(yawOf(b) + turn);
          mat.scale(new T.Vector3(w, h, depth)).setPosition(...pos);
          const box = bounds.get(key)!.clone().applyMatrix4(mat);
          expect(box.min.y, key).toBeCloseTo(at, 5);
          for (const x of [box.min.x, box.max.x]) for (const z of [box.min.z, box.max.z]) {
            const [across, along] = project(item.b, x, z);
            expect(Math.abs(across), key).toBeLessThan(item.b.width / 2);
            expect(Math.abs(along), key).toBeLessThan(item.depth / 2);
          }
          supports.push(new T.Vector3(...pos));
        };
        casework({ a, s, st, put, mill, y: d.y, soffit: d.soffit }, room, item);
        const group = a.emit(new T.Group(), studio, 'test case');
        try {
          const mesh = group.children.find((o) => o instanceof T.Mesh && o.material === studio.solid) as T.Mesh;
          const { traits } = mesh.geometry.attributes;
          for (let j = 0; j < traits.count; j++) styles.add(traits.getX(j));
          const down = new T.Vector3(0, -1, 0);
          for (const p of supports) {
            p.y += 0.002;
            const hit = new T.Raycaster(p, down, 0, 0.004).intersectObject(mesh, false)[0];
            expect(hit?.distance, id + ' at ' + p.toArray()).toBeCloseTo(0.002, 4);
          }
        } finally {
          discardBatch(group);
        }
      }
    }
    expect(posters).not.toHaveBeenCalled();
    expect(signs.mock.calls.map(([id]) => id)).toContain('L4-12');
    expect(signs.mock.calls.map(([id]) => id)).toContain('L4-13');
    expect(styles.has(Finish.displayBack)).toBe(true);
    expect(bounds.has('L4 window cups')).toBe(true);
    expect(bounds.has('L4 porcelain service 0')).toBe(true);
    expect(bounds.has('L4 porcelain service 3')).toBe(true);
    expect(bounds.has('L4 radio 0')).toBe(true);
    expect(bounds.has('L4 cartons 0')).toBe(true);
  } finally {
    mill.dispose();
    stub.mockRestore();
  }
});

it('fits the sealed L4 pastry trays below the next glass shelf', () => {
  const stub = canvasStub(), mill = makeStudio(), d = LEVELS[5];
  const { s, items } = floorPlan(d).rooms.find((r) => r.s.id === 'L4-16')!;
  const counter = items.find((i) => i.kind === 'counter')!;
  const heights = new Map<string, T.Box3>();
  let n = 0;
  try {
    const put: AddKit = (key, build, b, u, y, v) => {
      if (b !== counter.b || !key.endsWith('tray')) return;
      if (!heights.has(key)) heights.set(key, boxOf(build));
      const box = heights.get(key)!;
      const row = Math.round((y - d.y - 1.058 - 0.12) / 0.237);
      const shelf = d.y + 1.058 + 0.109 + 0.237 * row;
      expect(y + box.min.y - shelf).toBeCloseTo(0.011, 4);
      expect(y + box.max.y).toBeLessThan(shelf + 0.237 - 0.0085);
      expect(Math.abs(v) + box.max.z).toBeLessThan(0.36);
      expect(u).toBeLessThan(0);
      n++;
    };
    const a = new Atelier();
    teaItem({ a, s, y: d.y, soffit: d.soffit, mill, st: interiorScheme(s), put }, counter);
    expect(n).toBe(10);
    expect(heights.size).toBe(2);
    const group = a.emit(new T.Group(), mill.floor(d), 'drink badges');
    const mesh = group.children.find((o) => o instanceof T.Mesh && o.material === mill.floor(d).solid) as T.Mesh;
    const { position, traits, uv } = mesh.geometry.attributes;
    const counts = [0, 0, 0, 0];
    for (let j = 0; j < position.count; j++) {
      const y = position.getY(j) - d.y - 1.058;
      if (traits.getX(j) !== Finish.insert || y < 0.06 || y > 0.094) continue;
      const [u, v] = project(counter.b, position.getX(j), position.getZ(j));
      const k = Math.round((u + 0.696) / 0.193);
      const x = u + 0.696 - k * 0.193, z = v + 0.168 - 0.096 * (k % 2);
      const angle = 2 * Math.PI / 11;
      const normal = (Math.floor(Math.atan2(z, x) / angle) + 0.5) * angle;
      const radial = (0.041 + ((y - 0.046) * 0.006) / 0.065) * Math.cos(angle / 2);
      const clearance = x * Math.cos(normal) + z * Math.sin(normal) - radial;
      expect(clearance > 0.0004 && clearance < 0.001).toBe(true);
      expect(uv.getX(j)).toBeGreaterThanOrEqual(phucCupBadge[0]);
      expect(uv.getX(j)).toBeLessThanOrEqual(phucCupBadge[2]);
      counts[k]++;
    }
    expect(counts).toEqual([12, 12, 12, 12]);
    discardBatch(group);
  } finally {
    mill.dispose();
    stub.mockRestore();
  }
});

it('keeps the tea lounge lettering in front of the booth pilasters and top rail', () => {
  const stub = canvasStub(),
    mill = makeStudio();
  const d = LEVELS[5];
  const { s, items } = floorPlan(d).rooms.find((r) => r.s.id === 'L4-15')!;
  const a = new Atelier();
  const root = new T.Group();
  try {
    teaCeiling(a, d, s, mill.print);
    const ctx = { a, s, y: d.y, soffit: d.soffit, mill, st: interiorScheme(s), put: () => {} };
    for (const item of items) if (item.kind === 'booth') teaItem(ctx, item);
    const group = a.emit(root, mill.floor(d), 'tea fascia');
    const solid = group.children.find((o) => o instanceof T.Mesh && o.material === mill.floor(d).solid) as T.Mesh;
    const { position, traits } = solid.geometry.attributes;
    const bound = new T.Box3();
    for (let i = 0; i < position.count; i++) {
      if (traits.getX(i) === Finish.sign) bound.expandByPoint(new T.Vector3().fromBufferAttribute(position, i));
    }
    expect(bound.isEmpty()).toBe(false);
    const step = new T.Vector3(-s.front.dz, 0, s.front.dx);
    // Probe the upper and lower part of every 5% of the printed face
    // from the seating side, including the joints between booths.
    const ray = new T.Raycaster();
    for (let j = 1; j < 20; j++)
      for (const v of [0.17, 0.5, 0.86]) {
        const target = bound.min.clone().lerp(bound.max, j / 20);
        target.y = T.MathUtils.lerp(bound.min.y, bound.max.y, v);
        ray.set(target.clone().addScaledVector(step, -1.3), step);
        const first = ray.intersectObject(solid, false)[0];
        expect(first?.distance).toBeCloseTo(1.3, 3);
        expect(traits.getX(first.face!.a)).toBe(Finish.sign);
      }
  } finally {
    discardBatch(root);
    mill.dispose();
    stub.mockRestore();
  }
});

it('fits L3 window stock inside the blockers and places the bases on solid shelves', () => {
  const stub = canvasStub(),
    mill = makeStudio(),
    d = LEVELS[4];
  const samples = new Map<string, T.Box3>();
  const parent = new T.Group(),
    ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0);
  let checks = 0;
  try {
    for (const room of floorPlan(d).rooms) {
      const { s } = room;
      if (!['toys', 'bedding', 'home', 'sport', 'shoes', 'kids'].includes(s.use)) continue;
      for (const item of room.items) {
        const a = new Atelier(),
          feet: T.Vector3[] = [];
        const put: AddKit = (key, build, b, u, y, v, sx = 1, sy = 1, sz = 1, yaw = 0) => {
          if (!/^(L3 |Last |Warm-up |Drape )/.test(key)) return;
          if (!samples.has(key)) samples.set(key, boxOf(build));
          const { min, max } = samples.get(key)!;
          const at = rotated(b, u, v, 1, -yaw);
          for (const x of [min.x, max.x])
            for (const z of [min.z, max.z]) {
              const [x0, z0] = point(at, x * sx, z * sz);
              const [du, dv] = project(item.b, x0, z0);
              if (Math.abs(du) > item.b.width / 2 || Math.abs(dv) > item.depth / 2)
                throw Error('Overhang ' + [s.id, item.number, key, du, dv]);
            }
          if (!key.startsWith('Drape ')) feet.push(new T.Vector3(at.x, y + min.y * sy + 0.003, at.z));
        };
        familyCase({ a, s, st: interiorScheme(s), y: d.y, soffit: d.soffit, mill, put }, room, item);
        if (!feet.length) continue;
        const scene = a.emit(parent, mill.floor(d), 'shelf');
        const body = scene.children.find((m) => m instanceof T.Mesh && m.material === mill.floor(d).solid)!;
        for (const p of feet) {
          ray.set(p, down);
          const hit = ray.intersectObject(body, false)[0];
          if (!hit || Math.abs(hit.distance - 0.003) > 0.0001)
            throw Error('Unsupported ' + [s.id, item.number, p.x, p.y, p.z, hit?.distance]);
          checks++;
        }
        discardBatch(scene);
        scene.removeFromParent();
      }
    }
    expect(checks).toBeGreaterThan(500);
  } finally {
    discardBatch(parent);
    mill.dispose();
    stub.mockRestore();
  }
});

describe('B1 and L2 trading galleries', () => {
  it('locates concessions on their surveyed frontages and keeps their counters solid before any mesh is loaded', () => {
    expect(signed.map((r) => r.s.name)).toEqual(['MÀU', 'BỘT', 'MÁT']);
    const motion = createCentreMotion(furnishingAt);
    for (const d of [b1, l2]) {
      for (const { s, items } of floorPlan(d).rooms) {
        if (!['MẮT', 'ANN', 'KẺ', 'SÁNG', 'MÀU', 'BỘT', 'DÁNG', 'MÚI', 'SEN', 'MÁT'].includes(s.name)) continue;
        for (const i of items) {
          const [x, z] = point(i.b, 0, 0);
          expect(motion.canStand(d, x, z, d.y), s.name + ' ' + i.kind).toBe(false);
          expect(motion.hooks.checkpoint(x + ORIGIN_X, d.y, z + ORIGIN_Z)).toBe(false);
        }
      }
    }
    motion.dispose();
  });
  it('keeps the public walk and selected indoor save points clear with the display sectors retired', () => {
    const motion = createCentreMotion(furnishingAt);
    const visit = (d: Deck, points: number[][]) => {
      for (let j = 1; j < points.length; j++) {
        const [x0, z0] = points[j - 1],
          [x1, z1] = points[j];
        const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.09);
        for (let k = 0; k <= n; k++) {
          const x = x0 + ((x1 - x0) * k) / n,
            z = z0 + ((z1 - z0) * k) / n;
          if (!motion.hooks.checkpoint(x + ORIGIN_X, d.y, z + ORIGIN_Z)) throw Error('Blocked ' + [d.label, x, z]);
        }
      }
    };
    visit(b1, [
      [-3.2, 0.72],
      [-3.2, 5.04],
      [-14.83, 5.04],
      [-14.83, 1.23],
      [-14.83, 5.04],
      [-23.11, 5.04],
      [-23.11, 11.85],
      [-26.77, 11.85],
    ]);
    visit(l2, [
      [-2, 11.8],
      [-1.76, 5.25],
      [-20.21, 5.25],
      [-20.21, 1.394],
      [-20.21, 4.94],
      [-24.28, 4.94],
    ]);
    motion.dispose();
  });
  it('keeps the bottoms of optical trays, handbags and samples exactly on their supports', () => {
    for (let i = 0; i < 4; i++) {
      const b = boxOf((a) => frameTray(a, i));
      expect(b.min.y).toBeCloseTo(0, 5);
      expect(b.max.y).toBeLessThan(0.092);
      expect(b.max.x).toBeLessThan(0.525);
      expect(-b.min.z).toBeLessThan(0.11);
    }
    for (let i = 0; i < 8; i++) {
      const b = boxOf((a) => leatherGoods(a, i));
      expect(b.min.y).toBeCloseTo(0, 5);
      expect(b.max.y).toBeLessThan(0.432);
      expect(b.max.x).toBeLessThan(0.205);
      expect(-b.min.z).toBeLessThan(0.123);
    }
    for (const p of ['MÀU', 'MÁT', 'BỘT'] as const) {
      const b = boxOf((a) => shadeRange(a, p));
      expect(b.min.y).toBeCloseTo(0, 5);
      expect(b.max.x).toBeLessThan(0.425);
      expect(b.max.y).toBeLessThan(0.492);
    }
  });
  it('fits the watch trays and hanging ranges within the case depth and overhead rail', () => {
    for (let i = 0; i < 3; i++) {
      const b = boxOf((a) => watchTray(a, i));
      expect(b.min.y).toBeCloseTo(0, 5);
      expect(b.max.x).toBeLessThan(0.367);
      expect(b.max.z).toBeLessThan(0.142);
      expect(b.max.y).toBeLessThan(0.308);
    }
    for (let i = 0; i < 4; i++) {
      const b = boxOf((a) => hangingRange(a, i));
      expect(b.min.y).toBeGreaterThan(-1.3);
      expect(b.max.y).toBeLessThan(0.023);
      expect(Math.max(b.max.z, -b.min.z)).toBeLessThan(0.33);
      expect(Math.max(b.max.x, -b.min.x)).toBeLessThan(0.499);
    }
  });
  it('keeps footwear rooted on its shelf with matching space inside the two-sided shoe case', () => {
    for (let i = 0; i < 6; i++) {
      const box = boxOf((a) => makeShoe(a, i));
      expect(box.min.y).toBeCloseTo(0, 5);
      expect(box.max.y).toBeLessThan(0.155);
      expect(box.max.y).toBeGreaterThan(0.09);
      expect(box.max.x - box.min.x).toBeCloseTo(0.297, 3);
      expect(box.max.z - box.min.z).toBeLessThan(0.12);
    }
    const sang = floorPlan(l2).rooms.find((r) => r.s.id === 'L2-25')!;
    expect(sang.items.map((i) => i.kind)).toEqual(Array(5).fill('wall'));
    expect(sang.items.every((i) => i.depth > 0.701)).toBe(true);
  });

  it('supports the planted troughs on the well side of the L2 rail and keeps the landing clear', () => {
    const motion = createCentreMotion(furnishingAt);
    for (const b of brackets) {
      for (const u of [-0.5, 0, 0.5]) {
        const [x, z] = point(b, b.width * u, 0.05);
        expect(includes(ATRIUM, x, z)).toBe(true);
        expect(motion.canStand(l2, x, z, l2.y)).toBe(false);
      }
    }
    expect(motion.canStand(l2, -1.79, 11.78, l2.y)).toBe(true);
    const a = new Atelier();
    galleryPlants(a, l2.y);
    expect(a.triangles).toBeLessThan(11000);
    motion.dispose();
  });
  it('uses one deferred print texture across a vertical transition and retires it with its last user', () => {
    const stub = canvasStub(),
      lib = campaignLibrary();
    try {
      expect(lib.sampler.value).toBeNull();
      const leaveB1 = lib.acquire(),
        sheet = lib.sampler.value!;
      const dispose = vi.fn();
      sheet.addEventListener('dispose', dispose);
      const leaveL2 = lib.acquire();
      leaveB1();
      leaveB1();
      expect(lib.sampler.value).toBe(sheet);
      expect(dispose).not.toHaveBeenCalled();
      leaveL2();
      expect(dispose).toHaveBeenCalledTimes(1);
      expect(lib.sampler.value).toBeNull();
    } finally {
      lib.dispose();
      stub.mockRestore();
    }
  });
  it('disposes the SÓNG sheet independently of the two adjacent floors', () => {
    const stub = canvasStub(),
      mill = makeStudio();
    try {
      const [l2, l3, l4] = [3, 4, 5].map((k) => mill.floor(LEVELS[k]).solid.uniforms.uInsert);
      expect(l3.value).toBeNull();
      const leave = mill.sport.acquire();
      expect(l3.value?.image.width).toBe(1024);
      expect(l2.value).toBeNull();
      expect(l4.value).toBeNull();
      leave();
      expect(l3.value).toBeNull();
    } finally {
      mill.dispose();
      stub.mockRestore();
    }
  });
  it('loads original jacket and tea art only on L4 and releases it separately', () => {
    const stub = canvasStub(),
      mill = makeStudio();
    try {
      const books = mill.floor(LEVELS[5]).solid.uniforms;
      const clothing = mill.floor(l2).solid.uniforms;
      expect(books.uInsert.value).toBeNull();
      const release = mill.folio.acquire();
      expect(books.uInsert.value?.image.width).toBe(1024);
      expect(clothing.uInsert.value).toBeNull();
      const leave = mill.campaigns.acquire();
      expect(books.uInsert.value).not.toBe(clothing.uInsert.value);
      release();
      expect(books.uInsert.value).toBeNull();
      expect(clothing.uInsert.value).not.toBeNull();
      leave();
      const crops = [
        ...Array.from({ length: 24 }, (_, i) => jacket(i)),
        ...Array.from({ length: 4 }, (_, i) => drinkCard(i)),
        ...Array.from({ length: 4 }, (_, i) => volumes(i)),
        botanical(0),
        botanical(1),
      ];
      for (let i = 0; i < crops.length; i++) {
        const [x, y, right, top] = crops[i];
        expect(x > 0 && y > 0 && right < 1 && top < 1 && x < right && y < top).toBe(true);
        for (const [x0, y0, x1, y1] of crops.slice(i + 1))
          expect(x1 < x || right < x0 || y1 < y || top < y0).toBe(true);
      }
    } finally {
      mill.dispose();
      stub.mockRestore();
    }
  });
  it('owns independent contact and planar reflection maps while L1 is resident', () => {
    expect(LEVELS.filter(hasShowroomLighting).map((d) => d.label)).toEqual(['B1', 'L2']);
    const stub = canvasStub(),
      mill = makeStudio();
    try {
      const active = [b1, l2].map((d) => makeHallLighting(new T.Group(), mill.floor(d), mill, true, d));
      const base = mill.floor(GROUND).solid.uniforms;
      expect(base.uHall).toBe(mill.common.uHall);
      expect(base.uHall.value).toBeNull();
      const left = mill.floor(b1).solid.uniforms,
        right = mill.floor(l2).solid.uniforms;
      for (const key of ['uHall', 'uMirror', 'uMirrorMatrix', 'uReflect', 'uReflectY']) {
        expect(left[key]).not.toBe(right[key]);
        expect(left[key]).not.toBe(base[key]);
      }
      expect(left.uHall.value.image.width).toBe(528);
      expect(left.uReflectY.value).toBe(b1.y);
      expect(right.uReflectY.value).toBe(l2.y);
      active[0].dispose();
      expect(left.uHall.value).toBeNull();
      expect(right.uHall.value).not.toBeNull();
      active[1].dispose();
      expect(right.uHall.value).toBeNull();
    } finally {
      mill.dispose();
      stub.mockRestore();
    }
  });
  it('falls off between a fixture and the walking aisle on each floor', () => {
    for (const [d, x, z, p, q] of [
      [b1, -15.11, 7.56, -15, 4.8],
      [l2, -21.74, 0.62, -23.48, 4.6],
    ] as const) {
      const map = hallLightField(d);
      const at = (x: number, z: number) =>
        (map.image.data as Uint8Array)[(Math.floor((z + 48) * 4) * map.image.width + Math.floor((x + 96) * 4)) * 4];
      expect(at(x, z)).toBeGreaterThan(at(p, q));
      map.dispose();
    }
  });
});


it('uses DIPTIC artwork only on its two existing fragrance campaign bays', () => {
  const stub = canvasStub(), mill = makeStudio();
  const panels = vi.spyOn(mill.print, 'suppliedSign');
  const posters = vi.spyOn(mill.print, 'poster');
  const room = floorPlan(GROUND).rooms.find((r) => r.s.id === 'L1-16')!;
  try {
    expect(room.s).toMatchObject({ id: 'L1-16', use: 'perfume', name: 'MOUSSE', displayName: 'DIPTIC' });
    for (const item of room.items) {
      const a = new Atelier();
      casework({ a, s: room.s, st: interiorScheme(room.s), mill, y: GROUND.y, soffit: GROUND.soffit, put: () => {} }, room, item);
    }
    expect(posters).not.toHaveBeenCalled();
    expect(panels.mock.calls.map(([id]) => id)).toEqual(['L1-16', 'L1-16']);
  } finally {
    mill.dispose();
    stub.mockRestore();
  }
});
