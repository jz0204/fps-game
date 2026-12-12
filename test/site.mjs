// Smoke-test exactly the directory Vercel serves, with no fallback to the source checkout.
import { strict as assert } from 'node:assert';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { withBrowser } from '../tools/browser.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const movie = 'dist/Echo-Below-Trailer.mp4';
const source = await readFile(movie);
const englishMovie = 'dist/Echo-Below-Trailer-EN.mp4';
const script = await readFile('site/src/game.js', 'utf8');
const assetPaths = new Set(
  Array.from(script.matchAll(/['"](assets\/[\w./-]+)\?v=[0-9a-f]{16}['"]/g), (m) => m[1])
);
for (const prefix of ['', 'en-']) {
  for (let i = 1; i <= 49; i++)
    assert(assetPaths.has('assets/radio/' + prefix + String(i).padStart(2, '0') + '.mp3'));
}
assert(assetPaths.has('assets/equipment.bin'));
for (const name of assetPaths) assert.deepEqual(await readFile('site/' + name), await readFile(name));
const files = new Set();
for (const path of await readdir('site', { recursive: true })) {
  if ((await stat('site/' + path)).isFile()) files.add(path.replaceAll('\\', '/'));
}
assert.deepEqual(files, new Set(['index.html', 'src/game.js', movie, englishMovie, ...assetPaths]));
assert.deepEqual(await readFile('site/' + movie), source);
assert.deepEqual(await readFile('site/' + englishMovie), await readFile(englishMovie));
assert((await stat('site/index.html')).size < 32 * 1024);
console.log('Publish directory contains only the game, its assets and both mastered MP4s.');

await withBrowser(
  async (page, check, base) => {
    assert.equal(page.url(), base);
    const requests = () => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name));
    const initial = await requests();
    assert(initial.every((url) => url.startsWith(base)));
    assert(!initial.some((url) => /\.(mp4|mp3)\b/.test(url)));
    assert.equal(initial.filter((url) => url.includes('/src/')).length, 1);
    assert.equal(await page.evaluate(() => renderer.equipment.length), 16);
    const range = await fetch(base + movie, { headers: { Range: 'bytes=4096-8191' } });
    assert.equal(range.status, 206);
    assert.equal(range.headers.get('content-type'), 'video/mp4');
    assert.deepEqual(Buffer.from(await range.arrayBuffer()), source.subarray(4096, 8192));
    await page.locator('#begin').click();
    await page.waitForFunction(() => mode === 'play' && mixer.steps?.duration > 6 && game.time > 0.15);
    await page.keyboard.down('w');
    await page.waitForFunction(() => game.p.z > 4.1);
    await page.keyboard.up('w');
    await page.keyboard.press('p');
    const voice = await page.evaluate(async () => (await mixer.recording)?.duration);
    assert(voice > 3);
    await page.getByRole('button', { name: '回到主菜单' }).click();
    assert(!(await requests()).some((url) => url.includes(movie)));
    console.log('Root loads without requesting video. Movement, voice, sound effects and pause passed.');
    await page.locator('#showfilm').click();
    await page.waitForFunction(() => !movie.hidden && movie.currentTime > 0.1);
    const screen = await page.locator('video').evaluate((v) => [v.videoWidth, v.videoHeight, v.duration]);
    assert.deepEqual(screen, [1920, 1080, 48]);
    await page.locator('#timeline').evaluate((el) => {
      el.value = 40.25;
      el.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(() => !movie.seeking && movie.currentTime > 40 && !caption.hidden);
    assert.equal(await page.locator('#caption').textContent(), '我看到你们的灯了。');
    await page.locator('#back').click();
    await page.locator('#home').waitFor({ state: 'visible' });
    await check();
    console.log('1080p movie playback, byte ranges, timeline, captions and return to menu passed.');

    // A pre-language save should stay playable, even when opened from an English link.
    await page.evaluate(() => {
      const oldSave = JSON.parse(localStorage.getItem(storeKey));
      delete oldSave.settings.language;
      oldSave.index = oldSave.unlocked = 12;
      localStorage.setItem(storeKey, JSON.stringify(oldSave));
    });
    await page.goto(base + '?lang=en');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.locator('#begin').textContent(), 'Continue');
    assert.match(await page.locator('#status').textContent(), /Pressure Chamber/);
    await page.locator('#showfilm').click();
    await page.waitForFunction(() => !movie.hidden && movie.currentTime > 0.1);
    assert.equal(await page.locator('#movie').getAttribute('src'), englishMovie);
    assert(!(await requests()).some((url) => url.includes(movie)));
    await page.locator('#toggleFilm').click();
    await page.locator('#timeline').evaluate((el) => {
      el.value = 4.25;
      el.dispatchEvent(new Event('input'));
    });
    await page.waitForFunction(() => !movie.seeking && !caption.hidden);
    assert.equal(await page.locator('#caption').textContent(), 'Recovery, do you copy?');
    const desktopSize = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 640 });
    const barFits = await page.locator('#filmbar').evaluate((el) => el.scrollWidth === el.clientWidth);
    assert(barFits, 'English trailer controls overflow a narrow screen');
    const download = page.waitForEvent('download');
    await page.locator('#export').click();
    const file = await download;
    assert.equal(file.suggestedFilename(), 'Echo-Below-Trailer-EN.mp4');
    assert.deepEqual(await readFile(await file.path()), await readFile(englishMovie));
    await page.locator('#captions').click();
    assert(await page.locator('#caption').isHidden());
    await page.locator('#back').click();
    await page.setViewportSize(desktopSize);
    await page.locator('#language').click();
    assert.equal(page.url(), base);
    assert.equal(await page.locator('#begin').textContent(), '继续行动');
    await page.locator('#language').click();
    await page.reload();
    assert.equal(await page.locator('h1').textContent(), 'ECHO BELOW');
    await page.locator('#begin').click();
    await page.waitForFunction(() => !!mixer.voiceSource && game.time > 0.1);
    assert((await requests()).some((url) => url.includes('/radio/en-13.mp3')));
    await page.keyboard.press('p');
    const elapsed = await page.evaluate(() => game.time);
    assert.match(await page.locator('#panel p').textContent(), /ecology team/i);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('#opt-language').selectOption('0');
    await page.locator('#panel .primary').click();
    assert.equal(await page.locator('#panel h2').textContent(), '行动暂停');
    assert.deepEqual(await page.evaluate(() => [game.time, game.map.index]), [elapsed, 12]);
    await page.locator('#panel .primary').click();
    await page.waitForFunction(() => !!mixer.voiceSource);
    assert((await requests()).some((url) => url.includes('/radio/13.mp3')));
    await check();
    console.log(
      'English deep link, captions, saved language, live voice swap and checkpoint compatibility passed.'
    );
  },
  { site: true, manual: false, noGL: true, width: 1024, height: 576 }
);

// Compile the deployed script on the WebGL path as well as the no-WebGL fallback.
await withBrowser(
  async (page, check) => {
    const frame = await page.evaluate(() => {
      const gl = renderer.gl;
      if (!gl || !renderer.surfaces) throw Error('Missing WebGL or materials');
      renderer.size(448, 252);
      renderer.quality = 2;
      renderer.render(new Mission(13));
      const pixel = new Uint8Array(4);
      gl.readPixels(224, 126, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return [gl.getError(), Object.keys(renderer.surfaces).length, ...pixel];
    });
    const [err, surfaces, r, g, b, a] = frame;
    assert(err === 0 && surfaces === 12 && r + g + b > 0 && a === 255, JSON.stringify(frame));
    await check();
    console.log('Published WebGL script and all 12 texture maps rendered.');
  },
  { site: true }
);
