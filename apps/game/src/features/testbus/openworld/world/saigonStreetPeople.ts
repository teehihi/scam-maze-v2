import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { CURB_HEIGHT, type Solid } from "../simulation/boarding";
import { disposeScene } from "../simulation/scene-kit";
import { upgradeHumanMaterials } from "../simulation/humanRealism";
import { attachHumanGroundShadow, type HumanGroundLight } from "../simulation/humanGroundShadow";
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

export const SAIGON_STREET_PEOPLE = [
  // Standing waiting/on break poses are never used as moving pedestrians.
  { key: "driver-on-break", model: "01-xe-om", pads: [[-16.30,-123.3],[-16.1,-122.9]], yaw: 1.05, height: 1.68, reserve: [.62,.57] },
  { key: "market-delivery-check", model: "hy3d-courier", pads: [[-17.5,-139.20],[-17.25,-139.82]], yaw: 2.3, height: 1.70, reserve: [.54,.51] },
  { key: "sidewalk-delivery-stop", model: "02-giao-hang", pads: [[33.25,-66.58],[32.85,-66.76]], yaw: -1.1, height: 1.73, reserve: [.57,.50] },
  { key: "market-lottery-seller", model: "03-ve-so", pads: [[-16.34,-146.59],[-15.94,-146.63]], yaw: 1.02, height: 1.61, reserve: [.53,.56], hours: [7,18] },
  { key: "market-fruit-carrier-stop", model: "04-ganh-trai-cay", pads: [[-42.15,-149.60],[-43.13,-149.39]], yaw: .14, height: 1.64, reserve: [.99,.55], sheltered: true, hours: [7,16.5] },
  { key: "plaza-security", model: "06-bao-ve", pads: [[72.65,-158.7],[72.82,-160.4]], yaw: -.7, height: 1.76, reserve: [.58,.56] },
  { key: "plaza-sweeper-on-break", model: "07-ve-sinh", pads: [[75.22,-173.24],[76.31,-174.56]], yaw: -1.12, height: 1.69, reserve: [.62,.58], hours: [6,18] },
  { key: "sidewalk-student-waiting", model: "08-sinh-vien", pads: [[19.28,-83.25],[18.05,-83.4]], yaw: .42, height: 1.61, reserve: [.52,.54] },
  { key: "sidewalk-kitchen-helper", model: "09-quan-an", pads: [[40.57,-67.38],[38.12,-67.60]], yaw: .65, height: 1.67, reserve: [.52,.56], hours: [7,17] },
  { key: "plaza-shopper-on-break", model: "10-di-bo", pads: [[74.12,-198.95],[74.18,-200.12]], yaw: 1.86, height: 1.71, reserve: [.56,.54] },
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

export function registerSaigonStreetPeople(root: T.Group, streamer: WorldStreamer, solids: readonly Solid[]) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const registered = planSaigonStreetPeople(solids).map(({person,pad}) => {
    const holder = new T.Group();
    holder.name = `saigon-street-person-chunk:${person.key}`;
    holder.visible = false;
    root.add(holder);
    let actor: T.Group | undefined;
    let shadow: ReturnType<typeof attachHumanGroundShadow> | undefined;
    streamer.register({
      id: holder.name, name: "", district: "", cx: pad[0], cz: pad[1], near: holder, nearDist: 27, lodDist: 0,
      hydrate: async signal => {
        if (signal.aborted || actor) return;
        const { scene } = await loader.loadAsync(`${ROOT}${person.model}.glb`);
        if (signal.aborted) { disposeScene(scene); return; }
        actor = fitSaigonStreetPerson(scene,person,pad);
        if (!actor) { disposeScene(scene); throw new Error(`Could not fit ${person.key}`); }
        actor.visible = false;
        holder.add(actor);
        shadow = attachHumanGroundShadow(actor, { width: .62, length: .53, sheltered: person.sheltered });
      },
    });
    return { update(x:number,z:number,hour:number,light?:HumanGroundLight) {
      if (!actor || !holder.visible) return;
      const distance = Math.hypot(x-pad[0],z-pad[1]);
      actor.visible = distance < (actor.visible ? 23 : 19) && (!person.hours || hour >= person.hours[0] && hour < person.hours[1]);
      if (actor.visible) shadow?.update(distance,light);
    } };
  });
  return (x:number,z:number,hour:number,light?:HumanGroundLight) => {
    for (const actor of registered) actor.update(x,z,hour,light);
  };
}
