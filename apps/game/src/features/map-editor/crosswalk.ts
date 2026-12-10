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
