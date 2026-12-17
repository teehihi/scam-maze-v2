import { Group, Mesh, ShaderMaterial } from 'three';
import { expect, it } from 'vitest';
import { Atelier } from './atelier';
import { furnish } from './fit';
import { LEVELS } from './plan';
import { programme } from './programme';
import { quackovskiName, swarovitTray, swarovitUnit } from './swarovit';

it('keeps the L1-34 route and case layout while fitting four new crystal trays',()=>{
  const floor=(label:string)=>programme(LEVELS.find(d=>d.label===label)!);
  const island=floor('L1').find(s=>s.id===swarovitUnit)!;
  expect(quackovskiName).toBe('QUACKOVSKI');
  expect(island.name).toBe(quackovskiName);
  expect(island.form).toBe('island');
  expect(island.depth).toBeCloseTo(.86);
  expect(island.width).toBeCloseTo(9.4);
  const before=furnish({...island,name:'ÉCLAT'}), after=furnish(island);
  expect(after.items).toEqual(before.items);
  expect(after.walls).toEqual(before.walls);
  expect(floor('B1').find(s=>s.id==='B1-11')?.name).toBe('Style by CNJ');
  expect(floor('L2').find(s=>s.id==='L2-34')?.name).toBe('CNJ');
  expect(floor('L2').find(s=>s.id==='L2-32')?.name).toBe('STARDUCKS');

  const cases=after.items.filter(i=>i.kind==='sales'||i.kind==='plinth');
  expect(cases.length).toBeGreaterThan(0);
  const material=new ShaderMaterial();
  try{
    for(let k=0;k<4;k++){
      const a=new Atelier(), group=new Group();
      swarovitTray(a,k);
      a.emit(group,{solid:material,clear:material,shadow:material},'crystal case');
      const geometry=(group.getObjectByProperty('isMesh',true) as Mesh).geometry;
      geometry.computeBoundingBox();
      const {min,max}=geometry.boundingBox!;
      expect(max.y).toBeLessThan(.37);
      expect(min.y).toBeGreaterThanOrEqual(0);
      for(const i of cases){
        const n=Math.max(1,Math.floor((i.b.width-.16)/.64)), step=(i.b.width-.16)/n;
        expect((max.x-min.x)*Math.min(1,step/.62)).toBeLessThan(step);
        expect((max.z-min.z)*Math.min(1,(i.depth-.15)/.35)).toBeLessThan(i.depth-.15);
      }
      geometry.dispose();
    }
  }finally{material.dispose();}
});
