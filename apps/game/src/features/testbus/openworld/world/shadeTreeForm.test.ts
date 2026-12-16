import { describe, expect, it, vi } from "vitest";
import { Euler, Group, Matrix4, MeshStandardMaterial, Vector3 } from "three";
import { GENERATED_TREE_CROWN_RADIUS_M } from "../../../citymap/cityRoadFurnitureClearance";
import { sprigCells } from "../../../citymap/botanicalProjection";
import { palmStem } from "./palmStem";
import { SaigonBotanicalBatch } from "./foliageAndProps";
import { shadeSprigGeometry, shadeTreeForm, sprigFrames, sprigLengthLimit } from "./shadeTreeForm";

describe("street planting", () => {
  it("seats the stem on the central bottom edge of both curved sheets", () => {
    for (const palm of [true, false]) {
      const plane = shadeSprigGeometry(palm);
      const cells = sprigCells(plane);
      const base = cells[10];
      expect(base.origin.clone().addScaledVector(base.v, -.5).length()).toBeLessThan(1e-6);
      expect(cells[1].origin.z).toBeGreaterThan(cells[4].origin.z);
      expect(cells[1].origin.z).toBeGreaterThan(palm ? 1 : .3);
      plane.dispose();
    }
  });

  it("follows both sections of the palm and keeps ring spacing in physical units", () => {
    const { geometry, material, top, wood } = palmStem();
    const { position: p, uv } = geometry.attributes;
    expect(material.map?.generateMipmaps).toBe(true);
    expect(wood[1].end).toBe(top);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      expect(uv.getY(i)*top.y).toBeCloseTo(y,5);
      const axis = wood[y <= wood[0].end.y ? 0 : 1];
      const t = (y - axis.start.y) / (axis.end.y - axis.start.y);
      const x = axis.start.x + t * (axis.end.x - axis.start.x);
      expect(Math.hypot(p.getX(i)-x,p.getZ(i))).toBeLessThanOrEqual(.241);
    }
    geometry.dispose();
    material.map!.dispose();
    material.dispose();
  });

  it("fits bent fronds even at the longest tilt on a leaning stem", () => {
    const { top, geometry, material } = palmStem();
    const plane = shadeSprigGeometry(true);
    const limit = sprigLengthLimit(plane);
    const rotation = new Matrix4(), point = new Vector3();
    const v = plane.attributes.position;
    for (const tilt of [.26, .59, 1.09, 1.23, 1.41]) for (const spin of [-.06, 0, .06]) {
      rotation.makeRotationFromEuler(new Euler(tilt, 1.15, spin, "YXZ"));
      const scale = Math.min(.98, limit(top, rotation));
      expect(scale).toBeGreaterThan(.9);
      for (let i = 0; i < v.count; i++) {
        point.fromBufferAttribute(v, i).applyMatrix4(rotation).multiplyScalar(scale);
        expect(Math.hypot(point.x, point.z) + top.x).toBeLessThanOrEqual(GENERATED_TREE_CROWN_RADIUS_M + 1e-6);
      }
    }
    geometry.dispose();
    material.map!.dispose();
    material.dispose();
    plane.dispose();
  });

  it("keeps every level of detail branched and inside the planned crown", () => {
    const form = shadeTreeForm();
    const plane = shadeSprigGeometry();
    const frame = sprigFrames(form, plane);
    const vertex = new Vector3(), anchor = new Vector3();
    const v = plane.attributes.position;
    for (let count = 8; count <= 20; count++) {
      let furthest = 0;
      for (const extreme of [0, .5, 1]) for (let i = 0; i < count; i++) {
        const { local } = frame(i, count, () => extreme);
        anchor.setFromMatrixPosition(local);
        expect(form.wood.some(limb => limb.end.equals(anchor))).toBe(true);
        for (let j = 0; j < v.count; j++) {
          vertex.fromBufferAttribute(v, j).applyMatrix4(local);
          furthest = Math.max(furthest, Math.hypot(vertex.x, vertex.z));
        }
      }
      expect(furthest).toBeLessThanOrEqual(GENERATED_TREE_CROWN_RADIUS_M + 1e-6);
      expect(furthest).toBeGreaterThan(2.75);
    }
    form.trunk.dispose();
    plane.dispose();
  });

  it("uses the final trunk transform for each pin, even after a tight sidewalk fit or palm lean", () => {
    const gradient = { addColorStop: vi.fn() };
    const context = {
      save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), clearRect: vi.fn(),
      moveTo: vi.fn(), lineTo: vi.fn(), beginPath: vi.fn(), closePath: vi.fn(), fill: vi.fn(),
      bezierCurveTo: vi.fn(), quadraticCurveTo: vi.fn(), stroke: vi.fn(), createLinearGradient: () => gradient,
    };
    const canvas: { getContext(type: "2d"): CanvasRenderingContext2D | null } = HTMLCanvasElement.prototype;
    const spy = vi.spyOn(canvas, "getContext")
      .mockReturnValue(context as unknown as CanvasRenderingContext2D);
    try {
      const trees = new SaigonBotanicalBatch();
      trees.addShadeTree(12, .16, -84, 1.1, 12, { x: .47, z: .82 });
      trees.addShadeTree(20, .16, -84, .93, 20);
      trees.addRoyalPalm(42, .16, -84, 1.23);
      const root = new Group();
      const batches = trees.commit(root, new MeshStandardMaterial(), {
        uTime: { value: 0 }, uWind: { value: .5 },
      }, true, { castLeafShadow: false });
      expect(root.children).toHaveLength(4);
      expect(batches.map(b => b.leaves.count)).toEqual([32, 14]);
      const matrix = new Matrix4(), leaf = new Matrix4();
      for (const b of batches) {
        expect(b.leaves.castShadow).toBe(false);
        expect(b.trunks!.castShadow).toBe(true);
        let index = 0;
        for (const [i, tree] of b.trees.entries()) {
          b.trunks!.getMatrixAt(i, matrix);
          const forks = b.wood.map(limb => limb.end.clone().applyMatrix4(matrix));
          for (let k = 0; k < tree.leafCards; k++) {
            b.leaves.getMatrixAt(index++, leaf);
            const root = new Vector3().setFromMatrixPosition(leaf);
            expect(forks.some(p => p.distanceTo(root) < 1e-5)).toBe(true);
          }
        }
      }
    } finally {
      spy.mockRestore();
    }
  });
});
