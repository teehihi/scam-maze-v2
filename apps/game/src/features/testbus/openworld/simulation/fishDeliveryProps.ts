import * as T from "three";
import { icedFish } from "../world/binhTayFishDisplay";
import { makeMarketMeshBuilder } from "../world/binhTayMerchandise";
import { contact, contactMaterial, label, material, plane, random, rod } from "./scene-kit";

const foam = 0xe4e4d7;
const belt = 0x297877;
const surface = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .73 });
export const BOX_HEIGHT = .28;

/** Two sealed, strapped coolers support the open catch at each end of the lift. */
export function coolerStack() {
  const stack = makeMarketMeshBuilder();
  for (const base of [0, BOX_HEIGHT]) {
    stack.block(0, base + .116, 0, .59, .232, .4, foam);
    stack.block(0, base + .236, 0, .586, .008, .395, 0x918878);
    stack.block(0, base + .26, 0, .6, .04, .405, foam);
    for (const x of [-.21, .21]) {
      stack.block(x, base + .14, 0, .023, .28, .409, belt);
    }
    for (const x of [-.296, .296]) {
      stack.block(x, base + .163, 0, .007, .037, .164, 0x868879);
      stack.block(x, base + .19, 0, .022, .021, .178, foam);
    }
  }
  const stock = stack.mesh(surface());
  stock.name = "FishDelivery-sealed-coolers";
  return stock;
}

export function catchBox() {
  const tub = makeMarketMeshBuilder();
  tub.block(0, .095, 0, .56, .19, .37, foam);
  for (const side of [-1, 1]) {
    tub.block(0, .222, .17 * side, .56, .066, .03, foam);
    tub.block(.265 * side, .222, 0, .03, .066, .31, foam);
    tub.block(.28 * side, .172, 0, .024, .036, .196, belt);
    tub.block(0, .155, side * .186, .56, .03, .005, belt);
  }
  const rand = random(206);
  for (let i = 0; i < 68; ++i) {
    tub.add(new T.BoxGeometry(.048, .018, .042).rotateY(rand() * 3)
      .translate((rand() - .5) * .44, .19 + rand() * .017, (rand() - .5) * .256), 0xb6cccc, .16);
  }
  const box = tub.mesh(surface());
  box.name = "FishDelivery-open-catch";
  const fish = new T.InstancedMesh(icedFish(), new T.MeshStandardMaterial({
    vertexColors: true, metalness: .1, roughness: .31,
  }), 3);
  const pose = new T.Object3D();
  for (let i = -1; i <= 1; ++i) {
    pose.position.set(.012 * i, .236, i * .097);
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
