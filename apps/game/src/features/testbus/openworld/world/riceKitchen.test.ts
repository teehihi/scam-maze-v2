import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { activeSaigonMap } from '../../../citymap/draftCityView';
import { BINH_TAY } from './binhTaySite';
import { BINH_TAY_APPROACH_PROPS, fitsApprovedSidewalk, routePropFootprint } from './saigonNeighborhoodProps';
import { grillGain, hasKitchenClearance, kitchenAt, kitchenSlot, mountRiceKitchen } from './riceKitchen';
import type { OpenWorldEngine } from './OpenWorldEngine';

const slot = kitchenSlot(-18.61,-132.5);
const rect = routePropFootprint(slot);

function setup() {
  const surface = new Group();
  surface.position.set(-18.61,.918,-132.5);
  const root = new Group();
  root.add(surface);
  const release = vi.fn(), add = vi.fn(() => release);
  const world = { street: { solids: [] }, districts: { solids: [] }, feet: new Vector3(-17,0,-133),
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
  it('uses approved pavement, preserving shutter access, gate throats and over four metres of public aisle', () => {
    expect(fitsApprovedSidewalk(slot,activeSaigonMap(''))).toBe(true);
    expect(rect.x0 - BINH_TAY.x1).toBeGreaterThan(1.3);
    expect(-12.56 - rect.x1).toBeGreaterThan(4);
    for(const z of [BINH_TAY.entry,...BINH_TAY.sideEntrances]) expect(rect.z0>z+.9 || rect.z1<z-.9).toBe(true);
    expect(hasKitchenClearance(rect,BINH_TAY_APPROACH_PROPS.map(routePropFootprint))).toBe(true);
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
