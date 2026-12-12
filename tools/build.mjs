import { readFile, writeFile, mkdir, copyFile, open } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const html = await readFile('index.html', 'utf8');
const css = await readFile('style.css', 'utf8');
const paths = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), (m) => m[1]);
const scripts = await Promise.all(paths.map(async (p) => '// ' + p + '\n' + (await readFile(p, 'utf8'))));
const mime = { jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', bin: 'application/octet-stream' };
const radioIndex = paths.indexOf('src/sound.js');
// Resolve the same bilingual radio URLs as the unbundled game before inlining or hashing assets.
const declaration = scripts[radioIndex].match(/const radioLines\s*=[^;]*;/)[0];
const sources = Function(
  scripts[paths.indexOf('src/route.js')] + '\n' + declaration + '\nreturn radioLines'
)();
scripts[radioIndex] = scripts[radioIndex].replace(
  declaration,
  'const radioLines=' + JSON.stringify(sources) + ';'
);
const pattern = /(['"])(assets\/[\w./-]+\.(?:jpg|png|mp3|bin))\1/g;
const license = await readFile('LICENSE', 'utf8');
const raw = '/*!\n' + license + '*/\n' + scripts.join('\n');
const assets = new Map();
for (const [, , path] of raw.matchAll(pattern)) {
  if (!assets.has(path)) assets.set(path, await readFile(path));
}
if (
  !assets.has('assets/title.jpg') ||
  !assets.has('assets/equipment.bin') ||
  Array.from(assets.keys()).filter((p) => p.startsWith('assets/radio/')).length !== sources.length * 2
)
  throw Error('Incomplete game bundle');
const inlineStyle = (source) =>
  source.replace('<link href="style.css" rel="stylesheet">', () => '<style>\n' + css + '\n</style>');

async function standalone() {
  const bundle = raw.replace(pattern, (_, quote, path) => {
    const type = mime[path.split('.').pop()];
    return quote + 'data:' + type + ';base64,' + assets.get(path).toString('base64') + quote;
  });
  const output = inlineStyle(html)
    .replace(/(data-movie(?:-en)?=")dist\//g, '$1')
    .replace(/<script src=[\s\S]+<\/script>/, () => '<script>\n(()=>{\n' + bundle + '\n})();\n</script>');
  await mkdir('dist', { recursive: true });
  await writeFile('dist/Echo-Below.html', output);
  console.log(
    'Bundled ' + assets.size + ' assets into standalone game, ' + Buffer.byteLength(output) + ' bytes'
  );
}

// Keep the Vercel output separate from development files and offline exports.
// Version the cacheable assets so a new build can replace just the changed files.
async function site() {
  const movies = Array.from(
    html.matchAll(/data-movie(?:-en)?="(dist\/[\w-]+\.mp4)"/g),
    (match) => match[1]
  );
  if (new Set(movies).size !== 2) throw Error('Expected Mandarin and English trailer paths');
  for (const path of movies) {
    const video = await open(path);
    try {
      const { buffer } = await video.read(Buffer.alloc(12), 0, 12, 0);
      if (buffer.toString('ascii', 4, 8) !== 'ftyp') throw Error('Expected an MP4 at ' + path);
    } finally {
      await video.close();
    }
  }

  const url = (path, content) =>
    path + '?v=' + createHash('sha256').update(content).digest('hex').slice(0, 16);
  const paths = new Map();
  for (const [path, content] of assets) {
    if (!/^assets\/(?:radio\/)?[\w-]+\.(?:jpg|png|mp3|bin)$/.test(path))
      throw Error('Unexpected asset ' + path);
    paths.set(path, url(path, content));
  }
  const js = raw.replace(pattern, (_, quote, path) => quote + paths.get(path) + quote);
  const output = inlineStyle(html)
    .replace(
      '</head>',
      '<link rel="preload" as="image" href="' + paths.get('assets/title.jpg') + '">\n</head>'
    )
    .replace(/<script src=[\s\S]+<\/script>/, '<script src="' + url('src/game.js', js) + '"></script>');
  for (const dir of ['assets/radio', 'src', 'dist']) await mkdir('site/' + dir, { recursive: true });
  for (const [path, content] of assets) await writeFile('site/' + path, content);
  for (const movie of movies) await copyFile(movie, 'site/' + movie);
  await writeFile('site/src/game.js', js);
  await writeFile('site/index.html', output);
  console.log('Built site/index.html, one game script, ' + assets.size + ' assets and both trailers');
}

if (process.argv.includes('--site')) await site();
else await standalone();
