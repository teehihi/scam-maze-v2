import fs from 'node:fs';
import path from 'node:path';

// Single continuous B2 visit, starting outside lift A. Only input events move the player.
export async function walkB2(page, destination, { film, viewport, log }) {
  const frames = path.join(destination, 'frames');
  const trace = path.join(destination, 'b2-walk.jsonl');
  if (film) fs.mkdirSync(frames);
  const stops = ['lift', 'queue', 'pastry', 'seats'];
  const shots = {};
  let next = 0;
  await page.exposeFunction('storeB2Step', (s, frame, still) => {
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
    if (s.shot || !(s.index % 30)) log(s.shot || 'walk', s.index, s.x, s.y, s.z, s.yaw, s.zone);
  });
  await page.keyboard.press('Shift');
  const results = await page.evaluate(
    async ({ viewport, film }) => {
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
      if (!s.zone.endsWith('B2') || Math.hypot(s.x + 26.85, s.z - 11.85) > 0.15)
        throw Error('Unexpected lift position');
      const start = api.getCentreStats().phase,
        wall = performance.now();
      async function frame(shot = '') {
        await tick();
        if (canvas.width !== viewport[0] || canvas.height !== viewport[1])
          throw Error('Drawing buffer resized to ' + [canvas.width, canvas.height]);
        s = state();
        const stats = api.getCentreStats(),
          t = stats.phase - start;
        if (!s.zone.endsWith('B2') || Math.abs(s.y + 9.08) > 0.01) throw Error('Outside B2');
        if (
          last &&
          (Math.hypot(last.x - s.x, last.z - s.z) > 0.5 ||
            Math.abs(s.y - last.y) > 0.23 ||
            t - last.time > 0.0501 ||
            t <= last.time)
        )
          throw Error('Discontinuous B2 movement at ' + index);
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
          wallMs: round(performance.now() - wall),
          shot,
          dining: stats.retail.dining,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        };
        // Send asynchronously. No filesystem round trips between RAFs.
        send.push(
          window.storeB2Step(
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
          aim(yaw, pitch, Math.min(0.071, 0.014 + j * 0.008));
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
          aim(heading, pitch, 0.069);
          await frame();
        }
      }
      try {
        await look(1.57, 0.025, 11, 'lift');
        await walk(-22.53, 11.85, -0.04, false);
        await walk(-22.53, -0.58, -0.052, false);
        await walk(-16.9, -0.58, -0.064, false, true);
        await look(0.56, -0.088, 14, 'queue');
        await walk(-15.34, -0.58, -0.064, false, true);
        await look(0, -0.061, 16);
        await walk(-15.34, -2.73, -0.179, false);
        await look(-0.31, -0.248, 21, 'pastry');
        await walk(-13.34, -0.38, -0.061, false);
        await walk(-13.34, 4.76, -0.104, false);
        await look(-2.04, -0.25, 22, 'seats');
      } finally {
        stop();
        await Promise.all(send);
      }
      return { frames: index, seconds: round(last.time), wallMs: round(performance.now() - wall) };
    },
    { film, viewport },
  );
  if (next !== results.frames || !stops.every((id) => shots[id])) throw Error('Incomplete capture');
  log('B2 complete', results.frames, results.seconds);
  return { ...results, shots };
}
