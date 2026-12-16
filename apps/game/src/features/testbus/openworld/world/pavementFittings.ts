import { BoxGeometry, BufferAttribute, Color, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Small features share vertex colours and a single instanced draw per
 * material. The original placement matrices still own all footprints. */
function pieces() {
  const parts: BoxGeometry[] = [];
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number,
               pitch = 0, roll = 0) => {
    const box = new BoxGeometry(w, h, d);
    if (pitch) box.rotateX(pitch);
    if (roll) box.rotateZ(roll);
    box.translate(x, y, z);
    const colours = new BufferAttribute(new Float32Array(3 * box.attributes.position.count), 3);
    const c = new Color(tint);
    for (let i = 0; i < colours.count; i++) colours.setXYZ(i, c.r, c.g, c.b);
    parts.push(box.setAttribute("color", colours));
    return box;
  };
  const finish = () => {
    const mesh = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    return mesh;
  };
  return { add, finish };
}

// The recess just clears the asphalt and the rim is flush to within 12 mm.
export function curbGrate() {
  const { add, finish } = pieces();
  add(0, .0015, 0, .78, .003, .42, 0x101311);
  for (const side of [-1, 1]) {
    add(0, .006, .192 * side, .78, .012, .036, 0x4c463e);
    add(.372 * side, .006, 0, .036, .012, .348, 0x514c43);
  }
  for (let i = -5; i <= 5; i++) {
    add(i * .062, .005, 0, .027, .010, .348, i % 3 ? 0x474741 : 0x514e45);
  }
  return finish();
}

export function pavementCabinet() {
  const { add, finish } = pieces();
  // Concrete plinth, lower drip line, painted housing and projecting cap.
  add(0, -.432, 0, .94, .136, .94, 0x777369);
  add(0, -.352, 0, .86, .025, .79, 0x393c37);
  add(0, .06, 0, .918, .805, .844, 0x757c74);
  add(0, .472, 0, .947, .025, .90, 0x444740);
  add(0, .49, 0, 1, .020, 1, 0x90968b);
  for (const side of [-1, 1]) {
    add(0, .06, side * .427, .827, .731, .018, 0x29322d);
    add(0, .059, side * .44, .803, .713, .022, 0x90968a);
    add(-.29, .016, side * .463, .034, .092, .026, 0x3c4140);
    for (const y of [-.205, .312]) add(.397, y, side * .46, .030, .057, .023, 0x726c5b);
    // Angle each louvre over the dark opening beneath it.
    for (let j = 0; j < 5; j++) {
      const y = -.223 + .028 * j;
      add(0, y, side * .453, .54, .014, .008, 0x383e37);
      add(0, y + .008, side * .466, .57, .009, .035, 0x8e9384, side * .37);
    }
    add(side * .461, .277, 0, .008, .133, .511, 0x3b413a);
    for (let j = 0; j < 5; j++) {
      add(side * .466, .23 + .025 * j, 0, .028, .013, .543, 0x828677, 0, -side * .33);
    }
  }
  return finish();
}

export function pavementBin() {
  const { add, finish } = pieces();
  add(0, -.475, 0, .83, .05, .83, 0x222b21);
  add(0, -.118, 0, .89, .68, .87, 0x2e4b36);
  add(0, .221, 0, .97, .043, .955, 0x3b6246);
  add(0, .33, 0, .79, .18, .39, 0x101b15);
  for (const s of [-1, 1]) {
    add(.4 * s, .337, 0, .115, .20, .864, 0x33573d);
    add(0, .238, .34 * s, .756, .035, .24, 0x203327, s * .21);
    add(0, -.277, .439 * s, .68, .025, .025, 0x2b4330);
  }
  add(0, .431, 0, 1, .049, 1, 0x426947);
  add(0, .477, 0, .91, .046, .91, 0x3c6545);
  return finish();
}

/** Shared neutral mould for the red and blue stools. Keep the top at
 * 44 cm while opening up the space beneath the seat. */
export function pavementStool() {
  const { add, finish } = pieces();
  add(0, .468, 0, .91, .064, .91, 0xffffff);
  for (const side of [-1, 1]) {
    add(.412 * side, .4, 0, .055, .081, .85, 0xdfdfdf);
    add(0, .4, .412 * side, .77, .079, .055, 0xe4e4e4);
    add(.398 * side, -.205, 0, .064, .078, .79, 0xd1d1d1);
    add(0, -.204, .398 * side, .79, .074, .064, 0xd5d5d5);
    for (const edge of [-1, 1]) {
      // Splay the legs without tilting their feet through the tiles.
      const leg = add(.396 * side, -.026, .396 * edge, .109, .948, .109, 0xececec);
      leg.applyMatrix4(new Matrix4().makeShear(0, 0, -.078 * side, -.078 * edge, 0, 0));
    }
  }
  return finish();
}
