import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { Builder } from "./builder";
import { motorbike } from "./furniture";
import { buildLife } from "./people";
import type { BikeRiderTemplate } from "./bikeRider";

vi.mock("./materials", () => ({ mat: () => new THREE.MeshStandardMaterial() }));

it("does not build a parked stand-in or collider when bike models are unavailable", () => {
  const b = new Builder();
  motorbike(b, 0, 0, 0, 0);
  expect(b.props).toHaveLength(0);
  expect(b.buckets.size).toBe(0);
  expect(b.cols).toHaveLength(0);
});

function neighborhood(template: BikeRiderTemplate | null) {
  const vehicles: Parameters<typeof buildLife>[2] = [];
  const ctx = { root: new THREE.Group(), phys: { dynamic: [] } } as unknown as Parameters<typeof buildLife>[0];
  const life = buildLife(ctx, [], vehicles, {} as Parameters<typeof buildLife>[3], template);
  return [life.stats().bikes.length, vehicles.length, ctx.phys.dynamic.length];
}

it("admits rider, audio source and moving collider together only with a bike model", () => {
  expect(neighborhood(null)).toEqual([0,0,0]);
  expect(neighborhood({levels: []})).toEqual([0,0,0]);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry());
  expect(neighborhood({levels:[mesh]})).toEqual([12,12,12]);
});


it("keeps the legacy scene intact but draws no unmodeled people in live Saigon", () => {
  const ctx = { root: new THREE.Group(), phys: { dynamic: [] } } as unknown as Parameters<typeof buildLife>[0];
  const life = buildLife(ctx, [], [], {} as Parameters<typeof buildLife>[3], null, null, null, true);
  expect(life.stats().people).toHaveLength(0);
  expect(life.npcs.mai.position.toArray()).toEqual([-1.75,.15,-4.9]);
  expect(ctx.root.children).toHaveLength(0);
  const legacy=buildLife(ctx, [], [], {} as Parameters<typeof buildLife>[3]);
  expect(legacy.stats().people.length).toBeGreaterThan(0);
  expect(ctx.root.children).toContain(legacy.npcs.mai);
});
