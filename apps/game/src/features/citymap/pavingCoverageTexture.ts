import { CanvasTexture, NearestFilter, RedFormat } from 'three';

/** The native paving discard shader reads only .r. WebGL2 can upload the
 * original antialiased canvas into normalized R8 directly. Keep its raster
 * for context restoration; avoid CPU readback or changing the 2D backend. */
export function pavingCoverageTexture(canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas);
  texture.format = RedFormat;
  texture.unpackAlignment = 1; // edited maps can have odd row widths
  texture.flipY = false;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}
