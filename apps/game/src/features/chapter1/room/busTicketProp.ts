import * as T from "three";

const WIDTH = .068;
const HEIGHT = .046;
const STOCK = 3;

function printedTicket() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 448; canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#eeddb1"; ctx.fillRect(0, 0, 448, 256);
  ctx.strokeStyle = "#5d4934"; ctx.lineWidth = 3; ctx.strokeRect(8, 8, 432, 240);
  ctx.fillStyle = "#74382f"; ctx.fillRect(9, 9, 430, 72);
  ctx.fillStyle = "#fff1d3"; ctx.textAlign = "center"; ctx.font = "bold 46px sans-serif";
  ctx.fillText("TUYẾN 06", 224, 61);
  ctx.fillStyle = "#3a3025"; ctx.textAlign = "left"; ctx.font = "bold 22px sans-serif";
  ctx.fillText("VÉ XE BUÝT", 25, 111);
  ctx.textAlign = "center"; ctx.font = "bold 52px sans-serif"; ctx.fillText("7.000 ₫", 224, 173);
  ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(20, 195); ctx.lineTo(428, 195); ctx.stroke();
  ctx.textAlign = "left"; ctx.font = "19px sans-serif"; ctx.fillText("LƯỢT · 004182", 25, 226);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

/** The same single sheet leaves the stack; transfer updates only this object's transform. */
export function createBusTicketProps() {
  const geometry = new T.BoxGeometry(WIDTH, HEIGHT, .00065);
  // The origin is at the short edge, where the thumb meets the index.
  geometry.translate(WIDTH * .43, 0, 0);
  const faceGeometry = new T.PlaneGeometry(WIDTH, HEIGHT);
  faceGeometry.translate(WIDTH * .43, 0, .0004);
  const texture = printedTicket();
  const paper = new T.MeshStandardMaterial({ color: 0xf0deaf, roughness: .96 });
  const print = new T.MeshStandardMaterial({ map: texture, color: texture ? 0xffffff : 0xf0deaf, roughness: .96 });
  function makeSheet() {
    const frame = new T.Group();
    const stock = new T.Mesh(geometry, paper);
    const label = new T.Mesh(faceGeometry, print);
    frame.add(stock, label);
    return frame;
  }
  const stack = new T.Group();
  stack.name = "Bus 06 ticket stack";
  for (let n = 0; n < STOCK; n++) {
    const sheet = makeSheet();
    sheet.position.z = (n - STOCK) * .00085;
    stack.add(sheet);
  }
  const ticket = makeSheet();
  ticket.name = "Bus 06 ticket";
  stack.visible = ticket.visible = false;
  return { stack, ticket };
}

export type TicketGripBones = ReturnType<typeof findTicketGrip>;

export function findTicketGrip(root: T.Object3D, side: "Left" | "Right") {
  const hand = root.getObjectByName(side + "Hand");
  const thumb = root.getObjectByName(side + "HandThumb3");
  const index = root.getObjectByName(side + "HandIndex3");
  return hand && thumb && index ? { hand, thumb, index } : null;
}

/** Pose the prop from the skinned model's actual fingers, not a point offset from the wrist. */
export function makeTicketGripProjector() {
  const thumb = new T.Vector3(), index = new T.Vector3(), wrist = new T.Vector3();
  const across = new T.Vector3(), forward = new T.Vector3(), normal = new T.Vector3();
  const inv = new T.Matrix4(), frame = new T.Matrix4();
  return (grip: NonNullable<TicketGripBones>, parent: T.Object3D, position: T.Vector3, rotation: T.Quaternion, worldOrigin?: T.Vector3) => {
    inv.copy(parent.matrixWorld).invert();
    grip.thumb.getWorldPosition(thumb);
    grip.index.getWorldPosition(index);
    grip.hand.getWorldPosition(wrist);
    // The room renderer (Alex) and street renderer (the bus) share orientation
    // but not an origin. Convert all three viewmodel points before bus-local math.
    if (worldOrigin) {
      thumb.add(worldOrigin); index.add(worldOrigin); wrist.add(worldOrigin);
    }
    thumb.applyMatrix4(inv); index.applyMatrix4(inv); wrist.applyMatrix4(inv);
    position.copy(thumb).lerp(index, .5);
    normal.subVectors(thumb, index);
    forward.subVectors(position, wrist);
    if (normal.lengthSq() < 1e-8 || forward.lengthSq() < 1e-8) return false;
    normal.normalize();
    forward.addScaledVector(normal, -forward.dot(normal));
    if (forward.lengthSq() < 1e-8) return false;
    forward.normalize();
    // The plane contains the finger direction; its width extends outward,
    // leaving only a narrow paper edge sitting between the fingers.
    across.crossVectors(normal, forward).normalize();
    frame.makeBasis(forward, across, normal);
    rotation.setFromRotationMatrix(frame);
    return true;
  };
}
