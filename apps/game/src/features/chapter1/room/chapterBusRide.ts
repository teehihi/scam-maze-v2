// Chapter 1 adapts the reference bus to its story clock. Keep the actual controller instance:
// the model, doors, traffic planner and passenger camera all share it.
import { ROUTE, formatClock, type BusRouteController } from "../../testbus/openworld/simulation/transit";
import { CHAPTER_START } from "../../../game/narrative/resources";
import type { BusStopArrival, ChapterBusArrivalSnapshot } from "./chapterBusStopDisplay";

export interface ChapterBusRideHost {
  chapterSeconds(): number | undefined;
  ridePlayable(): boolean;
  canStartRide(): boolean;
  isMissionTrip?(): boolean;
  gameSecondsPerRealSecond(): number;
  startRide(): void;
  cancelRide(): void;
  advanceRide(seconds: number): boolean;
}

export interface ChapterBusRoad {
  /** Recompute the planner cap from the latest native pose before an additional substep. */
  replan(): { speed: number; lat: number };
  passengerSeated(): boolean;
  collectFareOnboard?: boolean;
  passengerAboard?(): boolean;
  disembarkAtStop?(stop: "origin" | "destination"): void;
}

const JOURNEY_SECONDS = ROUTE.rideMinutes * 60;
const FORWARD_RATE = 3;
const MAX_SUBSTEP = 1 / 30;
const SERVICE_INTERVAL = ROUTE.headwayMinutes * 60;
export const CHAPTER_BUS_BOARDING_GAME_SECONDS = 60;
const SERVICE_CLOCK_ORIGIN = (CHAPTER_START.hour * 60 + CHAPTER_START.minute) * 60;

/** Every :00, :15, :30, :45 in the chapter's displayed clock, not relative to scene mount. */
export function chapterBusSlot(now: number, lastServed = -Infinity) {
  const wall = SERVICE_CLOCK_ORIGIN + now;
  const atOrBefore = Math.floor(wall / SERVICE_INTERVAL) * SERVICE_INTERVAL - SERVICE_CLOCK_ORIGIN;
  return Math.max(lastServed + SERVICE_INTERVAL,
    now < atOrBefore + CHAPTER_BUS_BOARDING_GAME_SECONDS ? atOrBefore : atOrBefore + SERVICE_INTERVAL);
}

export function installChapterBusRide(route: BusRouteController, host: ChapterBusRideHost, road: ChapterBusRoad) {
  const destination = route.circuit.stopD("LTT_M2_NB");
  if (destination === undefined) return null;

  const update = route.update.bind(route);
  const depart = route.depart.bind(route);
  const pay = route.pay.bind(route);
  let departure: number | undefined;
  let slot: number | undefined;
  let lastServed = -Infinity;
  let destinationCloses: number | undefined;
  let fastForwarding = false;
  route.chapterFixedService = true;
  route.stageAway(ROUTE.layoverZ);

  // Only the schedule runs these. An E/F press can sit/stand or request
  // fast-forward once underway, but cannot bring a bus in or release one early.
  const scheduledCall = route.callBus.bind(route);
  route.callBus = () => false;
  route.wait = () => false;
  route.pay = () => false;
  route.depart = () => false;

  const aboard = () => road.passengerAboard?.() ?? road.passengerSeated();
  route.scheduledBoardingOpen = () => {
    const now = host.chapterSeconds();
    return slot !== undefined && now !== undefined && now < slot + CHAPTER_BUS_BOARDING_GAME_SECONDS;
  };


  function closeOrigin(now: number) {
    const cutoff = slot === undefined ? Infinity : slot + CHAPTER_BUS_BOARDING_GAME_SECONDS;
    if (route.phase !== "boarding" || now < cutoff) return;
    if (aboard() && host.ridePlayable() && host.canStartRide() && (road.collectFareOnboard === true || pay(true)) &&
        depart(true, false, road.collectFareOnboard === true)) {
      departure = now;
      fastForwarding = false;
      host.startRide();
      return;
    }
    if (aboard()) road.disembarkAtStop?.("origin");
    route.departScheduledEmpty();
  }

  route.update = (dt, occupied, approachBlocked, safetySpeed, options) => {
    if (dt <= 0) return;
    const now = host.chapterSeconds();
    const gameRate = host.gameSecondsPerRealSecond();
    if (now !== undefined && gameRate > 0) {
      if (route.phase === "waiting") {
        const next = chapterBusSlot(now, lastServed);
        const until = next - now;
        if (until <= ROUTE.scheduledApproachSeconds * gameRate) {
          // A scene resumed during the open interval restores the trip at the stop.
          // A trip whose doors already closed is never summoned retroactively.
          const called = until <= 0 ? route.restoreScheduledStop() : scheduledCall(Math.max(1, until / gameRate));
          if (called) { slot = next; lastServed = next; destinationCloses = undefined; }
        }
      }
      closeOrigin(now);
      if (route.phase === "arrived") {
        destinationCloses ??= now + CHAPTER_BUS_BOARDING_GAME_SECONDS;
        if (now >= destinationCloses) {
          if (aboard()) road.disembarkAtStop?.("destination");
          route.reachSidewalk();
        }
      }
    }
    if (departure === undefined || !route.rideActive || (route.phase !== "departing" && route.phase !== "driving")) {
      update(dt, occupied, approachBlocked, safetySpeed, { ...options, hold: false });
      if (now !== undefined) closeOrigin(now);
      return;
    }
    if (dt <= 0 || !host.ridePlayable()) return;
    if (route.phase === "departing") {
      // Close the real doors at their normal cadence even when the player requested fast-forward.
      update(dt, occupied, approachBlocked, safetySpeed, options);
      if (occupied.front || occupied.rear) {
        departure = undefined;
        fastForwarding = false;
        host.cancelRide();
      }
      return;
    }

    if (!road.passengerSeated()) fastForwarding = false;
    const motionDt = fastForwarding ? Math.min(dt, .1) * FORWARD_RATE : dt;
    const steps = fastForwarding ? Math.ceil(motionDt / MAX_SUBSTEP) : 1;
    const substep = motionDt / steps;
    for (let i = 0; i < steps; ++i) {
      const plan = i > 0 ? road.replan() : null;
      update(substep, occupied, approachBlocked, plan?.speed ?? safetySpeed, plan ? { ...options, lat: plan.lat } : options);
      if (route.progress >= 1) {
        // Actual curb arrival, not F or getting off, settles only the unplayed portion. Active
        // time already consumed on the bus (including waiting at red) is never charged again.
        const played = (host.chapterSeconds() ?? departure) - departure;
        const remainder = Math.max(0, JOURNEY_SECONDS - Math.max(0, played));
        if (remainder > 0 && (host.isMissionTrip?.() ?? true)) host.advanceRide(remainder);
        destinationCloses = (host.chapterSeconds() ?? departure) + CHAPTER_BUS_BOARDING_GAME_SECONDS;
        departure = undefined;
        fastForwarding = false;
        break;
      }
    }
  };

  const canFastForward = () =>
    departure !== undefined && !fastForwarding && route.rideActive && route.paid && road.passengerSeated() &&
    (route.phase === "departing" || route.phase === "driving") && host.ridePlayable();

  return {
    canFastForward,
    payOnboard() {
      return road.collectFareOnboard === true && aboard() && host.ridePlayable() &&
        (route.phase === "driving" || route.phase === "arrived") && pay(true, true);
    },
    fastForward() {
      if (!canFastForward()) return false;
      fastForwarding = true;
      return true;
    },
    getStopArrivals(): ChapterBusArrivalSnapshot {
      const countdown = (seconds: number): BusStopArrival => seconds > 0 ? { kind: "countdown", seconds } : { kind: "due" };
      const now = host.chapterSeconds();
      const gameRate = host.gameSecondsPerRealSecond();
      const next = now === undefined ? undefined : chapterBusSlot(now,
        Math.max(lastServed, route.phase === "driving" && !route.rideActive
          ? Math.floor((SERVICE_CLOCK_ORIGIN + now + ROUTE.scheduledApproachSeconds * gameRate) / SERVICE_INTERVAL) *
            SERVICE_INTERVAL - SERVICE_CLOCK_ORIGIN
          : -Infinity));
      const boarding = route.phase === "boarding" && now !== undefined && slot !== undefined &&
        now < slot + CHAPTER_BUS_BOARDING_GAME_SECONDS;
      const lyThaiTo: BusStopArrival = boarding ? { kind: "arrived" }
        : route.phase === "approaching" && now !== undefined && slot !== undefined &&
          now < slot + CHAPTER_BUS_BOARDING_GAME_SECONDS ? { kind: "due" }
        : now !== undefined && next !== undefined && gameRate > 0 ? countdown((next - now) / gameRate)
        : { kind: "unavailable" };
      const remaining = Math.max(0, destination - route.d);
      const choLon: BusStopArrival = route.phase === "arrived" || route.phase === "complete" ? { kind: "arrived" }
        : route.rideActive && remaining < 4 ? { kind: "due" }
        : route.rideActive && route.phase === "driving" && route.speed > .45
          ? countdown(remaining / route.speed / (fastForwarding ? FORWARD_RATE : 1))
          : { kind: "unavailable" };
      const displaySlot = lyThaiTo.kind === "arrived" || lyThaiTo.kind === "due" ? slot : next;
      const lyThaiToClock = displaySlot === undefined || lyThaiTo.kind === "unavailable" ? undefined : {
        event: boarding ? "departure" as const : "arrival" as const,
        time: formatClock(SERVICE_CLOCK_ORIGIN + displaySlot + (boarding ? CHAPTER_BUS_BOARDING_GAME_SECONDS : 0)),
      };
      return { lyThaiTo, choLon, lyThaiToClock };
    },
  };
}
