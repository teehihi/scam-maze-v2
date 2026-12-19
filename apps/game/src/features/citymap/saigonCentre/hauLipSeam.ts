import * as T from "three";

export const HAU_LIP_SIDE = "hauLipSide";
const centreX = .0005;
const openingHalfWidth = .031;
const zCutoff = .105;
const smoothing = 1e-9;

// Source-registered, asymmetrical mouth slit traced in the original skin's
// frontal UV projection. All lengths are in fitted scan bind-space metres.
const seam: ReadonlyArray<readonly [number, number]> = [
  [-.036,.7063],[-.029,.7079],[-.024,.7090],[-.017,.7104],[-.010,.7097],
  [-.003,.7093],[.001,.7090],[.007,.7091],[.014,.7099],[.018,.7106],
  [.023,.7091],[.028,.7078],[.033,.7072],[.036,.7064],
];

function seamY(x: number) {
  if (x <= seam[0][0]) return seam[0][1];
  for (let i = 1; i < seam.length; i++) {
    const [b, by] = seam[i];
    if (x > b) continue;
    const [a, ay] = seam[i - 1];
    return T.MathUtils.lerp(ay, by, (x-a)/(b-a));
  }
  return seam[seam.length - 1][1];
}

function sideFactor(x: number, yDelta: number, z: number) {
  return (1 - T.MathUtils.smoothstep(Math.abs(x-centreX), .014, openingHalfWidth)) *
    (1 - T.MathUtils.smoothstep(Math.abs(yDelta), .003, .018)) *
    T.MathUtils.smoothstep(z, zCutoff, .121);
}

interface Vertex {
  // The new point lies on original edge a-b. No new influences are introduced.
  a: number;
  b: number;
  t: number;
  side: 1 | -1;
  inset: number;
}

function makeAttribute(a: T.BufferAttribute | T.InterleavedBufferAttribute, count: number) {
  const Type = a.array.constructor as new (size: number) => T.TypedArray;
  const result = new T.BufferAttribute(new Type(count * a.itemSize), a.itemSize, a.normalized);
  result.name = a.name;
  if (a instanceof T.BufferAttribute) result.gpuType = a.gpuType;
  return result;
}

// Separate only the fitted Hậu face along the lip seam. Original triangles are
// only retriangulated in this local patch, with an actual upper/lower lip
// boundary. The duplicate boundary (and inner lip rim) is coincident at rest.
// Animate the signed side attribute before skinning. No fragment cut/discard.
export function splitHauLipSeam(source: T.BufferGeometry): T.BufferGeometry {
  const p = source.getAttribute("position");
  const index = source.getIndex();
  if (!p || !index || !source.getAttribute("skinIndex") || !source.getAttribute("skinWeight")) {
    throw new Error("Hậu lip seam expects the original indexed and skinned face");
  }
  if (source.getAttribute(HAU_LIP_SIDE)) return source;
  const modelX = new Float32Array(p.count);
  const modelZ = new Float32Array(p.count);
  const delta = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    modelX[i] = x;
    modelZ[i] = p.getZ(i);
    // Exact-on-cut source vertices choose a deterministic half.
    const d = p.getY(i) - seamY(x);
    delta[i] = Math.abs(d) < smoothing ? smoothing : d;
  }

  const added: Vertex[] = [];
  const cutEdges = new Map<string, number>();
  function edge(a: number, b: number, side: 1 | -1, inset: boolean) {
    if (a > b) [a,b]=[b,a];
    const key = `${a}:${b}:${side}:${inset ? 1 : 0}`;
    const found = cutEdges.get(key);
    if (found !== undefined) return found;
    const t = delta[a] / (delta[a] - delta[b]);
    const x = T.MathUtils.lerp(modelX[a],modelX[b],t);
    const z = T.MathUtils.lerp(modelZ[a],modelZ[b],t);
    const id = p.count + added.length;
    cutEdges.set(key,id);
    added.push({a,b,t,side,inset: inset ? .0030 * sideFactor(x,0,z) : 0});
    return id;
  }

  const triangles: number[] = [];
  let show = 0;
  const drawRange = source.drawRange;
  const groups = source.groups.length ? source.groups : [{start: 0,count:index.count,materialIndex:0}];
  const nextGroups: Array<{start:number;count:number;materialIndex?:number}> = [];
  for (const group of groups) {
    const nextStart = triangles.length;
    for (let k = group.start, end = Math.min(index.count, group.start + group.count); k < end; k += 3) {
      const tri = [index.getX(k),index.getX(k+1),index.getX(k+2)];
      const foundUpper = tri.some(i => delta[i] > 0);
      const foundLower = tri.some(i => delta[i] < 0);
      const nearMouth = tri.every(i => Math.abs(modelX[i]-centreX)<.051 && modelZ[i]>zCutoff && Math.abs(delta[i])<.023);
      const include = k >= drawRange.start && k < drawRange.start+drawRange.count;
      if (!include) continue;
      if (!nearMouth || !foundUpper || !foundLower) {
        triangles.push(...tri);
        continue;
      }
      for (const side of [1,-1] as const) {
        type Corner = {id:number;a?:number;b?:number};
        const clipped: Corner[] = [];
        for (let n = 0; n < 3; n++) {
          const a = tri[n], b = tri[(n+1)%3];
          const aOnSide = delta[a] * side > 0, bOnSide = delta[b] * side > 0;
          if (aOnSide) clipped.push({id:a});
          if (aOnSide!==bOnSide) clipped.push({id:edge(a,b,side,false),a,b});
        }
        for (let n = 1; n < clipped.length-1; n++) {
          triangles.push(clipped[0].id,clipped[n].id,clipped[n+1].id);
        }
        // Extend the lip boundary inwards. The tapered return hides the rear
        // face and bridges the fitted tissue to the standalone inner mucosa.
        for (let n = 0; n < clipped.length; n++) {
          const u = clipped[n], v = clipped[(n+1)%clipped.length];
          if (u.a === undefined || u.b === undefined || v.a === undefined || v.b === undefined) continue;
          const ru = edge(u.a,u.b,side,true), rv = edge(v.a,v.b,side,true);
          if (added[ru-p.count].inset > 0 || added[rv-p.count].inset > 0) {
            triangles.push(v.id,u.id,ru,v.id,ru,rv);
          }
        }
      }
      show++;
    }
    nextGroups.push({start:nextStart,count:triangles.length-nextStart,materialIndex:group.materialIndex});
  }
  if (!show) throw new Error("Lip seam did not cross the fitted Hậu face; check asset version/bind coordinates");

  const count = p.count + added.length;
  const result = new T.BufferGeometry();
  result.name = source.name;
  result.userData = {...source.userData, hauLipSeamFaces: show};
  result.setIndex(triangles);
  if (source.groups.length) for (const g of nextGroups) result.addGroup(g.start,g.count,g.materialIndex);

  const skinIds = source.getAttribute("skinIndex");
  const weights = source.getAttribute("skinWeight");
  const edgeSkin = added.map(({a,b,t}) => {
    const influence = new Map<number,number>();
    for (const [i, factor] of [[a,1-t],[b,t]] as const) {
      for (let k=0;k<skinIds.itemSize;k++) {
        const id = skinIds.getComponent(i,k);
        const w = weights.getComponent(i,k)*factor;
        if (w > 1e-7) influence.set(id,(influence.get(id) ?? 0)+w);
      }
    }
    const top = [...influence].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum = top.reduce((acc,x)=>acc+x[1],0);
    return [0,1,2,3].map(i => top[i] && sum ? [top[i][0],top[i][1]/sum]:[0,0]);
  });

  function copy(a: T.BufferAttribute | T.InterleavedBufferAttribute, kind: string) {
    // Keep interpolated positions/UVs in float precision so new T junctions
    // on the fixed perimeter sit exactly on the existing triangle edge.
    // The original normalized values still decode to the same GPU positions.
    const attr = kind === "position" || kind === "uv"
      ? new T.Float32BufferAttribute(new Float32Array(count*a.itemSize),a.itemSize)
      : makeAttribute(a,count);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) {
      attr.setComponent(i,j,a.getComponent(i,j));
    }
    for (let i = 0; i < added.length; i++) {
      const {a:h,b,t,inset,side} = added[i];
      for (let j = 0; j < a.itemSize; j++) {
        let val = T.MathUtils.lerp(a.getComponent(h,j),a.getComponent(b,j),t);
        if (kind === "skinIndex") val = edgeSkin[i][j][0];
        if (kind === "skinWeight") val = edgeSkin[i][j][1];
        if (kind === "position" && j === 2) val -= inset;
        if (kind === "normal" && inset > 0) {
          if (j === 0) val = 0;
          if (j === 1) val = -.92*side;
          if (j === 2) val = .39;
        }
        attr.setComponent(p.count+i,j,val);
      }
    }
    return attr;
  }

  for (const [name,attr] of Object.entries(source.attributes)) result.setAttribute(name,copy(attr,name));
  // The current actor has no facial morph targets, but source relative
  // channels continue to work when they are later baked into the asset.
  result.morphTargetsRelative = source.morphTargetsRelative;
  for (const [name,list] of Object.entries(source.morphAttributes)) {
    (result.morphAttributes as Record<string,T.BufferAttribute[]>)[name] = list.map(a => copy(a,`morph-${name}`));
  }
  const factors = new Float32Array(count);
  for (let i=0;i<p.count;i++) factors[i]=Math.sign(delta[i])*sideFactor(modelX[i],delta[i],modelZ[i]);
  for (let i=0;i<added.length;i++) {
    const {a,b,t,side}=added[i];
    factors[p.count+i] = side*sideFactor(
      T.MathUtils.lerp(modelX[a],modelX[b],t),0,T.MathUtils.lerp(modelZ[a],modelZ[b],t),
    );
  }
  result.setAttribute(HAU_LIP_SIDE,new T.BufferAttribute(factors,1));
  const lining = new Float32Array(count);
  for (let i=0;i<added.length;i++) if (added[i].inset>0) lining[p.count+i] = 1;
  result.setAttribute("hauInnerLining",new T.BufferAttribute(lining,1));
  result.boundingBox = source.boundingBox?.clone() ?? null;
  result.boundingSphere = source.boundingSphere?.clone() ?? null;
  return result;
}
