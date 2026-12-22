import type { BedController, RoomStoryBridge } from "../room/roomStoryBridge";
import type { AlexSleepGate } from "./createAlexSleepGate";

/** Only useBedRest commits the action. Keep the live bed shot until its terminal callback. */
export function alexBedController(bridge: RoomStoryBridge, gate: AlexSleepGate, atBed: () => boolean): BedController {
  return {
    holdsInspection: true,
    skip: gate.skip,
    cancel: gate.cancel,
    start(request) {
      const owner = bridge.commands;
      let settled = false;
      const finish = (outcome: "onComplete" | "onSkip" | "onCancel") => {
        if (settled) return;
        settled = true;
        if (!owner || owner !== bridge.commands || !atBed()) {
          request.onCancel();
          return;
        }
        try { request[outcome](); }
        finally { if (bridge.commands === owner && atBed()) owner.closeInspect(); }
      };
      if (!gate.begin({
        onDone: () => finish("onComplete"),
        onSkip: () => finish("onSkip"),
        onCancel: () => finish("onCancel"),
      })) finish("onCancel");
      return () => { if (!settled) gate.cancel(); };
    },
  };
}
