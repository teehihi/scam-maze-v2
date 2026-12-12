// node scripts/optimizeComTamBoard.mjs /path/to/studio.glb /path/to/props.png
// The original HY3D sign frame is correct. Restore the exact chalk lettering
// from the owner's original props sheet on both sides, without adding planes.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { meshopt, prune, simplify, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

function source(path, hash) {
  const data = readFileSync(path);
  if (createHash("sha256").update(data).digest("hex") !== hash) throw Error("Unexpected sign or sheet");
  return data;
}
const glb = source(process.argv[2], "f258ade76b673a22e5091f798f4ac0bc4084b710eb34024800ae1e0fb93edfac");
const sheet = source(process.argv[3], "55fe97a8165685153fdfa230999f8e8669221cfc885cbe99871890bcdcdf0918");
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const doc = await io.readBinary(glb);
doc.createExtension(EXTTextureWebP).setRequired(true);
const mesh = doc.getRoot().listMeshes()[0].setName("Ba-Thang-Hai-HY3D-Com-Tam");
const primitive = mesh.listPrimitives()[0], mat = primitive.getMaterial();
const p = primitive.getAttribute("POSITION").getArray(), uv = primitive.getAttribute("TEXCOORD_0").getArray();
const idx = primitive.getIndices().getArray();
const color = mat.getBaseColorTexture();
const {data: rgb, info} = await sharp(color.getImage()).removeAlpha().raw().toBuffer({resolveWithObject: true});
const {data: reference, info: ref} = await sharp(sheet).removeAlpha().raw().toBuffer({resolveWithObject: true});

// The native sign lies across X; Y is the depth, -Z the height. Rasterize
// original UV triangles, sampling the reference quad in board-local space.
// This leaves the original wood, scratched rails and hinges untouched.
const painted = new Uint8Array(info.width * info.height);
const clamp = x => Math.max(0, Math.min(1, x));
for (let i = 0; i < idx.length; i += 3) {
  const a = idx[i], b = idx[i + 1], c = idx[i + 2];
  const sy = p[a * 3 + 1], h = -p[a * 3 + 2];
  if (Math.abs(p[a * 3]) > .267 || h < .21 || h > .925 ||
      Math.abs(sy) < (sy > 0 ? .232 - h * .224 : .230 - h * .233)) continue;
  const ax = uv[a * 2] * info.width, ay = uv[a * 2 + 1] * info.height;
  const bx = uv[b * 2] * info.width, by = uv[b * 2 + 1] * info.height;
  const cx = uv[c * 2] * info.width, cy = uv[c * 2 + 1] * info.height;
  const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(det) < 1e-7) continue;
  for (let y = Math.floor(Math.min(ay, by, cy)); y < Math.max(ay, by, cy); y++) {
    for (let x = Math.floor(Math.min(ax, bx, cx)); x < Math.max(ax, bx, cx); x++) {
      const fx = x + .5 - ax, fy = y + .5 - ay;
      const v = (fx * (cy - ay) - fy * (cx - ax)) / det;
      const w = (fy * (bx - ax) - fx * (by - ay)) / det;
      const u = 1 - v - w;
      if (Math.min(u, v, w) < -1e-5) continue;
      const across = .5 + Math.sign(sy) * (u * p[a * 3] + v * p[b * 3] + w * p[c * 3] - .004) / .492;
      const down = (.907 + u * p[a * 3 + 2] + v * p[b * 3 + 2] + w * p[c * 3 + 2]) / .681;
      const alpha = clamp(Math.min(across, 1 - across, down, 1 - down) * 60);
      if (!alpha) continue;
      const rx = 1442 + 139 * across + 24 * down + 2 * across * down;
      const ry = 1178 - 13 * across + 228 * down - 3 * across * down;
      const x0 = Math.floor(rx), y0 = Math.floor(ry), dx = rx - x0, dy = ry - y0;
      const from = (y0 * ref.width + x0) * 3, to = (y * info.width + x) * 3;
      painted[to / 3] = 1;
      for (let k = 0; k < 3; k++) {
        const t = from + k, bot = t + ref.width * 3;
        const sample = (1 - dy) * ((1 - dx) * reference[t] + dx * reference[t + 3]) +
          dy * ((1 - dx) * reference[bot] + dx * reference[bot + 3]);
        rgb[to + k] = Math.round((1 - alpha) * rgb[to + k] + alpha * sample);
      }
    }
  }
}
// Bleed the chalk into the unused UV margin; mip filtering should never
// sample the uncorrected Studio lettering on either side of an island seam.
for (let pass = 1; pass <= 5; pass++) {
  for (let i = info.width + 1; i < painted.length - info.width - 1; i++) {
    if (painted[i] !== pass) continue;
    for (const j of [i - 1, i + 1, i - info.width, i + info.width]) {
      if (painted[j]) continue;
      painted[j] = pass + 1;
      rgb.copyWithin(3 * j, 3 * i, 3 * i + 3);
    }
  }
}
const base = await sharp(rgb, {raw: info}).resize(1536,1536).webp({quality: 92}).toBuffer();
color.setImage(base).setMimeType("image/webp");
for (const tex of [mat.getNormalTexture(), mat.getMetallicRoughnessTexture()]) {
  tex.setImage(await sharp(tex.getImage()).resize(512,512).webp({quality: 85}).toBuffer())
    .setMimeType("image/webp");
}
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .006, error: .002 }), prune(),
  meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 16 }));
const output = fileURLToPath(new URL("../public/assets/saigon/local-props/com-tam-board.glb", import.meta.url));
await io.write(output, doc);
