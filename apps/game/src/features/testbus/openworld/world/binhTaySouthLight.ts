import * as T from "three";
import type { Solid } from "../simulation/boarding";
import { binhTayVendorSlots } from "./binhTayVendorLayout";
import {
  BINH_TAY_ANNEX_DATUM, BINH_TAY_ANNEX_EAST_PASSAGE, BINH_TAY_SOUTH_BAYS,
  BINH_TAY_SOUTH_TRADE_ROWS, BINH_TAY_TON_THAT_TUNG_ENTRY, type BinhTayLayout,
} from "./binhTayExpansionPlan";

export const SOUTH_BEAMS = { offset: 3.9, step: 5.7, end: 2.7 } as const;

// One bracket over each serving edge. The same points drive the fixtures,
// merchandise and spill on the shared city ground.
export function southCounterLights(shift: number) {
  const { housewares, dry } = BINH_TAY_SOUTH_TRADE_ROWS;
  return BINH_TAY_SOUTH_BAYS.flatMap((z, i) => [
    { x: housewares + .34, y: 2.19, z: z + shift + .12, facing: 1, length: i%2 ? 1.18 : .91 },
    { x: dry - .37, y: 2.12, z: z + shift - .13, facing: -1, length: i%2 ? .91 : 1.18 },
  ]);
}

/** Bake the local diffuse response into the existing merchandise colours.
 * The front of each pack, top lip and recessed back see different light.
 * No light-pool slot, additional shader, or per-frame traversal is needed. */
export function lightSouthStock(geometry: T.BufferGeometry, lamps: ReturnType<typeof southCounterLights>) {
  const spine = BINH_TAY_TON_THAT_TUNG_ENTRY.x;
  const p = geometry.getAttribute("position"), n = geometry.getAttribute("normal");
  const c = geometry.getAttribute("color");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const cool = x < spine;
    let lamp = lamps[cool ? 0 : 1];
    for (let j = cool ? 2 : 3; j < lamps.length; j += 2) {
      if (Math.abs(lamps[j].z - z) < Math.abs(lamp.z - z)) lamp = lamps[j];
    }
    const dx = lamp.x - x, dy = lamp.y - y, offset = lamp.z - z;
    const dz = offset - T.MathUtils.clamp(offset, -lamp.length / 2, lamp.length / 2);
    const d2 = dx * dx + dy * dy + dz * dz;
    const cosine = (dx*n.getX(i) + dy*n.getY(i) + dz*n.getZ(i)) / Math.sqrt(.01+d2);
    const bounce = .23 + .24*T.MathUtils.smoothstep(y,.25,1.34);
    const tube = (.88 + 1.79*Math.max(0,cosine)) / (.77+d2);
    c.setXYZ(i, c.getX(i)*(bounce+tube*(cool ? .94 : 1.27)), c.getY(i)*(bounce+tube),
      c.getZ(i)*(bounce+tube*(cool ? 1.11 : .74)));
  }
}

/** Rasterize only nearby footprints and lamp pools once at mount. Each texel
 * covers about 10 cm. Red is contact occlusion, green the ceiling tubes,
 * blue the cool housewares lights and alpha the warmer dry-goods side. */
export function makeSouthLightField({ south, southShift }: BinhTayLayout, solids: readonly Solid[]) {
  const width = 320, height = 400;
  const data = new Uint8Array(width * height * 4);
  const dx = (south.x1 - south.x0) / width, dz = (south.z1 - south.z0) / height;
  function stamp(x0: number, x1: number, z0: number, z1: number, rx: number, rz: number, channel: number) {
    const i0 = Math.max(0, Math.floor((x0 - rx - south.x0) / dx));
    const i1 = Math.min(width, Math.ceil((x1 + rx - south.x0) / dx));
    const j0 = Math.max(0, Math.floor((z0 - rz - south.z0) / dz));
    const j1 = Math.min(height, Math.ceil((z1 + rz - south.z0) / dz));
    for (let j = j0; j < j1; j++) {
      const z = south.z0 + (j + .5) * dz;
      const v = Math.max(0, z0 - z, z - z1) / rz;
      for (let i = i0; i < i1; i++) {
        const x = south.x0 + (i + .5) * dx;
        const u = Math.max(0, x0 - x, x - x1) / rx;
        const d2 = u * u + v * v;
        if (d2 >= 1) continue;
        const k = 4 * (j * width + i) + channel;
        const amount = channel === 0 ? (1 - d2) / (1 + 21 * d2) : (1 - d2) ** 2;
        data[k] = Math.max(data[k], Math.round(255 * amount));
      }
    }
  }
  for (const r of solids) {
    if (r.x1 < south.x0 || r.x0 > south.x1 || r.z1 < south.z0 || r.z0 > south.z1) continue;
    stamp(r.x0, r.x1, r.z0, r.z1, .88, .88, 0);
  }
  // The GLB cartons have visual footprints, but no extra gameplay blockers.
  for (const slot of binhTayVendorSlots(southShift)) {
    if (slot.kind !== "taped-carton" || slot.y > BINH_TAY_ANNEX_DATUM) continue;
    stamp(slot.x-.16, slot.x+.16, slot.z-.24, slot.z+.24, .56, .56, 0);
  }
  const spine = BINH_TAY_TON_THAT_TUNG_ENTRY.x;
  for (let z = south.z0 + SOUTH_BEAMS.offset; z < south.z1 - SOUTH_BEAMS.end; z += SOUTH_BEAMS.step) {
    stamp(spine - .54, spine + .54, z, z, 2.57, 3.82, 1);
  }
  for (const { x, z, length, facing } of southCounterLights(southShift)) {
    stamp(x, x, z - length / 3, z + length / 3, 1.92, 1.67, facing > 0 ? 2 : 3);
  }
  const field = new T.DataTexture(data, width, height, T.RGBAFormat);
  field.name = "BinhTay-south-contacts-and-tubes";
  field.magFilter = T.LinearFilter;
  field.minFilter = T.LinearMipmapLinearFilter;
  field.generateMipmaps = true;
  field.needsUpdate = true;
  return field;
}

/** Keep the existing terrazzo BRDF. Attenuate exterior light under the roof,
 * then add the local work lights in linear space before fog and tone mapping.
 * Ray-plane intersection projects the moving sun through the courtyard arch. */
export const SOUTH_FLOOR_LIGHT_GLSL = `
uniform vec4 uSouthBounds;
uniform sampler2D uSouthLight;
uniform vec4 uSouthSunRain;
vec3 southHallLight(vec2 p, vec3 lit, vec3 stone) {
  vec2 span=uSouthBounds.zw-uSouthBounds.xy;
  vec2 uv=(p-uSouthBounds.xy)/span;
  if (min(uv.x,uv.y)<0. || max(uv.x,uv.y)>1.) return lit;
  vec4 field=texture2D(uSouthLight,uv);
  vec2 local=p-uSouthBounds.xy;
  float depth=min(local.y,span.y-local.y);
  float x=p.x-(${BINH_TAY_TON_THAT_TUNG_ENTRY.x});
  float arch=1.-smoothstep(${BINH_TAY_TON_THAT_TUNG_ENTRY.half}-.4,
    ${BINH_TAY_TON_THAT_TUNG_ENTRY.half}+.45+depth*.56,abs(x));
  float door=arch*(1.-smoothstep(0.,6.9,depth));
  float east=(1.-smoothstep(.45,5.3,span.x-local.x))*
    (1.-smoothstep(1.25,3.6,abs(p.y-(${(BINH_TAY_ANNEX_EAST_PASSAGE.z0+BINH_TAY_ANNEX_EAST_PASSAGE.z1)/2}))));
  // Diffuse skylight at the raised central vent, broken up by the tie beams.
  float beam=abs(mod(local.y-${SOUTH_BEAMS.offset}+${SOUTH_BEAMS.step/2},${SOUTH_BEAMS.step})-${SOUTH_BEAMS.step/2});
  float skylight=(1.-smoothstep(.36,2.78,abs(x)))*smoothstep(3.5,7.4,depth)*
    (.64+.36*smoothstep(.02,.86,beam));

  vec3 sun=uSouthSunRain.xyz;
  float t=local.y/max(.001,-sun.z);
  float lateral=abs(x+sun.x*t)/${BINH_TAY_TON_THAT_TUNG_ENTRY.half};
  float lintel=2.97+.58*sqrt(max(0.,1.-lateral*lateral))-${BINH_TAY_ANNEX_DATUM.toFixed(3)};
  float softness=.05+t*.028;
  float shaft=(1.-smoothstep(1.-softness,1.+softness,lateral))*
    (1.-smoothstep(lintel-softness,lintel+softness,t*sun.y))*
    smoothstep(.04,.34,sun.y)*(1.-uSouthSunRain.w);
  float opening=clamp(.56*door+.35*east+.095*skylight+.61*shaft,0.,.87);
  vec3 shelter=mix(vec3(.161,.159,.158),vec3(.97,1.,1.02),opening);
  vec3 tubes=field.g*vec3(.153,.146,.123)+field.b*vec3(.28,.348,.366)+field.a*vec3(.41,.318,.186);
  return (lit*shelter+stone*tubes)*mix(1.,.32,field.r);
}
`;
