import * as T from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { windowModel } from './collection';
import { tester } from './cosmetics';
import { arcadeShelf, entryReturn, leLoiWindow } from './arcade';
import { floorPlan, facesVoid, furnishingAt } from './fit';
import { hallLightField, makeHallLighting } from './hallLighting';
import { createCentreMotion } from './motion';
import { pedestal } from './facade';
import { ENTRANCES, GROUND, LEVELS, ORIGIN_X, ORIGIN_Z, PAVING_Y, STREET, toWorld } from './plan';
import { point } from './geometry';
import { slab } from './structure';
import type { Mill } from './studio';
import { interiorScheme } from './shopStyles';
import { collectionWindow } from './windowDisplay';
import { casework, type Joinery } from './casework';

const rooms = floorPlan(GROUND).rooms;
const material = new T.ShaderMaterial();
const studio = { solid: material, clear: material, shadow: material };

function bounds(build: (a: Atelier) => void) {
  const a = new Atelier();
  build(a);
  const group = a.emit(new T.Group(), studio, 'sample');
  const mesh = group.children.find((m) => m.name.endsWith('solid')) as T.Mesh;
  const box = mesh.geometry.boundingBox!.clone();
  const points = mesh.geometry.getAttribute('position');
  const feet = new Set<number>();
  for (let i = 0; i < points.count; i++) if (Math.abs(points.getY(i)) < 1e-6) feet.add(Math.sign(points.getX(i)));
  discardBatch(group);
  return { box, feet };
}

describe('Lê Lợi walk and L1 shop windows', () => {
  it('leaves a single laminated canopy and an unobstructed fanlight over the Lê Lợi doors', () => {
    const { line: b } = ENTRANCES.find((e) => e.id === 'le-loi')!;
    const a = new Atelier();
    const print = { sign: () => {}, poster: () => {}, suppliedSign: () => {} };
    pedestal(a, { print } as unknown as Mill);
    const pane = new T.ShaderMaterial({ side: T.DoubleSide });
    const group = a.emit(new T.Group(), { ...studio, solid: pane, clear: pane }, 'gate');
    const inward = new T.Vector3(-b.dz, 0, b.dx);
    const up = new T.Vector3(0, 1, 0);
    try {
      // Sample all six bays between the tie rods, away from the two lamp tracks.
      for (const u of [-4.73, -3.45, -1.06, 1.06, 3.45, 4.73]) {
        const [x, z] = point(b, u, -1.31);
        const canopy = new T.Raycaster(new T.Vector3(x, GROUND.y + 3, z), up, 0, 1.5).intersectObject(group);
        expect(canopy).toHaveLength(1);
        expect(canopy[0].object.name).toBe('gate-clear');
        expect(canopy[0].point.y).toBeCloseTo(4.706, 4);
      }
      for (const u of [-3.13, -2.59, -0.82, 0.82, 2.59, 3.13]) {
        const [x, z] = point(b, u, -1.31);
        const eye = new T.Vector3(x, GROUND.y + 4.71, z);
        const behind = new T.Raycaster(eye, inward, 0, 1.5).intersectObject(group);
        expect(behind).toHaveLength(1);
        expect(behind[0].object.name).toBe('gate-clear');
        const front = new T.Raycaster(eye, inward.clone().negate(), 0, 1.8).intersectObject(group);
        expect(front[0].object.name).toBe('gate-solid');
      }
    } finally {
      discardBatch(group);
      pane.dispose();
    }
  });

  it('keeps the basement wall trim under the Lê Lợi forecourt', () => {
    const lower = LEVELS[STREET - 1];
    const a = new Atelier();
    slab(a, lower);
    const group = a.emit(new T.Group(), studio, 'B1 fascia');
    group.updateMatrixWorld(true);
    for (const distance of [-19, -16, -12, -8]) {
      const [x, z] = point(lower.walls[0], distance, 0.012);
      const ray = new T.Raycaster(new T.Vector3(x, 2, z), new T.Vector3(0, -1, 0));
      const [hit] = ray.intersectObject(group);
      expect(hit.point.y).toBeGreaterThan(lower.soffit);
      expect(hit.point.y).toBeLessThan(PAVING_Y);
    }
    discardBatch(group);
  });

  it('only dresses the four approved returns and keeps the two public stops solid', () => {
    const returns = rooms.filter(({ s, walls }) => walls.some((w) => entryReturn(s, w.b)));
    expect(returns.map((r) => r.s.name)).toEqual(['MAISON LÉ', 'MÉRIDIEN', 'COLETTE', 'MÂY']);
    const m = createCentreMotion(furnishingAt);
    try {
      for (const [x, from, to, edge] of [
        [-13.38, 4.4, 1.6, 2.84],
        [-7.47, 26.72, 31.45, 30.14],
      ]) {
        const [wx, wz] = toWorld([x, from]);
        const feet = new T.Vector3(wx, GROUND.y, wz);
        expect(m.canStand(GROUND, x, from, GROUND.y)).toBe(true);
        const hit = m.hooks.resolve(wx, to + ORIGIN_Z, feet)!;
        expect(hit.x - ORIGIN_X).toBeCloseTo(x, 5);
        const gap = (hit.z - ORIGIN_Z - edge) * Math.sign(from - to);
        expect(gap).toBeGreaterThanOrEqual(0.26);
        expect(gap).toBeLessThan(0.38);
      }
    } finally {
      m.dispose();
    }
  });

  it('keeps both shoes on each plinth and the posed displays inside their 660 mm recesses', () => {
    const { s, items } = rooms.find((r) => r.s.name === 'GENT')!;
    const st = interiorScheme(s);
    const styles = new Set<string>();
    for (const i of items.filter((i) => i.kind === 'wall' && facesVoid(i.b))) {
      const a = new Atelier();
      const c = {
        a,
        s,
        st,
        y: GROUND.y,
        soffit: GROUND.soffit,
        mill: { print: { sign: vi.fn(), suppliedSign: vi.fn(() => false) } } as unknown as Mill,
        put(key, make, b, u, y, v, sx, sy, sz, angle) {
          styles.add(key);
          const { box, feet } = bounds(make);
          expect(feet.size, key).toEqual(2);
          expect(box.min.y, key).toBeCloseTo(0, 6);
          const placing = new T.Matrix4()
            .makeRotationY(angle ?? 0)
            .scale(new T.Vector3(sx, sy, sz))
            .setPosition(u, y, v);
          const posed = box.applyMatrix4(placing);
          expect(posed.min.z, key).toBeGreaterThan(-i.depth / 2);
          expect(posed.max.z, key).toBeLessThan(i.depth / 2 - 0.055);
          expect(posed.min.x, key).toBeGreaterThan(-b.width / 2);
          expect(posed.max.x, key).toBeLessThan(b.width / 2);
          expect(posed.max.y, key).toBeLessThan(GROUND.y + 2.73);
        },
      } satisfies Joinery;
      collectionWindow(a, s, i, GROUND.y, st, c);
    }
    expect(styles.size).toBe(6);
    for (let style = 0; style < 6; style++) {
      const { box } = bounds((a) => windowModel(a, style));
      expect(box.max.y).toBeCloseTo(1.751, 3);
    }
  });

  it('seats the travel cases on actual MÂY shelves with space above the handles', () => {
    const room = rooms.find(({ s }) => s.name === 'MÂY')!;
    const s = room.s;
    const samples: T.Box3[] = [];
    const a = new Atelier();
    for (const item of room.items.filter((i) => i.kind === 'cabinet')) {
      casework(
        {
          a,
          s,
          st: interiorScheme(s),
          y: GROUND.y,
          soffit: GROUND.soffit,
          mill: {} as Mill,
          put(key, make, b, u, y, v, sx = 1, sy = 1, sz = 1) {
            const { box } = bounds(make);
            const matrix = new T.Matrix4()
              .makeRotationY(yawOf(b))
              .scale(new T.Vector3(sx, sy, sz))
              .setPosition(...locate(b, u, y, v));
            expect(box.min.y, key).toBeCloseTo(0, 6);
            expect(box.min.x, key).toBeGreaterThan(-0.5);
            expect(box.max.x, key).toBeLessThan(0.5);
            expect(Math.max(-box.min.z, box.max.z) * sz, key).toBeLessThan(item.depth * 0.245);
            samples.push(box.applyMatrix4(matrix));
          },
        },
        room,
        item,
      );
    }
    expect(samples.length).toBeGreaterThan(0);
    const group = a.emit(new T.Group(), studio, 'MÂY cabinet');
    group.updateMatrixWorld(true);
    for (const [i, box] of samples.entries()) {
      const centre = box.getCenter(new T.Vector3());
      const shelf = (dir: number) =>
        new T.Raycaster(centre, new T.Vector3(0, dir, 0)).intersectObject(group)[0].point.y;
      expect(Math.abs(box.min.y - shelf(-1))).toBeLessThan(0.001);
      expect(shelf(1) - box.max.y).toBeGreaterThan(0.01);
      expect(samples.slice(0, i).some((prev) => box.intersectsBox(prev))).toBe(false);
    }
    discardBatch(group);
  });

  it('fits both detail tiers inside the street glazing and lobby shelves', () => {
    const print = { sign: vi.fn(), poster: vi.fn(), hourGlancePoster: vi.fn(), suppliedSign: vi.fn(), vuituoiWord: vi.fn() };
    const mill = { print } as unknown as Mill;
    for (const fine of [false, true]) {
      let shelves = 0;
      for (const { s, items } of rooms) {
        if (s.id >= 'L1-01' && s.id <= 'L1-07') {
          const b = axis(0, 0, 0, s.width);
          const { box } = bounds((a) => leLoiWindow(a, s, b, mill, fine));
          expect(box.min.z, s.name).toBeGreaterThan(-0.37);
          expect(box.max.z, s.name).toBeLessThan(-0.025);
          expect(Math.max(box.max.x, -box.min.x), s.name).toBeLessThan(s.width / 2);
        }
        for (const item of items.filter((i) => i.kind === 'wall' && entryReturn(s, i.b))) {
          const b = axis(0, 0, 0, item.b.width);
          const { box } = bounds((a) => arcadeShelf(a, s, b, 0, item.depth, fine));
          expect(Math.max(box.max.z, -box.min.z), s.name).toBeLessThan(item.depth / 2 + 1e-6);
          expect(Math.max(box.max.x, -box.min.x), s.name).toBeLessThan(b.width / 2 + 1e-6);
          shelves++;
        }
      }
      expect(shelves).toBeGreaterThanOrEqual(4);
    }
    expect(print.hourGlancePoster).toHaveBeenCalledTimes(2);
    expect(print.poster).not.toHaveBeenCalled();
    expect(print.suppliedSign.mock.calls.length).toBeGreaterThan(0);
    expect(new Set(print.suppliedSign.mock.calls.map(([id]) => id))).toEqual(new Set(['L1-01','L1-02','L1-04']));
    expect(print.vuituoiWord).toHaveBeenCalledTimes(2);
    expect(print.sign.mock.calls.some(([, , , , , , , label]) => label === 'MÉRIDIEN')).toBe(false);

  });

  it('supports the tester sets at the worktop and clears adjacent slots', () => {
    for (let style = 0; style < 4; style++) {
      const { box } = bounds((a) => tester(a, style, { sign: vi.fn() } as unknown as Mill['print']));
      expect(box.min.y).toBeCloseTo(0, 6);
      expect(Math.max(-box.min.x, box.max.x)).toBeLessThan(0.4);
      expect(Math.max(-box.min.z, box.max.z)).toBeLessThan(0.335);
      expect(box.max.y).toBeLessThan(0.645);
    }
  });

  it('concentrates contact at fixtures and releases the light field with the floor', () => {
    const map = hallLightField();
    const bytes = map.image.data as Uint8Array;
    const read = (x: number, z: number) =>
      bytes[(Math.floor((z + 48) * 6) * map.image.width + Math.floor((x + 96) * 6)) * 4];
    expect(read(-13.38, 1.1)).toBeGreaterThan(read(-10.78, 4.38));
    expect(read(-7.47, 30.51)).toBeGreaterThan(read(-7.47, 26.72));
    map.dispose();
    const mill = {
      common: {
        uHall: { value: null },
        uMirror: { value: null },
        uMirrorMatrix: { value: new T.Matrix4() },
        uNight: { value: 0 },
        uReflect: { value: 0 },
      },
    } as unknown as Mill;
    const pass = makeHallLighting(new T.Group(), studio, mill, true);
    const retired = vi.fn();
    mill.common.uHall.value!.addEventListener('dispose', retired);
    const camera = new T.PerspectiveCamera();
    camera.position.set(490, GROUND.y + 1.62, -29);
    const active = new T.WebGLRenderTarget(16, 16);
    const render = vi.fn().mockImplementationOnce(() => {
      throw Error('render interrupted');
    });
    const target = vi.fn();
    const renderer = {
      getRenderTarget: () => active,
      getActiveCubeFace: () => 0,
      getActiveMipmapLevel: () => 0,
      shadowMap: { needsUpdate: true },
      getClearColor: (c: T.Color) => c.setHex(0x292e28),
      setClearColor: vi.fn(),
      getClearAlpha: () => 0.37,
      setRenderTarget: target,
      render,
      xr: { isPresenting: false },
      autoClear: true,
    } as unknown as T.WebGLRenderer;
    expect(() => pass.draw(renderer, camera)).toThrow('render interrupted');
    expect(target).toHaveBeenLastCalledWith(active, 0, 0);
    expect(renderer.shadowMap.needsUpdate).toBe(true);
    expect(mill.common.uReflect.value).toBe(0);
    expect(mill.common.uMirror.value).toBeNull();
    pass.draw(renderer, camera);
    expect(mill.common.uMirror.value).toBeInstanceOf(T.Texture);
    expect(mill.common.uReflect.value).toBe(1);
    expect(renderer.setClearColor).toHaveBeenLastCalledWith(new T.Color(0x292e28), 0.37);
    pass.draw(renderer, camera);
    expect(render).toHaveBeenCalledTimes(2);
    camera.position.x += 1;
    pass.draw(renderer, camera);
    expect(render).toHaveBeenCalledTimes(3);
    const mirrorRetired = vi.fn();
    const mirror = target.mock.calls[0][0] as T.WebGLRenderTarget;
    mirror.addEventListener('dispose', mirrorRetired);
    pass.dispose();
    active.dispose();
    expect(mirrorRetired).toHaveBeenCalledOnce();
    expect(retired).toHaveBeenCalledOnce();
    expect(mill.common.uHall.value).toBeNull();
    expect(mill.common.uMirror.value).toBeNull();
  });
});
