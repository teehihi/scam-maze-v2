import * as T from "three";
import { expect, it, vi } from "vitest";
import { BOX_HEIGHT, catchBox, coolerStack } from "./fishDeliveryProps";
import { disposeScene } from "./scene-kit";

function canvas() {
  const fillText = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
    fillText, fillRect() {}, save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {},
    ellipse() {}, fill() {}, arc() {}, stroke() {}, moveTo() {}, quadraticCurveTo() {},
    createLinearGradient: () => ({addColorStop() {}}),
  }) as never);
  return fillText;
}

it("preserves the two lift surfaces and stencils Vietnamese cargo on the actual shell", () => {
  const text = canvas();
  const stack = coolerStack();
  const bounds = new T.Box3().setFromObject(stack);
  expect(bounds.min.y).toBeCloseTo(0,5);
  expect(bounds.max.y).toBeCloseTo(2 * BOX_HEIGHT,5);
  expect(bounds.max.x).toBeCloseTo(.30,5);
  expect(bounds.max.z).toBeCloseTo(.2025,5);
  expect(text.mock.calls.map(c => c[0])).toEqual(expect.arrayContaining([
    "CÁ ĐIÊU HỒNG - 40KG", "CÁ LÓC - 32KG", "BÌNH ĐIỀN",
  ]));
  expect(stack.material.map?.colorSpace).toBe(T.SRGBColorSpace);
  expect(stack.material.roughnessMap?.colorSpace).toBe(T.NoColorSpace);
  disposeScene(stack);
});

it("keeps a genuinely hollow tub, grips and an instanced load attached through a turn", () => {
  canvas();
  const tub = catchBox();
  const ray = new T.Raycaster();
  const top = (x: number) => {
    ray.set(new T.Vector3(x,1,0), new T.Vector3(0,-1,0));
    return ray.intersectObject(tub,false)[0]?.point.y;
  };
  expect(top(.012)).toBeCloseTo(.030,5);
  expect(top(.262)).toBeCloseTo(.255,5);
  for (const side of [-1,1]) {
    ray.set(new T.Vector3(side*.305,.173,-.038),new T.Vector3(-side,0,0));
    expect(ray.intersectObject(tub,true)[0]?.distance).toBeCloseTo(.013,4);
  }
  const fish = tub.getObjectByName("FishDelivery-fresh-catch") as T.InstancedMesh;
  const ice = tub.getObjectByName("FishDelivery-crushed-ice") as T.InstancedMesh;
  expect(fish.count).toBe(3);
  expect(ice.count).toBeGreaterThan(100);
  expect(tub.children).toHaveLength(3);
  tub.position.set(0,2 * BOX_HEIGHT,.43);
  tub.rotation.y = Math.PI;
  tub.updateMatrixWorld();
  for (const load of [fish,ice]) {
    const bounds = new T.Box3().setFromObject(load);
    expect(bounds.min.y).toBeGreaterThan(tub.position.y);
    expect(bounds.max.y).toBeLessThan(tub.position.y + .28);
    expect(bounds.min.x).toBeGreaterThan(-.25);
    expect(bounds.max.x).toBeLessThan(.25);
    expect(bounds.min.z).toBeGreaterThan(.43 - .17);
    expect(bounds.max.z).toBeLessThan(.43 + .17);
  }
  disposeScene(tub);
});
