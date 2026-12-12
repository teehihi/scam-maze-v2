import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT, type Solid } from "../simulation/boarding";
import { disposeScene } from "../simulation/scene-kit";
import { upgradeHumanMaterials } from "../simulation/humanRealism";
import { attachHumanGroundShadow, type HumanGroundLight } from "../simulation/humanGroundShadow";
import { fitsApprovedSidewalk } from "./saigonNeighborhoodProps";
import type { WorldStreamer } from "./WorldStreamer";

const ROOT = `${import.meta.env.BASE_URL}assets/saigon/local-people/`;
type Pad = readonly [x: number, z: number];
interface StreetPerson {
  key: string;
  model: string;
  pads: readonly Pad[];
  yaw: number;
  height: number;
  reserve: readonly [number, number];
  sheltered?: boolean;
  hours?: readonly [number, number];
}

const COURIER_PAD = [-17.5, -139.20] as const;

export const SAIGON_STREET_PEOPLE = [
  // Only textured local scans here. The nine stylized blockouts stay out of the playable city.
  { key: "market-delivery-check", model: "hy3d-courier", pads: [COURIER_PAD,[-17.25,-139.82]], yaw: 2.3, height: 1.70, reserve: [.54,.51] },
  { key: "market-noodle-cook", model: "hy3d-hu-tieu", pads: [[-36.8,-110.44],[-38.9,-110.47]], yaw: -2.02, height: 1.56, reserve: [.70,.60], sheltered: true, hours: [7,16.5] },
] as const satisfies readonly StreetPerson[];

const blocked = (pad: Pad, r: readonly [number, number], solids: readonly Solid[]) =>
  solids.some(s => pad[0] + r[0] > s.x0 && pad[0] - r[0] < s.x1 && pad[1] + r[1] > s.z0 && pad[1] - r[1] < s.z1);

export function planSaigonStreetPeople(solids: readonly Solid[]) {
  // Authored alternatives only; never hide a person in a random nearby roadway
  // or add new physical obstructions to the quest and bus routes.
  return (SAIGON_STREET_PEOPLE as readonly StreetPerson[]).flatMap(person => {
    const pad = person.pads.find(p => !blocked(p,person.reserve,solids));
    return pad ? [{ person, pad }] : [];
  });
}

export function fitSaigonStreetPerson(model: T.Group, person: StreetPerson, pad: Pad) {
  model.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(model, true);
  const size = bounds.getSize(new T.Vector3());
  if (bounds.isEmpty() || !size.toArray().every(x => Number.isFinite(x)) || size.y < .1) return;
  const scale = person.height / size.y;
  const center = bounds.getCenter(new T.Vector3());
  const unit = new T.Group();
  unit.scale.setScalar(scale);
  unit.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  unit.add(model);
  upgradeHumanMaterials(model);
  const actor = new T.Group();
  actor.name = `saigon-street-person:${person.key}`;
  const floor = CURB_HEIGHT + (person.sheltered ? .011 : .004);
  actor.position.set(pad[0], floor, pad[1]);
  actor.rotation.y = person.yaw;
  actor.add(unit);
  return actor;
}

/** The approved path is a short out-and-back parallel to the shutter. Its
 * envelope includes the parcel throughout each pivot and both shoe tips. */
export function courierApronClear(pad: Pad, solids: readonly Solid[]) {
  const [x,z] = COURIER_PAD;
  if (x !== pad[0] || z !== pad[1]) return false;
  return !blocked([x,z-.65],[.62,1.30],solids)
    && fitsApprovedSidewalk({x,z:z-.65,maxWidth:1.24,maxDepth:2.60});
}

export function bindCourierCall(model: T.Group, actor: T.Group, clips: T.AnimationClip[], clear: boolean) {
  const route = model.getObjectByName("CourierRoute");
  const body = model.getObjectByName("CourierMesh");
  const call = T.AnimationClip.findByName(clips,"CheckAndCall");
  // A stale static asset must stay put. Never slide its root as a fallback.
  if (!(body instanceof T.SkinnedMesh) || !route || !call) return;
  const pace = clear && T.AnimationClip.findByName(clips,"PaceOnApron");

  // Route carries the heading so the ground shadow turns and travels with the feet.
  route.rotation.order = "YXZ";
  route.rotation.y = actor.rotation.y;
  actor.rotation.y = 0;
  if (pace) {
    // A skinned mesh's cached bind-pose sphere does not contain the other end.
    body.boundingSphere = new T.Sphere(new T.Vector3(0,.86,-.70),1.72);
  }
  return playStreetMotion(model,body,route,call,pace || undefined);
}

export function bindCookService(model: T.Group, clips: T.AnimationClip[]) {
  const base = model.getObjectByName("CookFeetAndStockpot");
  const body = model.getObjectByName("NoodleCookMesh");
  const serve = T.AnimationClip.findByName(clips,"CheckAndPresentBowl");
  if (!(body instanceof T.SkinnedMesh) || !base || !serve) return;
  // Planted idle only. The pot belongs to this mesh, not to a mobile actor.
  return playStreetMotion(model,body,base,serve);
}

function playStreetMotion(model: T.Group, body: T.SkinnedMesh, route: T.Object3D,
  primary: T.AnimationClip, secondary?: T.AnimationClip) {
  const mixer = new T.AnimationMixer(model);
  mixer.clipAction(primary).play();
  if (secondary) mixer.clipAction(secondary).play();
  mixer.update(0);
  return {
    route, mixer,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      body.skeleton.dispose();
    },
  };
}

export function registerSaigonStreetPeople(root: T.Group, streamer: WorldStreamer, solids: readonly Solid[]) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const registered = planSaigonStreetPeople(solids).map(({person,pad}) => {
    const holder = new T.Group();
    holder.name = `saigon-street-person-chunk:${person.key}`;
    holder.visible = false;
    root.add(holder);
    let actor: T.Group | undefined;
    let motion: ReturnType<typeof playStreetMotion> | undefined;
    let shadow: ReturnType<typeof attachHumanGroundShadow> | undefined;
    streamer.register({
      id: holder.name, name: "", district: "", cx: pad[0], cz: pad[1], near: holder, nearDist: 27, lodDist: 0,
      hydrate: async signal => {
        if (signal.aborted || actor) return;
        const { scene, animations } = await loader.loadAsync(`${ROOT}${person.model}.glb`);
        if (signal.aborted) { disposeScene(scene); return; }
        actor = fitSaigonStreetPerson(scene,person,pad);
        if (!actor) { disposeScene(scene); throw new Error(`Could not fit ${person.key}`); }
        actor.visible = false;
        holder.add(actor);
        if (person.model === "hy3d-courier") {
          motion = bindCourierCall(scene,actor,animations,courierApronClear(pad,solids));
        } else if (person.model === "hy3d-hu-tieu") {
          motion = bindCookService(scene,animations);
        }
        shadow = attachHumanGroundShadow(motion?.route ?? actor, { width: .62, length: .53, sheltered: person.sheltered });
        if (motion) {
          if (person.model === "hy3d-hu-tieu") shadow.patch.position.set(.13,.012,-.17);
          else shadow.patch.position.set(-.077,.012,-.143);
        }
      },
    });
    return {
      update(x:number,z:number,hour:number,dt:number,light?:HumanGroundLight) {
        if (!actor || !holder.visible) return;
        const distance = Math.hypot(x-pad[0],z-pad[1]);
        actor.visible = distance < (actor.visible ? 23 : 19) && (!person.hours || hour >= person.hours[0] && hour < person.hours[1]);
        if (!actor.visible) return;
        motion?.mixer.update(T.MathUtils.clamp(dt,0,.10));
        shadow?.update(distance,light);
      },
      dispose() {
        motion?.dispose();
        shadow?.dispose();
      },
    };
  });
  return {
    update(x:number,z:number,hour:number,dt:number,light?:HumanGroundLight) {
      for (const actor of registered) actor.update(x,z,hour,dt,light);
    },
    dispose() {
      for (const actor of registered) actor.dispose();
    },
  };
}
