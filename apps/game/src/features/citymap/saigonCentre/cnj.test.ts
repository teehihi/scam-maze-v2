import { Group, Mesh, ShaderMaterial } from 'three';
import { expect, it } from 'vitest';
import { Atelier } from './atelier';
import { cnjTray, cnjUnit } from './cnj';
import { furnish } from './fit';
import { LEVELS } from './plan';
import { programme } from './programme';

it('fits CNJ in SAO without replacing the L2 café or the B1 jewelry island', () => {
  const l2 = LEVELS.find(d => d.label === 'L2')!;
  const shop = programme(l2).find(s=>s.id===cnjUnit)!;
  const current=furnish(shop), prior=furnish({...shop,name:'SAO'});
  expect(shop.name).toBe('CNJ');
  expect(shop.use).toBe('jewels');
  expect(current.walls).toEqual(prior.walls);
  expect(current.items).toEqual(prior.items);
  expect(programme(l2).find(s=>s.id==='L2-32')?.name).toBe('STARDUCKS');
  expect(programme(LEVELS.find(d=>d.label==='B1')!).find(s=>s.id==='B1-11')?.name).toBe('Style by CNJ');

  const cases=current.items.filter(i=>i.kind==='sales'||i.kind==='plinth');
  expect(cases.length).toBeGreaterThan(0);
  const material=new ShaderMaterial();
  try {
    for(let variant=0;variant<3;variant++){
      const a=new Atelier();
      const group=new Group();
      cnjTray(a,variant);
      a.emit(group,{solid:material,clear:material,shadow:material},'case');
      const geometry=(group.getObjectByProperty('isMesh',true) as Mesh).geometry;
      geometry.computeBoundingBox();
      const {min,max}=geometry.boundingBox!;
      expect(max.y+.003).toBeLessThan(.374);
      expect(min.y).toBeGreaterThanOrEqual(0);
      for(const i of cases){
        const count=Math.max(1,Math.floor((i.b.width-.16)/.7));
        const step=(i.b.width-.16)/count;
        expect((max.x-min.x)*Math.min(1,step/.68)).toBeLessThan(step);
        expect((max.z-min.z)*Math.min(1,(i.depth-.16)/.4)).toBeLessThan(i.depth-.16);
      }
      geometry.dispose();
    }
  } finally {
    material.dispose();
  }
});
