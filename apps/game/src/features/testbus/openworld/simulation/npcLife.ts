import { createSmartObjects, type SmartClaim, type SmartObjects } from "./smartObjects";

export interface LifeInput<Place extends string> {
  /** Simulator seconds and local decimal wall-clock hour are deliberately separate. */
  dt: number;
  hour: number;
  narrative?: boolean;
  dialogue?: boolean;
  playerNearby?: boolean;
  rain?: number;
  /** Set false in transit, including stand/sit/turn transitions. */
  atTarget?: boolean;
  at?: Place;
  gateOpen?: boolean;
  gateBlocked?: boolean;
}

type GateCommand = "open" | "close";
interface Job<Place extends string> {
  target: Place;
  seconds: readonly [number, number];
  cooldown: number;
  needs?: readonly string[];
  exposed?: boolean;
  endOnConversation?: boolean;
  gate?: GateCommand;
}

interface Period<Action extends string> {
  hour: number;
  /** One high-priority job on entering the period, then normal weighted selection. */
  first?: Action;
  weights: Partial<Record<Action, number>>;
}

interface LifeProfile<Action extends string, Place extends string> {
  owner: string;
  jobs: Record<Action, Job<Place>>;
  schedule: readonly Period<Action>[];
  narrative: Action;
  idle: Action;
  initial?: Action;
}

interface LifeFrame<Action extends string, Place extends string> {
  priority: "narrative" | "dialogue" | "player" | "routine" | "idle";
  action: Action;
  target: Place | null;
  elapsed: number;
  remaining: number;
  /** Held during the reachable part of a gate operation. Physics must recheck clearance. */
  gateCommand: GateCommand | null;
}

export interface LifeSnapshot<Action extends string> {
  version: 1;
  owner: string;
  seed: number;
  period: number;
  firstDone: boolean;
  active: Action | null;
  elapsed: number;
  duration: number;
  commandSent: boolean;
  recent: Action[];
  cooldowns: Partial<Record<Action, number>>;
  claims: SmartClaim[];
  claimedFor: Action | null;
}

/** One controller per actor. No render objects, timers, random world placement or
 * pathfinding. Continue restores the decision stream, including pending jobs. */
export function createNpcLife<Action extends string, Place extends string>(
  profile: LifeProfile<Action, Place>, registry: SmartObjects<Place>, seed: number,
) {
  const { owner, jobs, schedule } = profile;
  if (schedule[0]?.hour !== 0 || schedule.some((slot, i) => slot.hour >= 24 || (i > 0 && slot.hour <= schedule[i-1].hour))) {
    throw new Error("Schedule must start at midnight and run chronologically");
  }
  const actions = Object.keys(jobs) as Action[];
  const s: LifeSnapshot<Action> = {
    version: 1, owner, seed: seed >>> 0, period: -1, firstDone: false, active: null,
    elapsed: 0, duration: 0, commandSent: false, recent: [], cooldowns: {}, claims: [], claimedFor: null,
  };

  function random() {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }

  function claim(action: Action | null) {
    if (action === s.claimedFor) return true;
    if (!registry.reserve(owner, action ? jobs[action].needs ?? [] : [])) return false;
    s.claimedFor = action;
    return true;
  }

  function pick(input: LifeInput<Place>, initial: boolean) {
    const period = schedule[s.period];
    const first = !s.firstDone && period.first;
    if (first && registry.available(owner, jobs[first].needs ?? [])) return first;
    const scores: [Action, number][] = [];
    let total = 0;
    for (const action of actions) {
      const weight = period.weights[action];
      const job = jobs[action];
      if (!weight || (s.cooldowns[action] ?? 0) > 0 || !registry.available(owner, job.needs ?? [])) continue;
      if (initial && profile.initial === action) return action;
      const recent = s.recent.indexOf(action);
      const weather = job.exposed ? 1 - Math.max(0, Math.min(1, input.rain ?? 0)) * .94 : 1;
      const score = weight * weather * (input.at === job.target ? 1.3 : 1) * (recent === 0 ? .08 : recent === 1 ? .5 : 1);
      total += score;
      scores.push([action, total]);
    }
    const threshold = total * random();
    return scores.find(([, cumulative]) => cumulative > threshold)?.[0] ?? null;
  }

  function periodAt(time: number) {
    const hour = Number.isFinite(time) ? ((time % 24) + 24) % 24 : schedule[Math.max(0, s.period)].hour;
    let index = schedule.length - 1;
    while (index > 0 && hour < schedule[index].hour) index--;
    return index;
  }

  // If the story itself just fulfilled the opening task, do not immediately
  // replay it (e.g. unlock a storeroom that the player just saw being locked).
  function completeScheduledFirst(action: Action, hour: number) {
    const index = periodAt(hour);
    if (s.claimedFor !== action || schedule[index].first !== action) return;
    if (index !== s.period || s.active === action) s.active = null;
    s.period = index;
    s.firstDone = true;
  }

  function update(input: LifeInput<Place>, storyJob = profile.narrative): LifeFrame<Action, Place> {
    const dt = Number.isFinite(input.dt) ? Math.max(0, input.dt) : 0;
    const arrived = (target: Place) => input.atTarget !== false && (!input.at || target === input.at);
    const pause = (priority: LifeFrame<Action, Place>["priority"]): LifeFrame<Action, Place> => ({
      priority, action: profile.idle, target: null, elapsed: 0, remaining: 0, gateCommand: null,
    });
    // Calls are time-sensitive. An actual conversation ends them; merely
    // passing by pauses a job and never replays an already answered call.
    if ((input.dialogue || input.narrative) && s.active && jobs[s.active].endOnConversation) {
      s.cooldowns[s.active] = jobs[s.active].cooldown;
      s.recent = [s.active, ...s.recent.slice(0, 2)];
      s.active = null;
      claim(null);
    }
    // Interruptions otherwise never consume a job or an active gate operation.
    // Conversation pauses right where the character is, even half-way up a route.
    if (input.narrative) {
      const target = jobs[storyJob].target;
      if (!claim(storyJob)) return pause("narrative");
      registry.setUsing(owner, arrived(target));
      return { ...pause("narrative"), action: storyJob, target };
    }
    if (input.dialogue || input.playerNearby) return pause(input.dialogue ? "dialogue" : "player");

    const index = periodAt(input.hour);
    const initial = s.period === -1;
    if (index !== s.period) {
      s.period = index;
      s.firstDone = false;
      s.active = null;
    }
    for (const action of actions) {
      const left = s.cooldowns[action];
      if (left !== undefined) {
        if (left <= dt) delete s.cooldowns[action];
        else s.cooldowns[action] = left - dt;
      }
    }

    if (s.active && !claim(s.active)) s.active = null;
    if (!s.active) {
      const next = pick(input, initial);
      if (!claim(next) || !next) return pause("idle");
      const [min, max] = jobs[next].seconds;
      s.active = next;
      s.duration = min + (max - min) * random();
      s.elapsed = 0;
      s.commandSent = false;
    }
    const action = s.active;
    const job = jobs[action];
    const here = arrived(job.target);
    registry.setUsing(owner, here);
    // Keep the reservation but wait outside an occupied gate sweep. The actuator
    // remains subject to its own player-proximity and collision rules.
    const blocked = !!job.gate && !!input.gateBlocked;
    if (here && !blocked) s.elapsed = Math.min(s.elapsed + dt, s.duration);
    const gateCommand = here && !blocked && s.elapsed >= 1 && job.gate
      && (job.gate === "open" || input.gateOpen !== false) ? job.gate : null;
    if (gateCommand) s.commandSent = true;
    if (s.elapsed >= s.duration) {
      if (action === schedule[index].first) s.firstDone = true;
      s.recent = [action, ...s.recent.slice(0, 2)];
      if (job.cooldown > 0) s.cooldowns[action] = job.cooldown;
      s.active = null;
    }
    return { priority: "routine", action, target: job.target,
      elapsed: s.elapsed, remaining: s.duration - s.elapsed, gateCommand };
  }

  function snapshot(): LifeSnapshot<Action> {
    return { ...s, claims: registry.snapshot(owner), recent: [...s.recent], cooldowns: { ...s.cooldowns } };
  }

  function restore(saved: LifeSnapshot<Action>): boolean {
    const valid = (value: Action) => Object.hasOwn(jobs, value);
    const positive = (value: number) => Number.isFinite(value) && value >= 0;
    if (!saved || saved.version !== 1 || saved.owner !== owner ||
      !Number.isInteger(saved.period) || saved.period < -1 || saved.period >= schedule.length ||
      saved.seed !== (saved.seed >>> 0) || typeof saved.commandSent !== "boolean" || typeof saved.firstDone !== "boolean" ||
      !positive(saved.elapsed) || !positive(saved.duration) || saved.elapsed > saved.duration ||
      (saved.active !== null && !valid(saved.active)) || (saved.claimedFor !== null && !valid(saved.claimedFor)) ||
      !Array.isArray(saved.recent) || saved.recent.length > 3 || !saved.recent.every(valid) ||
      !saved.cooldowns || !Object.entries<number>(saved.cooldowns as Record<string, number>).every(([k, v]) => valid(k as Action) && positive(v))) {
      return false;
    }
    if (saved.active) {
      if (saved.period < 0 || (saved.active !== schedule[saved.period].first && !schedule[saved.period].weights[saved.active])) return false;
      const [min, max] = jobs[saved.active].seconds;
      if (saved.duration < min || saved.duration > max || saved.elapsed >= saved.duration) return false;
    }
    const required = saved.claimedFor ? jobs[saved.claimedFor].needs ?? [] : [];
    if (!Array.isArray(saved.claims) || required.length !== saved.claims.length ||
      !required.every((id, i) => saved.claims[i]?.id === id) || !registry.restore(owner, saved.claims)) return false;
    Object.assign(s, saved, { recent: [...saved.recent], cooldowns: { ...saved.cooldowns }, claims: [] });
    return true;
  }
  return { update, completeScheduledFirst, snapshot, restore, dispose: () => { registry.release(owner); s.claimedFor = null; } };
}

export type TuanTarget = "desk" | "yard" | "parking" | "gate" | "hall" | "room" | "storage";
export type TuanAction = "browse" | "ledger" | "call" | "coffee" | "inspectYard" | "inspectParking" | "inspectGate"
  | "checkHall" | "checkStorage" | "closeGate" | "openGate" | "rest" | "idle";
export type TuanLifeFrame = LifeFrame<TuanAction, TuanTarget>;
export type TuanLifeSnapshot = LifeSnapshot<TuanAction>;

export function createBoardingObjects() {
  return createSmartObjects<TuanTarget>([
    { id: "chair", anchor: "desk", approach: "side", posture: "sitting", animation: "sit" },
    { id: "desk", anchor: "desk", approach: "front", posture: "sitting", animation: "work" },
    { id: "gate", anchor: "gate", approach: "front", posture: "standing", animation: "gate" },
    { id: "storage", anchor: "storage", approach: "front", posture: "standing", animation: "unlock" },
    { id: "roomDoor", anchor: "room", approach: "front", posture: "standing", animation: "inspect" },
    { id: "stairs", anchor: "hall", approach: "path", posture: "walking", animation: "stairs" },
    { id: "phone", anchor: "desk", approach: "carried", posture: "attached", animation: "browse", socket: "hand_l" },
    { id: "airpods", anchor: "desk", approach: "carried", posture: "attached", animation: "wear", socket: "head" },
    { id: "ledger", anchor: "desk", approach: "front", posture: "sitting", animation: "ledger" },
    { id: "pen", anchor: "desk", approach: "carried", posture: "attached", animation: "write", socket: "hand_r" },
    { id: "keys", anchor: "desk", approach: "carried", posture: "attached", animation: "unlock", socket: "hand_r" },
    { id: "coffee", anchor: "desk", approach: "carried", posture: "attached", animation: "drink", socket: "hand_r" },
  ]);
}

const jobs: Record<TuanAction, Job<TuanTarget>> = {
  browse: { target: "desk", seconds: [12, 23], cooldown: 4, needs: ["desk", "chair", "phone"] },
  call: { target: "desk", seconds: [9.95, 10.35], cooldown: 135, needs: ["desk", "chair", "phone", "airpods"], endOnConversation: true },
  coffee: { target: "desk", seconds: [6.2, 7], cooldown: 160, needs: ["coffee","chair","desk"], endOnConversation: true },
  ledger: { target: "desk", seconds: [7, 14], cooldown: 32, needs: ["desk", "chair", "ledger"] },
  inspectYard: { target: "yard", seconds: [3, 6], cooldown: 23, exposed: true },
  inspectParking: { target: "parking", seconds: [4, 7], cooldown: 36, exposed: true },
  inspectGate: { target: "gate", seconds: [3, 6], cooldown: 27, needs: ["gate"], exposed: true },
  checkStorage: { target: "storage", seconds: [6.4, 6.9], cooldown: 145, needs: ["storage","keys"] },
  checkHall: { target: "hall", seconds: [4, 7], cooldown: 70, needs: ["stairs"] },
  closeGate: { gate: "close", target: "gate", seconds: [3, 4], cooldown: 0, needs: ["gate", "keys"] },
  openGate: { gate: "open", target: "gate", seconds: [3, 4], cooldown: 0, needs: ["gate", "keys"] },
  rest: { target: "desk", seconds: [16, 33], cooldown: 0, needs: ["desk", "chair"] },
  idle: { target: "desk", seconds: [2, 4], cooldown: 0 },
};

export function createTuanLife(seed = 46214, options: { ledger?: boolean; calls?: boolean; coffee?: boolean; storage?: boolean; registry?: SmartObjects<TuanTarget> } = {}) {
  const ledger = options.ledger ? 3 : 0;
  const day = { browse: 6, ledger, inspectParking: 4, inspectYard: 3, inspectGate: 2, rest: 1 };
  // The notice board specifies quiet hours after 22:00 and closing after 23:30.
  // 05:30 is an authored opening choice, not a rule. There is no authored private
  // room; rest at the desk rather than entering a tenant's room.
  return createNpcLife<TuanAction, TuanTarget>({
    owner: "landlord_q10", jobs, initial: "browse", narrative: "browse", idle: "idle",
    schedule: [
      { hour: 0, weights: { rest: 1 } },
      { hour: 5.5, first: "openGate", weights: day },
      { hour: 7, weights: { ...day, call: options.calls ? 2 : 0 } },
      { hour: 11.5, first: options.coffee ? "coffee" : undefined, weights: { rest: 6, browse: 3, ledger } },
      { hour: 13.5, weights: { ...day, checkHall: 5, call: options.calls ? 4 : 0 } },
      { hour: 18, first: options.storage ? "checkStorage" : undefined, weights: { browse: 6, inspectGate: 3, checkHall: 2, inspectYard: 2, rest: 1 } },
      { hour: 22, weights: { browse: 6, inspectGate: 3, checkHall: 2, rest: 1 } },
      { hour: 22.75, first: "checkHall", weights: { browse: 5, rest: 1 } },
      { hour: 23 + 10/60, first: "inspectYard", weights: { browse: 3, inspectGate: 3, rest: 1 } },
      { hour: 23.5, first: "closeGate", weights: { rest: 1 } },
    ],
  }, options.registry ?? createBoardingObjects(), seed);
}
