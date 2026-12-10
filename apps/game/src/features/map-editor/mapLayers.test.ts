import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mapPaintOrder } from './mapLayers';
import { polygonOverlap } from './model';
import type { Snapshot } from './types';
 
describe('matching 2D and 3D surface stacking',()=>{
  it('draws and picks the actual east 3/2 road above the overlapping green reserve',()=>{
    const map=JSON.parse(readFileSync('public/map-editor/saigon-v2.json','utf8')) as Snapshot;
    const green=map.features.find(f=>f.id==='base:park:3')!;
    const asphalt=map.features.filter(f=>f.owner==='road:d32-east-expansion-link'&&f.kind==='road')
      .find(f=>polygonOverlap(f.points,green.points))!;
    expect(asphalt).toBeTruthy();
    expect([asphalt,green].sort((a,b)=>mapPaintOrder(a.kind)-mapPaintOrder(b.kind))).toEqual([green,asphalt]);
    expect(green.locked).toBe(true);
  });
  it('keeps curbs, buildings, crossings and signals on top of the terrain',()=>{
    expect(['water','protected','road','sidewalk','building','crosswalk','signal'].map(kind=>
      mapPaintOrder(kind as Parameters<typeof mapPaintOrder>[0]))).toEqual([0,1,2,3,4,5,6]);
  });
});
