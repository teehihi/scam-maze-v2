import { describe, expect, it, vi } from "vitest";
import { ImageBitmapLoader, SRGBColorSpace, Texture } from "three";
import type { GLTFParser } from "three/addons/loaders/GLTFLoader.js";
import { draftWallImages } from "./draftWallImages";

const disposeImage = vi.fn();
const source = () => new Texture({ close: disposeImage } as unknown as ImageBitmap);

function parserFor(pool: ReturnType<typeof draftWallImages>, bytes = [2, 5], name = "concrete_wall_007-map") {
  const textureLoader = new ImageBitmapLoader();
  const decode = vi.fn(async () => source());
  const parser = {
    json: { images: [{ mimeType: "image/jpeg", name, bufferView: 0 }] },
    textureLoader,
    getDependency: vi.fn(async () => new Uint8Array(bytes).buffer),
    loadImageSource: decode,
  } as unknown as GLTFParser;
  pool.register(parser);
  return { parser, decode, read: () => parser.loadImageSource(0, textureLoader) };
}

describe("draft wall images", () => {
  it("deduplicates concurrent decodes but keeps mapping and sampler state independent", async () => {
    const pool = draftWallImages();
    const a = parserFor(pool), b = parserFor(pool);
    const [first, second] = await Promise.all([a.read(), b.read()]);
    expect(a.decode.mock.calls.length + b.decode.mock.calls.length).toBe(1);
    expect(first).not.toBe(second);
    expect(first.source).toBe(second.source);
    first.repeat.set(3, 4);
    first.colorSpace = SRGBColorSpace;
    first.flipY = false;
    expect(second.repeat.toArray()).toEqual([1, 1]);
    expect(second.colorSpace).not.toBe(first.colorSpace);
    expect(second.flipY).toBe(true);
    pool.release();
    first.dispose();
    expect(disposeImage).not.toHaveBeenCalled();
    expect(second.image).toBe(first.image);
  });

  it("does not trust matching names or sizes, and leaves unrelated maps alone", async () => {
    const pool = draftWallImages();
    const one = await parserFor(pool).read();
    const two = await parserFor(pool, [2, 6]).read();
    expect(two.source).not.toBe(one.source);
    const atlas = parserFor(pool, [2, 5], "shop-atlas");
    expect((await atlas.read()).source).not.toBe(one.source);
    expect(atlas.parser.getDependency).not.toHaveBeenCalled();
  });

  it("can retry after rejection and never reuses images across releases or mounts", async () => {
    const pool = draftWallImages();
    const a = parserFor(pool);
    a.decode.mockRejectedValueOnce(new Error("bad JPEG"));
    await expect(a.read()).rejects.toThrow("bad JPEG");
    const retry = await parserFor(pool).read();
    const late = parserFor(pool).read();
    pool.release();
    expect((await late).source).not.toBe(retry.source);
    expect((await parserFor(draftWallImages()).read()).source).not.toBe(retry.source);
  });
});
