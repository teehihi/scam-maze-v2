// @vitest-environment node
import { DepthTexture, Texture, WebGLRenderTarget } from "three";
import { describe, expect, it, vi } from "vitest";
import { TextureWarmupQueue } from "./textureWarmupQueue";

describe("frame-budgeted texture uploads", () => {
  it("drains distinct maps once in arrival order and releases their listeners", () => {
    const queue = new TextureWarmupQueue();
    const a = new Texture(), b = new Texture();
    const off = vi.spyOn(a,"removeEventListener");
    queue.enqueue(a);
    queue.enqueue(b);
    queue.enqueue(a);
    expect(queue.length).toBe(2);
    expect(queue.take()).toBe(a);
    expect(off).toHaveBeenCalledWith("dispose", expect.any(Function));
    queue.enqueue(a);
    expect(queue.take()).toBe(b);
    expect(queue.take()).toBeUndefined();
  });

  it("does not reallocate retired textures or a render target attachment", () => {
    const queue = new TextureWarmupQueue();
    const gone = new Texture(), live = new Texture();
    const target = new WebGLRenderTarget(8,8);
    queue.enqueue(gone);
    queue.enqueue(live);
    queue.enqueue(target.texture);
    queue.enqueue(new DepthTexture(8,8));
    gone.dispose();
    expect(queue.length).toBe(1);
    expect(queue.take()).toBe(live);
    expect(queue.length).toBe(0);
    target.dispose();
  });

  it("detaches pending cancellation callbacks on exit and ignores late loader completions", () => {
    const queue = new TextureWarmupQueue();
    const pending = new Texture();
    const on = vi.spyOn(pending,"addEventListener");
    const off = vi.spyOn(pending,"removeEventListener");
    queue.enqueue(pending);
    queue.dispose();
    expect(off).toHaveBeenCalledWith("dispose", on.mock.calls[0][1]);
    queue.enqueue(new Texture());
    expect(queue.take()).toBeUndefined();
  });
});
