// Offline only. Bake the foot and tyre contacts from the same meshes that
// load into the boarding house, without adding casters to the shadow pass.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Box3, Mesh, Vector3, type Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { BoardingProp } from "../src/features/testbus/openworld/simulation/boardingProps";
import { CONTACTS, CONTACT_FILE } from "../src/features/testbus/openworld/world/courtyardContacts";
import { makeLightGrid } from "./traceLightGrid";
import { writeLightAtlas } from "./writeLightAtlas";

const side = 128, samples = 160;
const files = Object.keys(CONTACTS) as BoardingProp[];
const model = (file: BoardingProp) => readFileSync("public/assets/testbus/ow/models/" + file);
export const atlasPath = "public/assets/saigon/residences/" + CONTACT_FILE;

export function contactFingerprint() {
  const hash = createHash("sha256").update(JSON.stringify([side, samples, CONTACTS]));
  for (const file of files) hash.update(model(file));
  return hash.digest("hex");
}

function occupancy(root: Group, spanPerHeight: number) {
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root, true);
  const span = (box.max.y - box.min.y) * spanPerHeight;
  const base = box.getCenter(new Vector3());
  base.y = box.min.y;
  base.x -= span / 2;
  base.z -= span / 2;
  const positions: number[] = [], p = new Vector3();
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const g = node.geometry;
    const count = g.index?.count ?? g.attributes.position.count;
    for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(i) : i).applyMatrix4(node.matrixWorld);
      positions.push(p.x, p.y, p.z);
    }
  });
  return makeLightGrid(new Float32Array(positions), base, side / span, side, Math.ceil(side / spanPerHeight) + 1, side);
}

export async function bakeContacts() {
  const pixels = Buffer.alloc(side * side * 12);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const directions = Array.from({ length: samples }, (_, i) => {
    // Cosine-weighted solid angle on the horizontal receiving surface.
    const r = Math.sqrt((i + .5) / samples), a = i * Math.PI * (3 - Math.sqrt(5));
    return [r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)] as const;
  });
  for (const file of files) {
    const { scene } = await loader.parseAsync(Uint8Array.from(model(file)).buffer, "");
    const { tile, spanPerHeight } = CONTACTS[file];
    const { visibility, occupied } = occupancy(scene, spanPerHeight);
    const span = new Box3().setFromObject(scene, true).getSize(new Vector3()).y * spanPerHeight;
    const radius = span / spanPerHeight;
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
      let darkness = 0;
      if (occupied[j * side + i]) darkness = 1;
      else for (const ray of directions) {
        const d = visibility(i + .5, .03, j + .5, ...ray, side / spanPerHeight);
        if (d < radius) darkness += (1 - d / radius) / samples;
      }
      const edge = Math.min(1, Math.min(i, j, side - i - 1, side - j - 1) / 5);
      const x = side * (tile % 2) + i;
      // PlaneGeometry rotated -90 degrees around X maps +Z to v=0.
      const y = side * Math.floor(tile / 2) + side - 1 - j;
      const offset = 3 * (x + 2 * side * y);
      pixels.fill(Math.round(255 * edge * darkness), offset, offset + 3);
    }
  }
  writeLightAtlas(atlasPath, pixels, 2 * side, contactFingerprint());
}
