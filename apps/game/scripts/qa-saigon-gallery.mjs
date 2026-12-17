import fs from 'node:fs';
import path from 'node:path';

// Each visit has one URL spawn. There is no camera placement API on the
// route driver. Browser key events and drag-look go through OpenWorldEngine.
export const gallerySpawn = '&t=506.3,-27.96&ty=-4.28&yaw=.11&pitch=-.056';

export const galleryPath = [
  ['check', 'B1', -4.28],
  ['look', 0.21, -0.064, 'ann'],
  ['walk', -3.2, 0.72, -0.114],
  ['look', 1.087, -0.211, 'leather'],
  ['walk', -3.2, 5.088, -0.148, 'KeyS'],
  ['look', 1.909, -0.107, 'beauty'],
  ['walk', -10.29, 5.087, -0.136],
  ['look', 2.67, -0.219, 'lip'],
  ['walk', -14.83, 5.03, -0.079],
  ['look', 0.044, -0.048, 'optics'],
  ['walk', -14.83, 1.229, -0.093],
  ['look', 1.01, -0.204, 'trays'],
  ['walk', -14.83, 4.968, -0.073, 'KeyS'],
  ['walk', -21.94, 5.09, -0.053],
  ['look', -0.872, 0.092, 'optical-return'],
  ['walk', -23.11, 10.825, -0.017],
  ['look', -1.587, -0.044, 'crossing'],
  ['walk', -23.14, 11.85, -0.015, 'KeyD'],
  ['walk', -26.77, 11.85, 0.017],
  ['look', 1.572, 0.031, 'call'],
  ['call'],
  ['walk', -30.06, 11.85, -0.107],
  ['look', -1.58, -0.065, 'car'],
  ['lift', 'L1', 0.72],
  ['walk', -22.04, 11.85, -0.081],
  ['check', 'L1', 0.72],
  ['walk', -19.24, 10.73, 0.089],
  ['align', 10.73],
  ['look', -1.571, 0.185, 'steps'],
  ['walk', -15.37, 10.73, 0.186],
  ['carry', 2.6],
  ['walk', -2.019, 10.73, 0.13],
  ['check', 'L2', 6.52],
  ['look', 2.746, -0.263, 'well'],
  ['walk', -1.76, 5.251, -0.038],
  ['look', 1.115, -0.077, 'fashion'],
  ['walk', -9.19, 5.275, -0.092],
  ['look', 0.606, -0.148, 'runway'],
  ['look', -2.86, -0.167, 'skin'],
  ['walk', -19.855, 5.032, -0.053],
  ['look', 0.095, -0.094, 'watch'],
  ['walk', -20.207, 1.393, -0.108],
  ['look', 1.488, -0.328, 'dial'],
  ['walk', -20.228, 4.94, -0.091, 'KeyS'],
  ['walk', -24.28, 4.946, -0.038],
  ['look', 0.712, -0.106, 'sen'],
  ['check', 'L2', 6.52],
];

export async function walkGallery(page, destination, { film, viewport, log, pathSteps = galleryPath }) {
  const frames = path.join(destination, 'frames');
  if (film) fs.mkdirSync(frames);
  const trace = path.join(destination, 'walk.jsonl'),
    shots = {},
    input = [];
  let next = 0;
  await page.exposeFunction('sendGalleryKey', async (code, down) => {
    if (!['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'ArrowUp', 'ArrowDown', 'Enter'].includes(code))
      throw Error('Unexpected key');
    if (down == null) await page.keyboard.press(code);
    else if (down) await page.keyboard.down(code);
    else await page.keyboard.up(code);
  });
  await page.exposeFunction('saveLiftMenu', async (id) => {
    if (!/^L[1-5]$|^B[12]$/.test(id)) throw Error('Invalid landing');
    await page.screenshot({ path: path.join(destination, 'selector-' + id + '.png'), timeout: 50000 });
  });
  const planned = pathSteps
    .filter(([op]) => op === 'look')
    .map((s) => s[3])
    .filter(Boolean);
  await page.exposeFunction('storeGalleryStep', (s, jpg, png) => {
    if (s.index !== next++) throw Error('Skipped a trace entry');
    const write = (p, data, format) => {
      if (!data?.startsWith('data:image/' + format + ';base64,')) throw Error('Missing frame');
      fs.writeFileSync(p, Buffer.from(data.split(',')[1], 'base64'));
    };
    if (film) write(path.join(frames, String(s.index).padStart(6, '0') + '.jpg'), jpg, 'jpeg');
    if (s.shot) {
      if (!planned.includes(s.shot) || shots[s.shot]) throw Error('Unexpected still');
      write(path.join(destination, s.shot + '.png'), png, 'png');
      shots[s.shot] = s;
    }
    if (s.events.length) input.push(...s.events);
    fs.appendFileSync(trace, JSON.stringify(s) + '\n');
    if (s.shot || !(s.index % 25) || s.events.length)
      log(s.shot || s.op, s.index, s.x, s.y, s.z, s.yaw, s.zone, s.events.join(' '));
  });
  await page.keyboard.press('Shift');
  const result = await page.evaluate(
    async ({ viewport, film, pathSteps }) => {
      const api = window.__saigonEngine,
        world = window.__saigonWorld,
        r = api.engine.renderer,
        canvas = r.domElement;
      r.setPixelRatio(1);
      const tick = () => new Promise((resolve) => requestAnimationFrame(resolve));
      for (let j = 0; j < 100; j++) {
        await tick();
        const s = api.getCentreStats();
        if (j >= 6 && s.queued < 0 && !s.retail.waiting) break;
      }
      const keys = new Set(),
        events = [],
        send = [];
      const key = (e) => {
        if (!e.isTrusted) throw Error('Non-browser key ' + e.code);
        const down = e.type === 'keydown';
        if (down) keys.add(e.code);
        else keys.delete(e.code);
        events.push((down ? '+' : '-') + e.code);
      };
      window.addEventListener('keydown', key, true);
      window.addEventListener('keyup', key, true);
      const round = (x) => +x.toFixed(5),
        wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      const state = () => {
        const p = world.getState();
        return {
          x: round(p.feet.x - 509.5),
          y: round(p.feet.y),
          z: round(p.feet.z + 33),
          yaw: round(p.yaw),
          pitch: round(p.pitch),
          zone: p.zone.zone,
        };
      };
      let p = state(),
        last = null,
        index = 0,
        drag = [0, 0],
        op = '';
      const start = api.getCentreStats().phase,
        wall = performance.now(),
        rides = [],
        stops = [];
      // Read the rendered leaves independently of the collision code. The
      // west lift crosses z = 9.7 too, outside the storefront's jambs.
      const garden = pathSteps.some(([op, floor]) => op === 'check' && floor === 'L4');
      const inbound = pathSteps.some((s) => s[3] === '01-le-loi');
      const outbound = pathSteps.some((s) => s[3] === 'le-loi-exit');
      if (inbound && (p.zone !== 'Lê Lợi' || Math.hypot(p.x + 98.5, p.z + 1) > 0.12))
        throw Error('Unexpected sidewalk start ' + JSON.stringify(p));
      const crossings = [], entries = [], landings = [];
      let entrance;
      // Measure both rendered leaves alongside the actual crossing of
      // the oblique storefront. The unit normal faces the lobby.
      function frontage() {
        if (!(inbound || outbound) || Math.abs(p.x + 73.3782) > 12 || p.y < 0.12 || p.y > 0.78) return;
        entrance ??= api.engine.scene.getObjectsByProperty('name', 'automatic le-loi');
        if (entrance.length !== 2) throw Error('Missing entrance pair');
        const door = entrance.map((leaf) => round(leaf.position.length()));
        if (Math.abs(door[0] - door[1]) > 0.003 || door[0] > 2.202) throw Error('Asymmetric entrance');
        const normal = ({ x, z }) => (x + 73.3782124) * 0.87770273 + (z + 0.62516886) * 0.4792055;
        if (last && (normal(last) < 0) !== (normal(p) < 0)) {
          const u = (p.x + 73.3782124) * 0.4792055 - (p.z + 0.62516886) * 0.87770273;
          if (Math.abs(u) >= 1.95 || door.some(v => v < 2.12)) throw Error('Closed Lê Lợi crossing');
          entries.push({ index, x: p.x, z: p.z, inbound: normal(p) > normal(last), door, closed: null });
        }
        const latest = entries.at(-1);
        if (latest && latest.closed == null && door.every(v => v < 0.005)) latest.closed = index;
        return door;
      }
      let leaves;
      function gardenDoor() {
        if (!garden || !p.zone.endsWith('L4')) return;
        if (!leaves && Math.abs(p.x + 47.82) < 3.5 && Math.abs(p.z - 9.7) < 9) {
          leaves = [-1, 1].map((k) => api.engine.scene.getObjectByName('L4 sliding glass ' + k));
          if (leaves.some((leaf) => !leaf)) throw Error('Missing L4 sliding glass');
        }
        if (!leaves) return;
        const door = leaves.map((leaf) => round(leaf.position.x));
        if (Math.abs(door[0] + door[1]) > 0.003 || door[0] < 0 || door[0] > 1.281)
          throw Error('Asymmetric garden doors ' + door);
        if (last && Math.abs(p.x + 47.82) < 2.65 && (last.z < 9.7) !== (p.z < 9.7)) {
          if (door[0] < 1.277 || Math.abs(p.x + 47.82) > 0.98) throw Error('Closed garden crossing');
          crossings.push({ index, x: p.x, z: p.z, outbound: p.z > last.z, door, closed: null });
        }
        const latest = crossings.at(-1);
        if (latest && latest.closed == null && door[0] < 0.003) latest.closed = index;
        return door;
      }
      async function frame(shot = '') {
        await tick();
        p = state();
        const s = api.getCentreStats(),
          time = round(s.phase - start);
        if (canvas.width !== viewport[0] || canvas.height !== viewport[1])
          throw Error('Unexpected render size ' + [canvas.width, canvas.height]);
        if (
          last &&
          (Math.hypot(p.x - last.x, p.z - last.z) > 0.34 ||
            Math.abs(p.y - last.y) > 0.79 ||
            time - last.time > 0.0501 ||
            time <= last.time)
        )
          throw Error('Discontinuous movement ' + JSON.stringify({ p, last, time }));
        const step = {
          door: gardenDoor(),
          entrance: frontage(),
          index: index++,
          time,
          ...p,
          frame: r.info.render.frame,
          wallMs: round(performance.now() - wall),
          op,
          keys: [...keys],
          events: events.splice(0),
          drag,
          shot,
          detail: s.detail,
          waiting: s.retail.waiting,
          guests: s.retail.visitors,
          renderWidth: canvas.width,
          renderHeight: canvas.height,
          geometries: r.info.memory.geometries,
          textures: r.info.memory.textures,
          heap: performance.memory?.usedJSHeapSize,
          weather: api.engine.atmosphere.state.weather,
          hour: round(api.engine.atmosphere.state.timeOfDay),
          triangles: r.info.render.triangles,
          calls: r.info.render.calls,
        };
        send.push(
          window.storeGalleryStep(
            step,
            film ? canvas.toDataURL('image/jpeg', 0.967) : null,
            shot ? canvas.toDataURL('image/png') : null,
          ),
        );
        last = step;
        drag = [0, 0];
      }
      const elapsed = () => api.getCentreStats().phase - start;
      async function hold(seconds, shot = '') {
        const t = elapsed();
        let saved = false;
        do {
          const snap = shot && !saved && elapsed() - t >= seconds * 0.4;
          await frame(snap ? shot : '');
          if (snap) saved = true;
        } while (elapsed() - t < seconds || (shot && !saved));
      }
      // Do not skip a RAF while Playwright dispatches a trusted browser event.
      async function during(promise) {
        let done = false,
          error;
        promise.then(
          () => (done = true),
          (e) => {
            done = true;
            error = e;
          },
        );
        for (let j = 0; !done; j++) {
          if (j > 600) throw Error('Browser input timed out');
          await frame();
        }
        if (error) throw error;
      }
      async function press(code, down = null) {
        await during(window.sendGalleryKey(code, down));
        if (down !== null && down !== keys.has(code)) throw Error('Missed ' + code);
      }
      const clamp = (x, m) => Math.min(m, Math.max(-m, x));
      function aim(yaw, pitch, speed = 0.077) {
        drag = [
          Math.round(-clamp(wrap(yaw - p.yaw) * 0.5, speed) / 0.0042),
          Math.round(-clamp((pitch - p.pitch) * 0.45, 0.024) / 0.0042),
        ];
        if (!drag[0] && !drag[1]) return;
        canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 0, clientY: 0, bubbles: true }));
        window.dispatchEvent(
          new MouseEvent('mousemove', { buttons: 1, clientX: drag[0], clientY: drag[1], bubbles: true }),
        );
        window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
      }
      async function turn(yaw, pitch) {
        for (let j = 0; j < 120; j++) {
          if (Math.abs(wrap(yaw - p.yaw)) < 0.0049 && Math.abs(pitch - p.pitch) < 0.0053) return;
          aim(yaw, pitch, Math.min(0.087, 0.025 + j * 0.011));
          await frame();
        }
        throw Error('Mouse look stalled');
      }
      const offsets = { KeyW: 0, KeyD: Math.PI / 2, KeyA: -Math.PI / 2, KeyS: Math.PI };
      async function walk(x, z, pitch = 0, code = 'KeyW') {
        const bearing = () => Math.atan2(p.x - x, p.z - z) + offsets[code];
        if (Math.hypot(x - p.x, z - p.z) < 0.236) return;
        await turn(bearing(), pitch);
        await press(code, true);
        let previous = Infinity,
          stuck = 0;
        for (let j = 0; j < 500; j++) {
          const d = Math.hypot(x - p.x, z - p.z);
          if (d < 0.356) break;
          if (previous - d < 0.001) stuck++;
          else stuck = 0;
          if (stuck > 18 || j === 499) throw Error('Blocked ' + JSON.stringify({ p, x, z }));
          previous = d;
          aim(bearing(), pitch, 0.055);
          await frame();
        }
        await press(code, false);
        if (Math.hypot(x - p.x, z - p.z) > 0.67) throw Error('Missed target ' + JSON.stringify({ p, x, z }));
      }
      async function lift(label, y) {
        await press('KeyE');
        const selector = document.querySelector('[data-residence-lift-selector]');
        if (!selector) throw Error('Missing floor menu at ' + JSON.stringify(p));
        const buttons = [...selector.querySelectorAll('button')];
        const index = buttons.findIndex((b) => b.textContent.trim().startsWith(label));
        if (index < 0) throw Error('No landing ' + label);
        for (let i = 0; i < buttons.length; i++) {
          const at = buttons.indexOf(document.activeElement);
          if (at < 0) throw Error('Lift menu lost focus');
          if (at === index) break;
          await press(at < index ? 'ArrowDown' : 'ArrowUp');
        }
        if (document.activeElement !== buttons[index]) throw Error('Wrong landing selected');
        await during(window.saveLiftMenu(label));
        await press('Enter');
        const t = elapsed();
        while (Math.abs(p.y - y) > 0.012) {
          if (elapsed() - t > 16) throw Error('Cabin did not reach ' + label);
          await frame();
        }
        await hold(0.98);
        if (!p.zone.endsWith(label)) throw Error('Lift is in ' + p.zone);
      }
      async function block(name, yaw, z) {
        await turn(yaw, -0.089);
        const before = p;
        await press('KeyW', true);
        await hold(1.13);
        const contact = p;
        await hold(0.31);
        await press('KeyW', false);
        if (Math.abs(contact.z - z) > 0.16 || Math.abs(p.z - contact.z) > 0.018 || Math.abs(before.z - p.z) < 0.28)
          throw Error('Missing stop at ' + name + ' ' + JSON.stringify({ before, contact, p }));
        stops.push({ name, before, contact, after: p });
      }
      async function carry(duration) {
        const before = p,
          t = elapsed();
        await hold(duration);
        const dist = Math.hypot(p.x - before.x, p.y - before.y, p.z - before.z);
        const rate = dist / (elapsed() - t);
        if (keys.size || Math.abs(rate - 0.61) > 0.015 || Math.abs(p.y - before.y) < 0.1)
          throw Error('Unexpected belt transfer ' + JSON.stringify({ before, p, rate }));
        rides.push({ before, after: p, rate, seconds: elapsed() - t });
      }
      try {
        for (const [action, ...args] of pathSteps) {
          op = action;
          if (action === 'check') {
            if (!p.zone.endsWith(args[0]) || Math.abs(p.y - args[1]) > 0.016)
              throw Error('Wrong floor ' + JSON.stringify(p));
            landings.push({index:Math.max(0,index-1),...p});
          } else if (action === 'look') {
            await turn(args[0], args[1]);
            await hold(film ? 0.61 : 0.257, args[2]);
          } else if (action === 'walk') await walk(...args);
          else if (action === 'block') await block(...args);
          else if (action === 'call') {
            await press('KeyE');
            await hold(args[0] ?? 3.14);
          } else if (action === 'lift') await lift(...args);
          else if (action === 'align') {
            if (Math.abs(p.z - args[0]) > 0.245) await walk(p.x + 0.81 * (args[1] ?? 1), args[0], 0.137);
            if (Math.abs(p.z - args[0]) > 0.291) throw Error('Lane alignment ' + JSON.stringify(p));
          } else if (action === 'carry') await carry(...args);
          else throw Error('Unknown action ' + action);
        }
      } finally {
        for (const code of keys) await window.sendGalleryKey(code, false);
        window.removeEventListener('keydown', key, true);
        window.removeEventListener('keyup', key, true);
        await Promise.all(send);
      }
      if (garden) {
        const bothWays = pathSteps.some(([op, floor]) => op === 'lift' && floor === 'L4') || pathSteps.some(s=>s[3]==='back-inside');
        if (crossings.length !== (bothWays ? 2 : 1) ||
            crossings.some((c, i) => c.outbound !== (i === 0) || c.closed == null))
          throw Error('Missing open, crossing or close ' + JSON.stringify(crossings));
      }
      if ((inbound || outbound) && (entries.length !== 1 || entries[0].inbound !== inbound || entries[0].closed == null))
        throw Error('Missing automatic open, pass or close ' + JSON.stringify(entries));
      if (outbound && (Math.abs(p.y - 0.16) > 0.015 || p.zone !== 'Lê Lợi' || Math.hypot(p.x + 98.5, p.z + 1) > 0.67))
        throw Error('Failed to reach street ' + JSON.stringify(p));
      if(inbound && (rides.length!==8 || landings.map(l=>l.zone.split(' ').at(-1)).join('/') !== 'L1/B1/B2/B1/L1/L2/L3/L4/L5/L5'))
        throw Error('Missing transfer ' + JSON.stringify(landings));
      return { frames: index, seconds: last.time, wallMs: last.wallMs, rides, stops, crossings, entries, landings };
    },
    { viewport, film, pathSteps },
  );
  if (!input.includes('+KeyW') || next !== result.frames || !planned.every((id) => shots[id]))
    throw Error('Missing inputs, frames or stills');
  log('Walk complete', next, result.seconds);
  return { ...result, shots, input };
}
