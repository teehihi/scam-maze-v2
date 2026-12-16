import { expect,it,vi } from 'vitest';
import { Box3,Group,ShaderMaterial } from 'three';
import { Atelier,discardBatch } from './atelier';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { quadBag,quadFold,quadWatch } from './internationalQuad';
const rows=[
  ['L2','L2-09','BÁCH','DANH PHÚ WATCH'],['L2','L2-10','JULES','KATIE VANE'],
  ['L2','L2-19','SOL','MAXELLE STUDIO'],['L2','L2-21','CROCUS','CHERVA LINKS'],
] as const;
it.each(rows)('%s %s retains old fixtures while mounting new signs and stock',(floor,id,previous,name)=>{
  const d=LEVELS.find(x=>x.label===floor)!;
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items) casework(c,r,i);
  expect(print.suppliedSign.mock.calls.some(([key])=>key===id)).toBe(true);
  expect(vi.mocked(c.put).mock.calls.some(([key])=>key.startsWith(name))).toBe(true);
  expect(print.poster).not.toHaveBeenCalled();
});
it('keeps samples inside physical display boundaries while touching the shelf',()=>{
  const m=new ShaderMaterial(),studio={solid:m,shadow:m,clear:m};
  const items=[
    [quadBag,.15,.095,.34],[quadWatch,.079,.061,.106],
    [(a:Atelier,n:number)=>quadFold(a,'L2-19',n),.13,.122,.113],
    [(a:Atelier,n:number)=>quadFold(a,'L2-21',n),.119,.122,.113],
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
