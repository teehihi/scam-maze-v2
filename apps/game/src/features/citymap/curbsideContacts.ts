import { Box3, type Object3D } from "three";
import type { StreetIrradiance } from "./streetIrradiance";

/**
 * The two parked vehicles hydrate independently of moving traffic. Only
 * measure real bodies once they arrive. These static meshes opt out of
 * casting even on the hardware path. Never occupy a moving-light slot.
 */
export function curbsideContacts(bays: readonly Object3D[], lighting: Pick<StreetIrradiance, "addFixtures">) {
  const pending = new Set(bays);
  const bounds = new Box3();
  return () => {
    if (!pending.size) return;
    for (const bay of pending) {
      if (!bay.visible) continue;
      const body = bay.children.find(child=>child.visible);
      if (!body) continue;
      body.updateWorldMatrix(true,true);
      bounds.setFromObject(body,true);
      if (bounds.isEmpty()) continue;
      const {min,max} = bounds;
      // Inset the mirror span and bumpers to the width of the underbody.
      const dx = (max.x-min.x)*.075, dz = (max.z-min.z)*.072;
      lighting.addFixtures([{
        x0:min.x+dx, x1:max.x-dx, z0:min.z+dz, z1:max.z-dz,
        heightM:max.y-min.y, shadowMapped:false,
      }]);
      pending.delete(bay);
    }
  };
}
