/** Small pedestrian sites in world metres. Named destinations can be saved; internal
 * corners stay implementation details. Search once per goal, never in pose updates. */
export type WalkPoint = Readonly<{x: number; y: number; z: number}>;
type Clear = (a: WalkPoint, b: WalkPoint) => boolean;
const distance = (a: WalkPoint, b: WalkPoint) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);

function onEdge(p: WalkPoint, a: WalkPoint, b: WalkPoint) {
  const x=b.x-a.x, y=b.y-a.y, z=b.z-a.z;
  const t=Math.min(1, Math.max(0, ((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z)));
  // Allow save-coordinate rounding, never snap across walls or to a different floor.
  return Math.hypot(p.x-a.x-x*t, p.y-a.y-y*t, p.z-a.z-z*t) < .025;
}

export function createWalkGraph<K extends string>(
  points: Readonly<Record<K, WalkPoint>>,
  paths: readonly (readonly K[])[],
  clear: Clear,
) {
  const edges: [K,K][] = [];
  const neighbors = new Map<K, Set<K>>();
  for (const path of paths) {
    for (const k of path) if (!neighbors.has(k)) neighbors.set(k, new Set());
    for (let i=1; i<path.length; i++) {
      const a=path[i-1], b=path[i];
      if (neighbors.get(a)!.has(b)) continue;
      neighbors.get(a)!.add(b);
      neighbors.get(b)!.add(a);
      edges.push([a,b]);
    }
  }

  /** Excludes the starting position. null = wait/replan, [] = already there. */
  return function route(from: K | WalkPoint, goal: K): WalkPoint[] | null {
    const start=typeof from==="string" ? points[from] : from;
    if (distance(start, points[goal]) < .0001) return [];
    const cost = new Map<K, number>(), previous = new Map<K, K>();
    const pending = new Set<K>();
    function offer(key: K, source?: K) {
      const a=source===undefined ? start : points[source], b=points[key];
      const d=(source===undefined ? 0 : cost.get(source)!) + distance(a,b);
      if (d >= (cost.get(key) ?? Infinity) || !clear(a,b)) return;
      cost.set(key,d);
      if (source!==undefined) previous.set(key,source);
      pending.add(key);
    }
    if (typeof from==="string") offer(from);
    else {
      // After being interrupted mid-walk either end of the *occupied*
      // segment is legal. Choosing only the nearer endpoint can double back.
      for (const [a,b] of edges) if (onEdge(start,points[a],points[b])) { offer(a); offer(b); }
    }
    while (pending.size) {
      let next: K | undefined;
      for (const k of pending) if (next===undefined || cost.get(k)! < cost.get(next)!) next=k;
      if (next===undefined) break;
      pending.delete(next);
      if (next===goal) {
        const result: WalkPoint[]=[];
        for (let k: K|undefined=goal; k!==undefined; k=previous.get(k)) {
          if (distance(start,points[k])>.0001) result.push(points[k]);
        }
        return result.reverse();
      }
      for (const k of neighbors.get(next)!) offer(k,next);
    }
    return null;
  };
}
