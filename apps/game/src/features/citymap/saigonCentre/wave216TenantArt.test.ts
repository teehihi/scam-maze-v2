import { expect,it,vi } from 'vitest';
import { Box3,Group,ShaderMaterial } from 'three';
import { Atelier,discardBatch } from './atelier';
import { b2Dining,b2FoodItem } from './b2Dining';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import type { Mill } from './studio';
import { storeFront } from './storeFront';
import { azurePlate, keepsakeProp, pantryDisplay } from './localSpecialists';
const rows=[
  ['B2','B2-34','TÚI','AGATAMI'],['B2','B2-35','LÁ','LỤC MIÊN'],['B2','B2-38','CAY','AZURE PEPPER'],
  ['L4','L4-17','BÔNG','KEEPSAKE & JOY'],
] as const;
it.each(rows)('%s %s retains old fixtures while mounting new signs and stock',(floor,id,previous,name)=>{
  const d=LEVELS.find(x=>x.label===floor)!;
  const r=floorPlan(d).rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name:previous,displayName:name});
  expect(r.items).toEqual(furnish({...r.s,displayName:previous}).items);
  const print={suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn(),poster:vi.fn(),label:vi.fn()};
  const c:Joinery={a:new Atelier(),s:r.s,y:d.y,soffit:d.soffit,st:interiorScheme(r.s),put:vi.fn(),
    mill:{print} as unknown as Mill};
  for(const i of r.items)if(b2FoodItem(d,i))b2Dining(c,i);else casework(c,r,i);
  expect(print.suppliedSign.mock.calls.some(([key])=>key===id)).toBe(true);
  expect(vi.mocked(c.put).mock.calls.some(([key])=>key.startsWith(name))).toBe(true);
  if(floor==='L4')expect(print.poster).not.toHaveBeenCalled();
});
it('keeps samples inside physical display boundaries while touching the shelf',()=>{
  const m=new ShaderMaterial(),studio={solid:m,shadow:m,clear:m};
  const items=[
    [(a:Atelier,n:number)=>pantryDisplay(a,'B2-34',n),.09,.08,.26],
    [(a:Atelier,n:number)=>pantryDisplay(a,'B2-35',n),.09,.08,.26],
    [azurePlate,.153,.12,.090],[keepsakeProp,.116,.096,.33],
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

it('uses AZURE PEPPER on the original front curtain without the retired CAY text',()=>{
  const deck=LEVELS.find(x=>x.label==='B2')!;
  const r=floorPlan(deck).rooms.find(x=>x.s.id==='B2-38')!;
  const print={hasSuppliedSign:vi.fn((id:string)=>id==='B2-38'),suppliedSign:vi.fn((..._args:unknown[])=>true),sign:vi.fn()};
  storeFront(new Atelier(),deck,r,{print} as unknown as Mill,true);
  expect(print.suppliedSign.mock.calls.filter(([key])=>key==='B2-38').length).toBeGreaterThanOrEqual(2);
  expect(print.sign.mock.calls.some(call=>call.includes('CAY'))).toBe(false);
});
