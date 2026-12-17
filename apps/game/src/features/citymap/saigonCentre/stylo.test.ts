import { Group, Mesh, ShaderMaterial } from 'three';
import { expect, it } from 'vitest';
import { Atelier } from './atelier';
import { furnish } from './fit';
import { LEVELS } from './plan';
import { programme } from './programme';
import { stylo, styloTray } from './stylo';

it('fits every Style by CNJ display into the existing B1 jewelry cases', () => {
  const level = LEVELS.find(d => d.label === 'B1')!;
  const room = furnish(programme(level).find(s => s.id === stylo.unit)!);
  const cases = room.items.filter(i => i.kind === 'sales');
  expect(room.s.name).toBe('Style by CNJ');
  expect(stylo.name).toBe(room.s.name);
  expect(room.s.use).toBe('jewels');
  expect(cases).toHaveLength(6);
  const mat = new ShaderMaterial();
  try {
    for (let n = 0; n < 3; n++) {
      const a = new Atelier();
      styloTray(a,n);
      const group = new Group();
      a.emit(group,{solid:mat,clear:mat,shadow:mat},'display tray');
      const geom = (group.getObjectByProperty('isMesh',true) as Mesh).geometry;
      geom.computeBoundingBox();
      const { min, max } = geom.boundingBox!;
      for (const fitting of cases) {
        const count = Math.floor((fitting.b.width-.18)/.70);
        expect(count).toBeGreaterThan(0);
        expect(max.x-min.x).toBeLessThan((fitting.b.width-.18)/count);
        expect(max.z-min.z).toBeLessThan(fitting.depth-.13);
        expect(min.y).toBeGreaterThanOrEqual(0);
        expect(max.y+.003).toBeLessThan(.374);
      }
      geom.dispose();
    }
  } finally {
    mat.dispose();
  }
});
