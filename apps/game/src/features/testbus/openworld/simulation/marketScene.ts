import * as T from "three";
import type { MainStory } from "../../../../game/narrative/chapter1/mission03";
import type { HumanPresenceSystem } from "./humanPresence";
import { createFishSellerShift } from "./fishSellerShift";
import { createFishDelivery } from "./fishDelivery";
import { MARKET_GUIDE_LENGTH, createMarketGuide } from "./marketGuide";
import type { MarketClip } from "./marketFace";
import { createMarketWork, reach } from "./marketWork";

type MarketPhase = MainStory["phase"] | undefined;
export function atMarket(phase: MarketPhase) {
  return phase === "interview" || phase === "invitation" || phase === "guide" || phase === "fish";
}

export function createMarketScene(group: T.Group, presence?: HumanPresenceSystem) {
  const seller = createFishSellerShift(group, presence);
  let guide = createMarketGuide();
  let work: ReturnType<typeof createMarketWork> | undefined;
  let fish: ReturnType<typeof createFishDelivery> | undefined;
  let lastPhase: MarketPhase;
  let savedLine: MainStory["line"] = null;
  let yielding = false;
  const focus = new T.Vector3(), gesture = new T.Vector3();
  let ba: T.Group | undefined;
  let show: ReturnType<typeof reach> | undefined;
  let since = 0, previous: string | null = null;
  let indicate = 0, wave = 0;
  let lastFishLine: string | null = null;

  return {
    shift: seller.update,
    guide: () => guide.current(),
    // Restore only at scene construction, never feed rounded HUD/save samples
    // back into a live walk. A new session at home does not replay her return.
    sync(story?: MainStory) {
      const phase = story?.phase;
      savedLine = story?.line ?? null;
      if (phase === lastPhase) return;
      if (!phase || phase === "interview") {
        guide = createMarketGuide();
        work?.dispose();
        work = undefined;
        fish?.dispose();
        fish = undefined;
        yielding = false;
      }
      if (phase === "guide" && !lastPhase) guide = createMarketGuide(story?.metres);
      if (phase === "fish" && lastPhase !== "guide") guide = createMarketGuide(MARKET_GUIDE_LENGTH);
      if (phase !== "fish") lastFishLine = null;
      lastPhase = phase;
    },
    // Called before the mixer. All motion is the vendor's; Alex keeps full control.
    move(root: T.Group, dt: number, time: number, player: T.Vector3, line: string | null, onFoot: boolean, clock: MarketClip = null) {
      if (ba !== root) { ba = root; show = reach(root, "r"); }
      const phase = lastPhase;
      const dist = Math.hypot(root.position.x - player.x, root.position.z - player.z);
      if (atMarket(phase) && dist < 36 && phase !== "fish" && Math.hypot(player.x + 18.35, player.z + 130) < 41) work ??= createMarketWork(group, root, presence);
      if (phase === "guide" || phase === "fish") fish ??= createFishDelivery(group, presence);
      const returning = !atMarket(phase) && guide.current().metres > 0;
      const away = Math.hypot(player.x + 46, player.z + 144.42);
      if (fish && !atMarket(phase) && away > 23) {
        fish.dispose();
        fish = undefined;
      }
      if (work && (!phase || Math.hypot(player.x + 18.35, player.z + 130) > 43)) {
        work.dispose();
        work = undefined;
        yielding = false;
      }

      let speed = 0, call = false;
      let yaw: number | null = null;
      let look: T.Vector3 | null = null;
      if (phase === "guide" || returning) {
        const step = guide.step(dt, time, player, returning, p => {
          if (!returning && (!onFoot || yielding)) return true;
          const gap = Math.hypot(player.x - p.x, player.z - p.z);
          if (gap < .66 && gap < dist) return true;
          // Yield without being pushed sideways through a stall or across a corner.
          const free = presence?.separate("story_interviewee_q5", p.x, p.z, root.position.y, .36);
          return !!free && (free.x !== p.x || free.z !== p.z);
        });
        speed = step.speed;
        call = step.call && onFoot;
        const { x, z } = step.state;
        root.position.set(x, root.position.y, z);
        yaw = Math.atan2(step.look.x - x, step.look.z - z);
        look = focus.set(step.look.x, 1.62, step.look.z);
      } else if (phase === "fish") {
        const { x, z } = guide.current();
        root.position.set(x, root.position.y, z);
        if (line) lastFishLine = line;
        const beat = line ?? lastFishLine;
        if (beat) {
          const seconds = beat === previous ? since : 0;
          const introducing = beat === "m02.s02.coba.02" && seconds > .18 && seconds < 1.83;
          const watchingWork = (beat === "m02.s02.fish_vendor.05" && seconds < 2.2) ||
            (beat === "m02.s02.fish_vendor.06" && seconds > .55 && seconds < 2);
          const toAlex = beat.includes(".alex.") || beat === "m02.s02.coba.04" || beat === "m02.s02.coba.03";
          look = focus.set(-47.52,1.57,-146.03);
          if (introducing || toAlex) look.copy(player);
          else if (watchingWork) look.set(-47.5,1.06,-146.4);
          else if (beat.includes(".delivery.")) look.set(-47.5,1.69,-147);
          // Keep Ba's feet planted through short glances between speakers.
          // Share her stance between both partners until she says goodbye.
          const facing = Math.atan2(-47.52-x,-146.03-z);
          const towardAlex = Math.atan2(player.x-x,player.z-z);
          const delta = towardAlex-facing;
          yaw = facing + Math.atan2(Math.sin(delta),Math.cos(delta)) *
            (beat === "m02.s02.coba.03" || beat === "m02.s02.coba.04" || beat === "m02.s02.alex.04" ? 1 : .4);
        }
      }
      // On Continue, direct the listeners only after placing Ba at the restored stall.
      if (fish && away < 40) fish.update(dt, line, !atMarket(phase), savedLine, clock, player, root.position);
      return { speed, call, yaw, look };
    },
    // Reach targets and hand-offs override just the sampled arms for that frame.
    pose(dt: number, line: string | null, time: number, player: T.Vector3) {
      if (lastPhase === "fish" && ba) {
        // Her introduction, a brief palm toward Alex, and a separate farewell.
        // Keep these actions out of the S00 customer hand-off and guide walk.
        line ??= lastFishLine;
        since = line === previous ? since + dt : 0;
        previous = line;
        const { smoothstep, damp } = T.MathUtils;
        const envelope = smoothstep(since,.25,.61)-smoothstep(since,1.55,2.25);
        indicate = damp(indicate,line === "m02.s02.coba.02" ? envelope : 0,10,dt);
        wave = damp(wave,line === "m02.s02.coba.04" ? envelope : 0,10,dt);
        if (indicate + wave > .002) {
          const sweep = smoothstep(since,.72,1.04)-smoothstep(since,1.08,1.48);
          ba.localToWorld(gesture.set(-.31-.072*sweep*wave,1.13+.26*wave,.35-.16*wave));
          show?.(gesture,Math.min(1,indicate+wave));
        }
        return null;
      }
      if (!work) return null;
      if (lastPhase === "interview" || lastPhase === "invitation") return work.updateStall(dt, line, time);
      if (lastPhase === "guide") yielding = work.updateCrossing(dt, guide.current(), player);
      return null;
    },
    eye(line: string, out: T.Vector3) {
      return lastPhase === "fish" && fish?.getFocus(line, out);
    },
    dispose() {
      seller.dispose();
      work?.dispose();
      fish?.dispose();
    },
  };
}
