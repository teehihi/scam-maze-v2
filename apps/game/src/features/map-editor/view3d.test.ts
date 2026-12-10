import { describe, expect, it, vi } from 'vitest';
import { createMapView3D, footprintFor3D, strokeFootprint } from './view3d';
import type { Feature } from './types';
import { buildingInspectionFrame, buildingOrbitPoint, stepBuildingOrbit, preferredInspectionModels } from './buildingInspection';

describe('editor 3D geometry', () => {
  it('uses world X/Z directly and places both edges at half-width', () => {
    expect(strokeFootprint([[120, -40], [140, -40]], 8))
      .toEqual([[120, -36], [140, -36], [140, -44], [120, -44]]);
    expect(strokeFootprint([[-3, 4], [-3, 9]], 2))
      .toEqual([[-4, 4], [-4, 9], [-2, 9], [-2, 4]]);
  });

  it('removes adjacent duplicates, preserves open ends, and uses capped joins', () => {
    expect(strokeFootprint([[0, 0], [0, 0]], 4)).toEqual([]);
    const corner = strokeFootprint([[0, 0], [0, 0], [8, 0], [8, 7]], 2);
    expect(corner).toHaveLength(6);
    expect(corner[1][0]).toBeCloseTo(7);
    expect(corner[1][1]).toBeCloseTo(1);
    const almostBacktrack = strokeFootprint([[0, 0], [8, 0], [0, 0.000001]], 2);
    expect(Math.hypot(almostBacktrack[1][0] - 8, almostBacktrack[1][1])).toBeLessThanOrEqual(2.000001);
    expect(strokeFootprint([[0, 0], [8, 0]], Infinity)).toEqual([]);
  });

  it('keeps building geometry exact and centres a point in its footprint', () => {
    const points: Feature['points'] = [[11, 12], [15, 11], [17, 21], [11, 24]];
    expect(footprintFor3D({ id: 'home', kind: 'building', geometry: 'polygon', label: 'Nhà',
      points })).toEqual(points);
    expect(footprintFor3D({ id: 'light', kind: 'signal', geometry: 'point', label: 'Đèn',
      points: [[-1, 7]], width: 2 })).toEqual([[-2, 6], [0, 6], [0, 8], [-2, 8]]);
  });

  it('falls back explicitly without corrupting the draft if WebGL 2 is unavailable', () => {
    const host = document.createElement('div');
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onSelect = vi.fn(), onBuildingInspection = vi.fn();
    const view = createMapView3D(host, { onSelect, onMove: vi.fn(), onDrawPoint: vi.fn(), onBuildingInspection });
    expect(() => view.setBuildingInspection('draft:house')).not.toThrow();
    expect(onBuildingInspection).toHaveBeenCalledWith({id:'draft:house',result:'unavailable'});
    expect(host.querySelector('[role=status]')?.textContent).toContain('WebGL 2');
    expect(() => view.setScene([], null)).not.toThrow();
    expect(onSelect).not.toHaveBeenCalled();
    view.dispose();
    expect(host.children).toHaveLength(0);
  });
});


describe('editor live building inspection', () => {
  const house: Feature = { id: 'draft:house', label: 'Nhà mẫu', kind: 'building',
    geometry: 'polygon', points: [[43,112],[47,112],[47,120],[43,120]], height: 8, houseType: 'old' };
  it('orbits a selected building in place and adjusts distance for a narrow viewport', () => {
    const wide = buildingInspectionFrame(house, 1.6)!;
    const portrait = buildingInspectionFrame(house, .58)!;
    expect([wide.x,wide.y,wide.z]).toEqual([45,4.025,116]);
    expect(portrait.distance).toBeGreaterThan(wide.distance);
    const eye = buildingOrbitPoint(wide);
    expect(Math.hypot(eye[0]-wide.x,eye[1]-wide.y,eye[2]-wide.z)).toBeCloseTo(wide.distance);
    expect(eye[1]).toBeGreaterThan(wide.y);
  });

  it('matches translation, height and orientation changes without mutating the feature', () => {
    const before = buildingInspectionFrame(house, 1)!;
    const moved: Feature = { ...house, points:house.points.map(([x,z])=>[x+9,z-6]), height:12, houseAngle:90 };
    const after = buildingInspectionFrame(moved, 1)!;
    expect(after.x-before.x).toBeCloseTo(9);
    expect(after.z-before.z).toBeCloseTo(-6);
    expect(after.y-before.y).toBeCloseTo(2);
    expect(after.azimuth-before.azimuth).toBeCloseTo(-Math.PI/2);
    expect(house.points[0]).toEqual([43,112]);
  });

  it('keeps the inspected model under the cap and excludes deleted or unlinked models', () => {
    const near: Feature = { ...house,id:'near',points:[[0,0],[3,0],[3,3]] };
    const old: Feature = { ...near,id:'old',houseType:undefined };
    const impossible: Feature = { ...near,id:'empty',points:[] };
    expect(preferredInspectionModels([near,old,impossible,house],house.id,0,0,1).map(f=>f.id)).toEqual([house.id]);
    expect(preferredInspectionModels([near,old,impossible],house.id,0,0)).toEqual([near]);
    expect(buildingInspectionFrame({...house,kind:'road'},1)).toBeNull();
  });
});

it('orbits the selected house by 45 degrees without changing its target, elevation or zoom', () => {
  const home = { id: 'house', kind: 'building', geometry: 'polygon', label: 'House',
    points: [[4, 5], [8, 5], [8, 14], [4, 14]], height: 9, houseAngle: 270 } as Feature;
  const frame = { ...buildingInspectionFrame(home, .65)!, azimuth: 0 };
  const left = stepBuildingOrbit(frame, 'left');
  const right = stepBuildingOrbit(frame, 'right');
  expect(left.azimuth).toBeCloseTo(Math.PI / 4);
  expect(right.azimuth).toBeCloseTo(7 * Math.PI / 4);
  expect({ ...left, azimuth: frame.azimuth }).toEqual(frame);
  expect(buildingOrbitPoint(left)[1]).toBeCloseTo(buildingOrbitPoint(frame)[1]);
  expect(stepBuildingOrbit(left, 'right').azimuth).toBeCloseTo(frame.azimuth);
  let full = frame;
  for (let i = 0; i < 8; i++) full = stepBuildingOrbit(full, 'left');
  expect(buildingOrbitPoint(full)[0]).toBeCloseTo(buildingOrbitPoint(frame)[0]);
  expect(home.houseAngle).toBe(270);
});
