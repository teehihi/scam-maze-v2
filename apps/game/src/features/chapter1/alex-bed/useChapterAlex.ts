import { useLayoutEffect, useRef, useState } from "react";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import type { ChapterStore } from "../../../game/narrative/store";
import type { Engine } from "../../roomv2/game/engine";
import type { RoomStoryBridge } from "../room/roomStoryBridge";
import { alexBedController } from "./alexBedController";
import { createAlexSleepGate } from "./createAlexSleepGate";
import { mountAlex607 } from "./mountAlex607";

/** Attach to the actual New Game or Continue engine, including a preloaded room. */
export function useChapterAlex(engine: Engine | null, store: ChapterStore | undefined, bridge: RoomStoryBridge, paused: boolean) {
  const [loaded, setLoaded] = useState<{ engine: Engine; model: GLTF } | null>(null);
  const held = useRef(paused);
  held.current = paused;
  useLayoutEffect(() => {
    if (!engine?.composer || !store || bridge.bedController) return;
    const gate = createAlexSleepGate();
    const controller = alexBedController(bridge, gate, () =>
      !engine.disposed && engine.inspect?.id === "bed" && engine.inspect.dir === 1);
    bridge.bedController = controller;
    const release = () => {
      gate.cancel();
      if (bridge.bedController === controller) bridge.bedController = undefined;
      setLoaded(null);
    };
    const unmount = mountAlex607(engine, store, {
      gate,
      // While a take is active the room blocks the rest of the HUD on purpose.
      paused: () => held.current || (!gate.pending && bridge.overlayOpen()),
      onReady: model => setLoaded({ engine, model }),
      // A failed take cancels. A future deliberate R can still use the room's original REST path.
      onUnavailable: release,
    });
    return () => { release(); unmount(); };
  }, [bridge, engine, store]);
  return loaded?.engine === engine ? loaded.model : null;
}
