import { Box3, Vector3 } from "three";
import { expect, it } from "vitest";
import { pavementBin, pavementCabinet, pavementStool } from "./pavementFittings";

it("keeps the street furniture inside the existing placement matrices, with one opaque batch per material", () => {
  for (const make of [pavementBin, pavementCabinet, pavementStool]) {
    const mesh = make();
    const position = mesh.attributes.position;
    const bounds = new Box3().setFromCenterAndSize(new Vector3(), new Vector3(1, 1, 1));
    mesh.computeBoundingBox();
    expect(bounds.containsBox(mesh.boundingBox!)).toBe(true);
    expect(mesh.boundingBox!.min.y).toBeCloseTo(-.5, 2);
    expect(mesh.boundingBox!.max.y).toBeCloseTo(.5, 3);
    expect(mesh.attributes.color.count).toBe(position.count);
    expect(mesh.groups).toHaveLength(0);
    expect(mesh.getIndex()!.count / 3).toBeLessThan(600);
    mesh.dispose();
  }
});
