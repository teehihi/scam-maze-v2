import { Mesh, PlaneGeometry, Vector2 } from "three";
import { expect, it } from "vitest";
import { alignCourtyardSlabs, courtyardTinRoof, gateEave } from "./boardingSurfaces";
import { CityRainShelterField } from "./cityRainShelterField";
import { streetRainRoofs } from "./rainRunoff";

it("keeps a 40 cm course through a moved gate without changing the shared quad", () => {
  const quad = new PlaneGeometry();
  const uvAt = (x: number, z: number, width: number, depth: number, vertex: number) => {
    const m = new Mesh(quad);
    m.position.set(x, .16, z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(width, depth, 1);
    alignCourtyardSlabs(m);
    expect(m.geometry).not.toBe(quad);
    const uv = m.geometry.getAttribute("uv");
    return new Vector2(uv.getX(vertex), uv.getY(vertex));
  };
  const a = uvAt(9, -10, 8, 2, 1);
  const b = uvAt(22, -6, 18, 10, 0);
  const c = uvAt(9, -10, 8, 2, 0);
  expect(a.distanceTo(b)).toBeLessThan(1e-6);
  expect(a.x - c.x).toBeCloseTo(8 / (.4 * 4));
  expect(quad.getAttribute("uv").getX(1)).toBe(1);
});

it("uses the fitted frame for rain while leaving the court and approach open", () => {
  const { min, max } = gateEave({ x: 13.25, z: -10.3, halfOpening: .94 }, true);
  const field = new CityRainShelterField([
    ...streetRainRoofs, { x0: min.x, x1: max.x, z0: min.z, z1: max.z, roofY: min.y },
  ]);
  expect(field.sheltered(13.5, 1.8, -10.3)).toBe(true);
  expect(field.sheltered(14, 1.8, -10.3)).toBe(false);
  expect(field.sheltered(12.5, 1.8, -10.3)).toBe(false);
  expect(field.sheltered(22, 1.8, -10.3)).toBe(false);
  expect(field.roofAbove(22, 4.8, -13)?.surface).toBe("tin");
  expect(field.sheltered(22, 6.8, -13)).toBe(false);
  field.dispose();
});

it("aligns the corrugated low edge with the tin runoff emitters", () => {
  const geometry = courtyardTinRoof();
  const position = geometry.getAttribute("position");
  expect(position.getY(0)).toBeCloseTo(0);
  expect(position.getY(3)).toBeCloseTo(.016);
  expect(position.getY(6)).toBeCloseTo(0);
  expect(position.getX(6) - position.getX(0)).toBeCloseTo(.1);
  geometry.rotateX(.085).translate(22.5, 6.42, -15.65);
  geometry.computeBoundingBox();
  const eave = streetRainRoofs[0];
  expect(geometry.boundingBox!.min.y).toBeCloseTo(eave.roofY, 2);
  expect(geometry.boundingBox!.max.z).toBeCloseTo(eave.z1, 1);
  expect(geometry.boundingBox!.max.x).toBeCloseTo(eave.x1, 2);
  geometry.dispose();
});
