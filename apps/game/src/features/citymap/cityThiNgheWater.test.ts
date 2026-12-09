import * as T from "three";
import { describe, expect, it, vi } from "vitest";
import { canalReflectionInRange, mountThiNgheWater, THI_NGHE_WATER_Y } from "./cityThiNgheWater";

const bounds = {x0:120, x1:720, z0:-312, z1:-288};
describe("Thị Nghè canal render surface", () => {
  it("draws one opaque two-triangle plane above the city ground and below the roadway", () => {
    const root = new T.Group();
    const {mesh} = mountThiNgheWater(root,bounds);
    expect(root.children).toEqual([mesh]);
    expect(mesh.geometry.index?.count).toBe(6);
    expect(mesh.material.transparent).toBe(false);
    expect(mesh.material.depthWrite).toBe(true);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.position.y).toBe(THI_NGHE_WATER_Y);
    expect(mesh.position.y).toBeGreaterThan(-.12);
    expect(mesh.position.y).toBeLessThan(0);
    mesh.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(mesh);
    expect([box.min.x,box.max.x,box.min.z,box.max.z]).toEqual([120,720,-312,-288]);
  });
  it("limits reflection capture to near, above-water camera positions", () => {
    expect(canalReflectionInRange(bounds,new T.Vector3(500,1.7,-315))).toBe(true);
    expect(canalReflectionInRange(bounds,new T.Vector3(500,1.7,-204))).toBe(true);
    expect(canalReflectionInRange(bounds,new T.Vector3(500,1.7,-202))).toBe(false);
    expect(canalReflectionInRange(bounds,new T.Vector3(500,25,-300))).toBe(false);
    expect(canalReflectionInRange(bounds,new T.Vector3(500,-.2,-300))).toBe(false);
  });
  it("tracks the scene clock, rain and sun independently of other surfaces", () => {
    const root = new T.Group();
    const a = mountThiNgheWater(root,bounds);
    const b = mountThiNgheWater(root,bounds);
    const dir = new T.Vector3(.2,.9,.3).normalize();
    a.update(12.5,.67,.85,dir);
    expect(a.mesh.material.uniforms.clock.value).toBe(12.5);
    expect(a.mesh.material.uniforms.night.value).toBe(.67);
    expect(a.mesh.material.uniforms.rain.value).toBe(.85);
    expect(a.mesh.material.uniforms.sun.value.toArray()).toEqual(dir.toArray());
    expect(b.mesh.material.uniforms.clock.value).toBe(0);
    dir.set(0,1,0);
    expect(a.mesh.material.uniforms.sun.value.y).not.toBe(1);
  });
});

describe("Thị Nghè reflection passes", () => {
  function fixture() {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera();
    camera.position.set(500, 1.7, -285);
    camera.updateMatrixWorld();
    const other = camera.clone();
    let enabled = true;
    const { mesh, disposeReflection } = mountThiNgheWater(scene, bounds, () => enabled, camera);
    scene.updateMatrixWorld(true);
    const render = vi.fn();
    const renderer = {
      getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
      setRenderTarget: vi.fn(), render, xr: { enabled: false }, autoClear: true,
      shadowMap: { autoUpdate: false, needsUpdate: false },
      state: { buffers: { depth: { setMask: vi.fn() } } },
    } as unknown as T.WebGLRenderer;
    const now = vi.spyOn(performance, "now");
    return {
      camera, other, mesh, render, now,
      disable: () => { enabled = false; },
      at(ms: number, view = camera) {
        now.mockReturnValue(ms);
        view.updateMatrixWorld();
        mesh.onBeforeRender(renderer, scene, view, mesh.geometry, mesh.material, null!);
      },
      dispose() { now.mockRestore(); disposeReflection(); },
    };
  }

  it("renders four mirror passes per second instead of eight while the view is held", () => {
    const f = fixture();
    try {
      for (let ms = 0; ms < 1000; ms += 25) f.at(ms);
      expect(f.render).toHaveBeenCalledTimes(4);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(1);
    } finally { f.dispose(); }
  });

  it("refreshes a translated, turned or zoomed view in about 67 ms at 60 FPS", () => {
    const f = fixture();
    try {
      f.at(0);
      const initialMatrix = f.mesh.material.uniforms.reflectionMatrix.value.clone();
      f.camera.position.x += .15;
      for (const frame of [1, 2, 3]) f.at(frame * 1000 / 60);
      expect(f.render).toHaveBeenCalledTimes(1);
      f.at(4 * 1000 / 60);
      expect(f.render).toHaveBeenCalledTimes(2);
      expect(f.mesh.material.uniforms.reflectionMatrix.value.equals(initialMatrix)).toBe(false);
      f.camera.rotation.y += .02;
      for (const frame of [5, 6, 7, 8]) f.at(frame * 1000 / 60);
      expect(f.render).toHaveBeenCalledTimes(3);
      f.camera.fov += 4;
      f.camera.updateProjectionMatrix();
      for (const frame of [9, 10, 11, 12, 13]) f.at(frame * 1000 / 60);
      expect(f.render).toHaveBeenCalledTimes(4);
    } finally { f.dispose(); }
  });

  it("only refreshes every third visible primary frame on a heavy 20 FPS scene", () => {
    const f = fixture();
    try {
      for (let ms = 0; ms <= 450; ms += 50) {
        f.camera.position.x += .2;
        f.at(ms, f.other);
        f.at(ms);
      }
      expect(f.render).toHaveBeenCalledTimes(4);
    } finally { f.dispose(); }
  });

  it("backs off after a slow mirror submission without disabling reflections", () => {
    const f = fixture();
    try {
      f.render.mockImplementationOnce(() => { f.now.mockReturnValue(85); });
      f.at(0);
      f.camera.position.x += 1;
      for (let ms = 100; ms <= 325; ms += 25) f.at(ms);
      expect(f.render).toHaveBeenCalledTimes(1);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(1);
      f.at(350);
      expect(f.render).toHaveBeenCalledTimes(2);
    } finally { f.dispose(); }
  });

  it("refreshes immediately when re-entering the nearby High views after moving out of range", () => {
    const f = fixture();
    try {
      f.at(0);
      f.camera.position.z = -100;
      f.at(16);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(0);
      f.camera.position.z = -285;
      f.at(32);
      expect(f.render).toHaveBeenCalledTimes(2);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(1);
    } finally { f.dispose(); }
  });

  it("does not refresh or clear the canal texture when an auxiliary camera sees it", () => {
    const f = fixture();
    try {
      f.at(0, f.other);
      expect(f.render).not.toHaveBeenCalled();
      f.at(0);
      f.other.position.y = -5;
      f.at(300, f.other);
      expect(f.render).toHaveBeenCalledTimes(1);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(1);
      f.disable();
      f.at(350);
      expect(f.mesh.material.uniforms.reflectionReady.value).toBe(0);
    } finally { f.dispose(); }
  });
});
