import * as T from "three";
import {
  ALLEY_SHOULDER, MARKET_SHOULDER, QUOTED_FARE, replyLabels, returnChoices, returnLine, returnSpeech,
  type ReturnAction, type ReturnRide,
} from "../../../game/narrative/chapter1/returnRide";
import type { RoomStreetSnapshot } from "../../roomv2/game/outside";
import type { ActiveStoryNpcDialogue } from "../../testbus/openworld/simulation/storyNpcs";
import type { OpenWorldEngine } from "../../testbus/openworld/world/OpenWorldEngine";

export interface ReturnHost {
  returnState?(): RoomStreetSnapshot | undefined;
  sendReturn?(action: ReturnAction): boolean;
  returnBlocked?(): boolean;
}
export interface ReturnMotion {
  travel: number;
  speed: number;
  steering: number;
  grounded: boolean;
}
const PICKUP = new T.Vector3(-12.08, 0, MARKET_SHOULDER.z);
const DROP = new T.Vector3(-.72, 0, ALLEY_SHOULDER.z);
const DISEMBARK = new T.Vector3(ALLEY_SHOULDER.x, .16, ALLEY_SHOULDER.z);
// Follow the southbound carriageway to the end of the divider, turn on the
// traffic U-turn and approach the east curb heading north. Never cut across the median.
const PATH = new T.CatmullRomCurve3([
  PICKUP, new T.Vector3(-11.8, 0, -127), new T.Vector3(-9.6, 0, -119),
  ...[-105, -85, -70, -40, -15, 10, 35, 42, 46].map(z => new T.Vector3(-9.6, 0, z)),
  new T.Vector3(-8.66, 0, 48.26), new T.Vector3(-6.4, 0, 49.2), new T.Vector3(-4.14, 0, 48.26),
  ...[46, 42, 30, 12, 2].map(z => new T.Vector3(-3.2, 0, z)),
  new T.Vector3(-1.4, 0, -6), new T.Vector3(-.72, 0, -9), DROP,
], false, "centripetal");
PATH.arcLengthDivisions = 1024;
const LENGTH = PATH.getLength();
// Chrome and Node can accumulate slightly different spline lengths. Computing
// length * 5 / 5 can round above the endpoint, trapping the rider on leg four.
// Normalize the fraction first: the final checkpoint must be exactly length.
export const returnCheckpoint = (length: number, leg: number) => length * (leg / 5);
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const ID = "unverified_driver";

function turn(r: ReturnRide, cash: number, lineKey: number, missing: boolean): ActiveStoryNpcDialogue | null {
  const speech = returnSpeech(r);
  if (!speech) return null;
  const speaker = speech.line.includes(".alex.") ? { vi: "Alex", en: "Alex" }
    : speech.line.includes(".neighbor.") ? { vi: "Chú hàng xóm", en: "Neighbor" }
    : { vi: "Ông xe ôm", en: "Motorbike driver" };
  const mood = r.scene === "dispute" ? "defensive" : "calm";
  const replies = returnChoices(r, cash).filter(id => !(missing && id === "board"));
  const unavailable = r.scene === "offer" && replies.length && (cash < QUOTED_FARE || missing);
  const dialogue = {
    presentation: "super-cub-direct", scripted: true, npcId: ID, lineKey,
    activeInsight: unavailable ? missing ? { vi: "Không tải được xe.", en: "Could not load the bike." }
      : { vi: "Không đủ 40.000đ tiền mặt.", en: "Not enough cash for the 40,000₫ fare." } : null,
    currentText: speech.text, currentVoiceId: speech.voice, currentMood: mood,
    askedReplyIds: [], closing: false,
    turn: {
      npcId: ID, speaker, mood, missionBadge: "M03", role: { vi: "Đường về", en: "Heading home" },
      ambientBark: speech.text, lines: [speech.text],
      replies: replies.map(id => ({
        id, label: replyLabels[id], tone: "inquire" as const, response: speech.text, nextMood: "calm" as const,
      })),
    },
  } as const;
  return dialogue;
}

/** The return trip borrows the original driver and rig. It never starts the M02 ride or charges its fare. */
export function createChapterReturnRide(
  world: OpenWorldEngine, root: T.Group, host: ReturnHost, move: (motion: ReturnMotion) => void,
  neighbor?: (ride: ReturnRide, dt: number) => T.Vector3 | undefined,
  preserveRestoredFeet = false,
) {
  let dialogue: ActiveStoryNpcDialogue | null = null;
  let lineKey = 3_000_000, shown = "";
  let active = false, mounted = false, settled = false, fast = false, leaving = false, initialized = false;
  let boardTime = 0, approach = 0, exitTime = 0, gap = 0, gone = 0;
  let distance = 0, speed = 0, yaw = 0, rideLoaded = false, pendingKey: number | undefined;
  const player = new T.Vector3(), start = new T.Vector3(), tangent = new T.Vector3();
  const send = (a: ReturnAction) => host.sendReturn?.(a) === true;

  // Use the ID from the *presented* line. Neither a key repeat nor a late
  // onended from a discarded recording can advance a later prompt.
  function finish(key: number, choice?: number) {
    const r = host.returnState?.()?.story?.returnRide;
    if (!r || !dialogue || dialogue.lineKey !== key) return false;
    if (host.returnBlocked?.()) {
      if (choice === undefined) pendingKey = key;
      return false;
    }
    const line = returnLine(r);
    const reply = choice === undefined ? undefined : dialogue.turn.replies[choice]?.id;
    if (!line || (choice !== undefined && !reply)) return false;
    if (!send({ type: "STORY_RETURN", step: "heard", line, ...(reply ? { reply } : {}) })) return false;
    dialogue = null;
    // The driver hesitates after the neighbor's objection. Silence isn't a repeated utterance.
    if (line === "m03.s09.neighbor.03") gap = 1.4;
    world.requestHudSnapshotOnNextFrame();
    return true;
  }

  function ride(r: ReturnRide, dt: number, userYaw: number, pitch: number) {
    if (!rideLoaded) {
      start.copy(world.feet);
      distance = returnCheckpoint(LENGTH, r.leg);
      boardTime = r.leg || r.index ? 1 : 0;
      PATH.getTangentAt(distance / LENGTH, tangent);
      yaw = Math.atan2(tangent.x, tangent.z);
      // Checkpoints intentionally omit the mounted camera. Start Continue
      // facing the actual direction of travel, then preserve normal free look.
      if (boardTime === 1) {
        userYaw = yaw + Math.PI;
        pitch = -.075;
      }
      rideLoaded = true;
    }
    const prev = speed;
    boardTime = Math.min(1, boardTime + dt);
    const mounting = boardTime < 1;
    const travelStart = distance;
    // Simulate shorter steps when fast-forwarding. Red lights and moving traffic
    // still constrain the ride; no time/ledger events are fabricated.
    for (let n = 0; !mounting && distance < LENGTH && n < (fast ? 3 : 1); n++) {
      PATH.getPointAt(distance / LENGTH, root.position);
      PATH.getTangentAt(distance / LENGTH, tangent);
      const p = root.position;
      let cap = Math.min(7, Math.sqrt((LENGTH - distance) * 4.2) + .1);
      if (p.z > 33) cap = Math.min(cap, 3.1 + Math.max(0, 44 - p.z) * .35);
      if (tangent.z > .85 && p.z < -80) {
        for (const id of ["LTT_M2_SB", "LTT_M1_SB"]) {
          const edge = world.traffic.graph.edges.get(id);
          if (!edge) continue;
          const ahead = edge.end.z - p.z;
          if (ahead < 0 || ahead > 16) continue;
          const lamp = world.traffic.signals.getAxisState(edge.toNode, "ns").lamp;
          if (lamp === "red" || (lamp === "amber" && ahead > 4)) cap = Math.min(cap, Math.sqrt(4 * Math.max(0, ahead - 1.3)));
        }
      }
      for (const v of world.traffic.vehicles) {
        const x = v.x - p.x, z = v.z - p.z;
        const ahead = tangent.x * x + tangent.z * z - v.halfLength;
        if (Math.abs(tangent.x * z - tangent.z * x) > 1.13 || ahead < -.45 || ahead > 14) continue;
        cap = Math.min(cap, Math.max(0, v.speed + (ahead - 1.8) * .78));
      }
      speed = Math.max(0, speed + T.MathUtils.clamp(cap - speed, -6 * dt, 2.8 * dt));
      distance = Math.min(LENGTH, distance + speed * dt);
      if (LENGTH - distance < .001) distance = LENGTH;
    }
    if (r.leg < 5 && distance >= returnCheckpoint(LENGTH, r.leg + 1)) send({ type: "STORY_RETURN", step: "pass", leg: r.leg + 1 });
    PATH.getPointAt(distance / LENGTH, root.position);
    PATH.getTangentAt(distance / LENGTH, tangent);
    const prevYaw = yaw;
    yaw = Math.atan2(tangent.x, tangent.z);
    const turnYaw = angleDiff(yaw, prevYaw);
    root.rotation.y = yaw;
    const stopped = distance >= LENGTH;
    if (stopped) speed = 0;
    const dismount = stopped && !returnLine(r);
    if (dismount) exitTime = Math.min(1, exitTime + dt);
    // Offset the passenger's eye just over the driver's right shoulder.
    player.copy(root.position).addScaledVector(tangent, -.48);
    player.x -= tangent.z * .21;
    player.z += tangent.x * .21;
    if (mounting) player.lerpVectors(start, player, T.MathUtils.smoothstep(boardTime, 0, 1));
    if (dismount) player.lerp(DISEMBARK, T.MathUtils.smoothstep(exitTime, 0, 1));
    world.feet.copy(player);
    move({ travel: distance - travelStart, speed, steering: turnYaw * 8, grounded: stopped || mounting || (prev > 0 && speed === 0) });
    if (exitTime >= 1 && r.leg === 5) send({ type: "STORY_RETURN", step: "arrive" });
    const aim = dismount ? Math.atan2(player.x - DROP.x, player.z - DROP.z) : yaw + Math.PI;
    const camera = mounting || dismount ? userYaw + angleDiff(aim, userYaw) * (1 - Math.exp(-dt * 6)) : userYaw + turnYaw;
    return { yaw: camera, pitch: mounting || dismount ? T.MathUtils.damp(pitch, -.075, 5, dt) : pitch, ending: dismount, riding: true };
  }

  function step(rawDt: number, userYaw: number, pitch: number, ready: boolean, failed: boolean) {
    const state = host.returnState?.();
    const story = state?.story;
    if (!state || !story || (!story.returnRide && story.phase !== "leavingMarket")) return null;
    const dt = Math.max(0, Math.min(.08, rawDt));
    const blocked = !world.playing || world.onBus || host.returnBlocked?.() || state.call.current || state.conversation;
    if (blocked || dt === 0 || (!ready && !failed)) return null;
    if (pendingKey !== undefined) {
      const key = pendingKey;
      pendingKey = undefined;
      if (finish(key)) return null;
    }
    if (story.phase === "leavingMarket") {
      // An M02 paid detour can leave the original rig parked across the street.
      root.visible = false;
      if (world.storyNpcs.getActiveDialogue() || Math.abs(world.feet.y - .16) > .55 || world.feet.x > -12.8 ||
          Math.hypot(world.feet.x - MARKET_SHOULDER.x, world.feet.z - MARKET_SHOULDER.z) > 2.25) return null;
      if (!send({ type: "STORY_RETURN", step: "meet" })) return null;
      initialized = true;
      active = true;
      return null;
    }
    const r = story.returnRide;
    if (!r) return null;
    const inAlley = r.route === "cub" && r.scene !== "riding";
    if (!initialized) {
      if (story.phase !== "returning") return null;
      initialized = true;
      // A moving ride restarts at its last road milestone. At a standing
      // checkpoint the world has already validated and restored Alex's pose;
      // only put the driver at the scripted curb, not the player.
      root.position.copy(inAlley ? DROP : PICKUP);
      if (!preserveRestoredFeet && r.scene !== "riding") {
        if (inAlley) world.feet.copy(DISEMBARK);
        else world.feet.set(MARKET_SHOULDER.x, .16, MARKET_SHOULDER.z);
      }
      approach = 1;
    }
    active = story.phase === "returning";
    mounted = active && r.scene === "riding";
    settled = mounted && !returnLine(r) && distance < LENGTH;
    const visitor = neighbor?.(r, dt);
    if (!active && gone >= 7) return null;
    const departing = !active || r.scene === "ending" || (r.scene === "neighbor" && !!r.farePaid);
    if (departing) {
      if (!leaving) { leaving = true; speed = 0; }
      gone = Math.min(7, gone + dt);
      speed = Math.min(6.5, speed + 2.6 * dt);
      root.visible = ready && gone < 7;
      const sign = inAlley ? -1 : 1;
      const curb = inAlley ? DROP : PICKUP;
      root.position.x = T.MathUtils.lerp(curb.x, inAlley ? -2.1 : -10.35, T.MathUtils.smoothstep(gone, 0, 3.4));
      root.position.z += speed * dt * sign;
      root.rotation.y = (inAlley ? Math.PI : 0) + .22 * (1 - T.MathUtils.smoothstep(gone, .25, 3));
      move({ travel: speed * dt, speed, grounded: false, steering: 0 });
      if (!active) { dialogue = null; return null; }
    } else {
      root.visible = ready;
      if (!mounted) {
        if (inAlley) { root.position.copy(DROP); root.rotation.y = Math.PI; }
        else {
          const previous = approach;
          approach = Math.min(1, approach + dt * .58);
          root.position.copy(PICKUP);
          root.position.z -= 5 * (1 - approach) ** 2;
          root.rotation.y = 0;
          move({ travel: 5 * ((1 - previous) ** 2 - (1 - approach) ** 2), speed: 5.8 * (1 - approach), steering: 0, grounded: approach === 1 });
        }
        if (inAlley) move({ travel: 0, speed: 0, steering: 0, grounded: true });
      }
    }
    gap = Math.max(0, gap - dt);
    const token = r.scene + "/" + r.index;
    if (gap === 0 && token !== shown && (!mounted || boardTime >= 1)) {
      shown = token;
      dialogue = turn(r, state.resources.cash, ++lineKey, failed);
      world.requestHudSnapshotOnNextFrame();
    }
    if (mounted) return ride(r, dt, userYaw, pitch);
    const neighborSpeaking = r.scene === "neighbor" && (r.index < 5 || r.index === 6 || r.index >= 8);
    // The neighbor can still be talking after the bike has left. Give Alex
    // free look for his closing thought; do not track an invisible driver.
    if (departing && !root.visible && !(visitor && neighborSpeaking)) {
      return { yaw: userYaw, pitch, ending: false, riding: false };
    }
    const look = visitor && neighborSpeaking ? visitor : root.position;
    const aim = Math.atan2(world.feet.x - look.x, world.feet.z - look.z);
    return {
      yaw: userYaw + angleDiff(aim, userYaw) * (1 - Math.exp(-dt * 5)),
      pitch: T.MathUtils.damp(pitch, neighborSpeaking ? -.14 : -.225, 5, dt), ending: false, riding: false,
    };
  }

  return {
    step,
    get active() { return active; },
    get mounted() { return mounted; },
    get dialogue() { return dialogue; },
    get canFastForward() { return settled && !fast; },
    fastForward() { if (settled) fast = true; },
    advance(key: number) { return finish(key); },
    choose(index: number, key: number) { return finish(key, index); },
  };
}
