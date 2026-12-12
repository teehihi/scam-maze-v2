// @vitest-environment node
import { expect, it } from "vitest";
import * as T from "three";
import { createLandlordFurniture, LANDLORD_DESK as D } from "./landlordFurniture";
import { disposeScene } from "./scene-kit";

const bounds = (object: T.Object3D) => new T.Box3().setFromObject(object, true);

it("keeps both props grounded, with the original seat and a clear desktop and knee well", () => {
  const {chair,desk} = createLandlordFurniture();
  const frame = bounds(chair), shell = bounds(desk);
  expect(frame.min.y).toBeCloseTo(0,5);
  expect(frame.max.y).toBeCloseTo(.853,4);
  expect(frame.min.z).toBeCloseTo(-.249,4);
  expect(shell.min.y).toBeCloseTo(0,5);
  expect(shell.min.x).toBeCloseTo(-D.width/2,5);
  expect(shell.max.x).toBeCloseTo(D.width/2,5);
  expect(shell.max.y).toBeCloseTo(D.height,5);
  expect(shell.max.z).toBeCloseTo(D.depth/2,5);
  const down = new T.Vector3(0,-1,0);
  const ray = new T.Raycaster(new T.Vector3(0,1,0),down.clone());
  expect(ray.intersectObject(chair,true)[0].point.y).toBeCloseTo(.43,4);
  for (const x of [.04,.22,.40]) {
    ray.set(new T.Vector3(x,1,0),down);
    expect(ray.intersectObject(desk,true)[0].point.y).toBeCloseTo(.73,4);
    ray.set(new T.Vector3(x,.55,-.35),new T.Vector3(0,0,1));
    expect(ray.intersectObject(desk,true)[0].point.z).toBeGreaterThan(.25);
  }
  disposeScene(new T.Group().add(chair,desk));
});

it("slides the hollow drawer and swings the door independently into the owner's free space", () => {
  const {chair,desk,drawer,door,setOpen} = createLandlordFurniture();
  chair.position.set(.22,0,-.531);
  const seated = bounds(chair);
  setOpen(-1,-1);
  expect(bounds(door).min.z).toBeCloseTo(-.30125,5);
  expect(bounds(drawer).min.z).toBeCloseTo(D.frontZ,5);
  setOpen(1,0);
  desk.updateMatrixWorld(true);
  expect(door.rotation.y).toBe(0);
  const down = new T.Raycaster(new T.Vector3(-.36,.75,-.48),new T.Vector3(0,-1,0));
  expect(down.intersectObject(desk,true)[0].point.y).toBeCloseTo(.536,4);
  for (let i = 0; i <= 18; i++) {
    setOpen(1.5,i/18);
    const cabinet = bounds(door), slide = bounds(drawer);
    expect(slide.min.z).toBeCloseTo(-.602,4);
    expect(cabinet.min.z).toBeGreaterThan(-.693);
    expect(cabinet.max.y).toBeLessThan(slide.min.y);
    expect(cabinet.intersectsBox(seated)).toBe(false);
    expect(slide.intersectsBox(seated)).toBe(false);
  }
  setOpen(0,1.3);
  desk.updateMatrixWorld(true);
  expect(door.rotation.y).toBe(Math.PI/2);
  expect(bounds(door).min.z).toBeCloseTo(-.692,5);
  const into = new T.Raycaster(new T.Vector3(-.40,.28,-.4),new T.Vector3(0,0,1));
  expect(into.intersectObject(desk,true)[0].point.z).toBeCloseTo(.272,4);
  disposeScene(new T.Group().add(chair,desk));
});
