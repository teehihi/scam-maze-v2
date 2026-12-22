import { clearFraction, passingVelocity, PLAYER_RADIUS, WALKER_RADIUS, type WalkingBody } from "../simulation/walkingSpace";
import type { SaigonRoadGraph } from "./roadGraph";
import type { TrafficSignalController } from "./signalController";
import type { CrosswalkSpec, PedestrianObstacle, VehicleAgent } from "./types";

export type PedPhase = "sidewalk" | "wait_curb" | "crossing";
export type PedestrianActivity = "walking" | "waiting" | "queue" | "talking" | "phone" | "vendor";
export type PedestrianAxis = "ns" | "ew";

const ROUTE_STALL_SECONDS = 1.75;
const ROUTE_PROGRESS_MPS = 0.22;
const ROUTE_AIM_METRES = 1.15;

export interface PedestrianWaypoint {
  x: number;
  z: number;
}

export interface PedestrianStaticObstacle {
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Optional ambient override; only used by managed background residents on a sidewalk. */
export interface PedestrianSidewalkIntent {
  target: PedestrianWaypoint;
  speed: number;
  face?: PedestrianWaypoint;
  canStep?: (x: number, z: number) => boolean;
}

export interface SmartPedestrianAgent {
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  radius: number;
  phase: PedPhase;
  /** Patrol waypoints on sidewalk when not crossing */
  homeX: number;
  patrolZMin: number;
  patrolZMax: number;
  patrolDir: 1 | -1;
  /** Optional city sidewalk route; walkers reverse at its ends and only use matching zebra axes. */
  route: readonly PedestrianWaypoint[] | null;
  routeWaypoint: number;
  routeDirection: 1 | -1;
  /** Accumulated lack of forward progress on a generated walking route. */
  routeStallSeconds: number;
  crossingAxis: PedestrianAxis | null;
  activity: PedestrianActivity;
  sidewalkIntent?: PedestrianSidewalkIntent;
  /** Optional footprint check for an authored sidewalk or district. */
  canStep?: (x: number, z: number) => boolean;
  /** Crosswalk assignment when crossing a Saigon zebra strip */
  crosswalkId: string | null;
  crossFromA: boolean;
  crossProgress: number; // 0..1
  nextCrossCooldown: number;
  waitTimer: number;
}

/**
 * Saigon Pedestrian Social Force + Crosswalk State Machine.
 *
 * Implements:
 *  - Right-hand passing and swept body clearance, plus social forces for vehicles and fixtures
 *  - Signalized zebra crosswalk waiting (`dont_walk`) & brisk hurry-up during flashing countdown (`flash`)
 *  - Automatic crosswalk obstacle reporting back to `TrafficManager` so vehicles yield cleanly!
 */
export class PedestrianBrain {
  private readonly graph: SaigonRoadGraph;
  private readonly signals: TrafficSignalController;
  readonly agents: SmartPedestrianAgent[] = [];
  /** People outside this simulation, including seated residents and scripted actors. */
  walkingObstacles?: () => readonly WalkingBody[];
  private readonly crosswalkList: CrosswalkSpec[] = [];

  private readonly staticObstacleCells = new Map<string, PedestrianStaticObstacle[]>();
  private readonly staticObstacleCellSize = 16;

  constructor(graph: SaigonRoadGraph, signals: TrafficSignalController) {
    this.graph = graph;
    this.signals = signals;
    this.refreshCrosswalks();
  }

  /** Refresh the same brain after procedural city junctions and crosswalks are added to the graph. */
  refreshCrosswalks(): number {
    const previous = new Set(this.crosswalkList.map(c => c.id));
    this.crosswalkList.length = 0;
    let added = 0;
    for (const crosswalk of this.graph.crosswalks.values()) {
      this.crosswalkList.push(crosswalk);
      if (!previous.has(crosswalk.id)) added += 1;
    }
    return added;
  }

  /** Index street props/building footprints once so walkers can avoid them without scanning the whole city each frame. */
  registerStaticObstacles(obstacles: readonly PedestrianStaticObstacle[]): void {
    this.staticObstacleCells.clear();
    const size = this.staticObstacleCellSize;
    for (const obstacle of obstacles) {
      const minX = Math.floor(obstacle.x0 / size);
      const maxX = Math.floor(obstacle.x1 / size);
      const minZ = Math.floor(obstacle.z0 / size);
      const maxZ = Math.floor(obstacle.z1 / size);
      for (let cellX = minX; cellX <= maxX; cellX += 1) {
        for (let cellZ = minZ; cellZ <= maxZ; cellZ += 1) {
          const key = `${cellX}|${cellZ}`;
          const bucket = this.staticObstacleCells.get(key);
          if (bucket) bucket.push(obstacle);
          else this.staticObstacleCells.set(key, [obstacle]);
        }
      }
    }
  }

  registerSidewalkWalker(spec: {
    id: string;
    x: number;
    z: number;
    patrolZMin?: number;
    patrolZMax?: number;
    baseSpeed: number;
    canCross?: boolean;
    seed?: number;
    route?: readonly PedestrianWaypoint[];
    routeIndex?: number;
    routeDirection?: 1 | -1;
    crossingAxis?: PedestrianAxis;
    activity?: PedestrianActivity;
    crossingDelay?: number;
    canStep?: SmartPedestrianAgent["canStep"];
  }): SmartPedestrianAgent {
    const seed = spec.seed ?? this.agents.length + 1;
    const route = spec.route && spec.route.length > 1 ? [...spec.route] : null;
    const defaultRouteIndex = route ? (seed % 2 === 0 ? 0 : route.length - 1) : 0;
    const routeWaypoint = Math.max(0, Math.min((route?.length ?? 1) - 1, spec.routeIndex ?? defaultRouteIndex));
    const routeDirection = spec.routeDirection ?? (routeWaypoint === 0 ? 1 : -1);
    const agent: SmartPedestrianAgent = {
      id: spec.id,
      x: spec.x,
      z: spec.z,
      vx: 0,
      vz: 0,
      yaw: 0,
      speed: 0,
      baseSpeed: spec.baseSpeed,
      radius: WALKER_RADIUS,
      canStep: spec.canStep,
      phase: "sidewalk",
      homeX: spec.x,
      patrolZMin: spec.patrolZMin ?? spec.z - 7,
      patrolZMax: spec.patrolZMax ?? spec.z + 7,
      patrolDir: seed % 2 === 0 ? 1 : -1,
      route,
      routeWaypoint,
      routeDirection,
      routeStallSeconds: 0,
      crossingAxis: spec.crossingAxis ?? null,
      activity: spec.activity ?? "walking",
      crosswalkId: null,
      crossFromA: true,
      crossProgress: 0,
      nextCrossCooldown:
        spec.canCross === false ? 1e9 : spec.crossingDelay ?? 6 + (seed * 7.3) % 18,
      waitTimer: 0,
    };
    this.agents.push(agent);
    return agent;
  }

  unregisterSidewalkWalker(id: string): void {
    const index = this.agents.findIndex((agent) => agent.id === id);
    if (index >= 0) this.agents.splice(index, 1);
  }

  update(
    dt: number,
    playerX: number,
    playerZ: number,
    vehicles: readonly VehicleAgent[],
    playerOnFoot = true,
  ): PedestrianObstacle[] {
    const obstacles: PedestrianObstacle[] = [];
    const occupants = this.walkingObstacles?.() ?? [];
    const player = { x: playerX, z: playerZ, radius: PLAYER_RADIUS + 0.12 };
    const nearby: WalkingBody[] = [];
    const walls: PedestrianStaticObstacle[] = [];

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      a.nextCrossCooldown = Math.max(0, a.nextCrossCooldown - dt);

      let goalX = a.homeX;
      let goalZ = a.z + a.patrolDir * 3.0;
      let desiredSpeed = a.baseSpeed;
      let inCrosswalkId: string | null = null;
      let corridor: CrosswalkSpec | undefined;

      const intent = a.phase === "sidewalk" ? a.sidewalkIntent : undefined;
      if (a.activity === "vendor" || intent?.speed === 0 || (!intent && (a.activity !== "walking" || a.baseSpeed <= 0))) {
        a.routeStallSeconds = 0;
        a.vx = a.vz = a.speed = 0;
        if (intent?.face) {
          const yaw = Math.atan2(intent.face.x - a.x, intent.face.z - a.z);
          a.yaw = lerpAngle(a.yaw, yaw, Math.min(1, dt * 8));
        }
        continue;
      }
      if (intent) {
        goalX = intent.target.x;
        goalZ = intent.target.z;
        const remaining = Math.hypot(goalX - a.x, goalZ - a.z);
        desiredSpeed = Math.min(intent.speed, remaining * 5);
      }

      // 1. State Machine: Sidewalk Patrol <-> Curb Wait <-> Zebra Crossing
      if (!intent && a.phase === "sidewalk") {
        if (a.route && a.route.length > 1 && a.activity === "walking") {
          let target = a.route[a.routeWaypoint];
          // A body can cover the entire arrival circle. Round an occupied
          // corner before entering it, keeping the authored route endpoints.
          const distance = Math.hypot(target.x - a.x, target.z - a.z);
          const blocked = (body: WalkingBody) => body !== a &&
            Math.hypot(body.x - target.x, body.z - target.z) < body.radius + a.radius + 0.1;
          const occupiedTurn = distance < 1.3 && a.routeWaypoint > 0 && a.routeWaypoint < a.route.length - 1 &&
            ((playerOnFoot && blocked(player)) || occupants.some(blocked) || this.agents.some(blocked));
          if (distance < 0.7 || occupiedTurn) {
            a.routeStallSeconds = 0;
            let next = a.routeWaypoint + a.routeDirection;
            if (next < 0 || next >= a.route.length) {
              a.routeDirection = a.routeDirection === 1 ? -1 : 1;
              next = a.routeWaypoint + a.routeDirection;
            }
            a.routeWaypoint = Math.max(0, Math.min(a.route.length - 1, next));
            target = a.route[a.routeWaypoint];
          }
          goalX = target.x;
          goalZ = target.z;
          // After passing a bend aim a short way along the outgoing segment.
          // Aiming at a distant endpoint can walk both people into the same wall.
          const start = a.route[a.routeWaypoint - a.routeDirection];
          if (start && a.route.length > 2) {
            const dx = target.x - start.x, dz = target.z - start.z;
            const length = Math.hypot(dx, dz);
            const along = (a.x - start.x) * dx + (a.z - start.z) * dz;
            const ahead = along + length * ROUTE_AIM_METRES;
            if (length > ROUTE_AIM_METRES && ahead < length * length) {
              const t = Math.max(ahead, 0) / (length * length);
              goalX = start.x + dx * t;
              goalZ = start.z + dz * t;
            }
          }
        } else {
          if (a.z >= a.patrolZMax) a.patrolDir = -1;
          else if (a.z <= a.patrolZMin) a.patrolDir = 1;
          goalX = a.homeX;
          goalZ = a.z + a.patrolDir * 3.5;
        }

        // Check the correct sidewalk axis only, so a city walker reaches a zebra at a real junction.
        if (a.nextCrossCooldown <= 0) {
          for (const cw of this.crosswalkList) {
            if (a.crossingAxis && cw.pedAxis !== a.crossingAxis) continue;
            const da = Math.hypot(a.x - cw.a.x, a.z - cw.a.z);
            const db = Math.hypot(a.x - cw.b.x, a.z - cw.b.z);
            if (da < 2.2 || db < 2.2) {
              a.crosswalkId = cw.id;
              a.crossFromA = da <= db;
              a.crossProgress = 0;
              a.phase = "wait_curb";
              a.waitTimer = 0;
              break;
            }
          }
        }
      } else if (a.phase === "wait_curb") {
        const cw = a.crosswalkId ? this.graph.crosswalks.get(a.crosswalkId) : null;
        if (!cw) {
          a.phase = "sidewalk";
        } else {
          const startPt = landing(cw, a.crossFromA);
          const endPt = landing(cw, !a.crossFromA);
          goalX = startPt.x;
          goalZ = startPt.z;
          a.waitTimer += dt;

          // Face across the street while waiting!
          const lookDx = endPt.x - a.x;
          const lookDz = endPt.z - a.z;
          const lookYaw = Math.atan2(lookDx, lookDz);
          a.yaw = lerpAngle(a.yaw, lookYaw, Math.min(1, dt * 6));

          const sig = this.signals.getAxisState(cw.intersectionId, cw.parallelVehicleAxis);
          // Start crossing ONLY on steady Walk (not at the last 1.5s of flashing) AND if no fast car is about to sweep the zebra
          // Reach the actual curb cut before stepping out. Otherwise a green
          // signal could send someone diagonally from 2.2 m off the zebra.
          const gap = Math.hypot(goalX-a.x, goalZ-a.z);
          const aligned = gap <= Math.min(.38, Math.max(.12, cw.halfWidth-a.radius));
          const safeToStep = aligned && sig.pedLamp === "walk" && !this.hasFastVehicleInCrosswalk(cw, vehicles);
          if (safeToStep) {
            a.phase = "crossing";
            corridor = cw;
            inCrosswalkId = cw.id;
            goalX = endPt.x;
            goalZ = endPt.z;
          } else if (a.waitTimer > 45) {
            // Lost patience waiting -> resume sidewalk stroll
            a.phase = "sidewalk";
            a.crosswalkId = null;
            a.nextCrossCooldown = 14;
          } else {
            desiredSpeed = aligned ? 0 : Math.min(a.baseSpeed, gap * 3);
          }
        }
      } else if (a.phase === "crossing") {
        const cw = a.crosswalkId ? this.graph.crosswalks.get(a.crosswalkId) : null;
        if (!cw) {
          a.phase = "sidewalk";
        } else {
          const endPt = landing(cw, !a.crossFromA);
          goalX = endPt.x;
          goalZ = endPt.z;
          inCrosswalkId = cw.id;
          corridor = cw;

          const sig = this.signals.getAxisState(cw.intersectionId, cw.parallelVehicleAxis);
          // Hurry up during flashing countdown or if light changed while mid-crossing!
          desiredSpeed = sig.pedLamp === "walk" ? a.baseSpeed * 1.15 : a.baseSpeed * 1.55;

          const distToEnd = Math.hypot(endPt.x - a.x, endPt.z - a.z);
          if (distToEnd < .24) {
            a.phase = "sidewalk";
            if (!a.route) a.homeX = endPt.x + (endPt.x > 0 ? 0.6 : -0.6);
            a.crosswalkId = null;
            a.nextCrossCooldown = a.route ? 7 + (i * 5) % 9 : 18 + (i * 5) % 16;
            inCrosswalkId = null;
          }
        }
      }

      // 2. Start with goal pull, then steer and constrain the next footprint.
      const gdx = goalX - a.x;
      const gdz = goalZ - a.z;
      const gDist = Math.hypot(gdx, gdz);
      let fx = gDist > 0.05 ? (gdx / gDist) * desiredSpeed : 0;
      let fz = gDist > 0.05 ? (gdz / gDist) * desiredSpeed : 0;

      // Other walkers expose the positions already committed this tick.
      // Fixed/scripted occupants and Alex are read-only constraints.
      nearby.length = 0;
      walls.length = 0;
      for (const b of this.agents) {
        if (a !== b && (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 6.25) nearby.push(b);
      }
      for (const b of occupants) {
        if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 6.25) nearby.push(b);
      }
      if (playerOnFoot && (a.x - playerX) ** 2 + (a.z - playerZ) ** 2 < 6.25) nearby.push(player);

      // Moving vehicle self-preservation repulsion
      for (const v of vehicles) {
        const dx = a.x - v.x;
        const dz = a.z - v.z;
        const r = Math.hypot(v.halfWidth, v.halfLength) + 1.4;
        const d2 = dx * dx + dz * dz;
        if (d2 > r * r || d2 < 1e-5) continue;
        const d = Math.sqrt(d2);
        const push = Math.exp((r - d) / 0.4) * (v.speed > 0.6 ? 3.8 : 1.5);
        fx += (dx / d) * push;
        fz += (dz / d) * push;
      }

      // Fixed storefront props and building edges use a spatial hash, so street life can sidestep them cheaply.
      if (this.staticObstacleCells.size > 0) {
        const cellSize = this.staticObstacleCellSize;
        const cellX = Math.floor(a.x / cellSize);
        const cellZ = Math.floor(a.z / cellSize);
        const visited = new Set<string>();
        for (let ox = -1; ox <= 1; ox += 1) {
          for (let oz = -1; oz <= 1; oz += 1) {
            const bucket = this.staticObstacleCells.get(`${cellX + ox}|${cellZ + oz}`);
            if (!bucket) continue;
            for (const obstacle of bucket) {
              if (visited.has(obstacle.id)) continue;
              visited.add(obstacle.id);
              const closestX = Math.max(obstacle.x0, Math.min(a.x, obstacle.x1));
              const closestZ = Math.max(obstacle.z0, Math.min(a.z, obstacle.z1));
              let dx = a.x - closestX;
              let dz = a.z - closestZ;
              let distance = Math.hypot(dx, dz);
              if (distance < 2) walls.push(obstacle);
              if (distance < 1e-4) {
                const exits = [
                  { d: a.x - obstacle.x0, x: -1, z: 0 },
                  { d: obstacle.x1 - a.x, x: 1, z: 0 },
                  { d: a.z - obstacle.z0, x: 0, z: -1 },
                  { d: obstacle.z1 - a.z, x: 0, z: 1 },
                ].sort((left, right) => left.d - right.d);
                dx = exits[0].x;
                dz = exits[0].z;
                distance = 0;
              }
              const clearance = a.radius + 0.55;
              if (distance >= clearance) continue;
              const inv = 1 / Math.max(distance, 0.25);
              const push = Math.exp((clearance - distance) / 0.34) * 1.35;
              fx += dx * inv * push;
              fz += dz * inv * push;
            }
          }
        }
      }

      const walkable = (x: number, z: number) => {
        if (intent?.canStep && !intent.canStep(x, z)) return false;
        if (a.phase === "sidewalk" && a.canStep && !a.canStep(x, z)) return false;
        for (const wall of walls) {
          const distanceSq = (px: number, pz: number) =>
            Math.max(wall.x0 - px, 0, px - wall.x1) ** 2 + Math.max(wall.z0 - pz, 0, pz - wall.z1) ** 2;
          const next = distanceSq(x, z);
          if (next < a.radius ** 2 && next < distanceSq(a.x, a.z)) return false;
        }
        return true;
      };
      // A shelter intent already owns a checked path and a reserved slot.
      // Queue on that path instead of steering into the adjacent furniture.
      if (!intent && nearby.length && desiredSpeed > 0) {
        const pass = passingVelocity(a, fx, fz, nearby, walkable, gDist);
        fx = pass.vx;
        fz = pass.vz;
      }

      // Smooth velocity integration with relaxation time τ = 0.28s
      const alpha = Math.min(1, dt / 0.28);
      a.vx += (fx - a.vx) * alpha;
      a.vz += (fz - a.vz) * alpha;

      const maxSpd = intent ? desiredSpeed * 1.2 : desiredSpeed * 1.35 + 0.2;
      const curSpd = Math.hypot(a.vx, a.vz);
      if (curSpd > maxSpd) {
        a.vx = (a.vx / curSpd) * maxSpd;
        a.vz = (a.vz / curSpd) * maxSpd;
      }
      const beforeX = a.x, beforeZ = a.z;
      if (dt > 0 && desiredSpeed > 0) {
        let dx = a.vx * dt, dz = a.vz * dt;
        if (corridor) {
          // Keep the complete body on the zebra, then check the clipped step.
          const nx = -(corridor.b.z - corridor.a.z) / corridor.length;
          const nz = (corridor.b.x - corridor.a.x) / corridor.length;
          const offset = (a.x + dx - corridor.a.x) * nx + (a.z + dz - corridor.a.z) * nz;
          const limit = Math.max(0.05, corridor.halfWidth - a.radius - 0.05);
          const excess = offset - Math.max(-limit, Math.min(limit, offset));
          dx -= nx * excess;
          dz -= nz * excess;
        }
        const fraction = clearFraction(a, dx, dz, nearby, 0.01);
        if (walkable(a.x + dx * fraction, a.z + dz * fraction)) {
          a.x += dx * fraction;
          a.z += dz * fraction;
        }
      }
      // Feet and facing must follow actual travel, including a full yield.
      a.vx = dt > 0 ? (a.x - beforeX) / dt : 0;
      a.vz = dt > 0 ? (a.z - beforeZ) / dt : 0;
      a.speed = Math.hypot(a.vx, a.vz);

      // A parked scooter, tree pit, or another resident can balance goal pull nearly
      // exactly on a narrow sidewalk. A routed walker should return along its same
      // known path instead of idling there indefinitely or stepping into the road.
      // A blocked crossing can only retreat along the same zebra to its
      // original landing. Leave curb signals and reserved shelter slots alone.
      if (!intent && a.phase !== "wait_curb" && a.activity === "walking" && gDist > 0.24) {
        const progress = ((a.x - beforeX) * gdx + (a.z - beforeZ) * gdz) / gDist;
        a.routeStallSeconds = progress >= ROUTE_PROGRESS_MPS * dt
          ? Math.max(0, a.routeStallSeconds - dt * 2)
          : a.routeStallSeconds + dt;
        if (a.routeStallSeconds >= ROUTE_STALL_SECONDS) {
          if (a.phase === "crossing") {
            a.crossFromA = !a.crossFromA;
          } else if (a.route) {
            const previous = a.routeWaypoint - a.routeDirection;
            const back = previous >= 0 && previous < a.route.length ? previous : a.routeWaypoint + a.routeDirection;
            a.routeDirection = back < a.routeWaypoint ? -1 : 1;
            a.routeWaypoint = back;
          } else {
            a.patrolDir = a.patrolDir === 1 ? -1 : 1;
          }
          a.routeStallSeconds = 0;
          a.vx = a.vz = a.speed = 0;
        }
      } else {
        a.routeStallSeconds = 0;
      }

      if (intent?.face || a.speed > 0.15) {
        const targetYaw = intent?.face
          ? Math.atan2(intent.face.x - a.x, intent.face.z - a.z)
          : Math.atan2(a.vx, a.vz);
        a.yaw = lerpAngle(a.yaw, targetYaw, Math.min(1, dt * 8));
      }

      // Report crossing pedestrians (or legacy map walkers stepping onto the original Bus 06 asphalt) to TrafficManager.
      if (inCrosswalkId || (!a.route && a.x > -12.6 && a.x < -0.2 && a.z > -160 && a.z < 40)) {
        obstacles.push({
          id: a.id,
          x: a.x,
          z: a.z,
          vx: a.vx,
          vz: a.vz,
          radius: a.radius,
          inCrosswalkId,
        });
      }
    }

    return obstacles;
  }

  private hasFastVehicleInCrosswalk(cw: CrosswalkSpec, vehicles: readonly VehicleAgent[]): boolean {
    const cx = (cw.a.x + cw.b.x) * 0.5;
    const cz = (cw.a.z + cw.b.z) * 0.5;
    const halfLen = cw.length * 0.55;
    for (const v of vehicles) {
      if (v.speed < 2.2) continue;
      const d = Math.hypot(v.x - cx, v.z - cz);
      if (d < halfLen + 4.5) return true;
    }
    return false;
  }
}

/** Keep the start and end on the two walkable sides, not the old junction
 * centre. An editor endpoint can lie just inside the carriageway. */
export function landing(cw: CrosswalkSpec, fromA: boolean) {
  const p=fromA?cw.a:cw.b;
  if (!cw.intersectionId.startsWith("J_LTT_") || cw.pedAxis!=="ew" || Math.abs(cw.b.x-cw.a.x)<.05) return p;
  const x=p.x < -6.4 ? Math.min(-13.35,p.x) : Math.max(1.05,p.x);
  return {x,z:p.z+(x-p.x)*(cw.b.z-cw.a.z)/(cw.b.x-cw.a.x)};
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
