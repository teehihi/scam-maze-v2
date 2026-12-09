import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { MarketFixture } from "./binhTayInteriorFixtures";

type StackPiece = {
  x: number; y: number; z: number; yaw: number; width: number; height: number; depth: number;
  pack: 0 | 1 | 2 | 3;
  wornScan?: boolean;
};

// Keep merchandise on the actual loaded stock shelf, never in public circulation.
// One cap board supports each mix of signed cases; the heavyweight dimensions stay at floor level.
export function planBinhTayWholesaleStock(shelves: readonly MarketFixture[]): StackPiece[] {
  const pieces: StackPiece[] = [];
  for (const [row, shelf] of shelves.filter(s => s.model === "stock-shelf" && s.wholesaleDry && s.height).entries()) {
    const top = shelf.y + shelf.height!;
    const c = Math.cos(shelf.yaw), s = Math.sin(shelf.yaw);
    const add = (u: number, v: number, y: number, width: number, height: number, depth: number, yaw: number, pack: StackPiece["pack"]) => {
      pieces.push({ x: shelf.x + c * u + s * v, y: y + height / 2, z: shelf.z - s * u + c * v,
        yaw: shelf.yaw + yaw, width, height, depth, pack });
    };
    add(0, 0, top - 0.012, shelf.width - 0.07, 0.037, shelf.depth - 0.05, 0, 3);
    for (const [i, u] of [-0.86, -0.29, 0.27, 0.83].entries()) {
      const w = [0.40, 0.49, 0.39, 0.44][(i + row) % 4];
      const h = [0.15, 0.20, 0.24, 0.18][(i * 3 + row) % 4];
      const yaw = ((i + row * 2) % 5 - 2) * 0.026;
      const depth = [0.35, 0.42, 0.31, 0.40][(i + row) % 4];
      const pack = ((row + i) % 3) as 0 | 1 | 2;
      const v = (i % 2 ? -1 : 1) * 0.045;
      add(u, v, top + 0.025, w, h, depth, yaw, pack);
      if (row === 0 && i === 2) pieces[pieces.length - 1].wornScan = true;
      // Deliberately leave negative space rather than a perfectly uniform wall of boxes.
      if ((i + row) % 3 !== 2) add(u + 0.01, v - 0.015, top + 0.025 + h, w - 0.05, 0.126 + (i % 2) * 0.030, depth - 0.045, -yaw * 0.45, pack);
    }
  }
  return pieces;
}

const CELL = 128;
const atlasText = [
  { body: "#b88755", ink: "#653e2f", tape: "#cda177", title: "TRÀ LÀI", sub: "THÙNG 24 GÓI" },
  { body: "#bd9764", ink: "#4f5442", tape: "#d0ac7d", title: "HẠT SEN", sub: "HÀNG KHÔ" },
  { body: "#ab8062", ink: "#6f3f35", tape: "#c49a7e", title: "MỨT GỪNG", sub: "THÙNG 8 HỘP" },
] as const;

// Twelve padded cells; shared opaque map for body, seam/tape faces and the old top board.
// Product descriptions are fictional in-world packaging, not real shop marks.
function makeStockAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = CELL * 4; canvas.height = CELL * 4;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  let seed = 928341;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32);
  for (let row = 0; row < 4; row++) {
    const mark = atlasText[row] ?? { body: "#776655", ink: "#4b4035", tape: "#8a7963" };
    for (let col = 0; col < 3; col++) {
      const x = col * CELL, y = row * CELL;
      ctx.fillStyle = mark.body;
      ctx.fillRect(x, y, CELL, CELL);
      ctx.fillStyle = mark.ink;
      for (let i = 0; i < 230; i++) {
        ctx.globalAlpha = 0.022 + random() * .035;
        ctx.fillRect(x + 5 + random() * 114, y + 5 + random() * 115, 1 + random() * 7, 1);
      }
      ctx.globalAlpha = .17; ctx.strokeStyle = mark.ink; ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, 118, 118);
      ctx.globalAlpha = 1;
      if (row < 3 && col === 1) {
        ctx.fillStyle = mark.tape; ctx.fillRect(x + 54, y + 4, 21, 120);
        ctx.globalAlpha = .3; ctx.fillStyle = mark.ink; ctx.fillRect(x + 66, y + 5, 1, 118); ctx.globalAlpha = 1;
      }
      if (row < 3 && col === 0) {
        const name = atlasText[row];
        ctx.fillStyle = name.ink; ctx.font = "bold 17px sans-serif"; ctx.textAlign = "left";
        ctx.fillText(name.title, x + 16, y + 65, 96);
        ctx.font = "bold 10px sans-serif";
        ctx.fillText(name.sub, x + 17, y + 88, 96);
        ctx.beginPath(); ctx.moveTo(x + 17, y + 73); ctx.lineTo(x + 107, y + 73); ctx.stroke();
        for (let j = 0; j < 7; j++) ctx.fillRect(x + 17 + j * 3, y + 98, j % 3 ? 1 : 2, 10);
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

/** Returns one indexed opaque mesh for all dry-goods cartons and their support boards. */
export function mountBinhTayWholesaleStock(root: T.Group, shelves: readonly MarketFixture[], scan?: T.Object3D | null) {
  const pieces = planBinhTayWholesaleStock(shelves);
  if (!pieces.length) return false;
  const worn = pieces.find(piece => piece.wornScan);
  let fitted: T.Group | undefined;
  if (worn && scan) {
    scan.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(scan);
    const size = bounds.getSize(new T.Vector3());
    if ([size.x, size.y, size.z].every(n => Number.isFinite(n) && n > .01)) {
      const center = bounds.getCenter(new T.Vector3());
      fitted = new T.Group();
      fitted.name = "BinhTay-worn-scan-carton";
      fitted.position.set(worn.x, worn.y - worn.height/2, worn.z);
      fitted.rotation.y = worn.yaw - .13;
      const offset = new T.Group();
      offset.scale.set(worn.width/size.x, worn.height/size.y, worn.depth/size.z);
      const pivot = new T.Group();
      pivot.position.set(-center.x, -bounds.min.y, -center.z);
      pivot.add(scan);
      offset.add(pivot); fitted.add(offset);
      scan.traverse(object => {
        if (object instanceof T.Mesh) { object.receiveShadow = true; object.castShadow = false; }
      });
    }
  }
  const atlas = makeStockAtlas();
  const geometries = pieces.filter(piece => !fitted || !piece.wornScan).map(piece => {
    const g = new T.BoxGeometry(piece.width, piece.height, piece.depth);
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 4);
      const col = face === 4 ? 0 : face === 2 ? 1 : 2;
      // Inset UVs prevent the atlas's neighboring style from bleeding into corners.
      uv.setXY(i, (col * CELL + 7 + uv.getX(i) * (CELL - 14)) / (4 * CELL),
        1 - ((piece.pack + 1) * CELL - 7 - uv.getY(i) * (CELL - 14)) / (4 * CELL));
    }
    g.rotateY(piece.yaw).translate(piece.x, piece.y, piece.z);
    return g;
  });
  const geometry = mergeGeometries(geometries, false);
  for (const g of geometries) g.dispose();
  if (!geometry) { atlas?.dispose(); return false; }
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map: atlas, color: atlas ? 0xffffff : 0xa47e59, roughness: .94, metalness: 0 }));
  mesh.name = "BinhTay-dry-goods-carton-stacks";
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  root.add(mesh);
  if (fitted) root.add(fitted);
  return Boolean(fitted);
}
