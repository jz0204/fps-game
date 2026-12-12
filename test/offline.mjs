import { withBrowser } from '../tools/browser.mjs';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

// No simulated clock. Disconnect once the HTML document has arrived and play
// using the actual event loop, without a WebGL adapter or a network connection.
await withBrowser(
  async (page, check) => {
    const requests = [];
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url());
    });
    await page.context().setOffline(true);
    await page.locator('#cover').evaluate((el) => el.decode());
    const fingerprint = () =>
      page.evaluate(() => {
        const canvas = document.querySelector('#software');
        const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        let sum = 0,
          hi = 0,
          lo = 255;
        for (let i = 0; i < data.length; i += 196) {
          sum = (sum * 17 + data[i] + data[i + 1] * 7 + data[i + 2] * 3) >>> 0;
          hi = Math.max(hi, data[i + 1]);
          lo = Math.min(lo, data[i + 1]);
        }
        return { sum, range: hi - lo };
      });
    await page.locator('#begin').click();
    await page.locator('#software').waitFor({ state: 'visible' });
    const start = await fingerprint();
    await page.keyboard.down('w');
    await page.keyboard.down('j');
    const stats = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let n = 0,
            start = performance.now();
          const measure = (now) => {
            n++;
            if (now - start < 3300) requestAnimationFrame(measure);
            else
              resolve({
                seconds: (now - start) / 1e3,
                frames: n,
                hz: Math.round((n * 1e3) / (now - start)),
              });
          };
          requestAnimationFrame(measure);
        })
    );
    await page.keyboard.up('j');
    await page.keyboard.up('w');
    await page.keyboard.press('q');
    const end = await fingerprint();
    assert(start.range > 128 && end.range > 128 && start.sum !== end.sum);
    await page.keyboard.press('p');
    assert.equal(await page.locator('#panel h2').textContent(), '行动暂停');
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('echo-below-v1')));
    assert(save.started && save.index === 0);
    await page.locator('#panel button:nth-last-child(2)').click();
    await page.locator('#opt-language').selectOption('1');
    await page.locator('#panel .primary').click();
    assert.equal(await page.locator('#panel h2').textContent(), 'Paused');
    assert.match(await page.locator('#panel p').textContent(), /Recovery, do you copy/);
    await page.locator('#panel .primary').click();
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Main Menu' }).click();
    assert.equal(await page.locator('#begin').textContent(), 'Continue');
    assert.deepEqual(requests, []);
    await check();
    console.log('Offline standalone play, movement, pause and local storage passed', stats);
  },
  { standalone: true, width: 1280, height: 720, noGL: true, manual: false }
);
