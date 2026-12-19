import { Group, Mesh, ShaderMaterial } from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier } from './atelier';
import { casework, type Joinery } from './casework';
import { cnjTray, cnjUnit } from './cnj';
import { furnish } from './fit';
import { LEVELS } from './plan';
import { programme } from './programme';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';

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

it('reuses the CNJ artwork on exactly the existing SAO mini-campaign without affecting next-door SJG',()=>{
  const level=LEVELS.find(d=>d.label==='L2')!;
  const rooms=programme(level).map(furnish);
  const room=rooms.find(r=>r.s.id===cnjUnit)!;
  const checkout=room.items.filter(i=>i.kind==='cash');
  expect(checkout).toHaveLength(1);
  const i=checkout[0]!;
  expect(i.b.width).toBeCloseTo(1.8,6);
  expect(i.depth).toBeCloseTo(.79,6);
  const print={cnjPlaque:vi.fn((..._args:unknown[])=>{}),poster:vi.fn((..._args:unknown[])=>{})};
  const mill={print} as unknown as Mill, put=vi.fn<Joinery['put']>();
  const a=new Atelier(),ctx={a,y:level.y,soffit:level.soffit,s:room.s,st:interiorScheme(room.s),put,mill};
  expect(ctx.st.print).toBe(1); // MÉRIDIEN from the generic atlas, suppressed only at this checkout.
  casework(ctx,room,i);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.cnjPlaque).toHaveBeenCalledTimes(1);
  expect(print.cnjPlaque).toHaveBeenCalledWith(a,i.b,-i.b.width*.37,level.y+1.165,-.175,.192);
  // Original art measured 76:70. Leave it within the original 215×312mm print window.
  expect(.192*76/70).toBeLessThan(.215);
  expect(.192).toBeLessThan(.312);

  const next=rooms.find(r=>r.s.id==='L2-33')!;
  const control=next.items.find(x=>x.kind==='cash')!;
  const nextCtx={...ctx,a:new Atelier(),s:next.s,st:interiorScheme(next.s)};
  casework(nextCtx,next,control);
  expect(print.cnjPlaque).toHaveBeenCalledTimes(1);
  expect(print.poster).toHaveBeenCalledTimes(1);
  expect(print.poster).toHaveBeenCalledWith(nextCtx.a,control.b,-control.b.width*.37,
    level.y+1.165,-.175,.215,.312,nextCtx.st.print,false,false,{title:next.s.displayName,use:next.s.use});
});
