import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const html = await readFile('index.html', 'utf8');
const css = await readFile('style.css', 'utf8');
const paths = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), (m) => m[1]);
const scripts = await Promise.all(paths.map(async (p) => '// ' + p + '\n' + (await readFile(p, 'utf8'))));
const mime = { jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', bin: 'application/octet-stream' };
const radioIndex = paths.indexOf('src/sound.js');
const count = Function(scripts[paths.indexOf('src/route.js')] + '\nreturn communications.length')();
const sources = Array.from(
  { length: count },
  (_, i) => "'assets/radio/" + String(i + 1).padStart(2, '0') + ".mp3'"
);
scripts[radioIndex] = scripts[radioIndex].replace(
  /const radioLines\s*=[^;]*;/,
  'const radioLines=[' + sources.join(',') + '];'
);
const pattern = /(['"])(assets\/[\w./-]+\.(?:jpg|png|mp3|bin))\1/g;
const raw = scripts.join('\n');
const assets = new Map();
for (const [, , path] of raw.matchAll(pattern)) {
  const uri =
    'data:' + mime[path.split('.').pop()] + ';base64,' + (await readFile(path)).toString('base64');
  assets.set(path, uri);
}
if (
  !assets.has('assets/title.jpg') ||
  !assets.has('assets/equipment.bin') ||
  Array.from(assets.keys()).filter((p) => p.startsWith('assets/radio/')).length !== count
)
  throw Error('Incomplete game bundle');
const bundle = raw.replace(pattern, (_, quote, path) => quote + assets.get(path) + quote);
// The mastered movie can sit next to the HTML. All required game resources are inline.
const output = html
  .replace('data-movie="dist/', 'data-movie="')
  .replace('<link href="style.css" rel="stylesheet">', () => '<style>\n' + css + '\n</style>')
  .replace(/<script src=[\s\S]+<\/script>/, () => '<script>\n(()=>{\n' + bundle + '\n})();\n</script>');
await mkdir('dist', { recursive: true });
await writeFile('dist/Echo-Below.html', output);
console.log(
  'Bundled ' + assets.size + ' assets into standalone game, ' + Buffer.byteLength(output) + ' bytes'
);
