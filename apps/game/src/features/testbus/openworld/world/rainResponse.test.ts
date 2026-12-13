// @vitest-environment node
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector2, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";
import { batch } from "../simulation/scene-kit";
import { CityRainShelterField, collectNativeRainCovers, retainRainRoof } from "./cityRainShelterField";
import { RainImpacts } from "./rainImpacts";
import { RainRunoff, eaveOutlets } from "./rainRunoff";
import { EAST_DRAINS, roadPuddleDepth, tireWater } from "./roadDrainage";

describe("rain on the authored street", () => {
  it("keeps the gap between separately mounted awnings after static batching and moving the block", () => {
    const block = new Group(), mat = new MeshStandardMaterial();
    for (const x of [-3, 3]) {
      const mesh = new Mesh(new BoxGeometry(3, .2, 2), mat);
      mesh.position.set(x, 3, 0);
      block.add(mesh);
      retainRainRoof(mesh);
    }
    batch(block);
    block.position.set(24, 0, 5);
    block.rotation.y = Math.PI / 2;
    const roofs = collectNativeRainCovers([block]), field = new CityRainShelterField(roofs);
    expect(roofs).toHaveLength(2);
    expect(field.sheltered(24, 1.6, 2)).toBe(true);
    expect(field.sheltered(24, 1.6, 5)).toBe(false);
    expect(field.sheltered(24, 1.6, 8)).toBe(true);
    expect(field.sheltered(24, 3.1, 2)).toBe(false);
    field.dispose();
  });

  it("anchors hits at the sampled height until the next impact or camera wrap", () => {
    const pool = new RainImpacts(100, () => .2);
    const floor = vi.fn((x: number) => x < 0 ? null : x * .05);
    pool.floor = floor;
    expect(pool.move(0, 0, 0, .36)).toBe(38);
    expect(floor).toHaveBeenCalledTimes(38);
    const version = pool.point.version;
    pool.move(0, 0, 0, .36);
    expect(pool.point.version).toBe(version);
    expect(floor).toHaveBeenCalledTimes(38);
    for (let i = 0; i < 38; i++) {
      const x = pool.point.getX(i);
      expect(pool.point.getW(i)).toBeCloseTo(x < 0 ? -1000 : x * .05);
    }
    expect(pool.move(1, 120, -180, 1)).toBe(100);
    expect(floor).toHaveBeenCalledTimes(138);
    expect(pool.point.getX(2)).toBeGreaterThan(106);
    expect(pool.point.getY(2)).toBeLessThan(-166);
  });

  it("uses a fixed draw budget at the eave and keeps draining briefly after rain", () => {
    const outlets = eaveOutlets([{ x0: -10, x1: 10, z0: 0, z1: 2, roofY: 3 }]);
    expect(outlets.every(p => p.y === 3 && (p.z < 0 || p.z > 2))).toBe(true);
    const runoff = new RainRunoff(true);
    runoff.setOutlets([...outlets, ...outlets]);
    runoff.move(new Vector3());
    expect(runoff.object.geometry.drawRange.count).toBe(48 * 12);
    runoff.update(10, 0, .9, new Vector2(), .1);
    expect(runoff.object.visible).toBe(true);
    runoff.update(11, 0, 0, new Vector2(), .1);
    expect(runoff.object.visible).toBe(false);
    runoff.move(new Vector3(120, 0, 60));
    runoff.update(12, 1, 1, new Vector2(), .1);
    expect(runoff.object.visible).toBe(false);
    runoff.dispose();
  });

  it("collects water between grates and suppresses wheel spray at rest, under cover and on dry roads", () => {
    for (const x of EAST_DRAINS) expect(roadPuddleDepth(x,-70.35,1)).toBeLessThan(.1);
    let deepest = 0, x = 0;
    for (let i = 0; i < 250; i++) {
      const d = roadPuddleDepth(i/2,-70.35,1);
      if (d > deepest) { deepest = d; x = i/2; }
    }
    expect(deepest).toBeGreaterThan(.8);
    expect(roadPuddleDepth(x,-70.35,0)).toBe(0);
    expect(tireWater(x,-70.35,0,1,1,false,false)).toBe(0);
    expect(tireWater(x,-70.35,9,1,1,true,false)).toBe(0);
    expect(tireWater(x,-70.35,9,0,1,false,false)).toBe(0);
    const wet = tireWater(x,-70.35,9,1,1,false,false);
    expect(wet).toBeGreaterThan(tireWater(x,-70.35,9,1,1,false,true));
    expect(wet).toBeGreaterThan(tireWater(x,-70.35,4,1,1,false,false));
  });
});
