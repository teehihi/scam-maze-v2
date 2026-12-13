// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { Scene, WebGLRenderTarget } from 'three';
import { Engine } from './engine';

function room() {
  const engine = Object.create(Engine.prototype) as Engine;
  const fromScene = vi.fn(() => new WebGLRenderTarget(4, 4));
  const pmrem = { fromScene, dispose: vi.fn() };
  const isContextLost = vi.fn(() => false);
  const renderer = { domElement: document.createElement('canvas'), getContext: () => ({ isContextLost }), dispose: vi.fn() };
  Object.assign(engine, {
    scene: new Scene(), envScene: new Scene(), envParts: {}, envDirty: true, disposed: false,
    pmrem, renderer, lightLevels: { ceiling: 0, desk: 0, bed: 0, kitchen: 0 },
    opts: {}, checkpointFrameWaiters: [], timeouts: [], arms: { dispose: vi.fn() }, audio: { dispose: vi.fn() },
  });
  engine.buildEnvScene();
  return { engine, pmrem, isContextLost, renderer };
}

it('binds the next room reflection before releasing the previous full target', () => {
  const { engine, pmrem } = room();
  const a = new WebGLRenderTarget(4, 4), b = new WebGLRenderTarget(4, 4);
  const release = vi.fn(() => expect(engine.scene.environment).toBe(b.texture));
  a.addEventListener('dispose', release);
  pmrem.fromScene.mockReturnValueOnce(a).mockReturnValueOnce(b);
  engine.updateEnv();
  expect(engine.scene.environment).toBe(a.texture);
  expect(release).not.toHaveBeenCalled();
  engine.lightLevels.desk = 1;
  engine.updateEnv();
  expect(pmrem.fromScene).toHaveBeenLastCalledWith(engine.envScene, 0.03, 0.1, 50);
  expect(engine.scene.environmentIntensity).toBe(0.55);
  expect(release).toHaveBeenCalledOnce();
});

it('keeps the previous reflection on context loss or a failed bake and releases once at teardown', () => {
  const { engine, pmrem, renderer, isContextLost } = room();
  const a = new WebGLRenderTarget(4, 4);
  const release = vi.spyOn(a, 'dispose');
  pmrem.fromScene.mockReturnValueOnce(a).mockImplementationOnce(() => { throw new Error('bake failed'); });
  engine.updateEnv();
  engine.envDirty = true;
  isContextLost.mockReturnValueOnce(true);
  engine.updateEnv();
  expect(engine.envDirty).toBe(true);
  expect(() => engine.updateEnv()).toThrow('bake failed');
  expect(engine.scene.environment).toBe(a.texture);
  expect(release).not.toHaveBeenCalled();
  engine.dispose();
  engine.dispose();
  engine.updateEnv();
  expect(engine.scene.environment).toBeNull();
  expect(pmrem.fromScene).toHaveBeenCalledTimes(2);
  expect(release).toHaveBeenCalledOnce();
  expect(pmrem.dispose).toHaveBeenCalledOnce();
  expect(release.mock.invocationCallOrder[0]).toBeLessThan(renderer.dispose.mock.invocationCallOrder[0]);
});
