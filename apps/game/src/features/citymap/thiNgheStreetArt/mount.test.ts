import * as T from 'three';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import type {CityBuilding} from '../cityGen';
import {mountThiNgheStreetArt} from './mount';

const hooks=vi.hoisted(()=>({prepare:vi.fn(),build:vi.fn(),enqueue:vi.fn()}));
vi.mock('./models',()=>({preparePlaster:hooks.prepare,frontage:hooks.build}));
vi.mock('../../../game/world/streaming/frameWorkQueue',()=>({browserFrameWork:{enqueue:hooks.enqueue}}));

const testSite=(i:number)=>{
 const lot={id:`lot-${i}`,facing:'s',x0:i*8,x1:i*8+4,z0:-7,z1:0} as CityBuilding;
 return {id:`detail-${i}`,lot,kinds:[0],sidewalkDistance:0.4};
};
const fixture=()=>{
 const root=new T.Group(),sites=Array.from({length:6},(_,i)=>testSite(i));
 const legacy=new Map(sites.map(s=>[s.lot.id,new T.Group()]));
 for(const group of legacy.values())root.add(group);
 const frontage=mountThiNgheStreetArt(root,sites,legacy)!;
 return {root,legacy,frontage};
};
const prefetch=async(frontage:ReturnType<typeof fixture>['frontage'])=>{
 frontage.update(22,0,0);
 await Promise.resolve();
 await Promise.resolve();
};

describe('Thị Nghè runtime frontage scheduling',()=>{
 let pending:(()=>void)[];
 beforeEach(()=>{
  vi.resetAllMocks();
  pending=[];
  hooks.prepare.mockResolvedValue(undefined);
  hooks.build.mockImplementation(()=>{
   const group=new T.Group();
   group.add(new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial()));
   return {group,width:4,height:7};
  });
  hooks.enqueue.mockImplementation((_lane:string,run:()=>void)=>{
   pending.push(run);
   return ()=>{pending=pending.filter(value=>value!==run);};
  });
 });
 it('keeps distant startup free of texture and geometry work',async()=>{
  const {frontage,legacy}=fixture();
  frontage.update(1000,0,0);
  expect(hooks.prepare).not.toHaveBeenCalled();
  expect(hooks.enqueue).not.toHaveBeenCalled();
  await prefetch(frontage);
  expect(hooks.prepare).toHaveBeenCalledOnce();
  expect(hooks.build).not.toHaveBeenCalled();
  expect([...legacy.values()].every(g=>g.visible)).toBe(true);
  frontage.stop();
 });
 it('queues one post-paint build and skips obsolete requests',async()=>{
  const {frontage}=fixture();
  await prefetch(frontage);
  frontage.update(22,0,0);
  frontage.update(20,0,0);
  expect(pending).toHaveLength(1);
  expect(hooks.build).not.toHaveBeenCalled();
  frontage.update(1000,0,0);
  pending.shift()?.();
  expect(hooks.build).not.toHaveBeenCalled();
  frontage.update(22,0,0);
  expect(pending).toHaveLength(1);
  frontage.stop();
  expect(pending).toHaveLength(0);
 });
 it('switches only built rows, caps detail at four, and restores fallback far away',async()=>{
  const {root,frontage,legacy}=fixture();
  await prefetch(frontage);
  frontage.update(22,0,0);
  for(let i=0;i<4;i++){
   pending.shift()?.();
   frontage.update(22,0,0);
  }
  expect(hooks.build).toHaveBeenCalledTimes(4);
  expect(root.children.filter(child=>child.name.startsWith('detail-')&&child.visible)).toHaveLength(4);
  expect([...legacy.values()].filter(g=>!g.visible)).toHaveLength(4);
  frontage.update(1000,0,0);
  expect([...legacy.values()].every(g=>g.visible)).toBe(true);
  expect(root.children.filter(child=>child.name.startsWith('detail-')&&child.visible)).toHaveLength(0);
  frontage.stop();
 });
});
