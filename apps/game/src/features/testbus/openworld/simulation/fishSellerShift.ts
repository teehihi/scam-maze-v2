import * as T from "three";
import { chapter1Names } from "../../../../game/narrative/chapter1/characterNames";
import { fishWeighingBeat, wetStallWorker } from "../world/binhTayFishWorker";
import type { HumanPresenceSystem } from "./humanPresence";
import { createMarketFace } from "./marketFace";

// The hall owns the striped vendor's GLB, trading hours and work-cycle IK.
// A delivery borrows that same face; never compile a second shader on replay.
const faces = new WeakMap<T.Group, ReturnType<typeof createMarketFace>>();
export function fishSellerFace(holder: T.Group) {
  if (!faces.has(holder)) faces.set(holder, createMarketFace(holder, "fish_vendor"));
  return faces.get(holder);
}

/** No quest inputs. Follow the actual streamed shift, even before Ba loads.
 * Run after story poses so a ledger cue always has exclusive facial control. */
export function createFishSellerShift(group: T.Group, presence?: HumanPresenceSystem) {
  let current: ReturnType<typeof wetStallWorker>;
  let unregister: (() => void) | undefined;
  const gaze = new T.Vector3(), spot = new T.Vector3();
  const release = () => {
    unregister?.();
    unregister = undefined;
    current = undefined;
  };
  return {
    update(dt: number, time: number, player: T.Vector3) {
      const rig = wetStallWorker(group);
      if (!rig?.holder.visible || !rig.holder.parent?.visible) {
        if (current) release();
        return;
      }
      if (rig !== current) {
        release();
        current = rig;
        unregister = presence?.register({
          id: "market_fish_vendor", object: rig.holder, radius: .30, canSidestep: false,
          label: chapter1Names.fishVendor, isConversing: () => !!rig.delivery,
        });
      }
      if (rig.delivery) return;
      rig.holder.getWorldPosition(spot);
      const distance = spot.distanceToSquared(player);
      if (distance > 12 * 12) return;
      // She follows her weighing hand, occasionally noticing a nearby customer.
      if (distance < 3.3 * 3.3 && fishWeighingBeat(time).glance > .2) gaze.copy(player);
      else rig.right.hand.getWorldPosition(gaze);
      fishSellerFace(rig.holder)?.(dt, time, null, null, gaze);
    },
    dispose: release,
  };
}
