import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf, type RectUV } from './atelier';
import type { Joinery } from './casework';
import { familyCase } from './familyFloor';
import { floorPlan, furnish } from './fit';
import { akemoriUnit, kookUnit, isHomeEditorial } from './homeEditorial';
import { LEVELS } from './plan';
import { makePrintRoom } from './printRoom';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const floor = LEVELS.find(d=>d.label==='L3')!;
const rooms = floorPlan(floor).rooms;
const roomFor = (id:string) => rooms.find(r=>r.s.id===id)!;
const labels = [
  {id:kookUnit, legacy:'NỒI', now:'KOOK KRONIK', use:'home', seed:983, wall:6, stock:'cabinet'},
  {id:akemoriUnit, legacy:'MƠ ÊM', now:'AKEMORI LINEN', use:'bedding', seed:126, wall:7, stock:'bed'},
] as const;

it('binds the two original raster marks to separated 3:1 print atlas locations only',()=>{
  const print=makePrintRoom();
  const marks:RectUV[]=[];
  const a=new Atelier();
  const draw=vi.spyOn(a,'face');
  const b=axis(0,0);
  try{
    for(const l of labels){
      expect(print.hasSuppliedSign(l.id)).toBe(true);
      expect(print.suppliedSign(l.id,a,b,0,0,0,.3)).toBe(true);
      expect(draw.mock.calls.at(-1)?.[4]).toBeCloseTo(.9);
      marks.push(draw.mock.calls.at(-1)![7]!);
    }
    expect(print.hasSuppliedSign('L3-08')).toBe(false);
    expect(marks[0][1]).toBeGreaterThan(marks[1][3]);
  } finally { print.dispose(); }
});

it('retains both approved fixtures and opening plans, and leaves BÌNH unchanged',()=>{
  for(const l of labels) {
    const r=roomFor(l.id), previous=furnish({...r.s,displayName:l.legacy});
    expect(r.s).toMatchObject({name:l.legacy,displayName:l.now,use:l.use,variant:l.seed,form:'department'});
    expect(r.items.map(i=>i.kind).sort()).toEqual(['cash',l.stock,l.stock,l.stock,...Array(l.wall).fill('wall')].sort());
    expect(r.items).toEqual(previous.items);
    expect(r.walls).toEqual(previous.walls);
  }
  expect(roomFor('L3-08').s).toMatchObject({name:'BÌNH',displayName:'BÌNH',variant:751});
  expect(isHomeEditorial('L3-08')).toBe(false);
});

it('routes the normal L3 retail entry points and no inherited campaigns into both stores',()=>{
  for(const l of labels){
    const room=roomFor(l.id),s=room.s,a=new Atelier();
    const sign=vi.fn(), poster=vi.fn(), suppliedSign=vi.fn((..._args:unknown[])=>true);
    const mill = {print:{hasSuppliedSign:()=>true,suppliedSign,sign,poster}} as unknown as Mill;
    const put = vi.fn<Joinery['put']>();
    storeFront(a,floor,room,mill,true);
    expect(suppliedSign).toHaveBeenCalledTimes(1);
    const c:Joinery={a,y:floor.y,soffit:floor.soffit,s,st:interiorScheme(s),mill,put};
    for(const fixture of room.items){
      const before=suppliedSign.mock.calls.length;
      familyCase(c,room,fixture);
      const n=suppliedSign.mock.calls.length-before;
      if(fixture.kind==='wall') expect(n).toBeGreaterThanOrEqual(1);
      if(fixture.kind==='cabinet' || fixture.kind==='cash') expect(n).toBe(2);
      if(fixture.kind==='bed') expect(n).toBe(1);
    }
    expect(poster).not.toHaveBeenCalled();
    expect(sign).not.toHaveBeenCalled();
    expect(suppliedSign.mock.calls.every(([id])=>id===l.id)).toBe(true);
    expect(new Set(put.mock.calls.map(([tag])=>tag)).size).toBe(l.id===kookUnit?4:7);
  }
  const n=roomFor('L3-08');
  const generic=vi.fn(), suppliedSign=vi.fn();
  const mill = {print:{sign:generic,poster:generic,suppliedSign}} as unknown as Mill;
  for(const fixture of n.items) familyCase({a:new Atelier(),s:n.s,y:floor.y,soffit:floor.soffit,st:interiorScheme(n.s),mill,put:vi.fn()},n,fixture);
  expect(generic).toHaveBeenCalled();
  expect(suppliedSign).not.toHaveBeenCalled();
});

it('keeps the composed point-of-sale products within the measured wall, cabinet and bed envelopes',()=>{
  const material=new T.ShaderMaterial(), studio={solid:material,clear:material,shadow:material};
  const cache=new Map<string,T.Box3>();
  let rendered=0;
  try{
    for(const l of labels){
      const room=roomFor(l.id);
      for(const fixture of room.items){
        const print={suppliedSign:vi.fn()}, mill={print} as unknown as Mill;
        familyCase({a:new Atelier(), s:room.s, y:0,soffit:4.26,st:interiorScheme(room.s),mill,
          put(tag,make,b,u,y,v,sx=1,sy=1,sz=1,turn=0){
            let bounds=cache.get(tag);
            if (!bounds){
              const a=new Atelier();
              make(a);
              const model=a.emit(new T.Group(),studio,'stock test');
              try{bounds=(model.children[0] as T.Mesh).geometry.boundingBox!.clone();cache.set(tag,bounds)}
              finally{discardBatch(model)}
            }
            const transform=new T.Matrix4().makeRotationY(yawOf(b)+turn).scale(new T.Vector3(sx,sy,sz))
              .setPosition(...locate(b,u,y,v));
            const box=bounds.clone().applyMatrix4(transform), key=`${l.id}/${fixture.kind} ${fixture.number} ${tag}`;
            expect(Math.max(-box.min.x,box.max.x),key+' width').toBeLessThanOrEqual(fixture.b.width/2);
            expect(Math.max(-box.min.z,box.max.z),key+' depth').toBeLessThanOrEqual(fixture.depth/2);
            expect(box.min.y,key+' supported').toBeGreaterThanOrEqual(y-.005);
            expect(box.max.y,key+' shelf clearance').toBeLessThan(y+.435);
            rendered++;
          }},room,{...fixture,b:axis(0,0,0,fixture.b.width)});
      }
    }
    expect(rendered).toBeGreaterThan(205);
  } finally {material.dispose();}
});
