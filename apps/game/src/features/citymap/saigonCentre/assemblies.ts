import * as T from 'three';
import { Atelier, GALLERY_LAYER, locate, yawOf, type Studio } from './atelier';
import type { Bay } from './geometry';

type Part = { g: T.BufferGeometry; surface: keyof Studio; order: number };
type Kit = { parts: Part[]; users: number };
type Instances = { kit: Kit; places: T.Matrix4[] };
export type AddKit = (
  key: string,
  build: (a: Atelier) => void,
  b: Bay,
  u: number,
  y: number,
  v: number,
  width?: number,
  height?: number,
  depth?: number,
  yaw?: number,
) => void;

/** Keep an authored group of objects (e.g. a rail of jackets) once per
 * occupied design. Draw each group as one material batch per visible sector.
 * Releasing the final sector also releases its shared source geometry. */
export function sampleLibrary() {
  const library = new Map<string, Kit>();
  function batch(studio: Studio) {
    const instances = new Map<string, Instances>();
    const put: AddKit = (key, build, b, u, y, v, w = 1, h = 1, d = 1, yaw = 0) => {
      let r = instances.get(key);
      if (!r) {
        let kit = library.get(key);
        if (!kit) {
          const a = new Atelier();
          build(a);
          const template = a.emit(new T.Group(), studio, key);
          const parts = template.children.map((obj) => {
            const m = obj as T.Mesh;
            const surface: keyof Studio =
              m.material === studio.clear ? 'clear' : m.material === studio.shadow ? 'shadow' : 'solid';
            return { g: m.geometry, surface, order: m.renderOrder };
          });
          kit = { parts, users: 0 };
          library.set(key, kit);
        }
        r = { kit, places: [] };
        instances.set(key, r);
      }
      const pos = locate(b, u, y, v),
        mat = new T.Matrix4().makeRotationY(yawOf(b) + yaw);
      mat.scale(new T.Vector3(w, h, d));
      mat.setPosition(...pos);
      r.places.push(mat);
    };
    function emit(parent: T.Object3D) {
      for (const [key, { kit, places }] of instances) {
        for (const p of kit.parts) {
          const m = new T.InstancedMesh(p.g, studio[p.surface], places.length);
          m.name = 'Saigon Centre • ' + key;
          m.layers.enable(GALLERY_LAYER);
          m.renderOrder = p.order;
          places.forEach((mat, i) => m.setMatrixAt(i, mat));
          m.computeBoundingSphere();
          kit.users++;
          const retire = () => {
            m.removeEventListener('dispose', retire);
            if (--kit.users === 0) {
              for (const part of kit.parts) part.g.dispose();
              library.delete(key);
            }
          };
          m.addEventListener('dispose', retire);
          m.userData.centreShared = true;
          parent.add(m);
        }
      }
      instances.clear();
    }
    return { put, emit };
  }
  return {
    batch,
    get size() {
      return library.size;
    },
  };
}
export type Library = ReturnType<typeof sampleLibrary>;
