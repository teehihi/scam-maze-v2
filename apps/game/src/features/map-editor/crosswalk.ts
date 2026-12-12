import type { Point } from './types';

export const MIN_CROSSWALK_LENGTH = .8;

/** The same zebra stripe center segments are used by both editor views. */
export function crosswalkStripes(points: readonly Point[]): [Point, Point][] {
  const stripes: [Point, Point][] = [];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[ex,ez]=points[i],dx=ex-x,dz=ez-z;
    const length=Math.hypot(dx,dz);
    if(length<.05)continue;
    const count=Math.max(1,Math.min(100,Math.round(length/1.1)));
    const at=(t:number):Point=>[x+dx*t,z+dz*t];
    for(let j=0;j<count;j++)stripes.push([at((j+.22)/count),at((j+.78)/count)]);
  }
  return stripes;
}

/** Geometry is derived from the final paint, never stored as extra edit operations. */
export function crossingGeometry(features: readonly import('./types').Feature[]): import('../citymap/cityRoadFurnitureClearance').StreetCrossingGeometry[] {
  return features.flatMap(f => {
    if (f.kind !== 'crosswalk' || f.geometry !== 'line') return [];
    return f.points.slice(1).flatMap(([x,z],i) => {
      const [ax,az] = f.points[i];
      if (Math.hypot(x-ax,z-az) < .05) return [];
      return [{a:{x:ax,z:az}, b:{x,z}, halfWidth:(f.width ?? 2.8)/2, authored:true}];
    });
  });
}
