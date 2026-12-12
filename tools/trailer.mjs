// The offline capture clock advances exactly once per frame regardless of GPU throughput.
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { once } from 'node:events';
import { mkdir, writeFile, rename, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { withBrowser } from './browser.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const html = readFileSync('index.html', 'utf8');
const files = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), (v) => v[1]).slice(0, -1);
const script = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const { frames, rate } = Function(script + '\nreturn {frames:filmLength*filmRate,rate:filmRate}')();
const dub = process.env.FILM_LANG === 'en';
const outputMovie = 'dist/Echo-Below-Trailer' + (dub ? '-EN' : '') + '.mp4';
const w = 1920,
  h = 1080,
  activeHeight = 804;
const hash = createHash('sha256');
for (const f of files.filter((f) => !['src/sound.js', 'src/mp4.js'].includes(f)))
  hash.update(readFileSync(f));
for (const m of script.matchAll(/'assets\/([^']+\.(?:png|jpg|bin))'/g))
  hash.update(readFileSync('assets/' + m[1]));
hash.update(readFileSync(fileURLToPath(import.meta.url)));
hash.update(dub ? 'en' : 'zh');
const dir = process.env.FRAME_DIR || '.cache/film-' + hash.digest('hex').slice(0, 12);
await mkdir(dir, { recursive: true });
await mkdir('dist', { recursive: true });
const file = (i) => dir + '/' + String(i).padStart(4, '0') + '.jpg';
const start = Date.now();
console.log('Capture folder:', dir);
const requested = process.argv.slice(2).map(Number);
const indices = requested.length ? requested : Array.from({ length: frames }, (_, i) => i);
if (!process.env.ENCODE_ONLY) {
  await withBrowser(
    async (page, check) => {
      await page.evaluate(
        ([w, h, activeHeight, dub]) => {
          english = dub;
          renderer.size(w, activeHeight);
          renderer.quality = 2;
          if (!renderer.surfaces) throw Error('Missing texture maps');
          const output = document.createElement('canvas');
          output.width = w;
          output.height = h;
          const ctx = output.getContext('2d', { alpha: false });
          const sequence = new Film();
          window.nextCapture = (i) => {
            const at = i / filmRate,
              { c, g, view, hand } = sequence.sample(at);
            if (g) {
              // Skip shading pixels hidden by the cinematic letterbox.
              view.crop = h / activeHeight;
              view.fov = 2 * Math.atan(Math.tan(view.fov / 2) / view.crop);
              renderer.render(g, view, hand);
              ctx.drawImage(renderer.canvas, 0, (h - activeHeight) / 2);
              const status = renderer.gl.getError();
              if (status) throw Error('GL error ' + status + ' in ' + c.shot);
            }
            filmOverlay(ctx, at, c);
            return output.toDataURL('image/jpeg', 0.965).split(',')[1];
          };
        },
        [w, h, activeHeight, dub]
      );
      let n = 0;
      for (const i of indices) {
        if (!Number.isInteger(i) || i < 0 || i >= frames) throw Error('Invalid frame ' + i);
        if (existsSync(file(i)) && (await stat(file(i))).size > 5000) continue;
        const b64 = await page.evaluate((n) => window.nextCapture(n), i);
        const jpg = Buffer.from(b64, 'base64');
        if (jpg.length < 5000 || jpg[0] !== 255 || jpg.at(-1) !== 217)
          throw Error('Readback failed at ' + i);
        await writeFile(file(i) + '.part', jpg);
        await rename(file(i) + '.part', file(i));
        n++;
        if (requested.length || i % rate === 0 || n === 1)
          console.log(
            'Frame ' + i + '/' + frames + ' in ' + ((Date.now() - start) / 1000).toFixed(1) + ' s'
          );
      }
    },
    { width: w, height: h }
  );
}
if (!requested.length) {
  for (const i of indices) if (!existsSync(file(i))) throw Error('Missing frame ' + i);
  const suffix = dub ? '-en' : '';
  const custom =
    process.env.FILM_AUDIO ||
    ['.cache/master' + suffix + '.wav', 'assets/echo-below' + suffix + '.mp3'].find(existsSync);
  if (dub && !custom) throw Error('Run FILM_LANG=en npm run score first');
  const audio = custom || dir + '/sound.f32';
  if (!custom) {
    const pcm = Function(script + '\nreturn soundtrack(48000)')();
    await writeFile(audio, new Uint8Array(pcm.buffer));
  }
  const audioFlags = custom ? [] : ['-f', 'f32le', '-ar', '48000', '-ac', '1'];
  const temp = dir + '/trailer.mp4';
  const ff = spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-framerate',
      String(rate),
      '-i',
      dir + '/%04d.jpg',
      ...audioFlags,
      '-i',
      audio,
      '-i',
      'tools/zh-Hans.srt',
      '-i',
      'tools/en.srt',
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-map',
      '2:s:0',
      '-map',
      '3:s:0',
      '-metadata:s:a:0',
      dub ? 'language=eng' : 'language=zho',
      '-metadata:s:a:0',
      dub ? 'handler_name=English · Stereo' : 'handler_name=普通话 / Mandarin · Stereo',
      '-metadata:s:v:0',
      'handler_name=ECHO BELOW / Official Trailer',
      '-c:s',
      'mov_text',
      '-metadata:s:s:0',
      'language=zho',
      '-metadata:s:s:1',
      'language=eng',
      '-metadata:s:s:0',
      'handler_name=简体中文',
      '-metadata:s:s:1',
      'handler_name=English',
      '-disposition:s:0',
      '0',
      '-disposition:s:1',
      '0',
      '-vf',
      'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-preset',
      'medium',
      '-crf',
      '17',
      '-maxrate',
      '14M',
      '-bufsize',
      '22M',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      '-movflags',
      '+faststart',
      '-metadata',
      dub ? 'title=ECHO BELOW / Official Trailer' : 'title=沉潮 / ECHO BELOW',
      '-t',
      String(frames / rate),
      temp,
    ],
    { stdio: 'inherit' }
  );
  const [code] = await once(ff, 'close');
  if (code !== 0) throw Error('ffmpeg exited ' + code);
  await rename(temp, outputMovie);
  console.log('Completed ' + outputMovie);
}
