import * as T from "three";
import { placeStreetFurniture, propSize, queueWorldProp } from "../../../khupho/world/streetFurniture";
import { rect, type Solid } from "../simulation/boarding";
import { fitsApprovedSidewalk, routePropFootprint } from "./saigonNeighborhoodProps";
import { registerRoutePropSwap, ROUTE_MARKET_CARGO_BIKE, ROUTE_MARKET_CYCLO } from "./saigonRouteProps";
import type { WorldStreamer } from "./WorldStreamer";

// Keep the second bike's original clear pocket.
const secondBay = { x: -17.83, y: .182, z: -116.10, maxWidth: .73, maxDepth: 2.11 };
type Bay = typeof secondBay;

/** The preloaded models are already aligned along +Z. Park parallel to the
 * shutters so their mirrors fit without shrinking a scooter to toy scale. */
function park(parent: T.Group, bay: Bay, kind: "bike-supercub" | "bike-pcx", yaw: number, queued: boolean) {
  const size = propSize(kind);
  if (!size || !(size.x > 0 && size.z > 0)) return;
  const scale = Math.min(1, bay.maxWidth / size.x, bay.maxDepth / size.z);
  if (!(scale >= .90)) return;
  const { x, y, z } = bay;
  if (queued) queueWorldProp(kind, x, y, z, yaw, scale);
  else if (!placeStreetFurniture(parent, [{ kind, x, y, z, yaw, scale }])) return;
  return rect(x, z, size.x * scale, size.z * scale);
}

export function parkMarketBikes(chunk: T.Group, streamer: WorldStreamer, solids: Solid[], routeProps: boolean) {
  const delivery = ROUTE_MARKET_CARGO_BIKE;
  const fallback = new T.Group();
  fallback.name = "BinhTay-preloaded-pcx";
  fallback.userData.binhTayMutable = true;
  chunk.add(fallback);
  const pcx = park(fallback, delivery, "bike-pcx", 0, !routeProps);
  if (!routeProps) {
    if (pcx) solids.push(pcx);
    return;
  }

  // The engine copies the district's collider list at startup. Mutate the same
  // rectangle only after successful hydration; without either GLB it stays
  // off-map, just like Long Q9's unparked bike. No placeholder geometry.
  const active = pcx ?? rect(1e6, 1e6, 0, 0);
  solids.push(active);
  registerRoutePropSwap(chunk, streamer, delivery, () => {
    fallback.visible = false;
    Object.assign(active, routePropFootprint(delivery));
  });

  function clear(slot: Bay) {
    const b = routePropFootprint(slot);
    return fitsApprovedSidewalk(slot) && !solids.some(s =>
      b.x0 - .075 < s.x1 && s.x0 < b.x1 + .075 && b.z0 - .075 < s.z1 && s.z0 < b.z1 + .075);
  }
  if (clear(ROUTE_MARKET_CYCLO)) {
    const footprint = rect(1e6, 1e6, 0, 0);
    solids.push(footprint);
    registerRoutePropSwap(chunk, streamer, ROUTE_MARKET_CYCLO, () => {
      Object.assign(footprint, routePropFootprint(ROUTE_MARKET_CYCLO));
    });
  }
  if (!clear(secondBay)) return;
  const cub = park(chunk, secondBay, "bike-supercub", Math.PI, false);
  if (cub) solids.push(cub);
}
