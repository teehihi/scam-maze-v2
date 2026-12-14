import * as T from 'three';
import {riceTeaCapacity} from '../../../../game/narrative/chapter1/riceMeal';

// Free iced tea is a reversible interaction, not a billable dish or a bite.
// The measured pivot is the centre of the glass (its own quantization origin).
export const sipSeconds = 3.52;
export const sipAt = 1.53;
export const putDownAt = 2.93;
const glassY = .050375;
const glassBase = .00135;
export const teaTrayDock = new T.Vector3(.109, glassY-glassBase+.00125, -.108);
const rim = new T.Vector3(0, .099 - glassY, .0305);
const axisX = new T.Vector3(1,0,0), axisY = new T.Vector3(0,1,0);
const smooth = T.MathUtils.smoothstep;
export function teaLean(t?: number) {
  if (t == null) return 0;
  return smooth(t,0,.41) - smooth(t,.68,1.31) + smooth(t,2.26,2.85) - smooth(t,3.06,sipSeconds);
}
// The vendor carries the tray, never the free tea. Both seats use the same
// spot beyond the far tray edge, clear of the cutlery caddy; the bottom sits on steel, not on the
// raised tray floor. Keep the quantized node and its full material hierarchy.
export function dockTea(table: T.Object3D, glass: T.Object3D) {
  table.add(glass);
  glass.position.set(.107, glassY-glassBase, -.211);
}
export function teaMotion(glass: T.Object3D) {
  const dock = glass.position.clone();
  const point = new T.Vector3(), near = new T.Vector3();
  const tilt = new T.Quaternion(), yaw = new T.Quaternion();
  const fluids: (() => void)[] = [];
  let slope = 0, fill = 1;
  // Opposite sides of the upper surface rise and fall with the angle of
  // the glass. Keep the tea inside the tapered wall on its lowered side.
  // Float individual ice cubes as rigid islands rather than shearing them.
  glass.traverse(child => {
    if (!(child instanceof T.Mesh) || !['Tea','Ice'].includes(child.material.name)) return;
    const attr = child.geometry.getAttribute('position') as T.BufferAttribute;
    const base = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; ++i) point.fromBufferAttribute(attr, i).toArray(base, i*3);
    if (child.material.name === 'Ice') {
      const ids = child.geometry.index as T.BufferAttribute | null;
      const roots = Array.from({ length:attr.count }, (_,i)=>i);
      function root(i: number) {
        while (roots[i] !== i) i = roots[i];
        return i;
      }
      for (let i=0; ids && i<ids.count; i+=3) {
        const r = root(ids.getX(i));
        roots[root(ids.getX(i+1))] = r;
        roots[root(ids.getX(i+2))] = r;
      }
      const islands = new Map<number, number[]>();
      for (let i=0; i<roots.length; ++i) {
        const r = root(i);
        if (!islands.has(r)) islands.set(r,[]);
        islands.get(r)!.push(i);
      }
      const cubes = [...islands.values()].map(indices => {
        const box = new T.Box3();
        for (const i of indices) box.expandByPoint(point.fromArray(base,i*3));
        return { indices, centre: box.getCenter(new T.Vector3()), max:box.max.y };
      });
      fluids.push(() => {
        for (const cube of cubes) {
          const z = point.copy(cube.centre).applyQuaternion(yaw).z;
          const shift = Math.min(z * slope, (.0989 - glassY)/glass.scale.y - cube.max) - (1-fill)*.042/glass.scale.y;
          for (const i of cube.indices) attr.setY(i,base[i*3+1]+shift);
        }
        attr.needsUpdate = true;
      });
      return;
    }
    const normal = child.geometry.getAttribute('normal') as T.BufferAttribute;
    const original = new Float32Array(normal.count*3);
    for (let i=0; i<normal.count; ++i) point.fromBufferAttribute(normal,i).toArray(original,i*3);
    fluids.push(() => {
      for (let i=0; i<attr.count; ++i) {
        const x = base[3*i], y = base[3*i+1], z = base[3*i+2];
        const height = y * glass.scale.y + glassY;
        const localSlope = slope * smooth(height,.02,.070);
        const rise = point.set(x,0,z).applyQuaternion(yaw).z * localSlope;
        const radial = 1 + Math.min(0,rise) * .065;
        const bottom=(.010-glassY)/glass.scale.y;
        attr.setXYZ(i,x*radial,bottom+(y+rise*radial-bottom)*Math.max(.03,fill),z*radial);
        point.fromArray(original,i*3);
        if (localSlope) {
          point.x += 2*yaw.w*yaw.y * point.y * localSlope;
          point.z -= (yaw.w*yaw.w - yaw.y*yaw.y) * point.y * localSlope;
          point.normalize();
        }
        normal.setXYZ(i,point.x,point.y,point.z);
      }
      normal.needsUpdate = attr.needsUpdate = true;
    });
  });
  return function sample(seconds: number, mouth: T.Vector3, consumed=0) {
    const approach = 1 - smooth(seconds,0,.49) + smooth(seconds,3.04,sipSeconds);
    const raised = smooth(seconds,.59,1.52) - smooth(seconds,2.15,putDownAt);
    const tip = smooth(seconds,1.38,1.85) - smooth(seconds,1.97,2.25);
    const angle = .595 * tip;
    tilt.setFromAxisAngle(axisX,angle);
    yaw.setFromAxisAngle(axisY,1.24 * raised);
    glass.quaternion.copy(tilt).multiply(yaw);
    // The pivot for tipping is the lip, not the base of the glass.
    near.copy(mouth).sub(point.copy(rim).applyQuaternion(tilt));
    glass.position.lerpVectors(dock,near,raised);
    glass.position.y += .052 * 4 * raised * (1-raised);
    glass.position.x += .028 * 4 * raised * (1-raised);
    const nextSlope = Math.tan(angle);
    const nextFill=1-T.MathUtils.clamp(consumed/riceTeaCapacity,0,1);
    if (slope !== nextSlope || slope > 0 || nextFill!==fill) {
      slope = nextSlope;
      fill = nextFill;
      glass.traverse(node=>{if(node instanceof T.Mesh&&node.material.name==='Tea')node.visible=fill>0;});
      for (const update of fluids) update();
    }
    return approach;
  };
}
