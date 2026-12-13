import { createHash } from 'node:crypto';
import { difference } from 'polygon-clipping';
import { describe, expect, it } from 'vitest';
import { approvedCityPlan, approvedEditorDraft } from '../approvedCity';
import { footprintBounds } from '../draftCityPlan';
import type { Point } from '../../map-editor/types';
import { CENTRE_LOT, CENTRE_ROADS, CENTRE_SITE_RING, hasCentreBoundary, insideCentreLot } from './site';

const find = (id: string) => approvedCityPlan.edits.find(e => e.id === id)?.after;
const area = (poly: Point[]) => Math.abs(poly.reduce((s, [x, z], i) => {
  const [u,v] = poly[(i + 1) % poly.length];
  return s + x*v - z*u;
}, 0) / 2);

describe('owner survey, December 2026', () => {
  it('retains the exact input envelope including operation order and unrelated edits', () => {
    const draft = JSON.parse(approvedEditorDraft());
    expect(draft.base).toBe('saigon-v2:b82b556e5ea25391');
    expect(draft.ops).toHaveLength(858);
    expect(createHash('sha256').update(JSON.stringify(draft, null, 2)).digest('hex'))
      .toBe('f194fc42359f285edf5550a836ffe88da3ce7345a05be88499f23543fdea3690');
    expect(approvedCityPlan.conflicts).toHaveLength(128);
    expect(hasCentreBoundary(find)).toBe(true);
    expect(hasCentreBoundary(() => undefined)).toBe(false);
  });

  it('reconstructs the exact buildable polygon after clipping all intersecting pavement', () => {
    const [x0,z0,x1,z1] = CENTRE_ROADS.map((id, i) => find(id)!.points[0][i % 2]);
    const gross: Point[] = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    const clips = approvedCityPlan.pavement.flatMap(({points}): Point[][][] => {
      const b = footprintBounds(points);
      return b.x0 < x1 && b.x1 > x0 && b.z0 < z1 && b.z1 > z0 ? [[points]] : [];
    });
    const net = difference([gross], ...clips);
    expect(area(gross)).toBeCloseTo(17468.111924924346, 6);
    expect(net).toHaveLength(1);
    expect(net[0]).toHaveLength(1);
    expect(area(net[0][0])).toBeCloseTo(13242.161850203544, 6);
    expect(net[0][0]).toHaveLength(5);
    for (const [x,z] of CENTRE_SITE_RING) {
      expect(net[0][0].some(([u,v]) => Math.hypot(x-u, z-v) < 1e-7)).toBe(true);
      expect(insideCentreLot(x,z)).toBe(false);
    }
    expect(insideCentreLot(412.8,-36)).toBe(false);
    expect(insideCentreLot(413.401,-36)).toBe(true);
    expect(insideCentreLot(453,-35)).toBe(true);
    expect(insideCentreLot(538,119.07321828653212)).toBe(false);
  });

  it('keeps the exterior boulevard intact and retires only the former internal segment', () => {
    const street = find('road:st-x-452')!;
    expect(street.points).toHaveLength(3);
    expect(street.points.at(-1)![1]).toBeCloseTo(-92.34113582433193, 8);
    const surface = approvedCityPlan.pavement.filter(p => p.id.includes('road:st-x-452'));
    expect(surface.some(p => p.kind === 'asphalt')).toBe(true);
    expect(surface.some(p => p.kind === 'sidewalk')).toBe(true);
    const end = Math.max(...surface.flatMap(p => p.points.map(v => v[1])));
    expect(end).toBeCloseTo(-92.12113582433193, 8);
    expect(end).toBeLessThan(CENTRE_LOT.z0);
    expect(CENTRE_ROADS.map(id => find(id)!.label)).toEqual(['Lê Lợi','Nam Kỳ Khởi Nghĩa','Huỳnh Thúc Kháng','Pasteur']);
  });
});
