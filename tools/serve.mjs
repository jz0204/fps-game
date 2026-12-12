// Serve the game and its optional movie only. Range support lets the player seek
// without re-reading the whole movie or pulling temporary render files into memory.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';

const root = fileURLToPath(new URL('..', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.bin': 'application/octet-stream',
};
function offsets(header, size) {
  if (!header) return { start: 0, end: size - 1 };
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? +match[1] : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end ? { start, end } : null;
}
export function createGameServer(directory = root) {
  return createServer(async (req, res) => {
    if (!['HEAD', 'GET'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    const path = req.url.split('?')[0].slice(1) || 'index.html';
    const type = mime[extname(path)];
    if (!type || !/^(?:index\.html|style\.css|(?:assets(?:\/radio)?|src|dist)\/[\w-]+\.\w+)$/.test(path)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const file = resolve(directory, path);
    try {
      const info = await stat(file);
      if (!info.isFile()) {
        res.writeHead(404);
        res.end();
        return;
      }
      const size = info.size,
        range = offsets(req.headers.range, size);
      if (!range) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + size });
        res.end();
        return;
      }
      const { start, end } = range;
      const headers = {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-cache',
      };
      if (req.headers.range) headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
      res.writeHead(req.headers.range ? 206 : 200, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      pipeline(createReadStream(file, range), res, (error) => {
        if (error && !res.destroyed) res.destroy(error);
      });
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const server = createGameServer();
  server.listen(port, process.env.HOST || '127.0.0.1', () => {
    console.log('ECHO BELOW • server ready on port ' + server.address().port);
  });
}
