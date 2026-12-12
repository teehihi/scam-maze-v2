import { CanvasTexture, NearestFilter, NoColorSpace, RedFormat, UnsignedByteType } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { pavingCoverageTexture } from './pavingCoverageTexture';

describe('native paving mask storage', () => {
  it.each([[5, 131], [4096, 3240]])('retains the unmodified %i×%i canvas and uses one normalized channel', (width, height) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const getContext = vi.spyOn(canvas, 'getContext');
    const mask = pavingCoverageTexture(canvas);
    expect(mask).toBeInstanceOf(CanvasTexture);
    expect(mask.image).toBe(canvas);
    expect([canvas.width, canvas.height]).toEqual([width, height]);
    expect(getContext).not.toHaveBeenCalled();
    expect(mask).toMatchObject({
      format: RedFormat, type: UnsignedByteType, flipY: false, unpackAlignment: 1,
      magFilter: NearestFilter, minFilter: NearestFilter, generateMipmaps: false, colorSpace: NoColorSpace,
    });
    expect(mask.version).toBeGreaterThan(0);
    mask.dispose();
  });
});

it('drops the scratch raster only after upload and replays it once on demand without dirtying the texture', () => {
  const canvas = Object.assign(document.createElement('canvas'), { width: 51, height: 79 });
  const resize = vi.spyOn(canvas, 'width', 'set');
  const repaint = vi.fn();
  const texture = pavingCoverageTexture(canvas, repaint);
  const version = texture.version;
  expect(texture.image).toBe(canvas);
  expect(repaint).not.toHaveBeenCalled();
  texture.onUpdate();
  expect(resize.mock.calls).toEqual([[0], [51]]);
  expect([canvas.width, canvas.height]).toEqual([51, 79]);
  expect(repaint).not.toHaveBeenCalled();
  expect(texture.image).toBe(canvas);
  expect(texture.image).toBe(canvas);
  expect(repaint).toHaveBeenCalledOnce();
  expect(texture.version).toBe(version);
  texture.onUpdate();
  texture.dispose();
  expect(repaint).toHaveBeenCalledOnce();
});
