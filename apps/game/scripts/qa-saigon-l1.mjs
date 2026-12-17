import fs from 'node:fs';
import path from 'node:path';

/**
 * Enter at Lê Lợi and visit the cosmetics aisle and the fashion window in one
 * RAF loop. Only the starting sidewalk is specified in the URL. Direction and
 * motion use drag and keyboard input. Each frame has a matching trace row.
 */
export async function walkL1(page, destination, { film, probe, viewport, log }) {
  const frames = path.join(destination, 'frames');
  const trace = path.join(destination, 'l1-walk.jsonl');
  if (film) fs.mkdirSync(frames);
  const stops = ['le-loi', 'cosmetics', 'fashion'];
  const shots = {};
  let next = 0;
  await page.exposeFunction('storeL1Step', (s, frame, still) => {
    if (s.index !== next++) throw Error('Unordered game frames');
    const write = (name, image, format) => {
      if (!image?.startsWith('data:image/' + format + ';base64,')) throw Error('Invalid frame');
      fs.writeFileSync(name, Buffer.from(image.split(',')[1], 'base64'));
    };
    if (film) write(path.join(frames, String(s.index).padStart(6, '0') + '.jpg'), frame, 'jpeg');
    if (s.shot) {
      if (!stops.includes(s.shot) || shots[s.shot]) throw Error('Unexpected still');
      write(path.join(destination, s.shot + '.png'), still, 'png');
      shots[s.shot] = s;
    }
    fs.appendFileSync(trace, JSON.stringify(s) + '\n');
    if (s.shot || !(s.index % 30)) log(s.shot || 'walk', s.index, s.x, s.y, s.z, s.yaw, s.door);
  });
  await page.keyboard.press('Shift');
  const results = await page.evaluate(
    async ({ viewport, film, probe }) => {
      const api = window.__saigonEngine,
        world = window.__saigonWorld;
      const renderer = api.engine.renderer,
        canvas = renderer.domElement;
      // Keep a native drawing buffer when software WebGL would lower the
      // backing resolution. Do not scale or alter the exported pixels.
      renderer.setPixelRatio(1);
      const tick = () => new Promise((resolve) => requestAnimationFrame(resolve));
      for (let i = 0; i < 120; i++) {
        await tick();
        const ready = api.getCentreStats();
        if (i > 6 && ready?.queued < 0 && !ready.retail.waiting) break;
      }
      const leaves = api.engine.scene.getObjectsByProperty('name', 'automatic le-loi');
      if (leaves.length !== 2) throw Error('Expected two automatic door leaves');
      const state = () => {
        const s = world.getState();
        return {
          x: s.feet.x - 509.5,
          y: s.feet.y,
          z: s.feet.z + 33,
          yaw: s.yaw,
          pitch: s.pitch,
          zone: s.zone.zone,
        };
      };
      const keys = new Set();
      function key(code, down) {
        if (keys.has(code) === down) return;
        window.dispatchEvent(
          new KeyboardEvent(down ? 'keydown' : 'keyup', { code, repeat: false, bubbles: true, cancelable: true }),
        );
        if (down) keys.add(code);
        else keys.delete(code);
      }
      function stop() {
        for (const code of keys) key(code, false);
      }
      const wrap = (n) => Math.atan2(Math.sin(n), Math.cos(n));
      const round = (n) => +n.toFixed(5);
      const send = [];
      let s = state(),
        index = 0,
        last = null,
        drag = [0, 0];
      if (s.zone !== 'Lê Lợi' || Math.abs(s.x + 98.5) > 0.1 || Math.abs(s.z + 1) > 0.1)
        throw Error('Unexpected starting sidewalk');
      const start = api.getCentreStats().phase;
      let opened = false,
        crossed = false,
        closed = false;
      async function frame(shot = '') {
        await tick();
        if (canvas.width !== viewport[0] || canvas.height !== viewport[1])
          throw Error('Drawing buffer resized to ' + [canvas.width, canvas.height]);
        s = state();
        const stats = api.getCentreStats(),
          t = stats.phase - start;
        const door = leaves.map((l) => round(l.position.length()));
        if (door.every((d) => d > 2.12)) opened = true;
        if (opened && s.x > -71 && s.zone.endsWith('L1') && Math.abs(s.y - 0.72) < 0.04) crossed = true;
        if (crossed && door.every((d) => d < 0.005)) closed = true;
        if (
          last &&
          (Math.hypot(last.x - s.x, last.z - s.z) > 0.5 ||
            Math.abs(s.y - last.y) > 0.23 ||
            t - last.time > 0.0501 ||
            t <= last.time)
        )
          throw Error('Discontinuous gameplay frame ' + index);
        if (shot && Math.abs(s.y - (shot === 'le-loi' ? 0.16 : 0.72)) > 0.01)
          throw Error('Unexpected floor at ' + shot);
        last = { ...s, time: t };
        const step = {
          index: index++,
          time: round(t),
          frame: renderer.info.render.frame,
          x: round(s.x),
          y: round(s.y),
          z: round(s.z),
          yaw: round(s.yaw),
          pitch: round(s.pitch),
          zone: s.zone,
          keys: [...keys],
          drag,
          door,
          shot,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        };
        // Send asynchronously. No filesystem round trips between RAFs.
        send.push(
          window.storeL1Step(
            step,
            film ? canvas.toDataURL('image/jpeg', 0.965) : null,
            shot ? canvas.toDataURL('image/png') : null,
          ),
        );
        drag = [0, 0];
      }
      const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));
      function aim(yaw, pitch, speed = 0.051) {
        const dx = wrap(yaw - s.yaw),
          dy = pitch - s.pitch;
        drag = [Math.round(-clamp(dx * 0.44, speed) / 0.0042), Math.round(-clamp(dy * 0.4, 0.024) / 0.0042)];
        if (!drag[0] && !drag[1]) return;
        canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 0, clientY: 0, bubbles: true }));
        window.dispatchEvent(
          new MouseEvent('mousemove', { buttons: 1, clientX: drag[0], clientY: drag[1], bubbles: true }),
        );
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
      }
      async function look(yaw, pitch, hold = 0, shot = '') {
        stop();
        for (let j = 0; j < 500; j++) {
          if (Math.abs(wrap(yaw - s.yaw)) < 0.005 && Math.abs(s.pitch - pitch) < 0.006) break;
          aim(yaw, pitch, Math.min(0.052, 0.014 + j * 0.008));
          await frame();
        }
        for (let j = 0; j < hold; j++) await frame(j === Math.floor(hold / 2) ? shot : '');
      }
      async function walk(x, z, pitch = 0, run = true, sideways = false) {
        let previous = Infinity,
          stall = 0;
        for (let j = 0; j < 2500; j++) {
          const dx = x - s.x,
            dz = z - s.z,
            d = Math.hypot(dx, dz);
          if (d < 0.19) return;
          if (previous - d < 0.001) stall++;
          else stall = 0;
          if (stall > 72 || j === 2499) throw Error('Blocked at ' + [s.x, s.z] + ' heading to ' + [x, z]);
          previous = d;
          const heading = Math.atan2(-dx, -dz) + (sideways ? Math.PI / 2 : 0);
          const aligned = Math.abs(wrap(heading - s.yaw)) < 0.4;
          key('KeyW', aligned && !sideways);
          key('KeyD', aligned && sideways);
          key('ShiftLeft', aligned && run && d > 1.25);
          aim(heading, pitch, 0.056);
          await frame();
        }
      }
      // In a separate pass, hold W against the live fittings. Use the player's
      // centre, not the camera or a ray hit, and check for drift through glass.
      const contacts = [];
      async function pressAgainst(name, yaw, faceZ, direction, count) {
        await look(yaw, -0.235, 2);
        const samples = [];
        key('KeyW', true);
        for (let i = 0; i < count; i++) {
          await frame();
          const gap = (faceZ - s.z) * direction;
          if (gap < 0.25) throw Error('Crossed collision margin at ' + name);
          samples.push({ index: index - 1, x: round(s.x), z: round(s.z), gap: round(gap) });
        }
        stop();
        const tail = samples.slice(-6);
        if (!tail.every(({ gap }) => gap > 0.26 && gap < 0.38 && Math.abs(gap - tail[0].gap) < 0.005))
          throw Error('Did not stop against ' + name + ': ' + JSON.stringify(tail));
        contacts.push({ name, faceZ, tail });
      }
      try {
        await look(-1.66, 0.21, 8);
        await walk(-88, -1.33, 0.145);
        await look(-1.608, 0.142, 12, 'le-loi');
        await walk(-79.9, -1.6, 0.105);
        await walk(-74.72, -0.94, 0.038, false);
        await walk(-70.3, 0.58, 0.086, false);
        await walk(-65.9, 3.32, -0.009, false);
        await walk(-53.64, 3.22, -0.026);
        await walk(-28.34, 2.75, -0.034);
        await walk(-18.88, 3.95, -0.056);
        await walk(-16.46, 4.07, -0.043, false);
        // Walk sideways past the display using D, then turn toward its corner.
        if (probe) {
          await walk(-13.38, 4.08, -0.138, false, true);
          await pressAgainst('ÉTÉ', 0, 2.84, -1, 19);
          key('KeyS', true);
          for (let i = 0; i < 5; i++) await frame();
          stop();
        }
        await walk(-11.63, 4.08, -0.138, false, true);
        await look(0.701, -0.179, 23, 'cosmetics');
        await walk(-1.97, 4.31, -0.038);
        await walk(-1.99, 10.38, 0.224, false);
        await look(-3.021, 0.365, 6);
        await walk(-2.19, 16.74, 0.106, false);
        await walk(-6.39, 23.18, 0.019);
        await walk(-7.14, 27.34, -0.069, false);
        await look(3.14, -0.109, 28, 'fashion');
        if (probe) await pressAgainst('GENT', Math.PI, 30.14, 1, 28);
        if (!opened || !crossed || !closed) throw Error('Incomplete entrance cycle');
      } finally {
        stop();
        await Promise.all(send);
      }
      return { frames: index, seconds: round(last.time), opened, crossed, closed, contacts };
    },
    { film, probe, viewport },
  );
  if (next !== results.frames || !stops.every((id) => shots[id])) throw Error('Incomplete capture');
  log('L1 complete', results.frames, results.seconds);
  return { ...results, shots };
}
