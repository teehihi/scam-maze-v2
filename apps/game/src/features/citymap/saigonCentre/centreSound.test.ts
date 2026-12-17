import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { SaigonStreetAudio } from '../../testbus/openworld/traffic/streetAudio';
import { acousticField } from './acousticField';
import { centreSound } from './centreSound';
import { point } from './geometry';
import { createCentreMotion } from './motion';
import { FLIGHTS, GROUND, LEVELS, LIFTS, ORIGIN_X, ORIGIN_Z } from './plan';
import { programme } from './programme';
import { waveSeam, waveUnit } from './sushiPlan';

const feet = (x: number, z: number, y = Number(GROUND.y)) => new Vector3(x + ORIGIN_X, y, z + ORIGIN_Z);
const listener = (p: Vector3, motion = createCentreMotion(), hour = 13, yaw = 0) =>
  acousticField(p, yaw, hour, motion);
describe('Acoustics registered to the public mall', () => {
  it('leaves the public pavement, outdoor plaza, roofs and other districts alone', () => {
    for (const p of [
      feet(-98.5, -1, 0.16),
      feet(-86, -2, 0.16),
      feet(0, 0, 36),
      feet(0, 0, -15),
      new Vector3(0, 0.16, 0),
    ])
      expect(listener(p)).toBeUndefined();
    const bus = centreSound(() => undefined);
    const bare = new SaigonStreetAudio();
    bare.interior = bus;
    bare.setAmbience(1);
    expect(bus.state().active).toBe(false);
    expect(bus.footstep()).toBe(false);
    bare.dispose();
    expect(bare.interior).toBeUndefined();
  });
  it('lets traffic through all five open doors and follows the actual sliding leaves', () => {
    for (let index = 0; index < 5; index++) {
      const motion = createCentreMotion();
      const door = motion.doors[index];
      const lobby = feet(...point(door.line, 0, 1)),
        landing = feet(...point(door.line, 0, -1));
      const closed = listener(lobby, motion)!;
      expect(closed.street).toBeLessThan(0.1);
      expect(listener(landing, motion)).toBeUndefined();
      motion.hooks.step(0.1, lobby);
      expect(listener(lobby, motion)!.door).toBeGreaterThan(0.5);
      for (let n = 0; n < 8; n++) motion.hooks.step(0.1, lobby);
      const open = listener(lobby, motion)!;
      expect(open.street).toBeGreaterThan(closed.street + 0.35);
      expect(open.door).toBe(0);
      expect(listener(landing, motion)).toMatchObject({ room: 'threshold', surface: 'paving' });
      expect(listener(landing, motion)!.street).toBeGreaterThan(open.street);
    }
  });
  it('uses the escalator slope and bank on the current floor and pans with yaw', () => {
    const motion = createCentreMotion();
    for (const f of FLIGHTS) {
      const [s, h] = f.at(f.length * 0.5);
      const tread = listener(feet(...point(f.bank, s, -0.85), h), motion)!;
      expect(tread.surface, f.bank.name + ' ' + f.deck.label).toBe('metal');
      expect(tread.stairs).toBeCloseTo(1);
    }
    const f = FLIGHTS.find((f) => f.bank.name === 'department' && f.deck === GROUND)!;
    const p = feet(...point(f.bank, 0, -3.1), GROUND.y + f.rise / 2);
    const a = listener(p, motion)!,
      b = listener(p, motion, 13, Math.PI)!;
    expect(Math.abs(a.pan)).toBeGreaterThan(0.5);
    expect(a.pan).toBeCloseTo(-b.pan);
    expect(a.stairs).toBeCloseTo(b.stairs);
    expect(a.surface).not.toBe('metal');
  });
  it('isolates the car in travel and recovers the adjacent landing', () => {
    const motion = createCentreMotion();
    const p = feet(...point(LIFTS[0], 0, 1.65)),
      lift = motion.cars[0].lift;
    expect(listener(p, motion)).toMatchObject({ room: 'car', motor: 0, street: 0 });
    lift.mode = 'travel';
    lift.y = 14.4;
    p.y = lift.y;
    expect(listener(p, motion)).toMatchObject({ room: 'car', motor: 1, stairs: 0 });
    expect(listener(feet(...point(LIFTS[0], 0, -1.6)), motion)?.room).not.toBe('car');
    expect(listener(feet(...point(LIFTS[0], 0, 1.65)), motion)?.room).not.toBe('car');
  });
  it('keeps food-hall sound out of the washroom, treats L4 as open air and follows opening hours', () => {
    const hall = feet(-52, 0, LEVELS[0].y);
    const manager = createCentreMotion();
    const peak = listener(hall, manager, 18)!;
    expect(peak).toMatchObject({ room: 'dining', crockery: 1 });
    expect(listener(hall, manager, 2)!.crowd).toBeLessThan(peak.crowd * 0.3);
    expect(listener(feet(9, -18, LEVELS[0].y), manager)).toMatchObject({ room: 'washroom', crockery: 0 });
    expect(listener(feet(-48, 14, LEVELS[5].y), manager)).toMatchObject({ room: 'garden', surface: 'paving' });
    expect(listener(feet(-6, -38, LEVELS[4].y), manager)!.surface).toBe('carpet');
    const atrium = listener(feet(-10, 19), manager)!;
    expect(atrium.room).toBe('atrium');
    expect(atrium.tail).toBeGreaterThan(peak.tail * 2);
  });
  it('matches the L4 homewares boards and collectible shop tiles to the floor underfoot', () => {
    const d = LEVELS[5];
    for (const [id, finish] of [['L4-12', 'wood'], ['L4-13', 'stone']]) {
      const space = programme(d).find((s) => s.id === id)!;
      expect(listener(feet(...point(space.front, 0, 1.52), d.y))?.surface).toBe(finish);
    }
  });
  it('changes footsteps at the scalloped TSUKI threshold', () => {
    const unit = programme(LEVELS[6]).find((s) => s.id === waveUnit)!;
    for (const u of [-5, 0, 5]) {
      const surface = (v: number) => listener(feet(...point(unit.front, u, v), LEVELS[6].y))?.surface;
      expect(surface(waveSeam(u) - 0.12)).toBe('stone');
      expect(surface(waveSeam(u) + 0.12)).toBe('wood');
    }
  });
  it('has no invalid gains or pan values at the centre of any drawn unit', () => {
    const motion = createCentreMotion();
    for (const d of LEVELS) {
      let count = 0;
      for (const s of programme(d)) {
        const mix = listener(feet(...s.centre, d.y), motion);
        if (!mix) continue;
        count++;
        for (const [key, val] of Object.entries(mix)) {
          if (typeof val !== 'number') continue;
          if (!(val >= (key === 'pan' ? -1 : 0) && val <= 1)) throw Error(s.id + ' ' + key + ' ' + val);
        }
      }
      expect(count).toBeGreaterThan(10);
    }
  });
});
