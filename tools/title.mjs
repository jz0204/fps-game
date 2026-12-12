import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { withBrowser } from './browser.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
// Pre-render the game's actual menu camera for immediate startup and reduced motion mode.
await withBrowser(
  async (page) => {
    const img = await page.evaluate(() => {
      const t = 3.5;
      const e = attract.enemies[0];
      attract.time = t;
      e.x = 11 + 0.84 * sin(t * 0.27);
      e.y = 3.1 + 0.42 * cos(t * 0.78);
      e.z = 18.8 + 0.9 * sin(t * 0.47);
      e.roll = 0.07 * sin(t);
      e.yaw = 2.73 + 0.39 * sin(t * 0.43);
      renderer.quality = 3;
      renderer.size(1920, 1080);
      renderer.render(attract, menuView(attract, t), false);
      return renderer.canvas.toDataURL('image/jpeg', 0.941).split(',')[1];
    });
    await writeFile('assets/title.jpg', Buffer.from(img, 'base64'));
  },
  { width: 1920, height: 1080 }
);
