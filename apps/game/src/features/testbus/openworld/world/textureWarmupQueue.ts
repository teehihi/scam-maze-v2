import { DepthTexture, type Texture } from "three";

/** Keep references only until the frame-budgeted upload. A material may
 * retire during hydration, before its turn at the front of the queue. */
export class TextureWarmupQueue {
  private readonly seen = new WeakSet<Texture>();
  private readonly pending = new Set<Texture>();
  private closed = false;

  get length() { return this.pending.size; }

  enqueue(texture: Texture) {
    // The render target owns allocation of its attachments.
    if (this.closed || texture.isRenderTargetTexture || texture instanceof DepthTexture || this.seen.has(texture)) return;
    this.seen.add(texture);
    this.pending.add(texture);
    texture.addEventListener("dispose", this.cancel);
  }

  private readonly cancel = ({target}: {target: Texture}) => {
    this.pending.delete(target);
    this.seen.delete(target);
    target.removeEventListener("dispose", this.cancel);
  };

  take() {
    const texture = this.pending.values().next().value;
    if (texture) {
      this.pending.delete(texture);
      texture.removeEventListener("dispose", this.cancel);
    }
    return texture;
  }

  dispose() {
    this.closed = true;
    for (const texture of this.pending) texture.removeEventListener("dispose", this.cancel);
    this.pending.clear();
  }
}
