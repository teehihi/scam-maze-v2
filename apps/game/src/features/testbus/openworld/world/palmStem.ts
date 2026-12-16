import {
  DataTexture, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, MathUtils, MeshStandardMaterial,
  RepeatWrapping, SRGBColorSpace, Vector2, Vector3,
} from "three";

const height = 6.04, angleAt = 3.38, lean = .115;

/** Palm stems have pale transverse leaf scars and a smooth green
 * crownshaft. Bake periodic streaks and the narrow rings into one small
 * mipmapped surface shared by all the palms in a district. */
function palmSurface() {
  const width = 128, rows = 512;
  const pixels = new Uint8Array(width * rows * 4);
  let seed = 159733;
  for (let y = 0, k = 0; y < rows; y++) {
    const t = y / rows;
    const green = MathUtils.smoothstep(t, .79, .86);
    const base = .54 + .46 * MathUtils.smoothstep(t, 0, .16);
    for (let x = 0; x < width; x++) {
      const a = x * (2 * Math.PI / width);
      const ring = t * 28 + .36 * Math.sin(18 * t) + .09 * Math.sin(a + t * 12)
        + .042 * Math.sin(a * 3 - t * 21);
      const d = ring - Math.floor(ring);
      const scar = (1 - green) * (-.34 * (1 - MathUtils.smoothstep(d, .012, .094))
        + .12 * MathUtils.smoothstep(d, .85, 1));
      seed = Math.imul(1664525, seed) + 1013904223;
      const tone = base * (1 + scar + .10 * (seed >>> 0) / 4294967296
        + .05 * Math.sin(a * 6 + t * 21) + .03 * Math.sin(a * 23 - t * 5));
      pixels[k++] = tone * (139 - 63 * green);
      pixels[k++] = tone * (136 - 31 * green);
      pixels[k++] = tone * (121 - 64 * green);
      pixels[k++] = 255;
    }
  }
  const map = new DataTexture(pixels, width, rows);
  map.name = "saigon-palm-scars";
  map.colorSpace = SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.wrapS = RepeatWrapping;
  map.needsUpdate = true;
  return new MeshStandardMaterial({ map, roughness: .84 });
}

/** One continuous surface follows the two segments used for occlusion. */
export function palmStem() {
  const profile = [[0,0],[.24,0],[.232,.083],[.194,.24],[.168,.67],[.156,1.83],
    [.172,angleAt],[.16,4.23],[.148,4.82],[.156,4.93],[.147,5.18],[.109,height],[0,height]];
  const geometry = new LatheGeometry(profile.map(([r,h]) => new Vector2(r,h)), 12);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    position.setX(i, position.getX(i) + lean * Math.max(0, (y - angleAt) / (height - angleAt)));
    uv.setY(i, y / height);
  }
  const joint = new Vector3(0, angleAt, 0), top = new Vector3(lean, height, 0);
  const wood = [
    { start: new Vector3(), end: joint, radius: .18 },
    { start: joint, end: top, radius: .142 },
  ];
  return { geometry, material: palmSurface(), top, wood };
}
