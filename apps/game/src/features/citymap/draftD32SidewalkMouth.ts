import * as T from 'three';
import { subtractPavement } from '../map-editor/sidewalkCuts';
import type { Point } from '../map-editor/types';
import type { DraftCityPlan } from './draftCityPlan';

export const D32_SOUTH_DRAFT_CONNECTOR = 'draft:road:d12a2917-37c2-4c26-a429-263bc7f3fef0:0';

/**
 * This hand-built curb is independent of the editor's derived road-mouth cuts.
 * Rebuild it from the surviving footprint rather than hiding just the top;
 * the curb face would otherwise still render across the authored asphalt.
 */
export function cutD32SouthDraftCurb(
  group:T.Group, plan:DraftCityPlan|undefined, x0:number, x1:number,
  z0:number, z1:number, height:number, sides:T.Material, paving:T.Material,
):boolean {
  const asphalt = plan?.pavement.filter(p => p.kind === 'asphalt'
    && p.id.startsWith('__draft-road:') && p.id.endsWith(`:${D32_SOUTH_DRAFT_CONNECTOR}`));
  if (!asphalt?.length) return false;
  const original:Point[] = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  let remaining = [original];
  for (const road of asphalt) remaining = remaining.flatMap(part => subtractPavement(part,road.points));
  if (remaining.length === 1 && remaining[0] === original) return false;

  for (const part of remaining) {
    // Rotate the source XY shape into XZ (normal and extrusion point up).
    const shape = new T.Shape(part.map(([x,z]) => new T.Vector2(x-x0,z1-z)));
    const concrete = new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
    const vertices = concrete.getAttribute('position'), normals = concrete.getAttribute('normal');
    const sideUV = concrete.getAttribute('uv');
    for (let i = 0; i < sideUV.count; i++) {
      const u = vertices.getX(i)/(x1-x0), v = vertices.getY(i)/(z1-z0);
      const nx = normals.getX(i), nz = normals.getY(i), ny = normals.getZ(i);
      if (Math.abs(ny) > .5) sideUV.setXY(i,u,ny>0?v:1-v);
      else sideUV.setXY(i,Math.abs(nx)>Math.abs(nz) ? (nx>0?v:1-v) : (nz>0?1-u:u),vertices.getZ(i)/height);
    }
    const slab = new T.Mesh(concrete,sides);
    slab.position.set(x0,0,z1);
    slab.rotation.x = -Math.PI / 2;
    slab.receiveShadow = true;
    group.add(slab);

    const top = new T.ShapeGeometry(shape);
    const points = top.getAttribute('position'), uv = top.getAttribute('uv');
    // Same UVs as the original full-width plane; splitting it doesn't stretch or change the tiles.
    for (let i = 0; i < uv.count; i++) uv.setXY(i,points.getX(i)/(x1-x0),points.getY(i)/(z1-z0));
    const tile = new T.Mesh(top,paving);
    tile.position.set(x0,height+.004,z1);
    tile.rotation.x = -Math.PI / 2;
    tile.receiveShadow = !paving.transparent;
    group.add(tile);
  }
  return true;
}
