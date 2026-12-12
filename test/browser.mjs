// Run at the user's browser boundary as well as in the deterministic simulation.
import { withBrowser } from '../tools/browser.mjs';
import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await mkdir('.cache/checks', { recursive: true });
const sourceMovie = 'dist/Echo-Below-Trailer.mp4';
const tick = (page, n = 1, delta = 60) =>
  page.evaluate(
    ([n, delta]) => {
      for (let i = 0; i < n; i++)
        window.tickFrame((window.now = (window.now || performance.now()) + delta));
    },
    [n, delta]
  );
async function click(page, selector, touch = false) {
  const rect = await page.locator(selector).boundingBox();
  assert(rect, 'Invisible ' + selector);
  const { x, y, width, height } = rect;
  const px = x + width / 2,
    py = y + height / 2;
  if (touch) await page.touchscreen.tap(px, py);
  else await page.mouse.click(px, py);
}
const shot = (page, id) => page.screenshot({ path: '.cache/checks/' + id + '.png' });
const state = (page) => page.evaluate(() => mode);
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('echo-below-v1')));
const until = (page, f) => page.waitForFunction(f, undefined, { polling: 120, timeout: 60000 });
const digest = (buffer) => createHash('sha256').update(buffer).digest('hex');

async function testEncoder(page) {
  const { base64, codec, packets } = await page.evaluate(async () => {
    const w = 640,
      h = 360;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false }),
      writer = await videoWriter(w, h, 24);
    try {
      for (let i = 0; i < 12; i++) {
        const t = 8 + i / 24;
        filmOverlay(ctx, t, cut(t));
        await writer.add(canvas, i);
      }
      const track = await writer.finish(),
        audio = await encodeMusic(soundtrack().subarray(0, 24000), 48000);
      const file = new Blob(muxMP4(track, audio, w, h, 24), { type: 'video/mp4' });
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(file);
      });
      return { base64, codec: track.codec, packets: track.packets.length };
    } finally {
      writer.close();
    }
  });
  assert.equal(packets, 12);
  await writeFile('.cache/checks/export.mp4', Buffer.from(base64, 'base64'));
  console.log('Browser MP4 export', codec, packets, 'packets');
}
async function subtitles(page) {
  const seek = async (seconds) => {
    await page.locator('#timeline').evaluate((el, n) => {
      el.value = n;
      el.dispatchEvent(new Event('input'));
    }, seconds);
    await tick(page);
  };
  await seek(4.41);
  assert.equal(await page.locator('#caption').textContent(), '回收员，能听见吗？');
  await click(page, '#captions');
  assert.equal(await page.locator('#caption').textContent(), 'Recovery, do you copy?');
  await seek(13.14);
  assert.equal(await page.locator('#caption').textContent(), "We're running out of air.");
  await click(page, '#captions');
  assert(await page.locator('#caption').isHidden());
  await click(page, '#captions');
  await seek(23.17);
  assert(await page.locator('#caption').isHidden());
}
async function nativeFilm(page) {
  await click(page, '#showfilm');
  await until(page, () => !document.getElementById('movie').hidden);
  await until(page, () => document.getElementById('movie').currentTime > 0.2);
  await click(page, '#toggleFilm');
  assert(await page.locator('#movie').evaluate((video) => video.paused));
  await subtitles(page);
  const downloaded = page.waitForEvent('download');
  await click(page, '#export');
  const download = await downloaded;
  assert.equal(download.suggestedFilename(), 'Echo-Below-Trailer.mp4');
  assert.equal(digest(await readFile(await download.path())), digest(await readFile(sourceMovie)));
  await click(page, '#back');
  assert(await page.locator('#home').isVisible());
  console.log('Companion movie playback, pause, download and checksum passed');
}
async function desktop(page, check) {
  await page.locator('#cover').evaluate((img) => img.decode());
  const gpu = await page.evaluate(
    () => !!renderer.gl && !!renderer.surfaces && Object.keys(renderer.surfaces).length
  );
  assert.equal(gpu, 12);
  assert.equal(await page.evaluate(() => renderer.equipment?.length), 16);
  await tick(page);
  await shot(page, 'home');
  await click(page, '#chapters');
  assert.equal(await page.locator('#panel button:disabled').count(), 5);
  await click(page, '#panel button:last-child');
  await click(page, '#begin');
  await tick(page, 2);
  assert.equal(await state(page), 'play');
  const audio = await page.evaluate(async () => {
    const voice = await mixer.recording;
    return { duration: voice?.duration, channels: voice?.numberOfChannels, ctx: mixer.ctx?.state };
  });
  assert(
    audio.duration > 3 && audio.duration < 10 && audio.ctx === 'running',
    'No radio playback ' + JSON.stringify(audio)
  );
  await until(page, () => mixer.steps?.duration > 6.45);
  await page.keyboard.down('w');
  await tick(page, 5);
  await page.keyboard.up('w');
  await page.mouse.down();
  await tick(page);
  await page.mouse.up();
  const moved = await page.evaluate(() => ({
    z: game.p.z,
    fired: game.shots,
    locked: !!document.pointerLockElement,
  }));
  assert(moved.z > 4 && moved.fired >= 1, JSON.stringify(moved));
  await page.mouse.down({ button: 'right' });
  await tick(page, 4);
  await page.mouse.down();
  await tick(page, 4);
  await page.mouse.up();
  const combined = await page.evaluate(() => [game.shots, game.p.ads, down.has('fire'), down.has('aim')]);
  assert(
    combined[0] > moved.fired && combined[1] > 0.93 && !combined[2] && combined[3],
    JSON.stringify(combined)
  );
  await page.mouse.up({ button: 'right' });
  await tick(page, 5);
  assert(await page.evaluate(() => game.p.ads < 0.1));
  await page.keyboard.press('q');
  await tick(page);
  assert(await page.evaluate(() => game.p.scan > 0));
  await page.keyboard.press('2');
  await tick(page);
  assert.equal(await page.evaluate(() => game.p.tool), 1);
  await shot(page, 'live');
  await page.keyboard.press('p');
  await tick(page);
  assert.equal(await state(page), 'paused');
  const frozen = await page.evaluate(() => game.time);
  await click(page, '#panel button:nth-last-child(2)');
  assert.equal(await state(page), 'settings');
  await shot(page, 'settings');
  const back = await page.locator('#panel button.primary').boundingBox();
  assert(back && back.y + back.height <= page.viewportSize().height, 'Settings return button clipped');
  await click(page, '.active-mode button');
  await tick(page);
  assert.equal(await state(page), 'credits');
  assert.equal(await page.locator('.attribution a').count(), 7);
  await page.keyboard.press('Escape');
  assert.equal(await state(page), 'settings');
  await page.locator('#panel select').first().selectOption('0', { force: true });
  await page.keyboard.press('Escape');
  await tick(page);
  assert.equal(await state(page), 'paused');
  assert.equal(await page.evaluate(() => game.time), frozen);
  await click(page, '#panel button.primary');
  await tick(page);
  assert.equal(await state(page), 'play');
  assert.equal((await stored(page)).settings.difficulty, 0);
  // Inject outcomes only in this UI test. test/pilot.js traverses the actual route using input.
  await page.evaluate(() => game.hitPlayer(400, game.p));
  await tick(page);
  assert.equal(await state(page), 'dead');
  await click(page, '#panel button.primary');
  await tick(page);
  assert.equal(await page.evaluate(() => game.p.health), 100);
  await page.evaluate(() => {
    game.state = 'done';
  });
  await tick(page);
  assert.equal(await state(page), 'transition');
  assert.equal((await stored(page)).index, 1);
  await check();
  await page.reload();
  await page.evaluate(() => renderer.ready);
  assert.equal(await page.locator('#begin').textContent(), '继续行动');
  await click(page, '#begin');
  await tick(page);
  assert.equal(await page.evaluate(() => game.map.index), 1);
  await page.keyboard.press('p');
  await click(page, '#panel button:last-child');
  console.log('Live input, radio, pause, death, settings and checkpoint reload passed', moved);
  await check();
  // Exercise both the full and low power shaders, independently of the default adapter.
  const frames = await page.evaluate(() => {
    const sw = renderer.software;
    renderer.software = false;
    renderer.size(416, 234);
    const gl = renderer.gl,
      px = new Uint8Array(4),
      checks = [];
    for (const q of [0, 1, 2, 3]) {
      renderer.quality = q;
      renderer.render(new Mission(q * 5));
      gl.readPixels(208, 117, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      checks.push([gl.getError(), ...px]);
    }
    renderer.software = sw;
    resize();
    return checks;
  });
  for (const [error, r, g, b, a] of frames)
    assert(!error && a === 255 && r + g + b > 3, JSON.stringify(frames));
  console.log('All four shader presets passed');
  const maps = await page.evaluate(() => {
    const out = [];
    renderer.size(480, 270);
    renderer.quality = 0;
    renderer.software = true;
    for (let i = 0; i < 24; i++) {
      const trial = new Mission(i);
      trial.tick(0.04);
      renderer.render(trial);
      const image = renderer.compat.image.data;
      let total = 0;
      for (let j = 0; j < image.length; j += 92) total += image[j] + image[j + 1] + image[j + 2];
      out.push(total);
    }
    resize();
    return out;
  });
  assert(maps.every((v) => v > 0) && new Set(maps).size >= 21, JSON.stringify(maps));
  console.log('All 24 maps rendered through CPU fallback');
  await check();
  await testEncoder(page);
  if (existsSync(sourceMovie)) await nativeFilm(page);
  // Explicitly simulate a device without a hardware H.264 decoder.
  await page.evaluate(() => {
    movie.canPlayType = () => '';
  });
  await click(page, '#showfilm');
  await until(page, () => !!film && !!filmAudio);
  assert.equal(await page.evaluate(() => filmPCM.numberOfChannels), 2);
  await page.evaluate(() => window.tickFrame(filmStart + 9150));
  await shot(page, 'preview');
  await page.keyboard.press('Space');
  assert(await page.evaluate(() => filmPaused && filmAudio === null));
  await subtitles(page);
  await click(page, '#toggleFilm');
  assert(await page.evaluate(() => !filmPaused && !!filmAudio));
  console.log('Preview seeking, pause/resume and both caption tracks passed');
  await click(page, '#back');
  assert.equal(await state(page), 'home');
  await page.evaluate(() => (window.mandarinMix = filmPCM));
  await click(page, '#language');
  await click(page, '#showfilm');
  await until(page, () => !!film && !!filmAudio);
  assert(await page.evaluate(() => filmPCM !== window.mandarinMix && filmPCM.numberOfChannels === 2));
  await page.evaluate(() => window.tickFrame(filmStart + 9150));
  assert.equal(
    await page.locator('#caption').textContent(),
    "That's a live signal.\nSomeone's still down there."
  );
  await click(page, '#back');
  await click(page, '#language');
  console.log('Engine fallback movie and localized stereo scores passed');
  await click(page, '#begin');
  await tick(page, 2);
  const before = await page.evaluate(() => {
    const ext = renderer.gl.getExtension('WEBGL_lose_context');
    if (!ext) return null;
    window.restoreGraphics = () => ext.restoreContext();
    ext.loseContext();
    return [game.map.index, game.time, progress.index];
  });
  if (before) {
    await until(page, () => mode === 'paused' && !renderer.gl);
    // Render during texture recovery, including on fast machines where decoding
    // would otherwise finish before Playwright can advance the paused frame.
    await page.evaluate(() => {
      renderer.images = {};
      refresh = true;
    });
    await tick(page);
    await check();
    assert(await page.locator('#software').isVisible());
    await page.evaluate(() => restoreGraphics());
    await until(page, () => !!renderer.gl && !!renderer.surfaces);
    await tick(page);
    assert.deepEqual(await page.evaluate(() => [game.map.index, game.time, progress.index]), before);
    await click(page, '#panel button.primary');
    await tick(page, 2);
    assert(await page.evaluate((time) => mode === 'play' && game.time > time, before[1]));
    console.log('GPU context loss, paused software fallback and mission recovery passed');
  }
}
async function standalone(page, check, base) {
  const requests = [];
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) requests.push(req.url());
  });
  await page.reload();
  await page.locator('#cover').evaluate((img) => img.decode());
  await tick(page);
  await shot(page, 'mobile-home');
  await click(page, '#begin', true);
  await tick(page, 4);
  await check();
  assert((await stored(page)).started);
  assert(await page.locator('#touch').isVisible());
  assert(await page.locator('#software').isVisible());
  await click(page, '[data-k=fire]', true);
  await tick(page, 2);
  await shot(page, 'mobile-playing');
  await click(page, '[data-k=pause]', true);
  await tick(page);
  assert.equal(await page.locator('#panel h2').textContent(), '行动暂停');
  await click(page, '#panel button:last-child', true);
  assert.deepEqual(requests, [base + 'dist/Echo-Below.html']);
  console.log('Standalone touch input, CPU-only browser and embedded assets passed');
  if (existsSync(sourceMovie)) await nativeFilm(page);
}
if (!process.argv.includes('--touch-only')) await withBrowser(desktop, { width: 1280, height: 720 });
await withBrowser(standalone, { standalone: true, width: 844, height: 390, touch: true, noGL: true });
