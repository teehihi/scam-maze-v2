import * as T from 'three';
import { expect, it } from 'vitest';
import { GARDEN_LEVEL } from './gardenPlan';
import { ORIGIN_X, ORIGIN_Z } from './plan';
import { behindOffice, seesGarden, terraceDetailLod } from './terraceSight';

it('keeps the court through its portal and skips the street behind the tea and book walls', () => {
  const cam = new T.PerspectiveCamera(64, 16 / 9, 0.05, 1400);
  function look(x: number, z: number, yaw: number) {
    cam.position.set(ORIGIN_X + x, GARDEN_LEVEL.y + 1.62, ORIGIN_Z + z);
    cam.rotation.set(0, yaw, 0);
    cam.updateMatrixWorld();
    return seesGarden(cam, x, z);
  }
  expect(behindOffice(-46.91, 0.36)).toBe(true);
  expect(behindOffice(-47.82, 6.389)).toBe(false);
  expect(behindOffice(-49.92, 1.43)).toBe(false);
  expect(behindOffice(-47.82, 11.53)).toBe(false);
  expect(look(-47.82, 6.389, Math.PI)).toBe(true);
  expect(look(-47.82, 0.51, Math.PI)).toBe(true);
  expect(look(-46.91, 0.36, 2.112)).toBe(true);
  expect(look(-47.82, 3.41, Math.PI / 2)).toBe(false);
  expect(look(-57.8, 3.41, Math.PI / 2)).toBe(false);
  expect(look(-58.1, 3.41, -1.94)).toBe(true);
  expect(look(-51.4, 8.54, -0.22)).toBe(true);
  expect(look(-39.44, 4.89, Math.PI)).toBe(false);
  expect(look(-30.01, 7.68, 1.088)).toBe(false);
  expect(look(-47.82, 11.53, 1.773)).toBe(true);
});

it('scopes far street detail LOD to one terrace pass and preserves unrelated layers, large groups and the skyline', () => {
  const scene = new T.Scene(),
    street = new T.Group(),
    city = new T.Group(),
    root = new T.Group();
  scene.add(street);
  street.add(city);
  city.add(root);
  const line = new T.BoxGeometry(0.7, 1.9, 0.37),
    mat = new T.MeshBasicMaterial();
  function add(parent: T.Object3D, x: number, y: number, scale = 1) {
    const o = new T.Mesh(line, mat);
    o.position.set(x, y, -18);
    o.scale.setScalar(scale);
    parent.add(o);
    o.layers.enable(7);
    return o;
  }
  const lot = add(root, 20, 1);
  const near = add(street, 370, 8);
  const tall = add(street, -180, 16.9);
  const large = add(street, -200, 5, 18);
  const far = add(city, -320, 2);
  const tallChild = add(far, 0, 58);
  const hidden = add(city, -130, 3);
  hidden.visible = false;
  const bus = add(scene, -5, 2);
  const mask = far.layers.mask;
  const lod = terraceDetailLod(root);
  const restore = lod();
  expect(restore).toBeTypeOf('function');
  for (const o of [lot, near, tall, large, tallChild, hidden]) expect(o.layers.mask).toBe(mask);
  for (const o of [far, bus]) {
    expect(o.visible).toBe(true);
    expect(o.layers.isEnabled(0)).toBe(false);
    expect(o.layers.isEnabled(7)).toBe(true);
  }
  restore?.();
  for (const o of [far, bus]) expect(o.layers.mask).toBe(mask);
  far.position.set(461, 1, -19);
  bus.removeFromParent();
  expect(lod()).toBeUndefined();
  expect(hidden.visible).toBe(false);
  line.dispose();
  mat.dispose();
});

it('retains the nearest part of an aggregate and removes only distant low batches or non-writing proxies', () => {
  const scene = new T.Scene(),
    city = new T.Group(),
    root = new T.Group();
  scene.add(city);
  city.add(root);
  const geo = new T.BoxGeometry(19, 1, 9);
  const normal = new T.MeshBasicMaterial();
  const depth = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthFunc: T.NeverDepth });
  const ground = new T.Mesh(geo, normal);
  const roof = new T.Mesh(geo, normal);
  const proxy = new T.Mesh(geo, depth);
  const near = new T.Mesh(geo, depth);
  const cluster = new T.InstancedMesh(geo, normal, 2);
  cluster.setMatrixAt(0, new T.Matrix4().makeTranslation(-250, 3, -16));
  cluster.setMatrixAt(1, new T.Matrix4().makeTranslation(445, 3, -16));
  cluster.computeBoundingBox();
  ground.position.set(-250, 12, -15);
  roof.position.set(-250, 16, -15);
  proxy.position.set(-260, 20, -15);
  near.position.set(438, 0, -15);
  city.add(ground, roof, proxy, near, cluster);
  const hide = terraceDetailLod(root);
  const show = hide();
  expect(ground.layers.isEnabled(0)).toBe(false);
  expect(proxy.layers.isEnabled(0)).toBe(false);
  for (const object of [cluster, roof, near]) expect(object.layers.isEnabled(0)).toBe(true);
  show?.();
  for (const object of [ground, cluster, roof, near, proxy]) expect(object.layers.isEnabled(0)).toBe(true);
  cluster.dispose();
  geo.dispose();
  normal.dispose();
  depth.dispose();
});
