// @vitest-environment node
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import * as T from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { atlasPath, bakeContacts, contactFingerprint } from "../../../../../scripts/bakeCourtyardContacts";
import { contact } from "../simulation/scene-kit";
import { CONTACTS, courtyardContacts, shelterBoardingProp } from "./courtyardContacts";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("courtyard prop light", () => {
  it("matches the four supplied assets and separates foot contacts from the open floor", async () => {
    if (process.env.SCAMMAZE_BAKE_CONTACTS === "1") {
      vi.stubGlobal("self", globalThis);
      vi.stubGlobal("Image", class WebpProbe {
        height = 1;
        onload?: () => void;
        set src(_url: string) { queueMicrotask(() => this.onload?.()); }
      });
      vi.stubGlobal("createImageBitmap", async () => ({ width: 1, height: 1, close() {} }));
      await bakeContacts();
    }
    const png = readFileSync(atlasPath);
    expect(png.includes(Buffer.from(contactFingerprint()))).toBe(true);
    const size = png.readUInt32BE(16), half = size / 2;
    expect(size).toBe(256);
    expect(png.readUInt32BE(20)).toBe(size);
    const rows = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
    for (const { tile } of Object.values(CONTACTS)) {
      let dark = 0, middle = 0, border = 0;
      for (let j = 0; j < half; j++) for (let i = 0; i < half; i++) {
        const x = i + half * (tile % 2), y = j + half * Math.floor(tile / 2);
        const occlusion = rows[y * (3 * size + 1) + x * 3 + 2];
        if (occlusion > 230) dark++;
        if (occlusion > 10 && occlusion < 180) middle++;
        if (!i || !j || i === half - 1 || j === half - 1) border += occlusion;
      }
      expect(dark).toBeGreaterThan(1);
      expect(middle).toBeGreaterThan(100);
      expect(border).toBe(0);
    }
  }, 120_000);

  it("leaves the common street quad intact and shares an oriented contact across matching placements", () => {
    const texture = new T.Texture(), release = vi.spyOn(texture, "dispose");
    vi.spyOn(T.TextureLoader.prototype, "load").mockImplementation(() => texture);
    const map = courtyardContacts();
    const base = new T.Group();
    const standard = contact(base, 0, 0, 0, 1, 1, new T.MeshBasicMaterial());
    const uv = [...standard.geometry.attributes.uv.array];
    map.add(base, "bike-pcx.optimized.glb", 1.15);
    map.add(base, "bike-pcx.optimized.glb", 1.15);
    map.add(base, "table-set.optimized.glb", .78);
    const [, pcx, copy, table] = base.children as T.Mesh[];
    expect(pcx.geometry).toBe(copy.geometry);
    expect(table.geometry).not.toBe(pcx.geometry);
    expect([...standard.geometry.attributes.uv.array]).toEqual(uv);
    expect(pcx.geometry.attributes.uv.getY(0)).toBe(.5);
    expect(table.geometry.attributes.uv.getY(0)).toBe(1);
    expect(table.scale.x).toBeCloseTo(.78 * 5.2);
    expect(table.position.y).toBe(.008);
    map.dispose();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("cancels the side stand lean, tracks the PCX axis and leaves the empty LOD empty", () => {
    vi.spyOn(T.TextureLoader.prototype, "load").mockImplementation(() => new T.Texture());
    const map = courtyardContacts();
    const lod = new T.LOD();
    lod.position.set(3.2, .167, -69.4);
    lod.rotation.set(0, 1.2, -.05);
    const high = new T.Group(), reduced = new T.Group(), hidden = new T.Object3D();
    lod.addLevel(high, 0).addLevel(reduced, 18).addLevel(hidden, 60);
    map.parked(lod, "bike-pcx.optimized.glb", 1.15, Math.PI / 2);
    lod.updateMatrixWorld(true);
    const up = new T.Vector3(0, 1, 0);
    for (const group of [high, reduced]) {
      const patch = group.children[0];
      const normal = new T.Vector3(0, 0, 1).transformDirection(patch.matrixWorld);
      expect(normal.dot(up)).toBeCloseTo(1, 8);
      const tyreAxis = new T.Vector3(1, 0, 0).transformDirection(patch.matrixWorld);
      expect(tyreAxis.dot(new T.Vector3(0, 0, 1).applyAxisAngle(up, 1.2))).toBeCloseTo(-1, 8);
      expect(patch.getWorldPosition(new T.Vector3()).y).toBeCloseTo(.175, 7);
    }
    expect(hidden.children).toHaveLength(0);
    map.dispose();
  });

  it("shades each shared finish once without patching clear lenses or converting the bikes to plastic", () => {
    const root = new T.Group();
    const frame = new T.MeshStandardMaterial({ metalness: .4 });
    const glass = new T.MeshStandardMaterial({ transparent: true });
    const glassKey = glass.customProgramCacheKey();
    root.add(new T.Mesh(new T.BoxGeometry(), [frame, glass]), new T.Mesh(new T.BoxGeometry(), frame));
    shelterBoardingProp(root, "bike-pcx.optimized.glb");
    expect(frame.customProgramCacheKey().match(/sheltered/g)).toHaveLength(1);
    expect(frame.metalness).toBe(.4);
    expect(glass.customProgramCacheKey()).toBe(glassKey);
    const tea = new T.Group();
    const plastic = new T.MeshStandardMaterial({ metalness: .21 });
    tea.add(new T.Mesh(new T.BoxGeometry(), plastic));
    shelterBoardingProp(tea, "table-set.optimized.glb");
    expect(plastic.metalness).toBe(0);
  });
});
