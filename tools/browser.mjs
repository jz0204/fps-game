import { createRequire } from 'node:module';
import { createGameServer } from './serve.mjs';
import { existsSync } from 'node:fs';
import { once } from 'node:events';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function withBrowser(
  callback,
  {
    standalone = false,
    site = false,
    width = 1280,
    height = 720,
    manual = true,
    noGL = false,
    touch = false,
  } = {}
) {
  const server = createGameServer(site ? 'site' : undefined);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    const executablePath =
      process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
    browser = await chromium.launch({
      headless: true,
      executablePath,
      args: [
        ...(noGL ? ['--disable-webgl'] : []),
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
        '--autoplay-policy=no-user-gesture-required',
      ],
    });
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (msg) => {
      if (['error', 'warning'].includes(msg.type())) console.warn(msg.text().slice(0, 500));
    });
    if (manual)
      await page.addInitScript(() => {
        window.requestAnimationFrame = (f) => {
          window.tickFrame = f;
          return 1;
        };
      });
    await page.goto(base + (site ? '' : standalone ? 'dist/Echo-Below.html' : 'index.html'));
    if (!standalone)
      await page.evaluate(async () => {
        if (typeof renderer !== 'undefined' && renderer) await renderer.ready;
      });
    const check = async () => {
      const error = await page.locator('#error').textContent();
      if (error || errors.length) throw Error([error, ...errors].join(' '));
    };
    await check();
    await callback(page, check, base);
    await check();
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
