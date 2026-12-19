import { MathUtils, Vector2 } from 'three';
import type { Place } from './galleryPeople';
import { GOGI_CUSTOMER_RANGE, GOGI_SERVICE_SECONDS } from './gogiSpeech';

const { clamp, lerp, smoothstep } = MathUtils;
const halfPi = Math.PI / 2;
const stepTime = .505;
const turnTime = .36;
const delta = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
type Mark = { x: number; z: number; yaw: number };
export type Foot = Mark & { pitch: number; lift: number };
export type HauStep = Mark & {
  left: Foot;
  right: Foot;
  sway: number;
  drop: number;
  lead: number;
  swing: number;
  weight: number;
  clip: 'idle' | 'walk' | 'welcome' | 'pointtable';
  service: number;
  customer: boolean;
};

// Distance marks, in order of heel strike. The short steps straddle the bend.
// The last mark brings the trailing shoe alongside, without overshooting.
const strikes = [0, 0, .126, .284, .437, .572, .707, .857, 1, 1];

function path(from: Vector2, corner: Vector2, to: Vector2, stops: number[]) {
  const a = corner.clone().sub(from), b = to.clone().sub(corner);
  const radius = .68, straight = a.length() - radius, arc = radius * halfPi;
  const length = straight + arc + b.length() - radius;
  a.normalize();
  b.normalize();
  const yaw = Math.atan2(a.x, a.y), turn = Math.sign(b.x * a.y - b.y * a.x);
  // Ease the change in angular speed over 15 cm either side of the tangent.
  // Integrating a linear ramp avoids a snap in the head and shoulders.
  const ramp = (d: number) => d <= -.15 ? 0 : d >= .15 ? d : (d + .15) ** 2 / .6;
  function heading(d: number) {
    return yaw + turn * (ramp(d) - ramp(d - arc)) / radius;
  }
  const at = (s: number): Mark => {
    const d = s * length - straight;
    const t = clamp(d / radius, 0, halfPi);
    const u = straight + Math.min(d, 0) + radius * Math.sin(t);
    const v = radius * (1 - Math.cos(t)) + Math.max(0, d - arc);
    return { x: from.x + u * a.x + v * b.x, z: from.y + u * a.y + v * b.y, yaw: heading(d) };
  };
  // Centre of mass passes between the contacts. Hermite interpolation keeps
  // velocity through every footfall, easing only at the two ends.
  // The ankles are 33 mm behind the hip sockets in the fitted rest pose.
  const mid = stops.slice(1).map((s, i) => lerp(stops[i], s, .437));
  const speed = mid.map((_, i) => i === 0 || i === mid.length - 1 ? 0 : (mid[i + 1] - mid[i - 1]) / 2);
  function sample(phase: number) {
    const i = Math.min(Math.floor(phase), mid.length - 2), t = phase - i;
    const s = lerp(mid[i], mid[i + 1], smoothstep(t, 0, 1))
      + t * (1 - t) * ((1 - t) * speed[i] - t * speed[i + 1]);
    const root = at(s);
    return { root, lead: heading(s * length - straight + .3) - root.yaw };
  }
  return { sample, at, stops, contacts: stops.map(at), duration: (mid.length - 1) * stepTime };
}

function plant(mark: Mark, side: number, width: number): Foot {
  return {
    x: mark.x + side * width * Math.cos(mark.yaw),
    z: mark.z - side * width * Math.sin(mark.yaw),
    yaw: mark.yaw, pitch: 0, lift: 0,
  };
}

function transfer(sole: Foot, t: number, turning: boolean): Foot {
  // Roll off the toe, swing past the stance foot, then set down heel first.
  // The other foot's entire transform remains fixed in floor coordinates.
  const up = Math.sin(Math.PI * clamp(t / .58, 0, 1)) ** 2;
  const down = Math.sin(Math.PI * clamp((t - .51) / .49, 0, 1)) ** 2;
  sole.pitch = (turning ? .12 : .32) * up - (turning ? .07 : .19) * down;
  sole.lift = (turning ? .041 : .047) * Math.sin(Math.PI * t) ** 2;
  return sole;
}

export function createHauSteps(place: Place, leftWidth: number, rightWidth: number) {
  const start = new Vector2(place.x, place.z), end = new Vector2(...place.staffStop!);
  const corner = new Vector2(...place.staffCorner!);
  const out = path(start, corner, end, strikes);
  const back = path(end, corner, start, strikes.map(s => 1 - s).reverse());
  const home = out.contacts[0];
  const state: HauStep = {
    ...home, left: plant(home, 1, leftWidth), right: plant(home, -1, rightWidth),
    sway: 0, drop: 0, lead: 0, swing: 0, weight: 0, clip: 'idle', customer: false, service: 0,
  };
  let route = out, elapsed = 0, wait = .9, pace = 1;
  let turn: { start: Mark; by: number; count: number; time: number } | undefined;

  function pivot(target: number) {
    const by = delta(target - state.yaw);
    if (Math.abs(by) < .01) return;
    const { x, z, yaw } = state;
    turn = { start: { x, z, yaw }, by, count: 1 + Math.ceil(Math.abs(by) / .92), time: 0 };
  }

  function steps(phase: number, count: number, first: number, turning: boolean, at: (i: number) => Mark) {
    const i = Math.min(Math.floor(phase), count - 1), t = phase - i;
    const side = i % 2 === 0 ? first : -first;
    const width = (k: number, sign: number) =>
      k < 2 || k >= count ? (sign > 0 ? leftWidth : rightWidth) : turning ? .119 : .081;
    // Double support spans at least one 24 Hz frame. Trace the arc
    // with the swing foot, too, so the outside shoe never cuts across its mate.
    const off = i === 0 ? .135 : turning ? .067 : .046;
    const land = i === count - 1 ? .865 : turning ? .933 : .954;
    const travel = clamp((t - off) / (land - off), 0, 1);
    const u = smoothstep(travel, 0, 1);
    const mark = turning
      ? { x: state.x, z: state.z, yaw: lerp(at(i).yaw, at(i + 2).yaw, u) }
      : route.at(lerp(route.stops[i], route.stops[i + 2], u));
    const spread = lerp(width(i, side), width(i + 2, side), u);
    const moving = transfer(plant(mark, side, spread), travel, turning);
    const planted = plant(at(i + 1), -side, width(i + 1, -side));
    state.left = side === 1 ? moving : planted;
    state.right = side === 1 ? planted : moving;
    const weight = smoothstep(phase, 0, .76) * smoothstep(count - phase, 0, .83);
    const shift = Math.sin(Math.PI * t), stride = Math.cos(Math.PI * t);
    // Load the first support before toe-off and settle after the final contact.
    const enter = i === 0 ? (1 - t) ** 2 * t : 0;
    const exit = i === count - 1 ? t ** 2 * (1 - t) : 0;
    state.sway = weight ? -side * (shift - Math.PI * (enter + exit)) * (turning ? .041 : .033) : 0;
    state.drop = weight * (turning ? .014 : .012 + .05 * stride ** 2);
    state.swing = -side * stride * weight * (turning ? .24 : 1);
    state.weight = weight;
  }

  function tick(dt: number, px: number, pz: number) {
    const gap = Math.hypot(px - state.x, pz - state.z);
    if (gap >= GOGI_CUSTOMER_RANGE) state.customer = false;
    state.clip = 'idle';
    state.lead = state.sway = state.drop = state.swing = state.weight = 0;
    if (state.service > 0) {
      const before = state.service;
      state.service = Math.max(0, before - dt);
      if (state.service <= 1.61) state.clip = 'pointtable';
      else if (state.service <= 3.06) state.clip = 'welcome';
      // Begin the weight transfer in the listening beat, before the arm opens.
      if (before > 1.94 && state.service <= 1.94 && place.staffTable) {
        const [x, z] = place.staffTable;
        pivot(Math.atan2(x - state.x, z - state.z));
      }
    } else if (!turn) {
      wait = Math.max(0, wait - dt);
      if (wait > 0) return state;
      if (elapsed === 0) pivot(route.contacts[0].yaw);
      if (!turn) {
        // Brake for a player in the aisle. A sudden obstruction still stops
        // translation immediately, but the free foot continues down to the floor.
        const blocked = (time: number) => {
          const target = route.sample(time / stepTime).root;
          const distance = Math.hypot(px - target.x, pz - target.z);
          return distance < .71 && distance < gap;
        };
        const ahead = Math.min(route.duration, elapsed + .21);
        const brake = gap < 1.1 && (blocked(ahead) || blocked(Math.min(route.duration, elapsed + dt)));
        pace = clamp(pace + (brake ? -1 : 1) * dt / .24, 0, 1);
        const next = Math.min(route.duration, elapsed + pace * dt);
        if (gap > 1.1 || !blocked(next)) elapsed = next;
        if (!elapsed) return state;
        const phase = elapsed / stepTime;
        const { root, lead } = route.sample(phase);
        Object.assign(state, root);
        state.lead = lead;
        state.clip = 'walk';
        steps(phase, strikes.length - 2, 1, false, i => route.contacts[i]);
        if (pace < 1) {
          const free = Math.floor(phase) % 2 === 0 ? state.left : state.right;
          free.lift *= pace;
          free.pitch *= pace;
          state.sway *= pace;
          state.swing *= pace;
          state.lead *= pace;
          state.drop = lerp(.012 * state.weight, state.drop, pace);
          if (!pace) state.clip = 'idle';
        }
        if (elapsed >= route.duration) {
          if (route === out && place.staffTable && Math.hypot(px - state.x, pz - state.z) < GOGI_CUSTOMER_RANGE) {
            state.service = GOGI_SERVICE_SECONDS;
            state.customer = true;
          }
          route = route === out ? back : out;
          elapsed = 0;
          pace = 1;
          wait = 2.2;
          state.clip = 'idle';
        }
      }
    }
    if (turn) {
      const { start, by, count } = turn;
      const phase = Math.min(count, (turn.time += dt) / turnTime);
      state.yaw = start.yaw + by * smoothstep(phase, 0, count);
      state.lead = by * smoothstep(phase, 0, .6) * (smoothstep(phase + .38, 0, count) - smoothstep(phase, 0, count));
      steps(phase, count, Math.sign(by), true, i => ({
        ...start, yaw: start.yaw + by * clamp((i - 1) / (count - 1), 0, 1),
      }));
      if (phase === count) turn = undefined;
    }
    return state;
  }
  return { tick, state };
}
