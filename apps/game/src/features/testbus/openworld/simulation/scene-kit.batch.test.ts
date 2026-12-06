import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { expect, it } from "vitest";
import { batch } from "./scene-kit";

it("expands and batches opaque props without changing geometry bytes, materials, shadows or sources", () => {
  const group = new T.Group();
  group.position.set(8, 2, -3);
  group.rotation.y = .43;
  const surface = new T.MeshStandardMaterial();
  const shared = new T.BoxGeometry(2, 3, 5, 2, 2, 2);
  const nonindexed = new T.PlaneGeometry(3, 4).toNonIndexed();
  const items = [new T.Mesh(shared,surface),new T.Mesh(shared,surface),new T.Mesh(nonindexed,surface)];
  const originals = items.map(item => new Float32Array(item.geometry.getAttribute("position").array));
  const originalIndex = Array.from(shared.index!.array);
  const child = new T.Group();
  child.scale.set(.8,2,1.5);
  child.rotation.set(.1,-.25,.32);
  group.add(child);
  for (const [i,item] of items.entries()) {
    item.position.set(i * 3, 2-i, -i);
    item.rotation.set(i*.2,i*.11,-i*.05);
    item.castShadow = true;
    item.receiveShadow = false;
    child.add(item);
  }
  const transparent = new T.Mesh(shared,new T.MeshBasicMaterial({transparent:true}));
  child.add(transparent);
  group.updateMatrixWorld(true);
  const rootInv = group.matrixWorld.clone().invert();
  const prior = items.map(item => {
    const clone = item.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(rootInv,item.matrixWorld));
    return clone.index ? clone.toNonIndexed() : clone;
  });
  const expected = mergeGeometries(prior)!;
  batch(group);
  const merged = group.children.find((item): item is T.Mesh => item instanceof T.Mesh)!;
  expect(merged.geometry.index).toBeNull();
  for (const name of ["position","normal","uv"]) {
    expect(merged.geometry.getAttribute(name).array).toEqual(expected.getAttribute(name).array);
  }
  expect(merged.material).toBe(surface);
  expect(merged.castShadow).toBe(true);
  expect(merged.receiveShadow).toBe(false);
  expect(transparent.parent).toBe(child);
  expect(Array.from(shared.index!.array)).toEqual(originalIndex);
  for (const [i,item] of items.entries()) expect(item.geometry.getAttribute("position").array).toEqual(originals[i]);
});

it("retains indexed street vertices with the same triangle order and transformed attributes", () => {
  const group = new T.Group();
  group.position.set(31, -4, 2);
  const child = new T.Group();
  child.rotation.y = 0.45;
  group.add(child);
  const surface = new T.MeshStandardMaterial();
  const source = new T.SphereGeometry(1.2, 12, 8);
  const positionBefore = source.getAttribute("position").array.slice();
  const indexBefore = source.index!.array.slice();
  const items = [new T.Mesh(source, surface), new T.Mesh(source, surface)];
  for (const [i, item] of items.entries()) {
    item.position.set(i * 2, 1, -i);
    item.scale.set(2, 0.7, 1.4);
    item.rotation.set(0.2, -0.4, 0.6);
    item.receiveShadow = true;
    child.add(item);
  }
  group.updateMatrixWorld(true);
  const rootInv = group.matrixWorld.clone().invert();
  const expected = mergeGeometries(items.map(item => item.geometry.toNonIndexed()
    .applyMatrix4(new T.Matrix4().multiplyMatrices(rootInv, item.matrixWorld))))!;

  batch(group);
  const output = group.children.find((item): item is T.Mesh => item instanceof T.Mesh)!;
  expect(output.geometry.index?.count).toBe(indexBefore.length * items.length);
  expect(output.geometry.getAttribute("position").count).toBe(source.getAttribute("position").count * items.length);
  expect(output.geometry.getAttribute("position").count).toBeLessThan(expected.getAttribute("position").count);
  const triangles = output.geometry.toNonIndexed();
  for (const attr of ["position", "normal", "uv"]) {
    expect(triangles.getAttribute(attr).array).toEqual(expected.getAttribute(attr).array);
  }
  expect(output.material).toBe(surface);
  expect(output.receiveShadow).toBe(true);
  expect(output.castShadow).toBe(false);
  expect(source.getAttribute("position").array).toEqual(positionBefore);
  expect(source.index!.array).toEqual(indexBefore);
});

it("keeps the original meshes when attribute layouts cannot be merged", () => {
  const group = new T.Group();
  const surface = new T.MeshBasicMaterial();
  const first = new T.Mesh(new T.BoxGeometry(), surface);
  const second = new T.Mesh(new T.BoxGeometry(), surface);
  second.geometry.deleteAttribute("uv");
  group.add(first, second);
  batch(group);
  expect(group.children).toEqual([first, second]);
});
