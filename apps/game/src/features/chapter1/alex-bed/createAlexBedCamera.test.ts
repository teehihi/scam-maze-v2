import { describe, expect, it } from "vitest";
import { Euler, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { createAlexBedCamera } from "./createAlexBedCamera";

function inspectBed() {
  const from = { pos: new Vector3(.48, 1.611, .23), q: new Quaternion().setFromEuler(new Euler(-.73, -.97, 0, "YXZ")), fov: 68 };
  return { id: "bed", from, t: 0, dir: 1 as 1 | -1 };
}

describe("Room 607 bed camera", () => {
  it("tracks the inspection, holds through confirmation, then ignores Room's hidden ceiling pose", () => {
    const shot = createAlexBedCamera();
    const camera = new PerspectiveCamera(45, 16/9);
    const inspect = inspectBed();
    const { pos, q, fov } = inspect.from;
    expect(shot.frame(camera, inspect)).toBe(0);
    expect(camera.position).toEqual(pos);
    expect(camera.quaternion.toArray()).toEqual(q.toArray());
    expect(camera.fov).toBe(fov);
    const last = camera.clone();
    for (let i = 1; i <= 60; ++i) {
      inspect.t = i / 60;
      shot.frame(camera, inspect);
      expect(camera.position.distanceTo(last.position)).toBeLessThan(.07);
      expect(camera.quaternion.angleTo(last.quaternion)).toBeLessThan(.04);
      expect(Math.abs(camera.fov - last.fov)).toBeLessThan(1.1);
      expect(Math.abs(camera.position.x)).toBeLessThan(2.55);
      expect(Math.abs(camera.position.z)).toBeLessThan(2.05);
      last.copy(camera);
    }
    expect(shot.frame(camera, inspect)).toBe(1);
    inspect.from = { pos: new Vector3(2, .64, -1.5), q: new Quaternion(), fov: 55 };
    inspect.dir = -1;
    inspect.t = 0;
    expect(shot.frame(camera, inspect)).toBe(1);
    expect(camera.position).toEqual(last.position);
    expect(camera.quaternion.toArray()).toEqual(last.quaternion.toArray());
    expect(camera.fov).toBe(last.fov);
    inspect.t = 1;
    expect(shot.frame(camera, inspect)).toBe(0);
    expect(camera.position).toEqual(pos);
    expect(camera.quaternion.toArray()).toEqual(q.toArray());
    expect(camera.fov).toBe(fov);
  });

  it("keeps a visible actor in frame even when the player looks down at a near corner", () => {
    for (const [x, z, aimX, aimZ] of [
      [.45, -.75, 1.08, -.55], [1.66, .58, 1.81, -.02], [.78, -1.5, 1.81, -.02],
    ]) {
      const camera = new PerspectiveCamera(68, 16/9, .03, 80);
      const shot = createAlexBedCamera();
      camera.position.set(x, 1.611, z);
      camera.lookAt(aimX, .55, aimZ);
      const inspect = inspectBed();
      inspect.from.pos.copy(camera.position);
      inspect.from.q.copy(camera.quaternion);
      let previous = 0;
      let visible = 0;
      for (let i = 0; i <= 60; ++i) {
        inspect.t = i / 60;
        const opacity = shot.frame(camera, inspect)!;
        expect(opacity).toBeGreaterThanOrEqual(previous - 1e-5);
        previous = opacity;
        if (opacity <= 0) continue;
        ++visible;
        camera.updateMatrixWorld();
        for (const p of [new Vector3(.82, 1.78, -.78), new Vector3(.56, 0, -.61), new Vector3(.56, 0, -.97)]) {
          p.project(camera);
          expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(.99);
        }
      }
      expect(previous).toBe(1);
      expect(visible).toBeGreaterThan(8);
    }
  });

  it("allows early Back without snapping to the final framing or carrying state between rooms", () => {
    const shot = createAlexBedCamera();
    const camera = new PerspectiveCamera();
    const inspect = inspectBed();
    inspect.t = .65;
    const reveal = shot.frame(camera, inspect);
    const before = camera.clone();
    inspect.dir = -1;
    inspect.t = 0;
    expect(shot.frame(camera, inspect)).toBe(reveal);
    expect(camera.position).toEqual(before.position);
    expect(camera.quaternion.toArray()).toEqual(before.quaternion.toArray());
    expect(camera.fov).toBe(before.fov);
    shot.reset();
    expect(shot.frame(camera, inspect)).toBeNull();
    expect(shot.frame(camera, { ...inspect, id: "phone", dir: 1 })).toBeNull();
  });
});
