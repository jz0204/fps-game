// Real browser event routing for controls that are difficult to use from CI.
import { withBrowser } from '../tools/browser.mjs';
import { strict as assert } from 'node:assert';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const tick = (page, count = 1) =>
  page.evaluate((n) => {
    for (let i = 0; i < n; i++) tickFrame((window.now = (window.now || performance.now()) + 60));
  }, count);
await withBrowser(
  async (page, check) => {
    // Substitute only the standard device state, using the actual UI and game loop.
    const result = await page.evaluate(() => {
      const device = {
        mapping: 'standard',
        connected: true,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })),
      };
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [device] });
      let time = performance.now();
      const frame = (n = 1) => {
        for (let i = 0; i < n; i++) tickFrame((time += 50));
      };
      const press = (...ids) => {
        device.buttons.forEach((b, k) => {
          b.pressed = ids.includes(k);
        });
        frame();
      };
      const tap = (n) => {
        press(n);
        press();
      };
      const record = {};
      tap(13);
      record.button = document.activeElement.id;
      tap(0);
      record.start = mode;
      device.axes = [0.048, -0.059, 0.02, 0.15];
      frame(2);
      record.drift = [game.p.x, game.p.z, game.p.yaw, game.p.pitch];
      device.axes = [0, -1, 0.57, 0.46];
      press(7, 6, 4);
      frame(5);
      record.play = {
        shots: game.shots,
        aim: game.p.ads,
        scan: game.p.scan,
        z: game.p.z,
        yaw: game.p.yaw,
        pitch: game.p.pitch,
      };
      device.axes = [0, 0, 0, 0];
      press();
      press(3);
      frame(3);
      record.tool = game.p.tool;
      press();
      tap(9);
      record.pause = mode;
      tap(1);
      record.resume = mode;
      device.connected = false;
      frame();
      record.active = controller.active;
      return record;
    });
    assert.equal(result.button, 'begin');
    assert.equal(result.start, 'play');
    assert.deepEqual(result.drift, [0, 3.4, 0, 0]);
    const { shots, aim, z, yaw, pitch, scan } = result.play;
    assert(
      shots > 1 && aim > 0.85 && z > 3.7 && yaw > 0.03 && pitch < -0.01 && scan > 10,
      JSON.stringify(result)
    );
    assert.equal(result.tool, 1);
    assert.equal(result.pause, 'paused');
    assert.equal(result.resume, 'play');
    assert.equal(result.active, false);
    await check();
    console.log('Standard gamepad mapping and dead zone passed');
  },
  { width: 1056, height: 594, noGL: true }
);
await withBrowser(
  async (page, check) => {
    await page.locator('#begin').tap({ force: true });
    await tick(page);
    const bridge = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => bridge.send('Input.dispatchTouchEvent', { type, touchPoints });
    const center = async (selector, id) => {
      const { x, y, width, height } = await page.locator(selector).boundingBox();
      return { id, x: x + width / 2, y: y + height / 2 };
    };
    const left = await center('#stick', 1),
      right = { id: 2, x: 451, y: 173 },
      shoot = await center('[data-k=fire]', 3);
    await touch('touchStart', [left, right, shoot]);
    await touch('touchMove', [
      { ...left, y: left.y - 55 },
      { ...right, x: right.x + 62, y: right.y - 14 },
      shoot,
    ]);
    await tick(page, 6);
    const held = await page.evaluate(() => ({
      z: game.p.z,
      shots: game.shots,
      yaw: game.p.yaw,
      pitch: game.p.pitch,
    }));
    assert(held.z > 4.5 && held.shots >= 2 && held.yaw > 0.12 && held.pitch > 0.02, JSON.stringify(held));
    await touch('touchEnd', []);
    await tick(page, 2);
    assert(await page.evaluate(() => !down.has('fire') && !panTouch && !gesture && fingers.size === 0));
    await page.locator('[data-k=aim]').tap({ force: true });
    await page.locator('[data-k=scan]').tap({ force: true });
    await tick(page);
    assert(await page.evaluate(() => game.p.scan > 10));
    await check();
    console.log('Simultaneous movement, look, and fire using three touch points passed');
  },
  { width: 844, height: 390, noGL: true, touch: true }
);
