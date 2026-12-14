import path from 'node:path';

// Fresh, disposable browser storage only. Use a V3 pose taken from a
// verified gallery walk to reach the lift concourse without touching a
// player's own progress. All saves after this fixture use the game UI.
const saveKey = 'scammaze_save_v3';
export function resumeFixture(base) {
  // Walk trace on 2026-12-14, MÚI approach. The yaw is reduced modulo 2π.
  const where = { x: -19.54171, y: 6.52, z: 5.03982, yaw: 0.0973853, pitch: -0.0896 };
  const save = {
    formatVersion: 3,
    contentVersion: 'ch1-last-submission-4',
    chapterId: 'chapter-1',
    sceneId: 'apartment',
    savedAt: new Date().toISOString(),
    progress: {
      checkpointId: 'start',
      // Match the game's played V3 save. A blank action list runs the
      // chapter-opening cinematic before placing the returning player.
      actions: [{ type: 'START_CHAPTER' }],
      playerPose: {
        position: [where.x + 509.5, where.y, where.z - 33],
        yaw: where.yaw,
        placement: { version: 1, space: 'saigon', pitch: where.pitch },
      },
    },
  };
  return {
    cookies: [],
    origins: [{ origin: base, localStorage: [{ name: saveKey, value: JSON.stringify(save) }] }],
  };
}

export async function verifyResume(page, base, destination, log) {
  const openMenu = page.getByTestId('main-menu-scale'),
    room = page.getByTestId('room-chapter-page');
  const menuEntry = page
    .locator('nav button')
    .filter({ hasText: /continue|tiếp tục/i })
    .first();
  const shot = (key) => page.screenshot({ path: path.join(destination, key + '.png'), timeout: 65000 });
  const read = async () =>
    page.evaluate((key) => {
      const packet = JSON.parse(localStorage.getItem(key));
      const p = packet?.progress.playerPose;
      const started = packet?.progress.actions?.some(({ type }) => type === 'START_CHAPTER');
      return { position: p?.position, yaw: p?.yaw, placement: p?.placement, time: packet?.savedAt, started };
    }, saveKey);
  const raf = async (count) =>
    page.evaluate(async (n) => {
      while (n-- > 0) await new Promise((r) => requestAnimationFrame(r));
    }, count);
  async function entering(label) {
    await openMenu.waitFor({ state: 'visible', timeout: 170000 });
    await menuEntry.waitFor({ state: 'visible', timeout: 46000 });
    if (!(await menuEntry.isEnabled())) throw Error('Continue is not active');
    log(label, 'menu', await menuEntry.innerText());
    await shot(label + '-menu');
    await menuEntry.click({ timeout: 70000 });
    await room.waitFor({ state: 'visible', timeout: 220000 });
    log(label, 'room layer visible');
    await openMenu.waitFor({ state: 'hidden', timeout: 50000 });
    // The loading curtain stays until the saved exterior frame is ready.
    const intro = page.getByTestId('chapter-intro');
    await page.waitForFunction(() => !document.querySelector('[data-testid="loading-screen"]'), null, {
      timeout: 260000,
      polling: 1000,
    });
    // The cinematic ignores input during the voice hold. A fixed number
    // of frames expires early on some repeat runs, before the hint exists.
    for (let j = 0; j < 12; j++) {
      await raf(2);
      await page.waitForFunction(
        () => {
          const root = document.querySelector('[data-testid="chapter-intro"]');
          return !root || !!root.querySelector('[data-testid="chapter-intro-hint"], button:enabled');
        },
        null,
        { timeout: 130000, polling: 350 },
      );
      if (!(await intro.isVisible())) break;
      log(label, 'intro ready', j + 1);
      await intro.click({ timeout: 35000 });
    }
    await intro.waitFor({ state: 'hidden', timeout: 55000 });
    await raf(15);
    await shot(label + '-scene');
    log(label, 'scene', await page.evaluate(() => document.body.innerText.slice(0, 250)));
  }
  async function leave(label) {
    await page.keyboard.press('Escape');
    const dialog = page.locator('[aria-labelledby="prologue-pause-heading"]');
    await dialog.waitFor({ state: 'visible', timeout: 35000 });
    await shot(label + '-pause');
    const leave = dialog.getByRole('button').last();
    log(label, 'return', await leave.innerText());
    await leave.click({ timeout: 45000 });
    await openMenu.waitFor({ state: 'visible', timeout: 150000 });
    const saved = await read();
    log(label, 'saved', JSON.stringify(saved));
    return saved;
  }
  const distance = (a, b) => Math.hypot(...a.position.map((v, j) => v - b.position[j]));
  try {
    await page.goto(base + '/', { waitUntil: 'domcontentloaded', timeout: 120000 });
    const initial = await read();
    log('V3 fixture', JSON.stringify(initial));
    await entering('fixture');
    await page.keyboard.down('w');
    try {
      await raf(5);
    } finally {
      await page.keyboard.up('w');
    }
    await raf(5);
    await shot('walked');
    const one = await leave('fixture');
    if (
      !one.started ||
      !one.position ||
      one.placement?.space !== 'saigon' ||
      Math.abs(one.position[1] - initial.position[1]) > 0.014 ||
      distance(one, initial) < 0.065 ||
      one.time === initial.time
    )
      throw Error('No new player-authored floor pose');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    await entering('continue');
    const two = await leave('continue');
    if (
      !two.started ||
      !two.position ||
      two.placement?.space !== 'saigon' ||
      distance(one, two) > 0.033 ||
      Math.abs(one.yaw - two.yaw) > 0.02 ||
      Math.abs(one.placement.pitch - two.placement.pitch) > 0.02 ||
      two.time === one.time
    )
      throw Error('Resume mismatch');
    return { initial, one, two, move: distance(one, initial), drift: distance(one, two) };
  } catch (err) {
    log(
      'Visible UI',
      await page.evaluate(() => document.body.innerText.slice(0, 760)).catch(() => '<page unavailable>'),
    );
    await shot('stopped').catch(() => {});
    throw err;
  }
}
