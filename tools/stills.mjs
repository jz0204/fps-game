// Promotional stills made with the game's renderer. No external video frames.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { withBrowser } from './browser.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await mkdir('docs', { recursive: true });
const requested = process.argv.slice(2);
const shots = requested.length ? requested : ['cover', 'deck', 'habitat', 'crown'];
await withBrowser(
  async (page, check) => {
    for (const id of shots) {
      const pixels = await page.evaluate((id) => {
        const w = 1600,
          h = 900;
        renderer.size(w, h);
        renderer.quality = 3;
        const image = document.createElement('canvas');
        image.width = w;
        image.height = h;
        const art = image.getContext('2d');
        let g, view;
        if (id === 'cover') {
          g = new Mission(22);
          g.time = 21.2;
          g.spawns.length = 0;
          g.release({ ...point(1.37, 4.36, 63.18), type: 4 });
          Object.assign(g.enemies[0], { yaw: PI + 0.15, roll: -0.115, wind: 0.71 });
          for (const x of [-1.5, 4.63]) {
            g.release({ ...point(x, x < 0 ? 2.77 : 6.46, 69.57), type: 2 });
            g.enemies.at(-1).roll = x * 0.036;
          }
          view = looking([1.68, 1.39, 48.79], [-3.88, 3.67, 63.14], 40.6, -0.036);
          renderer.render(g, view, false);
          art.drawImage(display, 0, 0);
          const wash = art.createLinearGradient(0, 0, w, h * 0.24);
          for (const [at, col] of [
            [0, '#02131cf3'],
            [0.22, '#0e2230ce'],
            [0.52, '#18232826'],
            [0.83, '#07101900'],
          ])
            wash.addColorStop(at, col);
          art.fillStyle = wash;
          art.fillRect(0, 0, w, h);
          const text = (line, x, y, size, space, color = '#edf8f7', weight = 600) => {
            art.font = weight + ' ' + size + 'px Arial,"Microsoft YaHei",sans-serif';
            art.fillStyle = color;
            for (const c of line) {
              art.fillText(c, x, y);
              x += art.measureText(c).width + space;
            }
          };
          const L = 111;
          art.lineWidth = 3.8;
          art.strokeStyle = mint;
          for (let j = 0; j < 3; j++) {
            let y = 94 + j * 9;
            art.beginPath();
            art.moveTo(L, y);
            art.lineTo(L + 16, y);
            art.lineTo(L + 25, y + 8);
            art.lineTo(L + 34, y);
            art.lineTo(L + 50, y);
            art.stroke();
          }
          text('弧光海洋研究所', L + 77, 114, 19, 4.61, ice);
          text('沉潮', L - 7, 466, 174, 22, ice, 900);
          text('ECHO BELOW', L, 539, 35, 18.71, mint, 600);
          text('海下 212 米，十三人被困', L + 1, 766, 27, 3.4, ice, 500);
          text('NORTH ATLANTIC    /    17:42', L + 2, 809, 14, 3.6, mint, 500);
        } else {
          const elapsed = { deck: 0, habitat: 836, crown: 1471 }[id];
          if (elapsed == null) throw Error('Unknown still ' + id);
          const n = { deck: 0, habitat: 13, crown: 22 }[id];
          g = new Mission(n);
          if (n === 0) {
            for (let i = 0; i < 960; i++) g.tick(1 / 90, { f: i < 103 ? 0.85 : 0 });
            const e = g.enemies[0];
            g.p.yaw = Math.atan2(e.x - g.p.x, e.z - g.p.z) + 0.114;
            g.p.pitch = 0.047;
          } else if (n === 13) {
            g.time = 11.31;
            g.spawns.length = 0;
            g.p.x = -10.5;
            g.p.z = 5.49;
            g.p.yaw = -1.07;
            g.p.pitch = 0.154;
          } else {
            g.time = 19.11;
            g.spawns.length = 0;
            g.goal = 1;
            g.release({ ...point(1.37, 4.36, 63.18), type: 4 });
            Object.assign(g.enemies[0], { yaw: PI + 0.075, roll: -0.095, wind: 1.08 });
            Object.assign(g.p, { x: -0.26, z: 46.73, pitch: 0.128, tool: 2 });
            g.launch(g.enemies[0], -0.34);
          }
          const cam = renderer.render(g);
          overlay(art, g, cam, elapsed + g.time, false, false);
          art.globalCompositeOperation = 'destination-over';
          art.drawImage(display, 0, 0);
        }
        if (renderer.gl.getError()) throw Error('GPU error in ' + id);
        return image.toDataURL('image/jpeg', 0.936).split(',')[1];
      }, id);
      await writeFile('docs/' + id + '.jpg', Buffer.from(pixels, 'base64'));
      await check();
      console.log('Captured', id);
    }
  },
  { width: 1600, height: 900 }
);
