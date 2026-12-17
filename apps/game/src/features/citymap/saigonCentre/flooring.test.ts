import { expect, it, vi } from 'vitest';
import flooring from './flooring.glsl?raw';
import { LEVELS } from './plan';
import { programme } from './programme';
import { barInset, waveUnit } from './sushiPlan';
import { makeStudio } from './studio';

it('limits the cut stone to the three indoor floor shaders and shares the existing grain', () => {
  const ctx = new Proxy({
    createLinearGradient: () => ({ addColorStop: () => {} }),
    measureText: (s: string) => ({ width: s.length * 14 }),
  }, { get: (t, key) => Reflect.get(t, key) ?? (() => {}) });
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation((() => ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext);
  try {
    const mill = makeStudio();
    const disposed = vi.fn();
    try {
      const grain = mill.common.uNoise.value;
      grain.addEventListener('dispose', disposed);
      for (const d of LEVELS) {
        const { solid, clear, shadow } = mill.floor(d);
        expect(solid.fragmentShader.includes(flooring), d.label).toBe(['L1', 'L4', 'L5'].includes(d.label));
        expect(solid.uniforms.uNoise.value).toBe(grain);
        if (d.label === 'L5') {
          const bay = programme(d).find(s => s.id === waveUnit)!;
          expect(solid.uniforms.uOakBay.value.toArray()).toEqual([bay.width / 2, barInset - bay.depth, barInset]);
        } else {
          expect(solid.uniforms.uOakBay).toBeUndefined();
        }
        expect(clear.fragmentShader).not.toContain(flooring);
        expect(shadow.fragmentShader).not.toContain(flooring);
      }
      expect(mill.exterior.solid.fragmentShader).not.toContain(flooring);
      expect(mill.exterior.clear.fragmentShader).not.toContain(flooring);
      expect(disposed).not.toHaveBeenCalled();
    } finally {
      mill.dispose();
    }
    expect(disposed).toHaveBeenCalledTimes(1);
  } finally {
    canvas.mockRestore();
  }
});
