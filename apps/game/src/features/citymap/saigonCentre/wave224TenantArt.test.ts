import { expect,it,vi } from 'vitest';
import { Box3,Group,ShaderMaterial } from 'three';
import { Atelier,discardBatch } from './atelier';
import { type Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { l3EditFold,poolStock,strideShoe } from './levelThreeEdit';
const rows=[
  ['L3','L3-28','SÓNG','WAVE TIDE'],['L3','L3-45','GÓ','STRIDE BALANCE'],
  ['L3','L3-48','KHÂU','VALENCOURT'],['L3','L3-49','PHẤN','FREDEROW CLUB'],
] as const;
it.each(rows)('%s %s retains old fixtures while mounting new signs and stock',(floor,id,previous,name)=>{
  const d=LEVELS.find(x=>x.label===floor)!;
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items) familyCase(c,r,i);
  expect(print.suppliedSign.mock.calls.some(([key])=>key===id)).toBe(true);
  expect(vi.mocked(c.put).mock.calls.some(([key])=>key.startsWith(name))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});
it('keeps samples inside physical display boundaries while touching the shelf',()=>{
  const m=new ShaderMaterial(),studio={solid:m,shadow:m,clear:m};
  const items=[
    [poolStock,.12,.081,.07],[strideShoe,.122,.140,.136],
    [(a:Atelier,n:number)=>l3EditFold(a,'L3-48',n),.13,.122,.117],
    [(a:Atelier,n:number)=>l3EditFold(a,'L3-49',n),.13,.122,.117],
  ] as const;
  for(const [draw,hx,hz,hy] of items)for(let n=0;n<5;n++){
    const a=new Atelier();draw(a,n);
    const g=a.emit(new Group(),studio,'sample');
    const b=new Box3().setFromObject(g,true);
    expect(b.min.y).toBeGreaterThanOrEqual(-.003);
    expect(b.min.y).toBeLessThan(.002);
    expect(b.max.y).toBeLessThan(hy);
    expect(Math.max(b.max.x,-b.min.x)).toBeLessThan(hx);
    expect(Math.max(b.max.z,-b.min.z)).toBeLessThan(hz);
    discardBatch(g);
  }
  m.dispose();
});
