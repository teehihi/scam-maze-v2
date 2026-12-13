// @vitest-environment node
import { PerspectiveCamera, type WebGLRenderer } from "three";
import { expect, it, vi } from "vitest";
import { insideReflection, reflectionStats, renderPlanarPass } from "./saigonPlanarPass";

function makeRenderer() {
  const host = {};
  let target = host, face = 2, level = 3;
  return {
    shadowMap: { autoUpdate: true, needsUpdate: true },
    xr: { enabled: true },
    getRenderTarget: () => target, getActiveCubeFace: () => face, getActiveMipmapLevel: () => level,
    setRenderTarget: vi.fn((next: object, f: number, m: number) => { target = next; face = f; level = m; }),
  } as unknown as WebGLRenderer;
}

it("lets only the primary view capture a surface, independently per renderer", () => {
  const r = makeRenderer(), other = makeRenderer(), camera = new PerspectiveCamera();
  const nested = vi.fn();
  for (const name of ["canal", "pool", "road"] as const) {
    expect(renderPlanarPass(r, camera, name, () => {
      expect(insideReflection(r)).toBe(true);
      expect(insideReflection(other)).toBe(false);
      expect(r.shadowMap.needsUpdate).toBe(false);
      expect(renderPlanarPass(r, camera, "pool", nested)).toBe(false);
    })).toBe(true);
  }
  expect(nested).not.toHaveBeenCalled();
  expect(reflectionStats(r)).toEqual({ canal: 1, pool: 1, road: 1, active: null, failed: 0 });
  expect(reflectionStats(other).pool).toBe(0);
  expect(r.shadowMap.needsUpdate).toBe(true);
});

it("restores the host render target, shadow request and XR flag after a failed capture", () => {
  const r = makeRenderer(), camera = new PerspectiveCamera();
  const target = r.getRenderTarget();
  expect(() => renderPlanarPass(r, camera, "road", () => {
    r.xr.enabled = false;
    r.setRenderTarget(null);
    throw new Error("aborted capture");
  })).toThrow("aborted capture");
  expect(r.setRenderTarget).toHaveBeenLastCalledWith(target, 2, 3);
  expect(r.xr.enabled).toBe(true);
  expect(r.shadowMap).toMatchObject({ autoUpdate: true, needsUpdate: true });
  expect(reflectionStats(r)).toMatchObject({ active: null, failed: 1, road: 0 });
  expect(renderPlanarPass(r, camera, "canal", () => {})).toBe(true);
});
