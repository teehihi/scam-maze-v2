import type { CityRect } from "./cityGen";
import type { CitySurface } from "./citySurface";
import { draftStreetLightFacing, DRAFT_STREET_LIGHT_ARM_M } from "./draftStreetLightFacing";
import * as T from "three";
import { SaigonBotanicalBatch } from "../testbus/openworld/world/foliageAndProps";
import { createRealTreeBarkPBR } from "../testbus/openworld/world/pbrTextures";
import type { PooledLightSpec } from "../testbus/openworld/world/boardingHouse";
import { rect } from "../testbus/openworld/simulation/boarding";
import { box, rod, tube } from "../testbus/openworld/simulation/scene-kit";
import { mergeStaticMeshesByMaterial } from "../testbus/openworld/world/meshBatcher";
import { mountParkModels } from "./cityParkModels";
import type { DraftCityPlan } from "./draftCityPlan";
import { approvedDraftPropUsage, draftPropEdits } from "./draftGameProps";
import { placeStreetFurniture, propSize } from "../khupho/world/streetFurniture";
import { fitFurnitureFootprint } from "./cityRoadFurnitureClearance";

export function mountDraftProps(
  root: T.Object3D, plan: DraftCityPlan, ground: (x: number, z: number) => number, software: boolean, movedTrees: ReadonlyMap<string, number>,
  surface: CitySurface, roadFrontage: readonly CityRect[],
) {
  const group = new T.Group();
  group.name = "saigon-approved-draft-props";
  root.add(group);
  const solids: ReturnType<typeof rect>[] = [];
  const lightSpecs: PooledLightSpec[] = [];
  const applied: string[] = [], unsupported: string[] = [], failed: string[] = [];
  const trees = new SaigonBotanicalBatch();
  const wind = { uTime: { value: 0 }, uWind: { value: .55 } };
  const lamps = new T.Group();
  lamps.name = "saigon-approved-draft-street-lights";
  group.add(lamps);
  const steel = new T.MeshStandardMaterial({color: 0x777c7d, roughness: .7, metalness: .4});
  const base = new T.MeshStandardMaterial({color: 0x85847e, roughness: .93});
  const lens = new T.MeshStandardMaterial({color: 0xe9ded0, roughness: .4, emissive: 0xffd8a0, emissiveIntensity: 0});
  const pending: Promise<void>[] = [];
  let treeCount = 0;

  for (const edit of draftPropEdits(plan).values()) {
    if (!approvedDraftPropUsage(edit)) { unsupported.push(edit.id); continue; }
    const { after: prop, before } = edit;
    // Existing signs and the outer walls must be adjusted in the native owner.
    if (!prop || prop.propKind === "sign" || prop.propKind === "alley-wall") continue;
    const [x, z] = prop.points[0], y = ground(x, z);
    const yaw = T.MathUtils.degToRad(prop.propAngle ?? 0);
    if (prop.propKind === "tree") {
      const preserved = movedTrees.get(prop.id);
      const scale = preserved ?? (prop.height ?? 5.8) / 5.2;
      if (preserved === undefined) {
        trees.addShadeTree(x,y,z,scale,software ? 12 : 20);
        treeCount++;
      }
      solids.push(rect(x,z,.37*scale,.37*scale));
      // Keep exact source identity for inspection without introducing draw calls.
      const anchor = new T.Object3D();
      anchor.name = prop.id; anchor.position.set(x,y,z); anchor.rotation.y = yaw;
      group.add(anchor);
      applied.push(prop.id);
    } else if (!before && prop.propKind === "street-light") {
      const facing=draftStreetLightFacing(prop,surface,roadFrontage), direction=facing.yaw;
      const node = new T.Group();
      node.userData.streetLightFacing=facing;
      node.position.set(x,y,z); node.rotation.y = direction; node.name = prop.id;
      lamps.add(node);
      const h = prop.height ?? 6.8;
      box(node, [0,.12,0], [.31,.24,.3], base, false);
      rod(node, [0,.19,0],[0,h-.36,0],.09,steel,.052,10);
      tube(node,[[0,h-.54,0],[0,h-.14,.32],[0,h,.78],[0,h,1.03]],.046,steel,10);
      box(node,[0,h,DRAFT_STREET_LIGHT_ARM_M],[.32,.125,.57],steel,false);
      box(node,[0,h-.068,DRAFT_STREET_LIGHT_ARM_M],[.25,.024,.47],lens,false);
      solids.push(rect(x,z,.31,.3));
      lightSpecs.push({ x:x+DRAFT_STREET_LIGHT_ARM_M*Math.sin(direction),y:y+h-.08,z:z+DRAFT_STREET_LIGHT_ARM_M*Math.cos(direction),color:0xffd9a7,distance:11.5,decay:2,intensity:4.1 });
      applied.push(prop.id);
    } else if (prop.propKind === "bin") {
      // Draft pavement has no procedural boulevard samplers. Restore the
      // edited fixture and its matching collision at the exported position.
      const size = propSize("trash-bin");
      const scale = size && fitFurnitureFootprint(size,.54,.54,.78);
      const holder = new T.Group();
      holder.name = prop.id;
      holder.position.set(x,y,z);
      if (scale && placeStreetFurniture(holder,[{kind:"trash-bin",x:0,y:0,z:0,yaw,scale}])) {
        group.add(holder);
        solids.push(rect(x,z,.54,.54));
        applied.push(prop.id);
      } else failed.push(prop.id);
    } else if (!before && prop.propKind === "bench") {
      const holder = new T.Group();
      holder.name = prop.id;
      holder.position.set(x,y,z); holder.rotation.y = yaw;
      group.add(holder);
      const w = prop.width ?? 1.48, d = .54;
      const bounds = rect(x,z,w*Math.abs(Math.cos(yaw))+d*Math.abs(Math.sin(yaw)),
        w*Math.abs(Math.sin(yaw))+d*Math.abs(Math.cos(yaw)));
      solids.push(bounds);
      let loaded = false;
      pending.push(mountParkModels(holder,[{kind:"park-bench",x:0,y:0,z:0,yaw:0}],software,[],()=>{
        loaded = true; applied.push(prop.id);
      }).then(()=>{ if (!loaded) failed.push(prop.id); }));
    }
  }
  for (const obj of lamps.children) obj.updateMatrixWorld(true);
  // Each light retains an identity node, but all pole geometry is rendered
  // as material batches, and lights share the already existing outdoor pool.
  mergeStaticMeshesByMaterial(lamps);
  if (treeCount) trees.commit(group,createRealTreeBarkPBR(1,3),wind,!software,{castLeafShadow:false});
  return { group, solids, lightSpecs, applied, unsupported, failed, ready: Promise.all(pending),
    update(time:number, night:number) { wind.uTime.value=time; lens.emissiveIntensity=1.65*night; } };
}
