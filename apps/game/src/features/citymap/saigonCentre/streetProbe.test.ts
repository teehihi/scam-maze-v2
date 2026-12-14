import * as T from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ORIGIN_X, ORIGIN_Z } from './plan';
import { leLoiProbe, type StreetContext } from './streetProbe';
import { makeStudio } from './studio';

function context(): StreetContext {
  return {
    streets: [
      {
        id: 'st-x-400',
        name: 'Lê Lợi',
        klass: 'avenue',
        widthM: 21.2,
        points: [
          [400, -98],
          [400, 45],
        ],
      },
    ],
    buildings: [
      {
        id: 'west',
        district: 'centre',
        x0: 372,
        x1: 386,
        z0: ORIGIN_Z - 8,
        z1: ORIGIN_Z + 8,
        facing: 'e',
        on: 'street',
        kind: 'shop',
        heightM: 21,
        floors: 6,
      },
    ],
    props: [
      { kind: 'tree', x: 411, z: ORIGIN_Z, rot: 0 },
      { kind: 'tree', x: 389, z: ORIGIN_Z - 7, rot: 0 },
      { kind: 'tree', x: 433, z: ORIGIN_Z + 6, rot: 0 },
    ],
  };
}

describe('Lê Lợi reflection', () => {
  it.each([true, false])('registers the two depth planes without moving city objects (compact %s)', (compact) => {
    const city = context();
    const copy = structuredClone(city);
    const { map, planes } = leLoiProbe(city, compact)!;
    try {
      const { width: w, height: h, data } = map.image;
      if (!(data instanceof Uint8Array)) throw Error('Expected RGBA8 street data');
      const at = (z: number, y: number, channel: number) =>
        data[(Math.floor(y * planes.w * h) * w + Math.floor((0.5 + z * planes.z) * w)) * 4 + channel];
      expect(city).toEqual(copy);
      expect(planes.x + ORIGIN_X).toBe(386);
      expect(planes.y + ORIGIN_X).toBe(411);
      expect(at(0, 20, 0)).toBeGreaterThan(0);
      expect(at(0, 22, 0)).toBe(0);
      expect(at(0, 5, 3)).toBeGreaterThan(0);
      expect(at(-7, 5, 2)).toBeGreaterThan(0);
      expect(at(6, 5, 3)).toBe(0);
      expect(at(13, 2, 0)).toBe(0);
      expect(map.colorSpace).toBe(T.NoColorSpace);
      expect(map.minFilter).toBe(T.LinearMipmapLinearFilter);
      expect(data.byteLength).toBeLessThanOrEqual(compact ? 442368 : 1228800);
    } finally {
      map.dispose();
    }
  });
  it('uses the corrected road geometry and omits parks and buildings on the mall side', () => {
    const city = context();
    const b = city.buildings[0];
    city.buildings.push({ ...b, x0: 416, x1: 440, heightM: 45 }, { ...b, x1: 387, heightM: 45, walkable: true });
    city.streets[0].points = [
      [394, -98],
      [394, 45],
    ];
    const probe = leLoiProbe(city, true)!;
    const { data } = probe.map.image;
    if (!(data instanceof Uint8Array)) throw Error('Expected RGBA8 street data');
    expect(data.some((v, i) => i % 4 === 0 && v > 0)).toBe(false);
    probe.map.dispose();
    expect(leLoiProbe({ ...city, streets: [] }, true)).toBeUndefined();
  });
  it('lazily shares one linear texture and retires it with the exterior', () => {
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      (() =>
        new Proxy(
          {
            createLinearGradient: () => ({ addColorStop: () => {} }),
            measureText: (text: string) => ({ width: text.length * 14 }),
          },
          { get: (t, key) => Reflect.get(t, key) ?? (() => {}) },
        )) as unknown as typeof HTMLCanvasElement.prototype.getContext,
    );
    try {
      const mill = makeStudio();
      const { solid, clear } = mill.exterior;
      expect(clear.uniforms.uStreet.value).toBeNull();
      mill.prepareStreet(context(), true);
      const map = clear.uniforms.uStreet.value as T.DataTexture;
      const disposed = vi.fn();
      map.addEventListener('dispose', disposed);
      mill.prepareStreet(context(), true);
      expect(solid.uniforms.uStreet.value).toBe(map);
      mill.update(4, 0.3, 0, 0.5, new T.Vector3(0, 1, 0), 0.7);
      expect(solid.uniforms.uWet.value).toBe(0.7);
      expect(solid.uniforms.uRain.value).toBe(0);
      mill.dispose();
      expect(clear.uniforms.uStreet.value).toBeNull();
      expect(disposed).toHaveBeenCalledOnce();
    } finally {
      canvas.mockRestore();
    }
  });
});
