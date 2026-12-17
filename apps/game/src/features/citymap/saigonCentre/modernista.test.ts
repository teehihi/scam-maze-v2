import * as T from 'three';
import { expect,it,vi } from 'vitest';
import { Atelier, axis, discardBatch, locate, yawOf } from './atelier';
import { casework,type Joinery } from './casework';
import { floorPlan,furnish } from './fit';
import { isModernistaUnit } from './modernista';
import { LEVELS } from './plan';
import { interiorScheme } from './shopStyles';
import { storeFront } from './storeFront';
import type { Mill } from './studio';

const d=LEVELS.find(x=>x.label==='B1')!;
const rooms=floorPlan(d).rooms;
const expected = [
  {id:'B1-06', name:'THU', displayName:'RECHÉRIE', form:'shop', use:'fashion', variant:52, signs:1, editorial:[3,4], stock:['pressed separates','tailored ivory and ink','curated ivory and ink look']},
  {id:'B1-07', name:'VUÔNG', displayName:'PETAL WARDROBE', form:'department', use:'fashion', variant:81, signs:3, editorial:[0,4,5], stock:['folded floral palettes','hanging printed dresses']},
  {id:'B1-08', name:'SỒI', displayName:'JOVENARA', form:'department', use:'fashion', variant:163, signs:1, editorial:[2,3], stock:['folded workwear capsule','pinstripe jackets and straight trousers']},
  {id:'B1-09', name:'TRIỀU', displayName:'OVELA DENIM', form:'department', use:'denim', variant:213, signs:3, editorial:[1,2,3], stock:['indigo jean stacks','tailored denim','cream layering']},
  {id:'B1-10', name:'MƯA', displayName:'HOI VAN', form:'department', use:'fashion', variant:446, signs:1, editorial:[0,4,5], stock:['pastel draped stock','pastel draped dresses']},
] as const;

it.each(expected)('scopes the new identity, checkout, stock and gallery artwork to $id',({id,name,displayName,form,use,variant,signs,editorial,stock})=>{
  const r=rooms.find(x=>x.s.id===id)!;
  expect(r.s).toMatchObject({name,displayName,form,use,variant});
  const before=furnish({...r.s,displayName:name});
  expect(r.items).toEqual(before.items);
  expect(r.walls).toEqual(before.walls);
  const suppliedSign=vi.fn((..._args:unknown[])=>true);
  const print={suppliedSign, hasSuppliedSign:isModernistaUnit, sign:vi.fn(), poster:vi.fn()};
  const a=new Atelier(),put=vi.fn<Joinery['put']>();
  const mill={print} as unknown as Mill;
  const c={a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill};
  storeFront(a,d,r,mill,true);
  expect(suppliedSign).toHaveBeenCalledTimes(signs); // one facade and only existing blade sides
  suppliedSign.mockClear();
  const editorialSlots:number[]=[];
  for(const item of r.items){
    suppliedSign.mockClear();
    casework(c,r,item);
    expect(suppliedSign.mock.calls.every(args=>args[0]===id)).toBe(true);
    if(item.kind==='cash') expect(suppliedSign).toHaveBeenCalledTimes(2);
    else if(suppliedSign.mock.calls.length)editorialSlots.push(item.number);
  }
  expect(editorialSlots).toEqual(editorial);
  expect(print.poster).not.toHaveBeenCalled();
  expect(print.sign).not.toHaveBeenCalled();
  for(const kind of stock)expect(put.mock.calls.some(([label])=>label.includes(kind))).toBe(true);
  expect(put.mock.calls.every(([label])=>label.startsWith(`MODERNISTA ${id} `))).toBe(true);
});

it('does not leak Modernista identities into CHILVANA or LAVANDE',()=>{
  for(const id of ['B1-04','B1-12']){
    const r=rooms.find(x=>x.s.id===id)!;
    expect(isModernistaUnit(r.s.id)).toBe(false);
    const suppliedSign=vi.fn(), sign=vi.fn(), poster=vi.fn(), put=vi.fn<Joinery['put']>();
    const print={suppliedSign,hasSuppliedSign:isModernistaUnit,sign,poster};
    const a=new Atelier(),mill={print} as unknown as Mill;
    storeFront(a,d,r,mill,true);
    for(const i of r.items)casework({a,s:r.s,st:interiorScheme(r.s),y:d.y,soffit:d.soffit,put,mill},r,i);
    expect(suppliedSign.mock.calls.every(args=>!isModernistaUnit(args[0]))).toBe(true);
    if(id==='B1-04') {
      expect(poster).not.toHaveBeenCalled();
      expect(suppliedSign.mock.calls.some(args=>args[0]==='B1-04')).toBe(true);
    }
    expect(put.mock.calls.some(([label])=>label.startsWith('MODERNISTA'))).toBe(false);
  }
});

it('keeps assembled merchandise in its furniture footprint',()=>{
 const material=new T.ShaderMaterial(), fake={solid:material,clear:material,shadow:material};
 const models=new Map<string,T.Box3>(); const bad: [string,string,number,string,number,number,number][]=[];
 try{
  for(const id of ['B1-06','B1-07','B1-08','B1-09','B1-10']){
   const room=rooms.find(x=>x.s.id===id)!;
   for(const i of room.items){
    const print={suppliedSign:vi.fn(()=>true), sign:vi.fn(), poster:vi.fn()};
    const c={a:new Atelier(),s:room.s,st:interiorScheme(room.s),y:0,soffit:4,mill:{print} as unknown as Mill,
     put(key,make,b,u,y,v,sx=1,sy=1,sz=1,angle=0){
      let bound=models.get(key);
      if(!bound){
       const basis=new Atelier(); make(basis);const group=basis.emit(new T.Group(),fake,'fixture');
       try{bound=new T.Box3().setFromObject(group);models.set(key,bound);}finally{discardBatch(group);}
      }
      const m=new T.Matrix4().makeRotationY(yawOf(b)+angle).scale(new T.Vector3(sx,sy,sz)).setPosition(...locate(b,u,y,v));
      const aabb=bound.clone().applyMatrix4(m);
      const x=Math.max(-aabb.min.x,aabb.max.x),z=Math.max(-aabb.min.z,aabb.max.z);
      if(x>i.b.width*.5+.02||z>i.depth*.5+.02||aabb.min.y<0)bad.push([id,i.kind,i.number,key,x-i.b.width*.5,z-i.depth*.5,aabb.min.y]);
     }} satisfies Joinery;
    casework(c,room,{...i,b:axis(0,0,0,i.b.width)});
   }
  }
  expect(bad).toEqual([]);
 }finally{material.dispose();}
});
