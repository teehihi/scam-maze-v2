import { CanvasTexture, NearestFilter, RedFormat } from 'three';

/**
 * The 4096×3240 mask needs the RGBA drawing surface only during upload.
 * Three calls onUpdate after submitting the source, and reads image again on
 * the next upload (e.g. context restoration), not on ordinary texture binds.
 * Keep the same canvas and dimensions, without holding a full-size raster.
 */
class PavingMask extends CanvasTexture {
  private released = false;
  private readonly paint: () => void;

  constructor(canvas: HTMLCanvasElement, paint: () => void) {
    super(canvas);
    this.paint = paint;
    this.onUpdate = () => {
      if (this.released) return;
      const width = canvas.width;
      canvas.width = 0;
      canvas.width = width;
      this.released = true;
    };
  }

  override get image(): HTMLCanvasElement {
    if (this.released) {
      this.paint();
      this.released = false;
    }
    return super.image;
  }
}

/** The native paving discard shader reads only .r. WebGL2 can upload the
 * original antialiased canvas into normalized R8 directly. Without a replay
 * callback keep the source intact, as for a regular CanvasTexture. */
export function pavingCoverageTexture(canvas: HTMLCanvasElement, repaint?: () => void) {
  const texture = repaint ? new PavingMask(canvas, repaint) : new CanvasTexture(canvas);
  texture.format = RedFormat;
  texture.unpackAlignment = 1; // edited maps can have odd row widths
  texture.flipY = false;
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}
