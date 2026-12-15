#!/usr/bin/env node
/**
 * Runs against the game's /saigon entry. Point BASE at a Vite preview with
 * the revision being measured. Use a fresh directory for every run.
 *
 *   node scripts/qa-saigon-centre.mjs --software --out=/tmp/saigon-1
 *   node scripts/qa-saigon-centre.mjs --mode=route --width=406 --height=230
 *   node scripts/qa-saigon-centre.mjs --mode=mall --film --width=1600 --height=900
 *   node scripts/qa-saigon-centre.mjs --mode=lift --width=960 --height=540
 *   node scripts/qa-saigon-centre.mjs --mode=ride
 *   node scripts/qa-saigon-centre.mjs --mode=entranceprofile --width=960 --height=540
 *   Use --views=day,oblique,rain for a subset.
 *   Repeat with --match=/path/to/first/report.json to replay the recorded lens and exposure.
 *   node scripts/qa-saigon-centre.mjs --mode=l1 --film --width=1600 --height=900
 *   node scripts/qa-saigon-centre.mjs --mode=l1 --probe --software --width=416 --height=234
 */
import fs from 'node:fs';
import path from 'node:path';
import { cpus, platform, release } from 'node:os';
import { parseArgs } from 'node:util';
import { diningPath, diningSpawn, diningViews } from './qa-saigon-dining.mjs';
import { familyPath, familySpawn, familyViews, trackPath } from './qa-saigon-family.mjs';
import { walkB2 } from './qa-saigon-b2.mjs';
import { gallerySpawn, walkGallery } from './qa-saigon-gallery.mjs';
import { gardenPath, gardenSpawn, gardenViews, terracePath, terraceSpawn } from './qa-saigon-garden.mjs';
import { resumeFixture, verifyResume } from './qa-saigon-resume.mjs';
import { liftPath, liftSpawn, mallPath, mallSpawn } from './qa-saigon-mall.mjs';
import { walkL1 } from './qa-saigon-l1.mjs';

const { values: opt } = parseArgs({
  options: {
    mode: { type: 'string', default: 'benchmark' },
    out: { type: 'string', default: 'saigon-centre-' + Date.now() },
    software: { type: 'boolean' },
    match: { type: 'string' },
    views: { type: 'string' },
    control: { type: 'boolean' },
    film: { type: 'boolean' },
    probe: { type: 'boolean' },
    width: { type: 'string', default: '800' },
    height: { type: 'string', default: '450' },
  },
});
const mode = opt.mode,
  base = new URL(process.env.BASE || 'http://127.0.0.1:4173').origin;
const width = Number(opt.width),
  height = Number(opt.height);
if (!['benchmark', 'route', 'ride', 'survey', 'l1', 'b2', 'b2profile', 'gallery', 'galleryprofile', 'garden', 'gardenprofile', 'terrace', 'dining', 'diningprofile', 'track', 'family', 'familyprofile', 'resume', 'mall', 'lift', 'entranceprofile'].includes(mode)) throw Error('Unknown mode');
if (opt.probe && (mode !== 'l1' || opt.film)) throw Error('Run L1 collision probes separately from the film');
if (![width, height].every((x) => Number.isInteger(x) && x >= 180 && x <= 3840)) throw Error('Invalid viewport');
const approach = [-79.9, 0.16, -1.6, -1.6852, 0.042];
// Diagnostic positions are in mall coordinates. Use the same named subset on
// both builds. An exterior cut can hydrate thousands of unrelated city draws,
// so preserve view order and report which views were actually collected.
const optics = {
  entranceprofile: [
    ['le-loi', -88, 0.16, -1.33, -1.608, 0.142, 26, 13, 'clear', 5],
    ['day', ...approach, 14, 13, 'clear', 5],
    ['oblique', -81.85, 0.16, 7.1, -0.69, 0.12, 12, 13, 'clear', 5],
    ['outbound', -67.2, 0.72, 2.48, 1.095, -0.035, 14, 13, 'clear', 5],
    ['evening', ...approach, 14, 18, 'clear', 5],
    ['night', ...approach, 12, 21, 'clear', 5],
    ['rain', ...approach, 14, 13, 'monsoon', 5],
  ],
}[mode];
const selected = opt.views?.split(',');
if (selected && (!optics || new Set(selected).size !== selected.length ||
    selected.some(id => !optics.some(view => view[0] === id)))) throw Error('Unknown or duplicate view');
if (opt.match && !optics) throw Error('Only optical diagnostics can replay camera settings');
const reference = opt.match ? JSON.parse(fs.readFileSync(opt.match, 'utf8')) : null;
if (reference && (!reference.complete || reference.mode !== mode ||
    reference.viewport?.[0] !== width || reference.viewport?.[1] !== height))
  throw Error('Expected a complete matching profile at the same resolution');
const destination = path.resolve(opt.out);
if (fs.existsSync(destination) && fs.readdirSync(destination).length)
  throw Error('Choose an empty capture directory');
fs.mkdirSync(destination, { recursive: true });
const out = path.join(destination, mode),
  stamp = Date.now();
const log = (...a) => console.log(((Date.now() - stamp) * 0.001).toFixed(2), ...a);
const playback = mode === 'ride' || mode === 'route';
const entry = '/saigon?debug=1&hud=0&perf=1&perfTrace=1&perfHud=0';
const b2Spawn = '&t=482.65,-21.15&ty=-9.08&yaw=1.57&pitch=.025';
const starts = {
  b2: b2Spawn,
  b2profile: b2Spawn,
  track: familySpawn,
  dining: diningSpawn,
  diningprofile: diningSpawn,
  family: familySpawn,
  familyprofile: familySpawn,
  mall: mallSpawn,
  entranceprofile: '&t=421.5,-34.33&ty=.16&yaw=-1.608&pitch=.142',
  lift: liftSpawn,
  gallery: gallerySpawn,
  galleryprofile: gallerySpawn,
  garden: gardenSpawn,
  gardenprofile: '&t=482.8,-21.14&ty=16.92&yaw=-1.45&pitch=-.02',
  terrace: terraceSpawn,
  ride: '&t=489.5,-22.27&ty=.72&yaw=-1.57&pitch=.18',
  l1: '&t=411,-34&ty=0.17&yaw=-1.66&pitch=0.21',
  route: '&t=411,-34&ty=0.17&yaw=-1.57&pitch=0.08',
};
const walks = { mall: mallPath, lift: liftPath, dining: diningPath, track: trackPath, family: familyPath, garden: gardenPath, terrace: terracePath };
const profiles = { diningprofile: diningViews, familyprofile: familyViews, gardenprofile: gardenViews };
if ((profiles[mode] || optics) && opt.film) throw Error('Fixed camera profiles cannot record a walk');
const query = starts[mode] ?? '&t=406,-34&ty=0.17&yaw=-1.57&pitch=0.08';
const url = mode === 'resume' ? base + '/' : base + entry + query + '&hour=13&weather=clear';
const playwright = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const chromium = playwright.chromium ?? playwright.default.chromium;
const args = opt.software
  ? [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--no-zygote',
      '--single-process',
      '--in-process-gpu',
      '--enable-precise-memory-info',
      '--disable-features=UseSkiaRenderer,CanvasOopRasterization',
      '--disable-accelerated-2d-canvas',
      '--renderer-process-limit=1',
      '--js-flags=--max-old-space-size=1472',
    ]
  : ['--enable-precise-memory-info'];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args });
const report = {
  mode,
  url,
  date: new Date().toISOString(),
  browser: browser.version(),
  args,
  platform: platform(),
  os: release(),
  cpu: cpus()[0]?.model,
  viewport: [width, height],
  errors: [],
  samples: {},
};
try {
  const storageState = mode === 'resume' ? resumeFixture(base) : undefined;
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, storageState });
  const page = await ctx.newPage();
  const error = (...msg) => {
    report.errors.push(msg.join(' '));
    log(...msg);
  };
  page.on('console', (m) => {
    if (m.type() === 'error' || (m.type() === 'warning' && m.text().includes('Saigon Centre')) || /THREE.WebGLProgram: Shader Error/.test(m.text())) error(m.text().slice(0, 1200));
  });
  page.on('pageerror', (m) => error('Error', m.stack?.slice(0, 640)));
  page.on('crash', () => error('CRASH'));
  const source = (r) => {
    const u = new URL(r.url());
    return u.origin + u.pathname;
  };
  page.on('requestfailed', (r) => error(r.failure()?.errorText, source(r)));
  page.on('response', (r) => {
    if (r.status() >= 400) error('HTTP', r.status(), source(r));
  });
  if (mode === 'resume') report.resume = await verifyResume(page, base, destination, log);
  else await runEngine(page);
  report.complete = true;
} finally {
  fs.writeFileSync(path.join(destination, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close().catch(() => {});
}

async function runEngine(page) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(
    () =>
      window.__saigonEngine?.engine &&
      window.__saigonWorld &&
      (!window.__saigonEngine.performance ||
        window.__saigonEngine.performance
          .report()
          .marks.some((m) => m.label === 'first expansion update after spawn preparation')),
    null,
    { timeout: 190000, polling: 500 },
  );
  report.readyMs = Date.now() - stamp;
  report.renderer = await page.evaluate(() => {
    const gl = window.__saigonEngine.engine.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      vendor: gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR),
      name: gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      timerQueries: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
    };
  });
  log('player ready', report.browser, report.renderer.name);

  if (opt.film && playback) {
    const dir = path.join(destination, 'frames');
    fs.mkdirSync(dir);
    let index = 0;
    await page.exposeFunction('takeCentreFrame', (image, time) => {
      if (!image.startsWith('data:image/jpeg;base64,') || !Number.isFinite(time)) throw Error('Invalid frame');
      const name = String(index++).padStart(6, '0') + '.jpg';
      fs.writeFileSync(path.join(dir, name), Buffer.from(image.split(',')[1], 'base64'));
      fs.appendFileSync(path.join(dir, 'time.csv'), [name, time.toFixed(5), Date.now() - stamp].join(',') + '\n');
    });
  }
  const collect = async ([id, x, y, z, yaw, pitch, n, hour, weather, samples]) => {
    // Reproduce only the optical settings of the first run. No reference image
    // or world objects are loaded into the browser. Traffic and NPCs run live.
    const match = reference?.samples[id]?.optics;
    if (reference && (!match || !Number.isFinite(match.exposure) ||
        Math.abs(match.eye[1] - y - 1.62) > 0.005)) throw Error('Invalid reference camera ' + id);
    const s = await page.evaluate(
      async ({ x, y, z, yaw, pitch, n, hour, weather, samples, optical, match }) => {
        let w = window.__saigonWorld,
          api = window.__saigonEngine,
          e = api.engine,
          r = e.renderer,
          initial = r.info.render.frame,
          frames = [],
          last = performance.now();
        // Software rendering normally caps the buffer at 720p. As for the
        // walk driver, render diagnostic stills at native pixels before the
        // first warm-up frame. Never stretch or resample the recorded canvas.
        const runtimeDpr = r.getPixelRatio();
        if (optical && runtimeDpr !== 1) r.setPixelRatio(1);
        const prior = e.scene.onBeforeRender;
        if (match) {
          // The standing camera breathes +/- 4 mm and auto-adapts between
          // presets. Lock those two values at the previous capture's sample.
          e.scene.onBeforeRender = function (renderer, scene, camera, target) {
            prior.call(this, renderer, scene, camera, target);
            if (camera !== e.camera || renderer !== r) return;
            camera.position.y = match.eye[1];
            camera.updateMatrixWorld();
            renderer.toneMappingExposure = match.exposure;
            if (e.postPass && e.composer) e.postPass.uniforms.uExposure.value = match.exposure;
          };
        }
        if (x != null) w.setPos(x + 509.5, y, z - 33, yaw, pitch);
        if (hour != null) w.setTime(hour);
        // Freeze the chosen weather, including wetness, for comparable diagnostic views.
        if (weather && optical) e.atmosphere.setWeather(weather, { immediate: true });
        else if (weather) w.setWeather(weather);
        const frame = () => new Promise((done) => requestAnimationFrame(done));
        do {
          await frame();
          let now = performance.now();
          frames.push(+(now - last).toFixed(1));
          last = now;
        } while (
          (frames.length < (n || 5) || r.info.render.frame <= initial + 2 || api.getCentreStats?.().queued >= 0 ||
            api.getCentreStats?.()?.retail?.waiting > 0) &&
          frames.length < 150
        );
        const read = [],
          gl = r.getContext(),
          px = new Uint8Array(4),
          flush = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        if (samples) {
          flush();
          last = performance.now();
          for (let i = 0; i < samples; i++) {
            await frame();
            flush();
            let now = performance.now();
            read.push({ ms: +(now - last).toFixed(2), calls: r.info.render.calls, tri: r.info.render.triangles });
            last = now;
          }
        }
        const stats = api.getCentreStats?.(),
          pic = optical ? r.domElement.toDataURL('image/png') : r.domElement.toDataURL('image/jpeg', 0.96);
        if (match) e.scene.onBeforeRender = prior;
        return {
          state: w.getState(),
          optics: optical ? {
            runtimeDpr,
            captureDpr: r.getPixelRatio(),
            eye: e.camera.position.toArray(),
            view: e.camera.matrixWorldInverse.toArray(),
            projection: e.camera.projectionMatrix.toArray(),
            exposure: r.toneMappingExposure,
            toneMapping: r.toneMapping,
            colorSpace: r.outputColorSpace,
            rain: e.atmosphere.state.rainIntensity,
            wetness: e.atmosphere.state.wetness,
            cloud: e.atmosphere.skyMat.uniforms.uCloudCover.value,
          } : undefined,
          calls: r.info.render.calls,
          tri: r.info.render.triangles,
          view: [r.domElement.width, r.domElement.height],
          fov: e.camera.fov,
          memory: r.info.memory,
          heap: performance.memory?.usedJSHeapSize,
          stats,
          frames,
          read,
          readMean: read.length ? read.reduce((a, b) => a + b.ms, 0) / read.length : undefined,
          perf: api.getRenderStats(),
          pic,
        };
      },
      { x, y, z, yaw, pitch, n, hour, weather, samples, optical: Boolean(optics), match },
    );
    const { pic, ...data } = s;
    report.samples[id] = data;
    if (optics) {
      if (match) {
        const same = (a,b) => a.length === b.length && a.every((value,i) => Math.abs(value - b[i]) < 1e-7);
        const first = reference.samples[id];
        const keys = ['exposure', 'toneMapping', 'colorSpace', 'rain', 'wetness', 'cloud'];
        if (first.fov !== s.fov || first.state.timeOfDay !== hour || first.state.weather !== weather ||
            !same(match.view, s.optics.view) || !same(match.projection, s.optics.projection) ||
            keys.some(key => s.optics[key] !== match[key])) throw Error('Camera or light mismatch ' + id);
        report.matched = true;
      }
      if (s.optics.captureDpr !== 1 || s.view[0] !== width || s.view[1] !== height || !pic.startsWith('data:image/png;base64,') ||
          pic.length < 10000 || s.state.weather !== weather || s.state.timeOfDay !== hour ||
          s.stats.queued >= 0 || s.stats.retail?.waiting > 0) throw Error('Unsettled capture ' + id + ' at ' + s.view.join('x') + ' ' + s.state.weather + ' ' + s.state.timeOfDay + 'h');
      fs.writeFileSync(out + '-' + id + '.png', Buffer.from(pic.split(',')[1], 'base64'));
    } else if (pic.length > 10000) fs.writeFileSync(out + '-' + id + '.jpg', Buffer.from(pic.split(',')[1], 'base64'));
    else await page.screenshot({ path: out + '-' + id + '.jpg', quality: 94, timeout: 90000 });
    log(
      id,
      JSON.stringify([
        s.state.feet,
        s.calls,
        s.tri,
        s.stats?.detail,
        s.frames.length,
        s.readMean,
        pic.length,
        s.stats?.labels,
        s.stats?.enclosed,
      ]),
    );
    fs.writeFileSync(out + '-' + id + '.json', JSON.stringify(data, null, 2));
  };

  if (mode === 'l1')
    report.walk = await walkL1(page, destination, { film: opt.film, probe: opt.probe, viewport: report.viewport, log });
  else if (mode === 'b2') report.walk = await walkB2(page, destination, { film: opt.film, viewport: report.viewport, log });
  else if (mode === 'gallery') report.walk = await walkGallery(page, destination, { film: opt.film, viewport: report.viewport, log });
  else if (walks[mode]) report.walk = await walkGallery(page, destination, {
    film: opt.film, viewport: report.viewport, log, pathSteps: walks[mode],
  });
  else if (profiles[mode]) {
    for (const pose of profiles[mode]) await collect([...pose, 13, 'clear', 5]);
  }
  else if (optics) {
    report.views = optics.filter(([id]) => !selected || selected.includes(id)).map(([id]) => id);
    for (const view of optics) if (report.views.includes(view[0])) await collect(view);
  }
  else if (mode === 'galleryprofile') {
    // Camera cuts only. Read back after warmup, with a matched viewport, lighting and field of view.
    for (const [id, x, y, z, yaw, pitch, settle] of [
      ['handbags', -6.28, -4.28, 4.74, -.7, -.09, 26],
      ['lip', -11.5, -4.28, 4.91, -2.85, -.23, 10],
      ['optics', -14.47, -4.28, 4.84, .06, -.05, 9],
      ['crossing', -20.2, -4.28, 10.87, -.87, -.04, 10],
      ['well', -1.79, 6.52, 11.78, 2.72, -.22, 30],
      ['fashion', -15.91, 6.52, 5.37, -.99, -.04, 10],
      ['watch', -20.43, 6.52, 4.67, .03, -.14, 10],
    ]) await collect([id, x, y, z, yaw, pitch, settle, 13, 'clear', 8]);
  }
  else if (mode === 'b2profile') {
    // Fixed sight lines from the input trace. This diagnostic deliberately cuts between poses.
    for (const [id, x, z, yaw, pitch, settle] of [
      ['turn', -26.85, 11.85, -0.8492, -0.038, 45],
      ['aisle', -22.61697, 11.84261, -0.4334, -0.0506, 7],
      ['queue', -17.06911, -0.57384, 0.5578, -0.0842, 8],
      ['seats', -13.33811, 4.72739, -2.042, -0.248, 8],
    ]) await collect([id, x, -9.08, z, yaw, pitch, settle, 13, 'clear', 5]);
  }
  else if (playback) await route(page, collect);
  else {
    const poses =
      mode === 'survey'
        ? [
            ['atrium', -5, 0.72, 31, 0.16, 0.6, 4],
            ['lantern', -12, 0.72, 17, -2.65, 1, 4],
            ['rail', 1, 11.72, 28, 0.77, -0.5, 4],
            ['steps', -20, 0.72, 10.8, -1.55, 0.24, 4],
            ['lifts', -23, 6.52, 12, 1.57, 0.03, 5],
            ['hall', -1, -9.08, 29, 0.5, 0.09, 4],
            ['top', -6, 22.12, 10, -2.92, -0.27, 4],
            ['passage', -8, 16.92, 32, 0, -0.18, 5],
            ['pasteur', -79, 0.17, 50.1, 1.03, 0.46, 7, 19],
            ['cut', -94, 0.17, 27, -1.95, 0.48],
          ]
        : [
            ['street', null, null, null, null, null, 6, 13, 'clear', 9],
            ['gate', -78, 0.16, 2.5, -1.05, 0.1, 4, 13, 'clear', 6],
            ['deep', -23, opt.control ? 0.16 : 0.72, 12, 1.57, 0.03, 4, 13, 'clear', 6],
          ];
    for (const pose of poses) await collect(pose);
  }
}

/** Drive the public first-person route using only mouse drag, movement keys,
 * the call button and floor selector. Read the diagnostic handle for feedback.
 * The single pose in the URL is the starting point across the street. */
async function route(page, collect) {
  const file = out + '-walk.jsonl';
  const step = async (action, ...args) => {
    const result = await page.evaluate(
      async ({ action, args }) => {
        const world = window.__saigonWorld,
          api = window.__saigonEngine,
          canvas = api.engine.renderer.domElement;
        const state = () => {
          const s = world.getState();
          return {
            x: s.feet.x - 509.5,
            z: s.feet.z + 33,
            y: s.feet.y,
            yaw: s.yaw,
            pitch: s.pitch,
            zone: s.zone.zone,
          };
        };
        const key = (code, down) =>
          window.dispatchEvent(
            new KeyboardEvent(down ? 'keydown' : 'keyup', {
              code,
              repeat: false,
              bubbles: true,
              cancelable: true,
            }),
          );
        const press = (code) => {
          key(code, true);
          key(code, false);
        };
        function look(yaw, pitch) {
          const s = state();
          const delta = Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw));
          canvas.dispatchEvent(new MouseEvent('mousedown', { button: 0, clientX: 0, clientY: 0, bubbles: true }));
          window.dispatchEvent(
            new MouseEvent('mousemove', {
              buttons: 1,
              clientX: Math.round(-delta / 0.0042),
              clientY: Math.round((s.pitch - pitch) / 0.0042),
            }),
          );
          window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
        }
        const samples = [],
          start = performance.now();
        const frame = async () => {
          await new Promise((done) => requestAnimationFrame(done));
          if (window.takeCentreFrame)
            await window.takeCentreFrame(canvas.toDataURL('image/jpeg', 0.94), api.getCentreStats().phase);
          let s = state(),
            r = api.engine.renderer.info.render;
          samples.push([
            +(performance.now() - start).toFixed(1),
            +s.x.toFixed(3),
            +s.y.toFixed(4),
            +s.z.toFixed(3),
            +s.yaw.toFixed(3),
            +s.pitch.toFixed(3),
            r.calls,
            r.triangles,
          ]);
          return s;
        };
        const idle = async (n) => {
          const t = api.getCentreStats().phase;
          for (let j = 0; j < n || (n > 15 && api.getCentreStats().phase - t < 1.24 && j < 620); j++)
            await frame();
        };
        const before = state();
        let error = null;
        try {
          if (action === 'walk') {
            const [x, z, pitch = 0, radius = 0.178, run = true] = args;
            let s = state(),
              last = Infinity,
              stall = 0,
              fast = false,
              forward = false;
            for (let i = 0; i < 2000; i++) {
              const dx = x - s.x,
                dz = z - s.z,
                d = Math.hypot(dx, dz);
              if (d < radius) break;
              if (last - d < 0.003) stall++;
              else stall = 0;
              if (stall > 24 || i === 1999)
                throw Error('Blocked on walk to ' + [x, z] + ' missing ' + d.toFixed(3));
              last = d;
              const want = run && d > 0.85;
              if (want !== fast) {
                key('ShiftLeft', want);
                fast = want;
              }
              look(Math.atan2(-dx, -dz), pitch);
              if (!forward) {
                key('KeyW', true);
                forward = true;
              }
              s = await frame();
            }
          } else if (action === 'look') {
            look(...args);
            await idle(2);
          } else if (action === 'wait') await idle(args[0]);
          else if (action === 'interact') {
            press('KeyE');
            await idle(1);
          } else if (action === 'choose') {
            press('KeyE');
            await idle(1);
            const dialog = document.querySelector('[data-residence-lift-selector]');
            if (!dialog) throw Error('No passenger lift selector');
            const buttons = [...dialog.querySelectorAll('button')];
            const to = buttons.findIndex((b) => b.textContent.trim().startsWith(args[0]));
            if (to < 0) throw Error('Missing ' + args[0] + ' in ' + dialog.innerText);
            const n = to - buttons.indexOf(document.activeElement);
            for (let j = 0; j < Math.abs(n); j++) press(n > 0 ? 'ArrowDown' : 'ArrowUp');
            press('Enter');
            await idle(1);
          } else if (action === 'height') {
            const [y, max = 3600] = args;
            for (let i = 0; i < max; i++) {
              if (Math.abs((await frame()).y - y) < 0.015) break;
              if (i === max - 1) throw Error('Height not reached ' + y);
            }
          } else if (action === 'verify') {
            const [label, y] = args;
            const pos = await frame();
            if (!pos.zone.endsWith(label) || Math.abs(pos.y - y) > 0.16) throw Error('Landing mismatch ' + label);
          }
        } catch (e) {
          error = String(e);
        } finally {
          key('KeyW', false);
          key('ShiftLeft', false);
        }
        return { action, args, before, after: state(), error, stats: api.getCentreStats(), samples };
      },
      { action, args },
    );
    fs.appendFileSync(file, JSON.stringify(result) + '\n');
    const { x, y, z, zone } = result.after;
    log(
      action,
      args.join(' '),
      [x, y, z].map((a) => +a.toFixed(2)).join(','),
      zone,
      result.samples.length,
      result.error || '',
    );
    if (result.error) {
      await collect(['blocked', null, null, null, null, null, 3]);
      throw Error(result.error);
    }
  };
  const walk = (...a) => step('walk', ...a),
    look = (...a) => step('look', ...a),
    idle = (n) => step('wait', n);
  const shot = async (id, yaw, pitch = 0) => {
    await look(yaw, pitch);
    await collect([id, null, null, null, null, null, 3]);
  };
  await page.keyboard.press('Shift');
  if (mode === 'ride') {
    await walk(-17.82, 10.73);
    await walk(-16.79, 10.73, 0.24);
    await step('height', 6.52, 8000);
    await idle(18);
    await walk(-2.31, 10.73);
    await step('verify', 'L2', 6.52);
    await shot('escalator-arrival', 1.59, -0.34);
    return;
  }
  const floors = [-9.08, -4.28, 0.72, 6.52, 11.72, 16.92, 22.12],
    names = ['B2', 'B1', 'L1', 'L2', 'L3', 'L4', 'L5'];
  if (mode === 'route') {
    await shot('approach', -1.57, 0.17);
    await walk(-79.9, -1.6, 0.12);
    await walk(-74.72, -0.94, 0.045);
    await walk(-70.3, 0.58);
    await step('verify', 'L1', 0.72);
    await walk(-65.9, 3.5);
    await walk(-54.78, 3.5);
    await walk(-28.34, 2.75);
    await walk(-25.68, 6.45);
    await walk(-25.68, 11.85);
  }
  await walk(-26.85, 11.85);
  await shot('call', Math.PI / 2, 0.06);
  await step('interact');
  await idle(24);
  await walk(-30.07, 11.85, 0, 0.17, false);
  await shot('cabin', -Math.PI / 2, -0.09);
  await step('choose', 'B2');
  await step('height', -9.08);
  await idle(25);
  await walk(-25.55, 11.85);
  await step('verify', 'B2', -9.08);
  await shot('B2', -2.14, 0.015);

  await walk(-22.54, 19.72);
  await walk(-13.45, 22.65);
  await walk(-11.77, 22.65);
  await walk(3.25, 22.65, 0.25);
  await step('verify', 'B1', -4.28);
  await shot('B1', 1.63, 0.01);
  await walk(3.75, 18.72);
  await walk(-18.96, 18.72);
  await walk(-18.96, 10.73);
  for (let i = 2; i <= 6; i++) {
    await walk(-17.88, 10.73, 0.17);
    await walk(-2.15, 10.73, 0.21);
    await step('verify', names[i], floors[i]);
    await walk(-1.8, 12.97);
    await shot(names[i], 2.91, i === 2 ? 0.72 : -0.08);
    if (i < 6) {
      await walk(-2.03, 5.04);
      await walk(-18.96, 5.04);
      await walk(-18.96, 10.73);
    }
  }
}
