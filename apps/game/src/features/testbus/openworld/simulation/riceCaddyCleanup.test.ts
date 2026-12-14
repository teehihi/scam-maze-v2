// @vitest-environment node
import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {caddyCleanup} from './riceCaddyCleanup';
import type {makeCaddyPhysics} from './riceCaddyPhysics';

const binding=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../world/riceKitchen',()=>({kitchenAt:binding.get}));

it('queues cleanup behind service, suspends it while away and sets clean cutlery down once',()=>{
  const root=new T.Group(),surface=new T.Group();
  root.add(surface);surface.position.y=.917;root.updateMatrixWorld(true);
  const spoons=new T.Mesh(new T.BoxGeometry(.06,.02,.012));root.add(spoons);spoons.position.set(.63,.18,-.53);
  const ambient=vi.fn((grip?:T.Vector3)=>grip?.clone());
  binding.get.mockReturnValue({ambient,rig:{root}});
  const restore=vi.fn(),pick=vi.fn(()=>true);
  const dirty=vi.fn(()=>[spoons]);
  const solver={dirtySet:dirty,returnStock:restore,pickup:pick,home:new T.Vector3(.168,.734,-.312)} as unknown as ReturnType<typeof makeCaddyPhysics>;
  const work=caddyCleanup(surface);
  for(let k=1;k<=40;k++)expect(work.tick(k*50,solver,false,false)).toBe(false);
  expect(dirty).not.toHaveBeenCalled();
  expect(work.tick(2050,solver,true,false)).toBe(true);
  const calls=ambient.mock.calls.length;
  for(let k=42;k<65;k++)work.tick(k*50,solver,false,true);
  expect(ambient.mock.calls).toHaveLength(calls);
  for(let k=65;k<390&&work.active;k++)work.tick(k*50,solver,false,false);
  expect(work.active).toBe(false);
  expect(pick).toHaveBeenCalledExactlyOnceWith(spoons);
  expect(spoons.visible).toBe(false);
  expect(restore.mock.calls.some(c=>c[0] instanceof T.Vector3)).toBe(true);
  expect(restore.mock.calls.filter(c=>!c.length)).toHaveLength(1);
  expect(restore.mock.lastCall).toEqual([]);
  spoons.geometry.dispose();
});
