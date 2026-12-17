import { Group, Mesh, ShaderMaterial } from 'three';
import { expect, it } from 'vitest';
import { Atelier } from './atelier';
import { cameraShelfAssortments, detailedCameraKioskStock } from './retailDetail';

it('keeps the five FUJIFRAME camera arrangements on the existing shelf', () => {
  const material = new ShaderMaterial();
  try {
    for (let arrangement = 0; arrangement < cameraShelfAssortments.length; arrangement++) {
      const stock = new Atelier();
      detailedCameraKioskStock(stock, arrangement);
      const parent = new Group();
      stock.emit(parent, { solid: material, clear: material, shadow: material }, 'camera fitting');
      const mesh = parent.getObjectByProperty('isMesh', true) as Mesh | undefined;
      expect(mesh).toBeDefined();
      const geometry = mesh!.geometry;
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      // Leave a gap between neighbouring stock runs and behind the cabinet lip.
      expect(min.x).toBeGreaterThan(-.45);
      expect(max.x).toBeLessThan(.45);
      expect(min.y).toBeGreaterThanOrEqual(0);
      expect(max.y).toBeLessThan(.16);
      expect(min.z).toBeGreaterThan(-.15);
      expect(max.z).toBeLessThan(.11);
      const position = geometry.getAttribute('position');
      expect(geometry.index!.array.every(index => index < position.count)).toBe(true);
      geometry.dispose();
    }
  } finally {
    material.dispose();
  }
});

it('rotates eight distinct designs without adding stands to any shelf', () => {
  expect(cameraShelfAssortments.map(shelf => shelf.length)).toEqual([5, 5, 5, 5, 5]);
  expect(cameraShelfAssortments.every(shelf => new Set(shelf).size === 5)).toBe(true);
  expect([...new Set(cameraShelfAssortments.flat())].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
});
