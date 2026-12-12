import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CURB_HEIGHT } from "../simulation/boarding";
import { fitHy3dBoardingGate } from "./boardingHouseGateHy3d";

export const BOARDING_GATE = { x: 13.27, z: -11.25, halfOpening: 1.08 } as const;
export type BoardingGateLayout = Readonly<{ x: number; z: number; halfOpening: number }>;
const leafWidth = (layout: BoardingGateLayout) => layout.halfOpening - 0.015;
const ARM_RANGE = 3.8;
const HOLD_RANGE = 4.35;
const CLOSE_DELAY = 0.7;
const OPEN_RATE = 3.65;
const CLOSE_RATE = 1.5;
const CLEAR_PROGRESS = 0.86;
const GROUND_MAX_Y = CURB_HEIGHT + 0.45;

interface GateFeet {x: number; y: number; z: number}
export interface BoardingGateState { openness: number; remainingHold: number }
export const initialBoardingGateState = (): BoardingGateState => ({openness:0, remainingHold:0});

export function stepBoardingGate(state: BoardingGateState, dt: number, feet: GateFeet, layout: BoardingGateLayout = BOARDING_GATE, operatorOpen = false): void {
  const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0;
  const ground = feet.y <= GROUND_MAX_Y && feet.y >= -0.25;
  const side = Math.abs(feet.z - layout.z);
  const dx = feet.x - layout.x;
  const holding = state.remainingHold > 0 || state.openness > 0;
  const extraWidth = Math.max(0, layout.halfOpening - BOARDING_GATE.halfOpening);
  const approach = ground && side < ((holding ? 2.0 : 1.72) + extraWidth) && Math.abs(dx) < (holding ? HOLD_RANGE : ARM_RANGE);
  // A loaded checkpoint or debug teleport can place Alex directly in the
  // inward sweep. Never swing a partially-open leaf through an occupied sweep.
  const occupied = ground && side < layout.halfOpening + 0.10 &&
    dx >= -0.45 && dx <= leafWidth(layout) + 0.34;
  if (approach || occupied || operatorOpen) state.remainingHold = CLOSE_DELAY;
  else state.remainingHold = Math.max(0, state.remainingHold - step);
  if (occupied) state.openness = 1;
  else if (state.remainingHold > 0) state.openness = Math.min(1, state.openness + step * OPEN_RATE);
  else state.openness = Math.max(0, state.openness - step * CLOSE_RATE);
}

/** Keep the closed threshold out of the static map; gateways must remain walkable to routes. */
export function constrainBoardingGateX(
  openness: number, fromX: number, toX: number, z: number, y: number, radius: number, layout: BoardingGateLayout = BOARDING_GATE,
): number {
  if (openness >= CLEAR_PROGRESS || y > GROUND_MAX_Y || y < -0.25 ||
    Math.abs(z - layout.z) > layout.halfOpening + radius) return toX;
  const dx = fromX - layout.x;
  const barrier = radius + 0.025;
  // Check the side from which the move began, including a sweep over the
  // whole thin threshold in a late frame. Don't push a restored player away.
  if (dx <= -barrier && toX > layout.x - barrier) return layout.x - barrier;
  if (dx >= barrier && toX < layout.x + barrier) return layout.x + barrier;
  return toX;
}

function buildLeaf(direction: number, material: T.MeshStandardMaterial, layout: BoardingGateLayout): T.Mesh {
  const parts: T.BufferGeometry[] = [];
  const sheet = new T.Color(0x49544d);
  const frame = new T.Color(0x343c38);
  const latch = new T.Color(0x5d5045);
  const width = leafWidth(layout);
  const piece = (x:number, y:number, z:number, sx:number, sy:number, sz:number, color:T.Color) => {
    const g = new T.BoxGeometry(sx,sy,sz).translate(x,y,direction*z);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i=0; i < colors.length; i+=3) {
      colors[i]=color.r; colors[i+1]=color.g; colors[i+2]=color.b;
    }
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    parts.push(g);
  };
  // Matte steel lower panels and real open slots above, echoing the model
  // reference instead of treating its fused wall and doors as one movable mesh.
  piece(0,0.54,width*0.5,0.045,0.94,width-0.07,sheet);
  for (const z of [0.027,width-0.027]) piece(0,1.21,z,0.067,2.35,0.052,frame);
  for (const y of [0.055,1.04,2.355]) piece(0,y,width*0.5,0.068,0.066,width,frame);
  for (let i=1;i<=13;i++) {
    const z=0.04+(width-0.08)*i/14;
    piece(0,1.70,z,0.038,1.30,0.026,i % 4 === 0 ? sheet : frame);
  }
  for (const x of [-0.045,0.045]) {
    piece(x,1.08,width-0.095,0.026,0.12,0.083,latch);
    piece(x*1.32,1.08,width-0.092,0.026,0.042,0.11,latch);
  }
  const geometry = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const leaf = new T.Mesh(geometry,material);
  leaf.name = direction > 0 ? "BoardingGate: left leaf" : "BoardingGate: right leaf";
  leaf.position.set(layout.x,CURB_HEIGHT+0.027,layout.z-direction*layout.halfOpening);
  leaf.castShadow = false;
  leaf.receiveShadow = true;
  return leaf;
}

type GateVisualOptions = {
  legacyFrame?: T.Object3D;
  loadHy3d?: () => Promise<{ model: T.Object3D; dispose: () => void }>;
  onHy3dReady?: (model: T.Object3D) => void;
};

export function mountBoardingHouseGate(root:T.Object3D, visual?: GateVisualOptions, layout: BoardingGateLayout = BOARDING_GATE) {
  const group = new T.Group();
  group.name = "BoardingGate: inward hinges";
  const material = new T.MeshStandardMaterial({vertexColors:true,roughness:0.71,metalness:0.34});
  const left = buildLeaf(1,material,layout);
  const right = buildLeaf(-1,material,layout);
  group.add(left,right);
  if (visual?.legacyFrame) group.add(visual.legacyFrame);
  root.add(group);
  let disposed = false;
  let disposeVisual: (() => void) | undefined;
  // Keep the closed visual and opening logic active during load/failure. Install
  // children underneath the live pivots, so the incoming model never jumps shut.
  const visualReady = visual?.loadHy3d ? Promise.resolve().then(visual.loadHy3d).then(source => {
    if (disposed) { source.dispose(); return false; }
    const fit = fitHy3dBoardingGate(source.model, layout.halfOpening, left.position.y);
    if (!fit) { source.dispose(); return false; }
    fit.frame.position.set(layout.x, CURB_HEIGHT, layout.z);
    // A hidden Object3D parent also hides its children. Swap the geometry via
    // explicitly separate live hinge groups, keeping the legacy leaves detached.
    const leftHinge = new T.Group();
    const rightHinge = new T.Group();
    leftHinge.position.copy(left.position); rightHinge.position.copy(right.position);
    leftHinge.rotation.copy(left.rotation); rightHinge.rotation.copy(right.rotation);
    leftHinge.add(fit.left); rightHinge.add(fit.right);
    left.removeFromParent(); right.removeFromParent();
    group.add(leftHinge,rightHinge,fit.frame);
    liveLeft = leftHinge; liveRight = rightHinge;
    if (visual.legacyFrame) visual.legacyFrame.visible = false;
    disposeVisual = () => { fit.dispose(); source.dispose(); };
    visual.onHy3dReady?.(group);
    return true;
  }).catch(() => false) : Promise.resolve(false);
  let liveLeft: T.Object3D = left;
  let liveRight: T.Object3D = right;
  const state = initialBoardingGateState();
  let applied = 0;
  let operatorOpen = false;
  return {
    group,
    visualReady,
    setOperatorCommand(command:"open"|"close"|null) { operatorOpen = command === "open"; },
    operatorState(feet:GateFeet) {
      const blocked = feet.y <= GROUND_MAX_Y && feet.y >= -.25 &&
        Math.abs(feet.z-layout.z)<layout.halfOpening+.16 &&
        feet.x>layout.x-.58 && feet.x<layout.x+leafWidth(layout)+.48;
      return {open:state.openness>=CLEAR_PROGRESS,blocked,sweeping:state.openness>.01};
    },
    step(dt:number, feet:GateFeet) {
      stepBoardingGate(state,dt,feet,layout,operatorOpen);
      if (state.openness === applied) return;
      applied = state.openness;
      const eased = applied*applied*(3-2*applied);
      const angle = eased * Math.PI/2;
      liveLeft.rotation.y = angle;
      liveRight.rotation.y = -angle;
    },
    constrainX(fromX:number,toX:number,z:number,y:number,radius:number) {
      return constrainBoardingGateX(state.openness,fromX,toX,z,y,radius,layout);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeVisual?.();
      group.removeFromParent();
      left.geometry.dispose();
      right.geometry.dispose();
      material.dispose();
    },
  };
}
