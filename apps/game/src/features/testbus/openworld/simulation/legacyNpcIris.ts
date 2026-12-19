import * as T from "three";

const size = 96;
const smooth = T.MathUtils.smoothstep;

function irisTexture(): T.DataTexture {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size - 0.5, v = (y + 0.5) / size - 0.5;
      const radius = Math.hypot(u, v);
      const angle = Math.atan2(v, u);
      const grain = 0.5 + 0.32 * Math.sin(angle * 23 + radius * 47) + 0.18 * Math.sin(angle * 41 - radius * 36);
      const rim = 1 - 0.5 * smooth(radius, 0.145, 0.177);
      const pupil = smooth(radius, 0.062, 0.077);
      const sclera = smooth(radius, 0.166, 0.192);
      const index = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) {
        const iris = T.MathUtils.lerp([12, 9, 8][c], [111, 73, 47][c] * (0.72 + grain * 0.42) * rim, pupil);
        pixels[index + c] = T.MathUtils.lerp(iris, [224, 214, 205][c], sclera);
      }
      pixels[index + 3] = 255;
    }
  }
  const tex = new T.DataTexture(pixels, size, size, T.RGBAFormat);
  tex.name = "Legacy NPC brown iris";
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** The legacy high-poly eye pair ships with a near-white material and no iris.
 * Reproject only that pair; never replace authored eye textures or face maps.
 * The asset's X/Y plane is the front of the face in bind space (Y is up).
 */
export function restoreLegacyNpcIrises(root: T.Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof T.SkinnedMesh) || !/^Asset_eyes_eyes_highpoly(?:_\d+)?$/i.test(node.name)) return;
    const mat = node.material;
    if (!(mat instanceof T.MeshStandardMaterial) || mat.map || mat.color.r < 0.75 ||
        mat.color.g < 0.75 || mat.color.b < 0.75 || mat.metalness > 0.1) return;
    const position = node.geometry.getAttribute("position");
    if (!position || position.count < 12) return;

    let left = Infinity, right = -Infinity;
    for (let i = 0; i < position.count; i++) {
      left = Math.min(left, position.getX(i));
      right = Math.max(right, position.getX(i));
    }
    const mid = (left + right) * 0.5;
    const eyes = [new T.Box2(), new T.Box2()];
    const p = new T.Vector2();
    for (let i = 0; i < position.count; i++) {
      p.set(position.getX(i), position.getY(i));
      eyes[Number(p.x >= mid)].expandByPoint(p);
    }
    // Reject layouts that are not two separate eye globes.
    if (eyes.some((box) => box.isEmpty() || box.max.x - box.min.x <= 0 || box.max.y - box.min.y <= 0)) return;
    const size = eyes.map((box) => box.getSize(new T.Vector2()));
    const centers = eyes.map((box) => box.getCenter(new T.Vector2()));
    if (eyes[1].min.x - eyes[0].max.x < Math.min(size[0].x, size[1].x) * 0.35) return;

    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), side = Number(x >= mid);
      uv[i * 2] = 0.5 + (x - centers[side].x) / (size[side].x * 1.58);
      uv[i * 2 + 1] = 0.5 + (position.getY(i) - centers[side].y) / (size[side].y * 1.58);
    }
    // Loaded templates/clones share resources. Give this pair its own UV/map;
    // imported skin weights, inverse binds, and animations stay untouched.
    node.geometry = node.geometry.clone();
    node.geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
    node.material = mat.clone();
    node.material.name = "Restored legacy iris";
    node.material.color.setRGB(1, 1, 1);
    node.material.map = irisTexture();
    node.material.roughness = 0.36;
    node.material.envMapIntensity = 0.52;
    node.material.needsUpdate = true;
  });
}
