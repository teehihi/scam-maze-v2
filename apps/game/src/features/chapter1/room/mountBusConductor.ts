import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { deck } from "../../testbus/openworld/simulation/boarding";
import { lineVoiceClock } from "../device/lineVoice";
import { BUS_CONDUCTOR_KEY, conductorHandoff, conductorVisemes } from "./busConductorPerformance";
import { createBusTicketProps, findTicketGrip, makeTicketGripProjector } from "./busTicketProp";
import { createBusTicketVisit, type BusTicketPassenger } from "./busTicketVisit";

const MODEL = import.meta.env.BASE_URL + "assets/saigon/bus06/conductor.glb";

interface BusTicketReceiver {
  /** Offset from the receiver scene origin to the bus world origin. */
  worldOrigin: T.Vector3;
  begin(): void;
  grip(): { hand: T.Object3D; thumb: T.Object3D; index: T.Object3D } | null;
}

/** One skinned model, parented to the same bus transform as Alex's seat. */
export function mountBusConductor(bus: T.Object3D, payFare: () => boolean, receiver?: BusTicketReceiver) {
  const anchor = new T.Group();
  anchor.name = "Bus 06 conductor";
  anchor.visible = false;
  bus.add(anchor);
  const visit = createBusTicketVisit(payFare);
  let loading = false, disposed = false, model: T.Object3D | null = null, stride = 0;
  let rig: Array<{ bone: T.Object3D; rest: T.Quaternion; axis: T.Vector3; turn: T.Vector3; kind: number; side: number }> = [];
  const q = new T.Quaternion();
  let face: Array<{ weights: number[]; indices: number[] }> = [];
  let props: ReturnType<typeof createBusTicketProps> | null = null;
  let rightGrip: ReturnType<typeof findTicketGrip> = null;
  let leftGrip: ReturnType<typeof findTicketGrip> = null;
  let startedPickup = false;
  const project = makeTicketGripProjector();
  const sourcePos = new T.Vector3(), destPos = new T.Vector3(), offset = new T.Vector3(), playerPos = new T.Vector3();
  const sourceRot = new T.Quaternion(), destRot = new T.Quaternion(), playerRot = new T.Quaternion();
  const twist = new T.Quaternion();

  const disposeModel = (root: T.Object3D) => {
    const materials = new Set<T.Material>(), maps = new Set<T.Texture>(), geometry = new Set<T.BufferGeometry>(), skins = new Set<T.Skeleton>();
    root.traverse(obj => {
      if (obj instanceof T.SkinnedMesh) skins.add(obj.skeleton);
      if (!(obj instanceof T.Mesh)) return;
      geometry.add(obj.geometry);
      for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        materials.add(mat);
        for (const value of Object.values(mat)) if (value instanceof T.Texture) maps.add(value);
      }
    });
    for (const g of geometry) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of maps) t.dispose();
    for (const s of skins) s.dispose();
  };

  function prepare() {
    if (loading || disposed) return;
    loading = true;
    void new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL).then(({ scene }) => {
      if (disposed) { disposeModel(scene); return; }
      scene.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(scene, true);
      const scale = 1.64 / Math.max(.01, box.max.y - box.min.y);
      scene.scale.multiplyScalar(scale);
      scene.position.set(-(box.min.x+box.max.x)*.5*scale,-box.min.y*scale,-(box.min.z+box.max.z)*.5*scale);
      scene.updateMatrixWorld(true);
      function aim(name: string, next: string, goal: T.Vector3) {
        const joint = scene.getObjectByName(name), end = scene.getObjectByName(next);
        if (!joint?.parent || !end) return;
        const from = end.getWorldPosition(new T.Vector3()).sub(joint.getWorldPosition(new T.Vector3())).normalize();
        const rotation = new T.Quaternion().setFromUnitVectors(from,goal.normalize());
        joint.quaternion.copy(joint.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation)
          .multiply(joint.getWorldQuaternion(new T.Quaternion())));
        scene.updateMatrixWorld(true);
      }
      for (const [side, n] of [["Left",1], ["Right",-1]] as const) {
        aim(side+"Arm",side+"ForeArm",new T.Vector3(.14*n,-.98,.09));
        aim(side+"ForeArm",side+"Hand",new T.Vector3(.04*n,-.93,.30));
        for (const [kind, limb] of ["UpLeg", "Leg", "Arm", "ForeArm"].entries()) {
          const bone = scene.getObjectByName(side+limb);
          if (!bone?.parent) continue;
          const inverse = bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
          const axis = new T.Vector3(1,0,0).applyQuaternion(inverse);
          const turn = new T.Vector3(0,1,0).applyQuaternion(inverse);
          rig.push({ bone, axis, turn, rest: bone.quaternion.clone(), kind, side:n });
        }
      }
      rightGrip = findTicketGrip(scene, "Right");
      leftGrip = findTicketGrip(scene, "Left");
      if (rightGrip) {
        props = createBusTicketProps();
        anchor.add(props.stack, props.ticket);
      }
      scene.traverse(obj => {
        if (!(obj instanceof T.Mesh) || !obj.morphTargetDictionary || !obj.morphTargetInfluences) return;
        const dictionary = obj.morphTargetDictionary;
        const indices = ["MouthOpen_h", "UW_U_h", "Ax_E_h"].map(
          suffix => Object.keys(dictionary).find(name => name.endsWith(suffix))
        ).map(name => name === undefined ? -1 : dictionary[name]!);
        if (indices.some(i => i >= 0)) face.push({ weights: obj.morphTargetInfluences, indices });
      });
      model = scene;
      anchor.add(scene);
    }).catch(() => { /* Fare UI must remain usable when model assets fail to load. */ });
  }
  return {
    get view() { return visit.view; },
    pay: visit.pay,
    update(dt: number, traveling: boolean, passenger: BusTicketPassenger | null) {
      if (passenger) prepare();
      visit.step(dt,traveling,passenger);
      if (!passenger) startedPickup = false;
      anchor.visible = visit.visible && model !== null;
      if (!anchor.visible || dt <= 0) return;
      if (visit.walks) stride += dt*11.6;
      const swing = visit.walks ? Math.sin(stride) : 0;
      anchor.position.set(0,deck(visit.z)+(visit.walks ? Math.abs(swing)*.022 : 0),visit.z);
      const facing = visit.looksAtPassenger && passenger ? Math.atan2(passenger.x, passenger.z - visit.z)
        : (visit.direction < 0 ? Math.PI : 0);
      const turn = Math.atan2(Math.sin(facing-anchor.rotation.y),Math.cos(facing-anchor.rotation.y));
      anchor.rotation.y += turn*Math.min(1,dt*9);
      const view = visit.view;
      const speaking = view ? lineVoiceClock(BUS_CONDUCTOR_KEY + view) : null;
      const lips = view ? conductorVisemes(view, speaking?.time ?? visit.cueAge, speaking?.duration) : [0, 0, 0];
      for (const channel of face) for (let i = 0; i < channel.indices.length; i++) {
        const index = channel.indices[i]!;
        if (index >= 0) channel.weights[index] = lips[i] ?? 0;
      }
      const action = view === "paid" ? conductorHandoff(visit.cueAge) : null;
      if (action && !startedPickup && visit.cueAge >= 1.23 && visit.cueAge < 1.62 && passenger?.seated) {
        startedPickup = true;
        receiver?.begin();
      }
      const carry = view === "offer" || view === "insufficient" || action ? 1 : 0;
      for (const j of rig) {
        const phase = swing*j.side*visit.direction;
        const reach = action ? action.collect*.68 + action.present*.84 : 0;
        const draw = action?.draw ?? 0;
        const request = view === "offer" ? .22 : view === "insufficient" ? .1 : 0;
        const speakingArm = j.side === -1 && visit.looksAtPassenger;
        const leftCarry = j.side === 1 ? carry : 0;
        const rot = j.kind === 0 ? phase*.24 : j.kind === 1 ? Math.max(0,-phase)*.23
          : j.kind === 2 ? -phase*.14 - (speakingArm ? reach*.88 + request*.26 : leftCarry*.16)
          : Math.max(0,phase)*.09 - (speakingArm ? reach*.38 + request + draw*.48 : leftCarry*.61);
        j.bone.quaternion.copy(q.setFromAxisAngle(j.axis, rot));
        if (speakingArm && j.kind === 2 && draw > 0) {
          j.bone.quaternion.premultiply(twist.setFromAxisAngle(j.turn, .48*draw));
        }
        j.bone.quaternion.multiply(j.rest);
      }
      if (!props || !rightGrip) return;
      props.stack.visible = false;
      props.ticket.visible = false;
      if (!carry) return;
      anchor.updateWorldMatrix(true, true);
      const hasSource = !!leftGrip && project(leftGrip, anchor, sourcePos, sourceRot);
      if (hasSource) {
        props.stack.position.copy(sourcePos);
        props.stack.quaternion.copy(sourceRot);
        props.stack.visible = true;
      }
      if (!action?.ticket || !project(rightGrip, anchor, destPos, destRot)) return;
      props.ticket.position.copy(hasSource ? sourcePos : destPos).lerp(destPos, hasSource ? action.drawn : 1);
      props.ticket.quaternion.copy(hasSource ? sourceRot : destRot).slerp(destRot, hasSource ? action.drawn : 1);
      if (hasSource) {
        offset.set(0, 0, Math.sin(Math.PI * action.drawn) * .007).applyQuaternion(sourceRot);
        props.ticket.position.add(offset);
      }
      const receive = action.pickup > 0 && startedPickup ? receiver?.grip() : null;
      if (receive && receiver && project(receive, anchor, playerPos, playerRot, receiver.worldOrigin) && playerPos.distanceToSquared(destPos) < .36) {
        props.ticket.quaternion.slerp(playerRot, action.pickup * .55);
        // The viewmodel grips the far edge, not the corner held by the conductor.
        offset.set(.058, 0, 0).applyQuaternion(props.ticket.quaternion);
        playerPos.sub(offset);
        props.ticket.position.lerp(playerPos, action.pickup);
      }
      props.ticket.visible = true;
    },
    dispose() {
      disposed = true;
      anchor.removeFromParent();
      disposeModel(anchor);
      model = null; rig = []; face = []; props = null; rightGrip = leftGrip = null;
    },
  };
}
