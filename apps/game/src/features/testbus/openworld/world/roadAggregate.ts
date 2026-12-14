import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, type Material } from "three";

/** A 1.024 m periodic sample of crushed aggregate. Each texel spans 4 mm.
 * R carries the mineral contrast. GB are central differences of the same
 * grains, so each bright chip also changes the catchlight as the eye moves.
 * Mips average both signals as they become subpixel. */
export function makeRoadAggregate() {
  const side = 256, mask = side - 1;
  const height = new Float32Array(side * side);
  const data = new Uint8ClampedArray(side * side * 4);
  const index = (x: number, y: number) => (x & mask) + side * (y & mask);
  let state = 0x76d028bd;
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i=0; i<height.length; i++) {
    height[i] = random() * .15;
    data[4*i] = 72 + random() * 60;
  }
  // Scatter with subpixel centres. A regular centre per cell leaves a
  // visible lattice at walking distance, especially in the wet highlights.
  for (let i=0; i<24500; i++) {
    const x = random()*side, y = random()*side;
    const radius = .54 + 1.88 * random() ** 2;
    const aspect = 1 + 1.03 * random(), angle = Math.PI * random();
    const c = Math.cos(angle) / radius, s = Math.sin(angle) / radius;
    const tint = 43 + 210 * random(), rise = .37 + random()*.63;
    for (let j=Math.ceil(y-radius); j<=y+radius; j++) {
      for (let k=Math.ceil(x-radius); k<=x+radius; k++) {
        const dx = k-x, dy = j-y;
        const wide = c*dx + s*dy, narrow = (c*dy - s*dx)*aspect;
        const r2 = wide*wide + narrow*narrow;
        if (r2>=1) continue;
        const id = index(k,j), value = rise*(1-r2*.60);
        if (value <= height[id]) continue;
        height[id] = value;
        data[4*id] = tint * (1.06 - r2*.18);
      }
    }
  }
  for (let y=0; y<side; y++) for (let x=0; x<side; x++) {
    const i = 4*index(x,y);
    data[i+1] = 127.5 + (height[index(x-1,y)] - height[index(x+1,y)])*112;
    data[i+2] = 127.5 + (height[index(x,y-1)] - height[index(x,y+1)])*112;
    data[i+3] = 255;
  }
  const texture = new DataTexture(new Uint8Array(data.buffer),side,side);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.name = "asphalt-mineral-and-slope";
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

let source: DataTexture | undefined;

/** The renderer shares the source and sampler state. Each material can
 * dispose its texture independently when a district streams out. */
export function roadAggregateFor(owner: Material) {
  const map = (source ??= makeRoadAggregate()).clone();
  owner.addEventListener("dispose", () => map.dispose());
  return map;
}
