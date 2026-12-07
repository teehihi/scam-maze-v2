import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { deck } from "../../testbus/openworld/simulation/boarding";
import { lineVoiceClock } from "../device/lineVoice";
import { BUS_CONDUCTOR_KEY, conductorHandoff, conductorVisemes } from "./busConductorPerformance";
import { createBusTicketVisit, type BusTicketPassenger } from "./busTicketVisit";

const MODEL = import.meta.env.BASE_URL + "assets/saigon/bus06/conductor.glb";

/** One skinned model, parented to the same bus transform as Alex's seat. */
export function mountBusConductor(bus: T.Object3D, payFare: () => boolean) {
  const anchor = new T.Group();
  anchor.name = "Bus 06 conductor";
  anchor.visible = false;
  bus.add(anchor);
  const visit = createBusTicketVisit(payFare);
  let loading = false, disposed = false, model: T.Object3D | null = null, stride = 0;
  let rig: Array<{ bone: T.Object3D; rest: T.Quaternion; axis: T.Vector3; kind: number; side: number }> = [];
  const q = new T.Quaternion();
  let face: Array<{ weights: number[]; indices: number[] }> = [];
  let ticket: T.Group | null = null;

  function attachTicket(scene: T.Object3D) {
    const hand = scene.getObjectByName("RightHand");
    const thumb = scene.getObjectByName("RightHandThumb3");
    const index = scene.getObjectByName("RightHandIndex3");
    if (!hand || !thumb || !index) return;
    const thumbPoint = thumb.getWorldPosition(new T.Vector3());
    const indexPoint = index.getWorldPosition(new T.Vector3());
    const forward = indexPoint.clone().sub(hand.getWorldPosition(new T.Vector3())).normalize();
    const right = indexPoint.clone().sub(thumbPoint).normalize();
    const normal = new T.Vector3().crossVectors(right, forward).normalize();
    right.crossVectors(forward, normal);
    const paper = new T.Group();
    paper.name = "Bus 06 paper ticket";
    paper.position.copy(hand.worldToLocal(thumbPoint.lerp(indexPoint, .55).addScaledVector(forward, .021)));
    paper.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert())
      .multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, forward, normal)));
    const size = Math.max(.001, hand.getWorldScale(new T.Vector3()).x);
    const stock = new T.Mesh(new T.BoxGeometry(.046/size, .074/size, .0007/size), new T.MeshStandardMaterial({ color: 0xf4e7b6, roughness: .93 }));
    const print = new T.Mesh(new T.PlaneGeometry(.037/size, .009/size), new T.MeshStandardMaterial({ color: 0x176748, roughness: .93, side: T.DoubleSide }));
    print.position.set(0, .017/size, .0005/size);
    paper.add(stock, print);
    paper.visible = false;
    hand.add(paper);
    ticket = paper;
  }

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
          const axis = new T.Vector3(1,0,0).applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
          rig.push({ bone, axis, rest: bone.quaternion.clone(), kind, side:n });
        }
      }
      attachTicket(scene);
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
      if (ticket) ticket.visible = action?.ticket ?? false;
      for (const j of rig) {
        const phase = swing*j.side*visit.direction;
        const reach = action ? action.collect*.76 + action.present : 0;
        const request = view === "offer" ? .22 : view === "insufficient" ? .1 : 0;
        const speakingArm = j.side === -1 && visit.looksAtPassenger;
        const rot = j.kind === 0 ? phase*.24 : j.kind === 1 ? Math.max(0,-phase)*.23
          : j.kind === 2 ? -phase*.14 - (speakingArm ? reach*.88 + request*.26 : 0)
          : Math.max(0,phase)*.09 - (speakingArm ? reach*.38 + request : 0);
        j.bone.quaternion.copy(q.setFromAxisAngle(j.axis, rot)).multiply(j.rest);
      }
    },
    dispose() {
      disposed = true;
      anchor.removeFromParent();
      if (model) disposeModel(model);
      model = null; rig = []; face = []; ticket = null;
    },
  };
}
