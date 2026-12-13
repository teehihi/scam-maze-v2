// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { WebGLRenderer } from "three";
import { acquirePhoneReflections } from "./phoneReflections";

const { bake, disposeScratch } = vi.hoisted(() => ({
  bake: vi.fn(() => ({ texture: {}, dispose: vi.fn() })),
  disposeScratch: vi.fn(),
}));

vi.mock("three", async (importOriginal) => ({
  ...await importOriginal<typeof import("three")>(),
  PMREMGenerator: class {
    fromScene = bake;
    dispose = disposeScratch;
  },
}));

describe("phone reflection atlas ownership", () => {
  it("keeps the handset's atlas live across held-hand remounts and disposes the whole target once", () => {
    bake.mockClear();
    const gl = {} as WebGLRenderer;
    const phone = acquirePhoneReflections(gl);
    const target = bake.mock.results.at(-1)!.value;
    for (let cycle = 0; cycle < 7; cycle++) {
      const hand = acquirePhoneReflections(gl);
      expect(hand.texture).toBe(phone.texture);
      hand.release();
      hand.release();
    }
    expect(bake).toHaveBeenCalledTimes(1);
    expect(target.dispose).not.toHaveBeenCalled();
    phone.release();
    phone.release();
    expect(target.dispose).toHaveBeenCalledTimes(1);
    const next = acquirePhoneReflections(gl);
    expect(next.texture).not.toBe(phone.texture);
    next.release();
  });

  it("never borrows a renderer's target from another context or frees a remaining hand", () => {
    bake.mockClear();
    const gl = {} as WebGLRenderer;
    const hand = acquirePhoneReflections(gl);
    const target = bake.mock.results.at(-1)!.value;
    const phone = acquirePhoneReflections(gl);
    const next = acquirePhoneReflections({} as WebGLRenderer);
    expect(next.texture).not.toBe(phone.texture);
    phone.release();
    next.release();
    expect(target.dispose).not.toHaveBeenCalled();
    hand.release();
    expect(target.dispose).toHaveBeenCalledTimes(1);
  });

  it("releases scratch resources after bake failure and permits an immediate retry", () => {
    bake.mockClear();
    const gl = {} as WebGLRenderer;
    disposeScratch.mockClear();
    bake.mockImplementationOnce(() => { throw new Error("No render target"); });
    expect(() => acquirePhoneReflections(gl)).toThrow("No render target");
    expect(disposeScratch).toHaveBeenCalledOnce();
    const retry = acquirePhoneReflections(gl);
    expect(retry.texture).toBeDefined();
    retry.release();
  });
});
