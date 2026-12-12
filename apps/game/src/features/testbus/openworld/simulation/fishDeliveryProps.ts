import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { icedFish } from "../world/binhTayFishDisplay";
import { makeMarketMeshBuilder } from "../world/binhTayMerchandise";
import { canvasTexture, contact, contactMaterial, label, material, plane, random, rod } from "./scene-kit";

const surface = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .73 });
export const BOX_HEIGHT = .28;

// One wrap per box, one draw for the entire stack. Each row is unwrapped into
// a long face and an end face; the last tile is the lid (or inside of the tub).
const atlasW = 864, row = 256, lid = 352;
function cargoSurface(open: boolean) {
  const rows = open ? 1 : 2;
  const height = rows * row + lid;
  const map = canvasTexture(atlasW, height, ctx => {
    const rand = random(open ? 171 : 315);
    ctx.fillStyle = "#edeae1";
    ctx.fillRect(0, 0, atlasW, height);
    const tape = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      // Creased, overlapped seam rather than a flat coloured belt.
      for (let n = 0; n < 24; n++) {
        ctx.fillStyle = n % 2 ? "#ffde9c32" : "#5e3a171e";
        if (w > h) ctx.fillRect(x + rand() * w * .7, y + rand() * h, .3 * w, 1 + rand() * 2);
        else ctx.fillRect(x + rand() * w, y + rand() * h * .8, 1 + rand(), .2 * h);
      }
    };
    for (let i = 0; i < rows; ++i) {
      const y = i * row, amber = i ? "#d19942" : "#bb873e";
      const across = open ? 30 : 22;
      for (const x of open ? [236, 674] : [61, 410]) {
        tape(x, y, 37, 95 + rand() * 24, amber);
        if (!open && i === 1) tape(x, rows * row, 37, lid, amber);
      }
      if (!open) {
        tape(681, y, 32, row, amber);
        if (i === 1) tape(0, rows * row + 160, 512, 32, amber);
      }
      tape(0, y + across, atlasW, 39, amber);
      tape(0, y + across + 14, atlasW, 3, "#7f4a2080");
      if (!open) {
        ctx.fillStyle = "#233e60";
        ctx.textAlign = "center";
        ctx.font = "bold 52px Arial, sans-serif";
        ctx.fillText(i ? "CÁ LÓC - 32KG" : "CÁ ĐIÊU HỒNG - 40KG", 256, y + 166, 416);
        ctx.fillText(i ? "CÁ LÓC - 32KG" : "BÌNH ĐIỀN", 688, y + 166, 284);
      }
    }
    if (!open) {
      // Small weight tally tucked under the tape on the narrow end.
      ctx.save();
      ctx.translate(566, row + 50);
      ctx.rotate(-.10);
      ctx.fillStyle = "#67523760";
      ctx.fillRect(2, 3, 74, 58);
      ctx.fillStyle = "#cadee4";
      ctx.fillRect(0, 0, 74, 58);
      ctx.font = "italic 22px serif";
      ctx.fillStyle = "#203e7b";
      ctx.fillText("32 kg", 35, 36);
      ctx.fillRect(10, 41, 52, 1);
      ctx.fillStyle = "#b67f35b0";
      ctx.fillRect(0, 0, 74, 11);
      ctx.restore();
    }
    // Mottled hand dirt, skid marks and torn beads concentrate at the base
    // and corners. The print is worn through with the foam, not a decal quad.
    for (let j = 0; j < 410; j++) {
      const edge = j % 3 === 0;
      const x = edge ? [0, 512, atlasW][Math.floor(j / 3) % 3] + (rand() - .5) * 40 : rand() * atlasW;
      const y = j % 4 ? rand() * height : row * (1 + Math.floor(rand() * rows)) - rand() * 30;
      const streak = rand() < .13;
      ctx.fillStyle = streak ? "#6b4b2c0b" : "#86623915";
      for (let n = 0; n < 24; ++n) {
        ctx.fillRect(x + rand() * (streak ? 3 : 14), y + rand() * 11,
          1 + rand() * 4, 1 + rand() * (streak ? 30 : 5));
      }
    }
    for (let j = 0; j < 14500; ++j) {
      ctx.fillStyle = j % 3 ? "#79685222" : "#ffffff5c";
      ctx.fillRect(rand() * atlasW, rand() * height, 1 + rand() * 3, 1.6);
    }
  });
  const gloss = canvasTexture(108, height / 8, ctx => {
    ctx.fillStyle = "#e3e3e3";
    ctx.fillRect(0, 0, 108, height / 8);
    ctx.fillStyle = "#777777";
    for (let i = 0; i < rows; i++) ctx.fillRect(0, i * 32 + (open ? 4 : 3), 108, 5);
    if (!open) for (const x of [8, 51]) ctx.fillRect(x, 64, 5, lid / 8);
  });
  gloss.colorSpace = T.NoColorSpace;
  return new T.MeshStandardMaterial({ map, roughnessMap: gloss, vertexColors: true });
}

// [height, inset from outside, ambient contact]. Sweep the physical section
// up the flanks, around the rounded rim and back down to the hollow floor.
type Section = [number, number, number];
function foamShell(open: boolean, layer: number) {
  const w = open ? .56 : .60, d = open ? .37 : .405;
  const h = open ? .255 : BOX_HEIGHT, base = layer * BOX_HEIGHT;
  const atlasH = (open ? 1 : 2) * row + lid;
  const seam = open ? .188 : .213;
  const section: Section[] = [
    [0,.016,.50], [.004,.009,.69], [.013,.006,.91], [.031,.005,.98],
    [seam,.002,1], [seam + .001,0,.90], [seam + .015,0,1],
    [seam + .016,.002,.72], [seam + .018,0,1], [seam + .042,0,1],
    [seam + .044,.002,.95], [h - .009,.002,1], [h - .003,.004,1], [h,.011,1],
  ];
  if (open) section.push([h,.011,1], [h,.023,1], [h - .003,.028,.93], [h - .010,.030,.85],
    [.215,.031,.71], [.037,.04,.39], [.030,.046,.35]);
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], index: number[] = [];
  const point = (x: number, y: number, z: number, u: number, v: number, ao: number) => {
    positions.push(x, base + y, z);
    uv.push(u / atlasW, 1 - v / atlasH);
    colors.push(ao, ao, ao);
    return positions.length / 3 - 1;
  };
  const onCap = (x: number, z: number, y: number, ao: number) =>
    point(x, y, z, 256 + 512 * x / w, atlasH - lid / 2 + lid * z / d, ao);
  // The four UV seams sit in the middle of a corner radius.
  for (let side = 0; side < 4; side++) {
    const end = side % 2, sign = side < 2 ? 1 : -1;
    const span = end ? d : w, depth = end ? w : d;
    const start = positions.length / 3;
    const stride = 6;
    for (const [j, [y, inset, ao]] of section.entries()) {
      const radius = Math.max(.012, .027 - inset * .46);
      const half = span / 2 - inset - radius;
      const outer = depth / 2 - inset - radius;
      for (let k = 0; k < stride; k++) {
        const angle = [-2,-1,0,0,1,2][k] * Math.PI / 8;
        const a = (k < 3 ? -half : half) + radius * Math.sin(angle);
        const b = outer + radius * Math.cos(angle);
        const x = sign * (end ? b : a), z = sign * (end ? -a : b);
        const u = (end ? 512 : 0) + (.5 + a / span) * (end ? 352 : 512);
        const v = j > 13 ? atlasH - lid * .75 + y * 280 : layer * row + 3 + (1 - y / h) * (row - 6);
        const i = point(x, y, z, u, v, ao);
        if (k && j && j !== 14) index.push(i - stride - 1, i - stride, i, i - stride - 1, i, i - 1);
      }
    }
    for (const top of [false, true]) {
      const j = top ? section.length - 1 : 0;
      const [y,, ao] = section[j];
      const center = onCap(0, 0, y, ao);
      for (let k = 0; k < stride; k++) {
        const offset = (start + j * stride + k) * 3;
        const i = onCap(positions[offset], positions[offset + 2], y, ao);
        if (k) index.push(center, top ? i - 1 : i, top ? i : i - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Two sealed coolers support the open catch at each end of the lift. */
export function coolerStack() {
  const parts = [foamShell(false, 0), foamShell(false, 1)];
  const stock = new T.Mesh(mergeGeometries(parts), cargoSurface(false));
  parts.forEach(g => g.dispose());
  stock.name = "FishDelivery-sealed-coolers";
  stock.receiveShadow = true;
  return stock;
}

// Keep the market's fish silhouette and forked tails, but paint the scales
// across its actual curved flank. The blue-grey back shades to a pink belly.
function freshCatch() {
  const skin = canvasTexture(512, 160, ctx => {
    const rand = random(18);
    const flank = ctx.createLinearGradient(0,0,0,160);
    flank.addColorStop(0,"#54717b");
    flank.addColorStop(.37,"#b1bfcc");
    flank.addColorStop(.63,"#f0e9e4");
    flank.addColorStop(.87,"#e0a99d");
    flank.addColorStop(1,"#c38071");
    ctx.fillStyle = flank;
    ctx.fillRect(0,0,512,160);
    for (let j = 0; j < 22; j++) {
      for (let i = 0; i < 33; i++) {
        const x = 95 + i * 10 + j%2 * 5, y = 7*j + 4;
        if (x < 105 + (y-75)**2 * -.003) continue;
        ctx.fillStyle = rand() < .45 ? "#5d70833a" : "#faffff55";
        ctx.beginPath();
        ctx.ellipse(x,y,6,4,.07,0,Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = rand() < .55 ? "#34445058" : "#ffffff9c";
        ctx.beginPath();
        ctx.arc(x,y,5,-.8,1);
        ctx.stroke();
      }
    }
    const stroke = (x: number, y: number, a: number, b: number, u: number, v: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(a,b,u,v);
      ctx.stroke();
    };
    stroke(101,58,212,66,401,85,"#192d3c80",2);
    stroke(66,19,133,86,60,139,"#733835ad",3);
    stroke(61,19,129,82,58,139,"#efc1acca",2);
    stroke(62,48,98,88,76,107,"#657783aa",1);
    stroke(0,89,22,95,54,87,"#4f34319a",2);
    stroke(0,93,22,101,50,91,"#fff0dfab",1);
    for (let i = 0; i < 2400; ++i) {
      ctx.fillStyle = i%2 ? "#e9eff246" : "#25333924";
      ctx.fillRect(rand()*410,rand()*160,rand()*5,1);
    }
    // Fins share the same texture. Their UVs point at these fine rays.
    for (let j = 0; j < 24; ++j) stroke(425,80,470,60+j*2,512,j*7,"#3b3536bb",2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,6,6);
  });
  const geometry = icedFish();
  const {position,uv,color} = geometry.attributes;
  const tint = new T.Color();
  for (let i = 0; i < position.count; ++i) {
    const x = position.getX(i), z = position.getZ(i);
    tint.fromBufferAttribute(color,i);
    const pigment = tint.getHex();
    // Match the original mesh's constant pigments exactly, never a range of
    // values: pink belly and gill colours must stay part of the body UV.
    if (pigment === 0xe4c89d || pigment === 0x151c20) {
      // The iris and pupil sit on the convex flank, not on top of a stalk.
      position.setY(i, .024 + (position.getY(i) - .026) * .65);
      uv.setXY(i,.005,.99);
    } else if (pigment === 0x695848 || pigment === 0x776959) {
      color.setXYZ(i,.63,.54,.47);
      if (x > 0) position.setX(i,x - .011);
      uv.setXY(i,.84 + (x < 0 ? (x + .074) : (x - .096)) * 1.52,.5 - z * 6);
    } else {
      uv.setXY(i,(x + .189) / .39,.5 - z * 7.5);
      color.setXYZ(i,.94,.97,1);
    }
  }
  return new T.InstancedMesh(geometry, new T.MeshStandardMaterial({
    map: skin, vertexColors: true, metalness: .11, roughness: .38,
  }), 3);
}

export function catchBox() {
  const box = new T.Mesh(foamShell(true, 0), cargoSurface(true));
  box.name = "FishDelivery-open-catch";
  box.receiveShadow = true;
  // Reinforced foam grips centred on the existing hand targets, not a belt
  // through the interior. The lidless shell remains open down to its floor.
  const grips = new T.InstancedMesh(new RoundedBoxGeometry(.024,.034,.196,1,.006), material(0xdad0ba,.83), 2);
  for (let i = 0; i < 2; i++) grips.setMatrixAt(i, new T.Matrix4().makeTranslation((2*i-1)*.280,.172,0));
  grips.receiveShadow = true;
  box.add(grips);
  const rand = random(206);
  const pose = new T.Object3D();
  const chip = new T.IcosahedronGeometry(1, 0);
  const p = chip.attributes.position;
  for (let i = 0; i < p.count; ++i) {
    const radius = .92 + .19 * Math.sin(8*p.getX(i)+11*p.getZ(i)+3*p.getY(i));
    p.setXYZ(i, p.getX(i)*radius, p.getY(i)*radius, p.getZ(i)*radius);
  }
  chip.computeVertexNormals();
  const ice = new T.InstancedMesh(chip, new T.MeshStandardMaterial({
    color: 0xdfebf3, roughness: .17, flatShading: true, opacity: .77, transparent: true,
  }), 200);
  ice.name = "FishDelivery-crushed-ice";
  ice.receiveShadow = true;
  for (let i = 0; i < ice.count; i++) {
    const bed = i < 96;
    const topping = i >= 160;
    const x = topping ? .062 * Math.sin(i) + .033 * rand() :
      bed ? (i%12 - 5.5) * .035 : (rand() - .5) * .40;
    const z = topping ? (i%2 ? -.047 : .047) + (rand() - .5) * .045 :
      bed ? (Math.floor(i/12) - 3.5) * .031 : (rand() - .5) * .237;
    const s = bed ? .034 : .009 + rand() * .016;
    const y = topping ? .227 + .017 * rand() : bed ? .18 : .199 + .025 * rand();
    pose.position.set(x,y,z);
    pose.rotation.set(rand() * .54, rand() * 6, rand() * .48);
    pose.scale.set(s, s * (.48 + rand() * .40), s * .94);
    pose.updateMatrix();
    ice.setColorAt(i, new T.Color().setScalar(bed ? .49 + .19 * rand() : .73 + .25 * rand()));
    ice.setMatrixAt(i, pose.matrix);
  }
  box.add(ice);
  const fish = freshCatch();
  fish.name = "FishDelivery-fresh-catch";
  for (let i = -1; i <= 1; ++i) {
    pose.position.set(.016 * i, .222 + .004 * i, i * .096);
    pose.scale.set(1.04, 1, .79);
    pose.rotation.set(.1 * i, i === 0 ? Math.PI : -.06, 0);
    pose.updateMatrix();
    fish.setMatrixAt(i + 1, pose.matrix);
  }
  fish.receiveShadow = true;
  box.add(fish);
  return box;
}

/** The clipped carbon copy has one payment row. The scene only records the
 * promise to transfer later. There is no in-game bank transaction here. */
export function deliverySlip() {
  const board = new T.Group();
  board.name = "FishDelivery-slip";
  const clip = makeMarketMeshBuilder();
  clip.block(0, 0, 0, .219, .012, .285, 0x2f514c);
  clip.block(0, .008, 0, .202, .005, .272, 0xe1e9dd);
  clip.block(0, .016, .125, .077, .013, .025, 0xa8aeac);
  board.add(clip.mesh(surface()));
  const paper = label(256, 320, ctx => {
    ctx.fillStyle = "#fff6da";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "#2c5663";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("PHIẾU GIAO HÀNG", 39, 59);
    ctx.strokeStyle = "#537a84";
    for (let i = 0; i < 7; ++i) ctx.strokeRect(14, 75 + 25 * i, 228, 25);
    ctx.strokeRect(171, 75, 71, 175);
    ctx.font = "15px sans-serif";
    ctx.fillText("Cá tươi", 23, 94);
    ctx.fillText("Chuyển sau", 23, 242);
  });
  // The seller reads the sheet from its -Z edge.
  plane(board, [0, .011, 0], [.20, .268], paper, 0, -Math.PI / 2).rotateZ(Math.PI);
  const ink = material(0x1745a7);
  const mark = new T.Group();
  mark.name = "FishDelivery-deferred-transfer";
  mark.position.set(-.057, .013, -.064);
  rod(mark, [-.018, 0, .009], [0, 0, -.008], .0019, ink);
  rod(mark, [0, 0, -.008], [.008, 0, 0], .0019, ink);
  mark.visible = false;
  board.add(mark);
  const pen = new T.Group();
  pen.name = "FishDelivery-pen";
  rod(pen, [0, 0, 0], [0, .11, 0], .004, ink, .006);
  rod(pen, [0, .11, 0], [0, .135, 0], .006, material(0xb7c1bc));
  return { board, pen, mark };
}

export function dressWetFloor(parent: T.Group) {
  const stain = label(128, 256, ctx => {
    const rand = random(57);
    ctx.fillStyle = "#384c48";
    for (let i = 0; i < 96; ++i) {
      ctx.beginPath();
      const r = i < 7 ? 16 + rand() * 10 : .4 + rand() * 2.1;
      ctx.ellipse(26 + rand() * 76, 34 + rand() * 188, r, r * .75, .4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  Object.assign(stain, { transparent: true, depthWrite: false, opacity: .54, roughness: .16 });
  contact(parent, .16, .003, -.54, 1.75, 3.55, stain);
  const shade = contactMaterial(.46);
  contact(parent, 0, .005, .43, 1.03, .78, shade);
  contact(parent, 0, .005, -.90, 1.86, 1.05, shade);
}
