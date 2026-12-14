import { CubeUVReflectionMapping, HalfFloatType, Texture, WebGLRenderTarget, type WebGLRenderer } from "three";
import { describe, expect, it, vi } from "vitest";
import { SaigonSkyProbes, skyProbeStep } from "./saigonSkyProbes";

function fixture() {
  const host = new WebGLRenderTarget(17, 13);
  const renderer = {
    getRenderTarget: () => host, getActiveCubeFace: () => 3, getActiveMipmapLevel: () => 1,
    setRenderTarget: vi.fn(), render: vi.fn(), xr: {enabled: true}, shadowMap: {autoUpdate: true, needsUpdate: true},
  };
  const probes = new SaigonSkyProbes(renderer as unknown as WebGLRenderer);
  const sunset = new Texture({width:768,height:1024} as HTMLCanvasElement);
  sunset.type = HalfFloatType;
  return { probes, host, renderer, night: new Texture(), sunset, day: new Texture() };
}

describe("Twilight sky probes", () => {
  it("moves monotonically without a probe jump at the old switch points", () => {
    let prev = skyProbeStep(-1);
    for (let i = -999; i <= 1000; i++) {
      const next = skyProbeStep(i / 1000);
      expect(next - prev).toBeGreaterThanOrEqual(0);
      expect(next - prev).toBeLessThanOrEqual(1);
      prev = next;
    }
    expect(skyProbeStep(.03)).toBe(skyProbeStep(1) / 2);
  });

  it("skips steady days and nights and keeps one linear atlas during changing weather", () => {
    const {probes, renderer, night, sunset, day, host} = fixture();
    const mix = (y: number, cloud: number) => probes.mix(y, cloud, night, sunset, day);
    expect(mix(1, 1)).toBe(day);
    expect(mix(-1, 1)).toBe(night);
    expect(mix(.03, .2)).toBe(sunset);
    expect(renderer.render).not.toHaveBeenCalled();
    const blended = mix(.12, .22);
    expect(blended.mapping).toBe(CubeUVReflectionMapping);
    expect(blended.type).toBe(sunset.type);
    expect(blended.image.width).toBe(768);
    expect(blended.image.height).toBe(1024);
    expect(mix(.12, .22)).toBe(blended);
    expect(probes.draws).toBe(1);
    expect(mix(.12, .98)).toBe(blended);
    expect(mix(-.08, .94)).toBe(blended);
    expect(renderer.render).toHaveBeenCalledTimes(3);
    expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(host, 3, 1);
    expect(probes.owns(blended)).toBe(true);
    const target = renderer.setRenderTarget.mock.calls[0][0] as WebGLRenderTarget;
    const release = vi.fn();
    target.addEventListener("dispose",release);
    probes.dispose();
    expect(release).toHaveBeenCalledOnce();
    expect(probes.owns(blended)).toBe(false);
  });

  it("preserves a pending shadow update even on failure and retries on the next tick", () => {
    const {probes, renderer, night, sunset, day, host} = fixture();
    renderer.render.mockImplementationOnce(() => { throw Error("interrupted"); });
    const mix = () => probes.mix(.07, .3, night, sunset, day);
    expect(mix).toThrow("interrupted");
    expect(probes.draws).toBe(0);
    expect(renderer.shadowMap).toEqual({autoUpdate:true,needsUpdate:true});
    expect(renderer.xr.enabled).toBe(true);
    expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(host, 3, 1);
    mix();
    expect(probes.draws).toBe(1);
    probes.dispose();
  });
});
