import { useEffect, useState } from "react";
import type { useSaigonNavigation } from "../hud/SaigonNavigation";
import type { SaigonRadarData } from "../hud/SaigonMinimap";
import { chapterPoint, type ChapterPin, type ChapterStop } from "./storyGuidance";

type RoutePin = ChapterPin & { chapterStop: ChapterStop };
type Navigation = ReturnType<typeof useSaigonNavigation>;

/** Queue indoor pins for the next street frame. Never clear a free pin the player placed on MAP. */
export function useJourneyPin(
  stop: ChapterStop | undefined,
  label: string,
  radar: SaigonRadarData | null,
  outdoors: boolean,
  nav: Navigation,
) {
  const [queued, setQueued] = useState<ChapterStop | null>(null);
  // The home route ends at the room threshold. Other stops can still be queued indoors.
  const point = stop && (outdoors || stop !== "room") ? chapterPoint(stop, radar) : null;
  const pin: RoutePin | null = point && stop ? { x: point.x, z: point.z, label, chapterStop: stop } : null;
  const destination = nav.destination?.point;
  const active = destination && "chapterStop" in destination ? destination.chapterStop : undefined;
  const pinned = !!pin && (queued === stop || active === stop);
  useEffect(() => {
    if (active && active !== stop) nav.clear();
    if (queued && (queued !== stop || !pin)) setQueued(null);
    if (stop && stop === active && !outdoors) {
      nav.clear();
      if (stop !== "room") setQueued(stop);
    }
    if (pin && queued === stop && outdoors && radar) {
      nav.select(pin, label);
      setQueued(null);
    }
  }, [active, label, nav, outdoors, pin, queued, radar, stop]);

  function toggle() {
    if (!pin) return;
    if (pinned) {
      setQueued(null);
      if (active === stop) nav.clear();
    } else if (!radar || !outdoors) setQueued(pin.chapterStop);
    else nav.select(pin, label);
  }

  return { pin, pinned, toggle };
}
