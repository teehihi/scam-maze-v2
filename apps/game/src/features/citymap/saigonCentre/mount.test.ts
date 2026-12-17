import * as T from 'three';
import { expect, it, vi } from 'vitest';
import { browserFrameWork } from '../../../game/world/streaming/frameWorkQueue';
import { GALLERY_LAYER } from './atelier';
import { CENTRE_LOT } from './site';
import { mountSaigonCentre } from './mount';
import { GROUND, LEVELS, ORIGIN_X, ORIGIN_Z } from './plan';

it('keeps the skyline cold, restores on the saved floor, retires detail and scopes the indoor camera mask',()=>{
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop:()=>{}}),
    measureText:(s:string)=>({width:s.length*14}),
  },{get:(t,key)=>Reflect.get(t,key)??(()=>{})});
  const canvas=vi.spyOn(HTMLCanvasElement.prototype,'getContext')
    .mockImplementation((()=>ctx) as unknown as typeof HTMLCanvasElement.prototype.getContext);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),sun=new T.Vector3(-.6,.75,.11);
  const site=mountSaigonCentre(scene);
  const frame=()=>site.update(.016,camera.position,.2,.3,.4,sun);
  const cold=browserFrameWork.stats().hydrationStarts;
  try{
    frame();
    expect(site.root.children).toHaveLength(1);
    expect(site.stats()).toMatchObject({loads:0,labels:0,near:false,detail:[]});
    expect(site.zone(300,0,0)).toBeUndefined();
    expect(site.zone(410.4,.16,-34)).toBeUndefined();
    expect(site.zone(411,.16,-34)).toBe('Lê Lợi');
    expect(site.zone(421,.16,-34)).toBe('Saigon Centre · Lê Lợi');
    expect(site.zone(439.1,.72,-32.45)).toBe('Saigon Centre · L1');
    expect(site.zone(411,.16,CENTRE_LOT.z1+1)).toBeUndefined();
    expect(site.zone(ORIGIN_X,LEVELS[1].y,ORIGIN_Z)).toBe('Saigon Centre · B1');
    camera.position.set(310,1.79,-37);
    frame();
    expect(browserFrameWork.stats().hydrationStarts).toBeGreaterThan(cold);
    camera.position.set(0,1.79,0);
    frame();
    expect(browserFrameWork.stats().hydrationStarts).toBe(cold);
    const p={x:ORIGIN_X-23,y:LEVELS[4].y,z:ORIGIN_Z+12};
    site.prepare(p);
    camera.position.set(p.x,p.y+1.62,p.z);
    frame();
    expect(site.stats()).toMatchObject({near:true,loads:1,detail:['L3']});
    camera.layers.enable(9);
    const mask=camera.layers.mask;
    const close=site.preparePass(camera);
    expect(camera.layers.mask).toBe(1<<GALLERY_LAYER);
    close?.();
    expect(camera.layers.mask).toBe(mask);
    camera.position.set(ORIGIN_X-72,GROUND.y+1.62,ORIGIN_Z);
    expect(site.preparePass(camera)).toBeUndefined();
    expect(camera.layers.mask).toBe(mask);
    const bounds=new T.Box3().setFromObject(site.root,true);
    expect(bounds.min.x).toBeGreaterThanOrEqual(CENTRE_LOT.x0-.005);
    expect(bounds.max.x).toBeLessThanOrEqual(CENTRE_LOT.x1+.005);
    expect(bounds.min.z).toBeGreaterThanOrEqual(CENTRE_LOT.z0-.005);
    expect(bounds.max.z).toBeLessThanOrEqual(CENTRE_LOT.z1+.005);
    const disposed=vi.fn();
    site.root.traverse(o=>{
      if(o instanceof T.Mesh&&o.name.includes('L3 supports'))o.geometry.addEventListener('dispose',disposed);
    });
    camera.position.set(90,1.8,50);
    frame();
    expect(site.stats()).toMatchObject({near:false,detail:[],released:1});
    expect(disposed).toHaveBeenCalled();
    expect(site.root.children).toHaveLength(1);
    const terrace={x:ORIGIN_X-47.82,y:LEVELS[5].y,z:ORIGIN_Z+12.32};
    site.prepare(terrace);
    camera.position.set(terrace.x,terrace.y+1.62,terrace.z);
    frame();
    expect(site.stats()).toMatchObject({near:true,loads:2,detail:['L4']});
    expect(site.root.getObjectByName('L4 garden paving and benches')).toBeDefined();
    expect(site.preparePass(camera)).toBeUndefined();
    expect(camera.layers.mask).toBe(mask);
    camera.position.set(ORIGIN_X-46.91,terrace.y+1.62,ORIGIN_Z+.36);
    camera.rotation.set(0,Math.PI,0);
    frame();
    const office=site.preparePass(camera);
    expect(camera.layers.mask).toBe(1<<GALLERY_LAYER);
    expect(site.root.getObjectByName('L4 planting and seating')?.visible).toBe(true);
    office?.();
    expect(camera.layers.mask).toBe(mask);
    camera.position.set(ORIGIN_X-30.01,terrace.y+1.62,ORIGIN_Z+7.68);
    frame();
    const restore=site.preparePass(camera);
    expect(camera.layers.mask).toBe(1<<GALLERY_LAYER);
    restore?.();
    expect(camera.layers.mask).toBe(mask);
    camera.position.set(90,1.8,50);
    frame();
    expect(site.root.getObjectByName('L4 garden paving and benches')).toBeUndefined();
    site.prepare({...p,y:LEVELS[0].y});
    expect(site.stats()).toMatchObject({near:true,detail:['B2'],loads:3});
    site.dispose();
    site.prepare(p);
    frame();
    expect(scene.children).toHaveLength(0);
    expect(browserFrameWork.stats().hydrationStarts).toBe(cold);
  }finally{
    site.dispose();canvas.mockRestore();
  }
},15000);
