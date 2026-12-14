import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { activeSaigonMap } from '../../../citymap/draftCityView';
import { riceCanopyOrigin } from './riceCanopy';
import {ROUTE_MARKET_CYCLO} from './saigonRouteProps';
import { BINH_TAY } from './binhTaySite';
import { buildChoLon } from './choLon';
import { riceCounterSite as diner } from '../../../chapter1/room/riceCounterSite';
import { BINH_TAY_APPROACH_PROPS, fitsApprovedSidewalk, routePropFootprint } from './saigonNeighborhoodProps';
import { grillGain, hasKitchenClearance, kitchenAt, kitchenSlot, mountRiceKitchen } from './riceKitchen';
import type { OpenWorldEngine } from './OpenWorldEngine';

const slot = kitchenSlot(diner.x,diner.z);
const rect = routePropFootprint(slot);

function setup() {
  const surface = new Group();
  surface.position.set(diner.x,.918,diner.z);
  const root = new Group();
  root.add(surface);
  const release = vi.fn(), add = vi.fn(() => release);
  const world = { street: { solids: [] }, districts: { solids: [] }, feet: new Vector3(diner.x+1.61,0,diner.z-.5),
    outdoorRoot: root, addStreetFixtureCollider: add } as unknown as OpenWorldEngine;
  const source = new Group();
  const material = new MeshStandardMaterial(), geo = new BoxGeometry(.3,.4,.1);
  const dispose = vi.spyOn(material,'dispose');
  for (const name of ['RiceKitchen','RicePaddle','RiceTongsL','RiceTongsR']) {
    const mesh = new Mesh(geo,material);
    mesh.position.y = .2;
    mesh.name = name;
    source.add(mesh);
  }
  const load = vi.fn(async () => source);
  return { surface, root, world, add, release, dispose, load };
}

describe('Bình Tây public-side rice kitchen', () => {
  it('keeps the cart and tables on approved pavement but off the paths to A3–A5 and the three gates', () => {
    const market = buildChoLon(new Group(), { register() {} } as unknown as Parameters<typeof buildChoLon>[1], [], [],
      undefined, undefined, true, true);
    const occupied = [...market.solids, routePropFootprint(ROUTE_MARKET_CYCLO), ...BINH_TAY_APPROACH_PROPS.map(routePropFootprint)];
    for (const prop of [diner, slot]) {
      const footprint = routePropFootprint(prop);
      expect(fitsApprovedSidewalk(prop,activeSaigonMap(''))).toBe(true);
      expect(footprint.x0 - BINH_TAY.x1).toBeGreaterThan(2);
      expect(-12.56 - footprint.x1).toBeGreaterThan(3);
      for (const [z, half] of [[-145,1.5],[-136,2.46],[-130,1.72],[-125.60,1.3],[-121.55,1.3],[-113,1.59]]) {
        expect(footprint.z0>z+half+.2 || footprint.z1<z-half-.2).toBe(true);
      }
      expect(hasKitchenClearance(footprint,occupied)).toBe(true);
    }
    const pole={x:slot.x+riceCanopyOrigin.z,z:diner.z+2.05-riceCanopyOrigin.x,maxWidth:.31,maxDepth:.31};
    expect(fitsApprovedSidewalk(pole,activeSaigonMap(''))).toBe(true);
    expect(hasKitchenClearance(routePropFootprint(pole),occupied)).toBe(true);
    expect(hasKitchenClearance(rect,[rect])).toBe(false);
  });
  it('ships separate cutlery sockets and the same four foods as the V6 menu in a single offline LOD', () => {
    const glb = readFileSync('public/assets/chapter1/rice/kitchen.glb');
    const doc = JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
    expect(doc.nodes.map((node: {name:string})=>node.name)).toEqual(expect.arrayContaining([
      'RiceKitchen','RicePaddle','RiceTongsL','RiceTongsR','stock-setting',
      'stock-pork','stock-chicken','stock-braised','stock-egg']));
    // The grill gets wear and independent cut silhouettes, not a second
    // full-resolution order or its own repeated runtime meal loads.
    let indices=0;
    for (const mesh of doc.meshes) for (const prim of mesh.primitives) indices+=doc.accessors[prim.indices].count;
    expect(indices/3).toBeLessThan(53_000);
    expect(doc.materials.find((m:{name:string})=>m.name==='Seasoned grate')
      .pbrMetallicRoughness.metallicRoughnessTexture).toBeDefined();
    expect(glb.length).toBeLessThan(900_000);
    expect(doc.images.every((image: {uri?:string})=>!image.uri)).toBe(true);
  });
  it('keeps the recorded grill sizzle local and ducks under dialogue',()=>{
    const nearby = grillGain(.7,17,.9,false);
    expect(nearby).toBeGreaterThan(grillGain(3,17,.9,false));
    expect(nearby).toBeGreaterThan(grillGain(.7,17,.9,true));
    expect(grillGain(.7,17,0,false)).toBe(0);
    expect(grillGain(.7,23,.9,false)).toBe(0);
    expect(grillGain(6,17,.9,false)).toBe(0);
    expect(grillGain(.7,17,NaN,false)).toBe(0);
  });
  it('loads no sound before the physical kitchen, shares the active loop and pauses on hide',async()=>{
    const play=vi.fn(async()=>{}), pause=vi.fn(), release=vi.fn();
    const {surface,world,load}=setup();
    Object.assign(world,{atmosphere:{state:{timeOfDay:18}}});
    class TestClip {
      play=play;
      pause=pause;
      removeAttribute=release;
      addEventListener=vi.fn();
      volume=1;
      loop=false;
    }
    vi.stubGlobal('Audio',TestClip);
    const visible=vi.spyOn(document,'hidden','get').mockReturnValue(false);
    const receiver=mountRiceKitchen(world,surface,.182,load);
    try {
      receiver.setSpeech(undefined,undefined,'vi',1);
      expect(play).not.toHaveBeenCalled();
      await Promise.resolve();
      receiver.setSpeech(undefined,undefined,'vi',1);
      receiver.setSpeech('m03.s06.rice_vendor.03',.12,'vi',1);
      expect(play).toHaveBeenCalledTimes(1);
      visible.mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      expect(pause).toHaveBeenCalledOnce();
      receiver.dispose();
      expect(release).toHaveBeenCalledExactlyOnceWith('src');
    } finally {
      receiver.dispose();
      visible.mockRestore();
      vi.unstubAllGlobals();
    }
  });
  it('counter and collision mount together, and resources release only once', async () => {
    const { surface, world, root, add, release, dispose, load } = setup();
    const receiver = mountRiceKitchen(world,surface,.182,load);
    expect(add).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(add).toHaveBeenCalledExactlyOnceWith(rect);
    expect(root.children).toContain(kitchenAt(surface)?.rig?.root);
    receiver.dispose();
    receiver.dispose();
    expect(kitchenAt(surface)).toBeUndefined();
    expect(release).toHaveBeenCalledTimes(1);
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(root.children).toEqual([surface]);
  });
  it('does not start preloading at home or materialize around Alex or an edited fixture', async () => {
    const { surface, world, add, load } = setup();
    world.feet.set(0,0,10);
    mountRiceKitchen(world,surface,.182,load).dispose();
    world.feet.set(slot.x,0,slot.z);
    mountRiceKitchen(world,surface,.182,load).dispose();
    world.feet.set(-17,0,-133);
    world.street.solids.push(rect);
    mountRiceKitchen(world,surface,.182,load).dispose();
    expect(load).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });
  it('drops late GLB results after unload rather than reviving a collider', async () => {
    const { surface, world, add, release, dispose, load } = setup();
    mountRiceKitchen(world,surface,.182,load).dispose();
    await Promise.resolve();
    expect(release).not.toHaveBeenCalled();
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(add).not.toHaveBeenCalled();
  });
});
