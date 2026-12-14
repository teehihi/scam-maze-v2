import * as T from "three";
import type { BoardingProp } from "../simulation/boardingProps";
import { contact } from "../simulation/scene-kit";
import { shelterFixtures } from "./courtyardLight";

export const CONTACT_FILE = "courtyard-contacts.png";
export const CONTACTS: Record<BoardingProp, { tile: number; spanPerHeight: number }> = {
  "vehicles/motorbike.glb": { tile: 0, spanPerHeight: 2.6 },
  "bike-pcx.optimized.glb": { tile: 1, spanPerHeight: 2.6 },
  "bike-supercub.optimized.glb": { tile: 2, spanPerHeight: 2.6 },
  "table-set.optimized.glb": { tile: 3, spanPerHeight: 5.2 },
};

/** The prop loader isolates parked materials from the moving fleet. All
 * placements of the same prop then reuse this one set of patched materials. */
export function shelterBoardingProp(root: T.Group, file: BoardingProp) {
  const surfaces = new Set<T.MeshStandardMaterial>();
  root.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    for (const m of Array.isArray(node.material) ? node.material : [node.material]) {
      if (m instanceof T.MeshStandardMaterial && !m.transparent) surfaces.add(m);
    }
  });
  if (file === "table-set.optimized.glb") {
    for (const m of surfaces) {
      // The palette stores nonzero metalness even on moulded plastic.
      m.metalness = 0;
      m.roughness = 1;
    }
  }
  shelterFixtures([...surfaces]);
}

/** Each plane belongs to its placed model. A failed or pending load leaves
 * no stain. Use the same local axes as the GLB, including the sideways PCX. */
export function courtyardContacts() {
  const surface = new T.MeshBasicMaterial({
    color: 0x14110d, transparent: true, opacity: 0, depthWrite: false,
  });
  const map = new T.TextureLoader().load(import.meta.env.BASE_URL + "assets/saigon/residences/" + CONTACT_FILE,
    () => { surface.opacity = .89; });
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  surface.alphaMap = map;
  const quads = new Map<number, T.BufferGeometry>();
  function add(parent: T.Group, file: BoardingProp, height: number) {
    const { tile, spanPerHeight } = CONTACTS[file];
    const size = height * spanPerHeight;
    const shadow = contact(parent, 0, .008, 0, size, size, surface);
    shadow.name = "courtyard-contact";
    const previous = quads.get(tile);
    if (previous) {
      shadow.geometry = previous;
      return shadow;
    }
    // scene-kit shares its unit plane with the rest of the street.
    shadow.geometry = shadow.geometry.clone();
    quads.set(tile, shadow.geometry);
    const uv = shadow.geometry.getAttribute("uv");
    const col = tile % 2, row = Math.floor(tile / 2);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (col + uv.getX(i)) / 2, (row + uv.getY(i)) / 2);
    return shadow;
  }
  return {
    add,
    // The bike leans around its local Z axis but the receiving walk is level.
    // Follow the actual LOD groups, leaving the empty culling level untouched.
    parked(lod: T.LOD, file: BoardingProp, height: number, yaw: number) {
      const upright = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -lod.rotation.z);
      for (const { object } of lod.levels) {
        if (!(object instanceof T.Group)) continue;
        const shadow = add(object, file, height);
        shadow.rotation.set(-Math.PI / 2, yaw, 0, "YXZ");
        shadow.quaternion.premultiply(upright);
        shadow.position.applyQuaternion(upright);
        shadow.updateMatrix();
        shadow.matrixAutoUpdate = false;
      }
    },
    dispose() {
      for (const quad of quads.values()) quad.dispose();
      map.dispose();
      surface.dispose();
    },
  };
}
