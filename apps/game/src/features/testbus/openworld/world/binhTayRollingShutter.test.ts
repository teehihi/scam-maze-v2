import * as T from "three";
import { describe, expect, it } from "vitest";
import { makeRollingShutter, rollingShutterFinish } from "./binhTayRollingShutter";

describe("Bình Tây steel roll-up doors", () => {
  it("feeds rigid slats into the lintel, keeps tracks planted and reuses a single buffer", () => {
    const height = 2.484;
    const {mesh, setDrop} = makeRollingShutter(3.8,height,new T.Color(0x4c655c),rollingShutterFinish(),3);
    const {geometry} = mesh;
    const attr = geometry.getAttribute("position") as T.BufferAttribute;
    const closed = attr.array.slice(), count = geometry.drawRange.count;
    const atDrop = (drop: number) => {
      setDrop(drop);
      expect(mesh.scale.toArray()).toEqual([1,1,1]);
      expect(geometry.getAttribute("position")).toBe(attr);
      const full = new T.Box3().setFromBufferAttribute(attr);
      expect(full.min.y).toBeCloseTo(-height);
      expect(full.max.y).toBeCloseTo(0);
      expect(full.max.z).toBeLessThanOrEqual(.0525);
      expect(full.min.z).toBeGreaterThanOrEqual(-.0525);
      const vertices = Array.from({length: attr.count}, (_,i) => i);
      const moved = vertices.filter(i=>closed[3*i+1]!==attr.getY(i));
      const live = moved.filter(i => attr.getY(i)<-.001);
      expect(Math.min(...live.map(i=>attr.getY(i)))).toBeCloseTo(-drop);
      for(const i of live) expect(attr.getY(i)-closed[i*3+1]).toBeCloseTo(height-drop,5);
      const seam = live.filter(i=>Math.abs(attr.getX(i)+1.859)<.0001 && attr.getZ(i)<0);
      const rows = [...new Set(seam.map(i=>attr.getY(i)))].sort((a,b)=>a-b);
      expect(rows.length).toBeGreaterThanOrEqual(2);
      for(let i=1;i<rows.length;i++) expect(rows[i]-rows[i-1]).toBeCloseTo(.071,5);
      return geometry.drawRange.count;
    };
    const half = atDrop(1.327);
    expect(half).toBeLessThan(count);
    expect(atDrop(.17)).toBeLessThan(half);
    const version = attr.version;
    setDrop(.17);
    expect(attr.version).toBe(version);
    setDrop(height);
    expect(attr.array).toEqual(closed);
    expect(geometry.drawRange.count).toBe(count);
    expect(geometry.groups).toHaveLength(0);
  });
});
