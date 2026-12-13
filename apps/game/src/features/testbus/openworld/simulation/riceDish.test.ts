// @vitest-environment node
import { readFileSync } from 'node:fs';
import { Box3, type BufferGeometry, Group, Mesh, type MeshStandardMaterial, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { describe, expect, it, vi } from 'vitest';
import { mouthfuls, riceMenu, type RiceDish } from '../../../../game/narrative/chapter1/riceMeal';
import { makeRiceDish, RICE_MODELS } from './riceDish';
import { disposeScene } from './scene-kit';

async function fromDisk(name: RiceDish | 'setting') {
  const bytes = readFileSync('public' + RICE_MODELS + name + '.glb');
  // Only these two GLBs are needed per order. Catch accidental replacement
  // with a raw production source, a monolithic menu or an uncompressed scan.
  expect(bytes.byteLength).toBeLessThan(name === 'setting' ? 1_350_000 : 650_000);
  const end = 20 + bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, end));
  expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression');
  expect(gltf.images.length).toBeGreaterThanOrEqual(2);
  let triangles = 0;
  for (const mesh of gltf.meshes) {
    for (const part of mesh.primitives) {
      triangles += gltf.accessors[part.indices].count / 3;
      expect(Object.keys(part.attributes)).toEqual(expect.arrayContaining(['POSITION', 'NORMAL', 'COLOR_0']));
    }
  }
  expect(triangles).toBeLessThan(name === 'setting' ? 75_000 : 20_000);
  expect(gltf.materials.some((m: { normalTexture?: unknown }) => m.normalTexture)).toBe(true);
  // Decode the shipped meshopt data, omitting only browser image decoding here.
  gltf.materials = gltf.materials.map(({name,alphaMode}: {name: string; alphaMode?: string}) => ({name, alphaMode}));
  bytes.fill(32, 20, end);
  Buffer.from(JSON.stringify(gltf)).copy(bytes, 20);
  const root = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(bytes).buffer, '')).scene;
  // Use a normal Texture object so UV offsets can be tested without WebGL.
  const plate = root.getObjectByName('porcelain');
  if (plate instanceof Mesh) plate.material.map = new Texture();
  return root;
}

describe('M03 Scene 06 Blender assets', () => {
  it.each(Object.keys(riceMenu) as RiceDish[])('serves %s at tabletop scale and respects restored bites', async dish => {
    const fetch = vi.fn(fromDisk);
    const { plate, portions, ready } = makeRiceDish(dish, fetch);
    for (const name of mouthfuls[0]) portions.get(name)!.visible = false;
    expect(await ready).toBe(true);
    expect(fetch.mock.calls.map(c => c[0])).toEqual(['setting', dish]);
    expect([...portions.keys()].sort()).toEqual(mouthfuls.flat().sort());
    const plateBounds = new Box3().setFromObject(plate.getObjectByName('porcelain')!, true);
    expect(plateBounds.getSize(new Vector3()).x).toBeCloseTo(.24, 3);
    const tray = new Box3().setFromObject(plate.getObjectByName('tray')!, true);
    expect(tray.min.y).toBeCloseTo(0, 3);
    expect(tray.getSize(new Vector3()).x).toBeCloseTo(.361, 3);
    for (const [i, names] of mouthfuls.entries()) {
      for (const name of names) {
        const part = portions.get(name)!;
        expect(part.visible).toBe(i > 0);
        const box = new Box3().setFromObject(part, true);
        expect(box.min.y).toBeGreaterThan(.004);
        expect(box.max.y).toBeLessThan(.055);
        expect(box.min.x).toBeGreaterThan(-.12);
        expect(box.max.x).toBeLessThan(.12);
        // Placing a half-size clone onto the spoon must scale about its bottom,
        // not around the centre of the parent plate or the quantization matrix.
        const bite = part.clone();
        bite.position.set(0, 0, 0);
        bite.scale.setScalar(.5);
        const carried = new Box3().setFromObject(bite, true);
        expect(carried.min.y).toBeCloseTo(0, 4);
        expect(carried.getCenter(new Vector3()).x).toBeCloseTo(0, 4);
        expect(carried.getSize(new Vector3()).z).toBeCloseTo(box.getSize(new Vector3()).z / 2, 4);
      }
      const rice = new Box3().setFromObject(portions.get(names[0])!, true);
      expect(rice.containsPoint(new Vector3(i % 2 ? -.03 : -.065, .01, .04 - Math.floor(i/2) * .035))).toBe(true);
    }
    const porcelain = plate.getObjectByName('porcelain') as Mesh<BufferGeometry, MeshStandardMaterial>;
    const contact = porcelain.material.map as Texture;
    expect(contact.offset.y).toEqual(['pork', 'egg', 'chicken', 'braised'].indexOf(dish) / 4);
    const layers: Record<string, number> = {};
    plate.getObjectByName('traDa')!.traverse(part => {
      if (part instanceof Mesh) {
        layers[part.material.name] = part.renderOrder;
        expect(part.material.depthWrite).toBe(false);
      }
    });
    expect(layers).toEqual({ Tea: 1, Ice: 2, Glass: 3, Meniscus: 4 });
    const tongs = portions.get('main4')!;
    tongs.position.y += .1;
    (porcelain.onBeforeRender as () => void)();
    expect(contact.offset.x).toBe(mouthfuls.length / 8);
    tongs.position.y -= .1;
    for (let eaten = 0; eaten <= mouthfuls.length; eaten++) {
      mouthfuls.forEach((serving, i) => {
        for (const name of serving) portions.get(name)!.visible = i >= eaten;
      });
      (porcelain.onBeforeRender as () => void)();
      expect(contact.offset.x).toBe(eaten / 8);
    }
    disposeScene(plate);
  });

  it('disposes late and partial responses without attaching half of a meal', async () => {
    for (const cancel of [false, true]) {
      const model = new Group();
      const mesh = new Mesh();
      model.add(mesh);
      const cleaned = vi.spyOn(mesh.geometry, 'dispose');
      const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const job = makeRiceDish('egg', async name => {
          if (name === 'setting') return model;
          throw Error('unavailable');
        });
        if (cancel) job.dispose();
        expect(await job.ready).toBe(false);
        expect(cleaned).toHaveBeenCalledOnce();
        expect(new Box3().setFromObject(job.plate).isEmpty()).toBe(true);
        expect(warning).toHaveBeenCalledTimes(cancel ? 0 : 1);
      } finally {
        warning.mockRestore();
      }
    }
  });
});
