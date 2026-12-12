import * as T from "three";
import { canvasTexture, random } from "../simulation/scene-kit";
import type { makeMarketMeshBuilder } from "./binhTayMerchandise";

// Metres relative to the existing counter-wash decal (not the annex drains).
// The grate sits on the work side of the aisle, just outside the ice tray legs.
export const FISH_RUNOFF_GRATE = { x: .88, z: -1.61, width: .204, length: .82 } as const;

export function addFishRunoffGrate(batch: ReturnType<typeof makeMarketMeshBuilder>, x: number, z: number, y: number) {
  const { width, length } = FISH_RUNOFF_GRATE;
  x += FISH_RUNOFF_GRATE.x;
  z += FISH_RUNOFF_GRATE.z;
  // Join the existing coloured stainless-steel batch. The bed rises by 1 mm;
  // the frame clears the transparent rinse film but is flush for gameplay.
  batch.block(x, y - .001, z, width, .004, length, 0x21231f);
  for (const side of [-1, 1]) {
    batch.block(x + side * (width / 2 - .009), y + .003, z, .018, .006, length, 0x787869);
    batch.block(x, y + .003, z + side * (length / 2 - .009), width - .036, .006, .018, 0x68665b);
  }
  for (let j = 0; j < 19; ++j) {
    batch.block(x, y + .002, z + (j - 9) * .04, width - .036, .006, .018,
      [0x68685e, 0x77796d, 0x545952, 0x78766a, 0x65645b][j % 5]);
  }
}

type Spill = readonly [x: number, z: number, rx: number, rz: number, lean: number];

// A thin trail from the scale/ice trays into the grate, and separate runoff
// at the washing tub. Positive z is down the canvas; neither reaches dry goods.
const rinse: Spill[] = [
  [.34, -2.28, .45, .47, .27], [.57, -1.87, .42, .58, .42],
  [.88, -1.61, .27, .67, -.05], [.75, -1.12, .38, .44, -.38],
  [.68, -.68, .28, .47, -.05], [.46, -.31, .35, .33, -.42],
  [-.48, .78, .55, .73, .24], [-.16, 1.17, .52, .42, .26],
  [.22, 1.22, .27, .30, -.29], [.29, 1.72, .29, .34, .26],
];
// Cart deck, turning arc and the opening between the two stacks. Kept north
// of the counter wash so the two translucent films never overlap.
const unload: Spill[] = [
  [-.16, -.69, .39, .21, -.38], [.26, -.51, .21, .44, .19],
  [.42, -.14, .17, .27, .07], [.24, .08, .22, .34, -.53],
  [.06, .30, .32, .20, -.69], [-.31, .14, .21, .18, .22],
];

/** Seeded at construction. Pigment darkens the actual terrazzo rather than
 * replacing its aggregate, grout and wear with an opaque secondary floor. */
export function fishRunoffMaterial(isCart: boolean) {
  const rand = random(isCart ? 57 : 1117);
  const width = isCart ? 144 : 256;
  const ppm = width / (isCart ? 1.75 : 3.2);
  const map = canvasTexture(width, width * 2, ctx => {
    ctx.translate(width / 2, width);
    ctx.scale(ppm, ppm);
    const spills = isCart ? unload : rinse;
    for (const [x, z, rx, rz, lean] of spills) {
      const phase = rand() * Math.PI * 2;
      const edge = (angle: number) => .86 + .13 * Math.sin(angle * 3 + phase)
        + .087 * Math.cos(angle * 7 - phase) + .05 * Math.sin(angle * 17 + phase);
      // A worn, brown tide line under a broken darker film. Never perfect
      // circles, and don't put the same amount of water over the whole decal.
      for (const [size, tint] of [[1.15, "rgba(95,75,51,.19)"], [1, "rgba(49,52,47,.38)"],
        [.83, "rgba(39,49,48,.32)"]] as const) {
        ctx.fillStyle = tint;
        ctx.beginPath();
        for (let i = 0; i < 122; ++i) {
          const a = i / 122 * Math.PI * 2;
          const r = (edge(a) + (rand() - .5) * .13) * size;
          const dz = r * rz * Math.sin(a);
          const px = x + r * rx * Math.cos(a) + dz * lean;
          if (i) ctx.lineTo(px, z + dz); else ctx.moveTo(px, z + dz);
        }
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 53; ++i) {
        const a = rand() * Math.PI * 2;
        const r = edge(a) * (.66 + rand() * .73);
        const dz = r * rz * Math.sin(a);
        const drop = .003 + .023 * rand() ** 3;
        ctx.fillStyle = i % 8 === 0 ? "rgba(167,177,161,.3)" : "rgba(48,51,47,.46)";
        ctx.beginPath();
        ctx.ellipse(x + r * rx * Math.cos(a) + dz * lean, z + dz,
          drop, drop * (1 + rand()), -lean, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  const water = new T.MeshStandardMaterial({
    map, transparent: true, opacity: .8, depthWrite: false, roughness: .22,
  });
  // Borrow the existing lighting. At a grazing view wet patches pick up a
  // broader, cooler glint than the matte edges. No additional texture read,
  // shadow light, reflection pass or time uniform; darkness stays dark.
  water.customProgramCacheKey = () => "binh-tay-rinse-v1";
  water.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
      float film = smoothstep(.23, .66, diffuseColor.a);
      float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += min(vec3(.14), reflectedLight.indirectDiffuse * vec3(2.4, 3.2, 3.7)) * film * edge * edge;
      #include <opaque_fragment>`);
  };
  return water;
}
