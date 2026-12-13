import * as T from "three";
import { describe, expect, it } from "vitest";
import { createFeedGesture, makePhoneDisplaySurface } from "./landlordPhoneScreen";

describe("Tuấn's Maskbook screen", () => {
  it("stays still without contact and follows the physical stroke in either direction", () => {
    const feed = createFeedGesture();
    expect(feed.update(1, null)).toBe(18);
    expect(feed.update(.02, 80)).toBe(18);
    expect(feed.update(.02, 91)).toBe(29);
    expect(feed.update(.02, 88)).toBe(26);
  });
  it("coasts only after release and stops on interruption", () => {
    const feed = createFeedGesture();
    feed.update(.02, 50);
    const held = feed.update(.02, 65);
    const first = feed.update(.06, null);
    expect(first).toBeGreaterThan(held);
    const interrupted = feed.update(.06, null, true);
    expect(interrupted).toBe(first);
    expect(feed.update(1, null)).toBe(first);
    expect(feed.update(.02, 120)).toBe(first);
  });
  it("does not scroll on an isolated tap", () => {
    const feed = createFeedGesture();
    feed.update(.02, 80);
    expect(feed.update(.05, null)).toBe(18);
  });
});

it("maps the UI to a transformed curved OLED without filling the missing corners", () => {
  const outline = new T.Shape();
  outline.moveTo(-.02,-.065);outline.lineTo(.02,-.065);outline.quadraticCurveTo(.03,-.065,.03,-.055);
  outline.lineTo(.03,.055);outline.quadraticCurveTo(.03,.065,.02,.065);
  outline.lineTo(-.02,.065);outline.quadraticCurveTo(-.03,.065,-.03,.055);
  outline.lineTo(-.03,-.055);outline.quadraticCurveTo(-.03,-.065,-.02,-.065);
  const panel = new T.Mesh(new T.ShapeGeometry(outline), new T.MeshBasicMaterial());
  panel.scale.set(1.1,1.2,1);
  panel.position.set(.012,.023,.004);panel.rotation.z=Math.PI;
  panel.updateMatrixWorld(true);
  const display=makePhoneDisplaySurface(panel,.007)!;
  expect(display.center.toArray()).toEqual([expect.closeTo(.012,7),expect.closeTo(.023,7),.007]);
  const uv=display.geometry.getAttribute("uv");
  const points=display.geometry.getAttribute("position");
  expect(points.count).toBe(panel.geometry.getAttribute("position").count);
  expect(display.geometry.index?.count).toBe(panel.geometry.index?.count);
  for(let i=0;i<points.count;i++){
    expect(points.getZ(i)).toBeCloseTo(.00008,7);
    expect(Math.min(uv.getX(i),1-uv.getX(i),uv.getY(i),1-uv.getY(i))).toBeGreaterThanOrEqual(0);
    expect(Math.max(Math.min(uv.getX(i),1-uv.getX(i)),Math.min(uv.getY(i),1-uv.getY(i)))).toBeGreaterThan(.025);
  }
  display.geometry.dispose();panel.geometry.dispose();panel.material.dispose();
});
