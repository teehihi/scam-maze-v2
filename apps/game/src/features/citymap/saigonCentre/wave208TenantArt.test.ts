import { expect,it,vi } from 'vitest';
import { Group, MeshBasicMaterial, type BufferGeometry } from 'three';
import type { Studio } from './atelier';
import { Atelier } from './atelier';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { b1AtelierBag,b1AtelierShoe } from './b1FashionAteliers';
const d=LEVELS.find(x=>x.label==='B1')!;
it.each([
  ['B1-15','ĐÔNG','BAGAMI'],['B1-25','MER','CROMELLO'],['B1-26','FLEUR','PAZELLE'],['B1-33','GÓT','MELISSE ATELIER'],
])('keeps %s layout and uses its own interior marks and stock', (id,previous,name)=>{
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items)casework(c,r,i);
  expect(print.suppliedSign.mock.calls.filter(([key])=>key===id).length).toBeGreaterThan(0);
  expect(vi.mocked(c.put).mock.calls.some(([key])=>key.startsWith(name))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});
it('keeps models inside the display stock envelope and in contact with their shelf',()=>{
  for(let n=0;n<5;n++) for(const make of [
    (a:Atelier)=>b1AtelierBag(a,'B1-15',n),(a:Atelier)=>b1AtelierBag(a,'B1-25',n),
    (a:Atelier)=>b1AtelierShoe(a,'B1-26',n),(a:Atelier)=>b1AtelierShoe(a,'B1-33',n)
  ]){
    const a=new Atelier();
    make(a);
    const m=new MeshBasicMaterial();
    const group=a.emit(new Group(),{solid:m,clear:m,shadow:m} as unknown as Studio,'prop');
    group.traverse(obj=>{
      if(!('geometry' in obj))return;
      const geometry=obj.geometry as BufferGeometry;
      geometry.computeBoundingBox();
      const b=geometry.boundingBox!;
      expect(b.min.y).toBeGreaterThanOrEqual(-.015);
      expect(b.max.y).toBeLessThanOrEqual(.33);
      expect(Math.max(-b.min.x,b.max.x)).toBeLessThan(.177);
      expect(Math.max(-b.min.z,b.max.z)).toBeLessThan(.153);
    });
  }
});
