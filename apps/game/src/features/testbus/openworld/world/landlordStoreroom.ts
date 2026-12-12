import * as T from "three";
import { CURB_HEIGHT, rect, type Point } from "../simulation/boarding";
import { freezeStaticMatrices, mergeStaticMeshesByMaterial } from "./meshBatcher";

const X = 19.19;
const HINGE_Z = -13.99;
const LEAF = .95;
const LOWER_Z = -14.49, UPPER_Z = -12.65;
const BACK_X = 17.82;
const HEIGHT = 2.26, THICKNESS = .044, OPEN_ANGLE = Math.PI * .5;
const LOCK_Y = 1.15;
const LOCK_Z = HINGE_Z + LEAF - .10;
const PLATE_X = X + .038;

export const LANDLORD_STOREROOM = {
  identity: "boarding_under_stair_storage",
  doorwayX: X,
  frameZ: [HINGE_Z, HINGE_Z + LEAF],
  approach: [19.53, CURB_HEIGHT, -13.06],
  heading: -Math.PI / 2,
  floorAt(x: number, z: number, feetY: number) {
    // x/z overlap the upstairs flight, so this must be height-gated.
    return feetY < 1.25 && x >= BACK_X - .04 && x <= X + .25 && z >= LOWER_Z && z <= UPPER_Z
      ? CURB_HEIGHT : undefined;
  },
} as const;

type Options = { stucco?: T.MeshStandardMaterial; iron?: T.MeshStandardMaterial };
type Feet = Point & { y: number };

/** An independent private workshop door, not the Alex/6.07 room door.
 * The skin, latch, moving keyhole and collider share one side-hinged leaf.
 */
export function mountLandlordStoreroom(parent: T.Object3D, options: Options = {}) {
  const group = new T.Group();
  group.name = "Boarding-under-stair-service-store";
  parent.add(group);
  const geometry = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  const mat = (color: number, roughness: number, metalness = 0) => {
    const material = new T.MeshStandardMaterial({ color, roughness, metalness });
    materials.add(material);
    return material;
  };
  const stucco = options.stucco ?? mat(0x9b9a84, .89);
  const iron = options.iron ?? mat(0x344039, .71, .36);
  const green = mat(0x465447, .69, .38), pale = mat(0x647468, .63, .44);
  const rubbed = mat(0x777367, .77, .46), rust = mat(0x64483a, .89, .16);
  const metal = mat(0x978b69, .44, .68), voidMat = mat(0x151d18, .98);
  const wood = mat(0x665344, .95), crate = mat(0x78694c, .87), black = mat(0x292e29, .92);
  const cube = (owner: T.Object3D, name: string, m: T.Material, x: number, y: number, z: number, dx: number, dy: number, dz: number, castShadow = true) => {
    const g = new T.BoxGeometry(dx, dy, dz);
    geometry.add(g);
    const mesh = new T.Mesh(g, m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    owner.add(mesh);
    return mesh;
  };
  const rod = (owner: T.Object3D, name: string, m: T.Material, x: number, y: number, z: number, radius: number, length: number) => {
    const g = new T.CylinderGeometry(radius, radius, length, 10);
    geometry.add(g);
    const mesh = new T.Mesh(g, m);
    mesh.name = name;
    mesh.position.set(x, y, z);
    owner.add(mesh);
    return mesh;
  };

  const front = new T.Group();
  front.name = "Storeroom-frame";
  group.add(front);
  const hinge = new T.Group();
  hinge.name = "Storeroom-live-leaf";
  hinge.position.set(X, CURB_HEIGHT, HINGE_Z);
  group.add(hinge);

  // Fill only the void under the existing stringer, not the stair flight or
  // its guardrail. Wall tops stop slightly below the existing underside.
  const wallTopAt = (x: number) => CURB_HEIGHT - .34 + (x - 14.4) * (3.04 / 4.8);
  const profile = new T.Shape();
  profile.moveTo(BACK_X, CURB_HEIGHT);
  profile.lineTo(X, CURB_HEIGHT);
  profile.lineTo(X, wallTopAt(X));
  profile.lineTo(BACK_X, wallTopAt(BACK_X));
  profile.closePath();
  const side = new T.ExtrudeGeometry(profile, { depth: .095, bevelEnabled: false });
  geometry.add(side);
  const sideWall = new T.Mesh(side, stucco);
  sideWall.name = "Storeroom-sloped-side-masonry";
  sideWall.position.z = UPPER_Z - .095;
  sideWall.castShadow = true;
  sideWall.receiveShadow = true;
  front.add(sideWall);
  const backH = wallTopAt(BACK_X) - CURB_HEIGHT;
  cube(front, "Storeroom-back-masonry", stucco, BACK_X, CURB_HEIGHT + backH/2, (LOWER_Z+UPPER_Z)/2, .12, backH, UPPER_Z-LOWER_Z);
  const headY = wallTopAt(X);
  const leftWidth = HINGE_Z - LOWER_Z, rightWidth = UPPER_Z - (HINGE_Z + LEAF);
  for (const [z, width] of [[LOWER_Z+leftWidth/2,leftWidth],[UPPER_Z-rightWidth/2,rightWidth]]) {
    cube(front, "Storeroom-side-pier", stucco, X-.034, (headY+CURB_HEIGHT)/2, z, .15, headY-CURB_HEIGHT, width);
  }
  const lintelBottom = CURB_HEIGHT + HEIGHT;
  cube(front, "Storeroom-head-masonry", stucco, X-.035, (lintelBottom+headY)/2, HINGE_Z+LEAF/2, .15, headY-lintelBottom, LEAF+.05);
  for (const z of [HINGE_Z-.012, HINGE_Z+LEAF+.012]) {
    cube(front, "Storeroom-painted-jamb", iron, X+.004, CURB_HEIGHT+HEIGHT/2, z, .099, HEIGHT, .047);
  }
  cube(front, "Storeroom-painted-head", iron, X+.004, lintelBottom+.014, HINGE_Z+LEAF/2, .095, .054, LEAF+.08);

  const clearHeight = HEIGHT - .056;
  cube(hinge, "Pressed-steel door panel", green, 0, .032+clearHeight/2, LEAF/2, THICKNESS, clearHeight, LEAF-.029);
  for (const z of [.043, LEAF-.043]) cube(hinge, "Vertical steel stile", iron, .012, HEIGHT/2, z, .056, clearHeight, .055);
  for (const y of [.083,.64,1.37,HEIGHT-.064]) cube(hinge, "Stiffening box rail", iron, .013, y, LEAF/2, .047, .052, LEAF-.065);
  for (let i=0;i<9;i++) {
    const z=.095+i*.095;
    cube(hinge, "Pressed steel bead", pale, .024, 1.55, z, .012, .30, .020, false);
    cube(hinge, "Pressed steel bead", green, .024, .35, z, .013, .44, .023, false);
  }
  for (let i=0;i<9;i++) {
    const z=.09 + ((i*31)%79)*.01;
    const y=.045 + ((i*19)%13)*.006;
    cube(hinge, "Weathered base paint chip", i%4===0 ? rubbed:rust, .023, y, z, .0025, .008+(i%3)*.010, .019+(i%3)*.008, false);
  }
  for (const y of [.21, HEIGHT-.27]) {
    rod(front, "Stationary steel hinge knuckle", iron, X+.003, CURB_HEIGHT+y, HINGE_Z, .016, .119);
    cube(hinge, "Moving steel hinge strap", iron, .023, y, .051, .012, .077, .107);
  }

  cube(hinge, "Steel latch escutcheon", rubbed, .027, LOCK_Y-CURB_HEIGHT+.036, LOCK_Z-HINGE_Z, .012, .142, .062);
  const keyBody = rod(hinge, "Euro cylinder face", metal, .036, LOCK_Y-CURB_HEIGHT, LOCK_Z-HINGE_Z, .014, .008);
  keyBody.rotation.z = Math.PI/2;
  cube(hinge, "Cylinder keyway", voidMat, PLATE_X-X+.0021, LOCK_Y-CURB_HEIGHT, LOCK_Z-HINGE_Z, .0025, .012, .0032, false);
  const keyhole = new T.Object3D();
  keyhole.name = "Storeroom key insertion target";
  keyhole.position.set(PLATE_X-X+.0035, LOCK_Y-CURB_HEIGHT, LOCK_Z-HINGE_Z);
  hinge.add(keyhole);
  const handleY = LOCK_Y-CURB_HEIGHT+.085;
  cube(hinge, "Lever spindle", metal, .042, handleY, LOCK_Z-HINGE_Z, .035, .026, .025);
  cube(hinge, "Worn steel lever handle", metal, .061, handleY, LOCK_Z-HINGE_Z-.064, .02, .022, .14);
  const handle = new T.Object3D();
  handle.name = "Storeroom handle grasp target";
  handle.position.set(.067, handleY, LOCK_Z-HINGE_Z-.073);
  hinge.add(handle);

  // Interior reads as storage when ajar, never as another tenant's room.
  const shelfZ = -14.22, shelfX = (BACK_X+X)/2-.10;
  for (const y of [.38,.90,1.46]) cube(front, "Utility shelf board", wood, shelfX, CURB_HEIGHT+y, shelfZ, 1.03, .045, .37);
  for (const x of [shelfX-.48,shelfX+.48]) for (const z of [shelfZ-.15,shelfZ+.15])
    cube(front, "Utility shelf angle", iron, x, CURB_HEIGHT+.76, z, .035, 1.52, .035);
  for (const [x,y,z,w,h,d] of [[18.1,.54,-14.22,.35,.22,.29],[18.58,1.07,-14.19,.33,.29,.29],[18.26,1.6,-14.19,.27,.22,.21]]) {
    cube(front, "Used storage carton", crate, x, CURB_HEIGHT+y, z, w,h,d);
    cube(front, "Carton lid seam", wood, x, CURB_HEIGHT+y+h/2+.0015, z, .012,.003,d, false);
  }
  for (const r of [0,1,2,3]) {
    const ring = rod(front, "Stacked bucket rim", black, 18.0, CURB_HEIGHT+.19+r*.038, -12.88, .143-r*.003, .039);
    ring.receiveShadow = true;
  }

  const solids = [
    rect(BACK_X, (LOWER_Z+UPPER_Z)/2, .12, UPPER_Z-LOWER_Z),
    rect((BACK_X+X)/2, UPPER_Z-.0475, X-BACK_X, .095),
    rect(X-.035, LOWER_Z+leftWidth/2, .15, leftWidth+.03),
    rect(X-.035, UPPER_Z-rightWidth/2, .15, rightWidth+.03),
    rect(shelfX, shelfZ, 1.03, .37),
  ];

  // Batch static shapes separately within the frame and moving leaf. The
  // leaf's root remains live, so its latch/key socket never detaches.
  for (const batch of [front, hinge]) {
    mergeStaticMeshesByMaterial(batch);
    batch.traverse(object => { if (object instanceof T.Mesh) geometry.add(object.geometry); });
  }
  freezeStaticMatrices(front);

  let locked = false;
  let opening = false;
  let progress = 0;
  let disposed = false;
  const leafHit = (point: Point, radius: number, p = progress) => {
    const angle = p * OPEN_ANGLE;
    const c = Math.cos(angle), s = Math.sin(angle);
    const ox = point.x-X, oz = point.z-HINGE_Z;
    const x = c*ox+s*oz, z = -s*ox+c*oz;
    const dx = x-T.MathUtils.clamp(x,-THICKNESS/2,THICKNESS/2);
    const dz = z-T.MathUtils.clamp(z,.014,LEAF-.014);
    return dx*dx+dz*dz < radius*radius;
  };
  const setLocked = (value: boolean) => {
    if (value && (opening || progress > 1e-6)) return false;
    locked = value;
    return true;
  };
  const requestOpen = (value: boolean) => {
    if (value && locked) return false;
    opening = value;
    return true;
  };
  return {
    group, hinge, solids, keyholeWorld: (out = new T.Vector3()) => keyhole.getWorldPosition(out),
    handleWorld: (out = new T.Vector3()) => handle.getWorldPosition(out),
    state: () => ({ locked, open: progress >= 1-1e-6, progress }),
    setLocked, requestOpen,
    step(dt: number, playerFeet?: Feet) {
      if (disposed || !Number.isFinite(dt) || dt <= 0) return;
      const target = opening ? 1 : 0;
      const advance = Math.min(dt,.12)*1.38;
      // Test swept positions, not merely the final swing angle. A player
      // obstructing the arc can back out; the leaf resumes afterward.
      const end = progress+T.MathUtils.clamp(target-progress,-advance,advance);
      const n = Math.ceil(Math.abs(end-progress)/.018);
      const start = progress;
      for (let j=1;j<=n;j++) {
        const next = T.MathUtils.lerp(start,end,j/n);
        if (playerFeet && playerFeet.y < 1.25 && leafHit(playerFeet,.29,next)) break;
        progress = next;
      }
      hinge.rotation.y = -progress*OPEN_ANGLE;
    },
    constrainPlayer(from: Feet, to: Point, radius: number): Point {
      if (from.y >= 1.25 || Math.min(from.x,to.x)>X+radius+.16 || Math.max(from.x,to.x)<X-LEAF-radius-.16 ||
          Math.min(from.z,to.z)>HINGE_Z+LEAF+radius+.12 || Math.max(from.z,to.z)<HINGE_Z-radius-.12) return to;
      let { x,z } = from;
      const distance = Math.hypot(to.x-x,to.z-z);
      const steps = Math.max(1,Math.ceil(distance/.055));
      const dx = (to.x-x)/steps, dz = (to.z-z)/steps;
      for (let i=0;i<steps;i++) {
        const currentHits = leafHit({x,z},radius);
        const next = {x:x+dx,z:z+dz};
        if (!leafHit(next,radius)) { x=next.x; z=next.z; }
        // Never project a caught player farther into a door. It will pause
        // moving and the player can retreat out of the overlap.
        else if (!currentHits) {
          if (!leafHit({x:x+dx,z},radius)) x+=dx;
          if (!leafHit({x,z:z+dz},radius)) z+=dz;
        }
      }
      return { x,z };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      group.removeFromParent();
      for (const g of geometry) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
