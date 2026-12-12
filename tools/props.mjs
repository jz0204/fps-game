// Offline, build-time import of a small subset of Poly Haven's CC0 glTF library.
// Materials share the same atlas layout. No network requests occur during play.
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
import { dirname, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { MeshoptSimplifier as simplify } from 'meshoptimizer';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await simplify.ready;
const models = [
  ['concrete_road_barrier', 830],
  ['concrete_road_barrier_02', 830],
  ['barrel_03', 540],
  ['Barrel_01', 560],
  ['portable_generator', 2350],
  ['metal_tool_chest', 1280],
  ['utility_box_01', 830],
  ['utility_box_02', 840],
  ['power_box_01', 1320],
  ['wooden_crate_02', 760],
  ['industrial_storage_cart', 1300],
  ['industrial_microscope', 1380],
  ['metal_toolbox', 780],
  ['fire_alarm', 450],
  ['industrial_pastic_container', 750],
  ['metal_jerrycan_green', 950],
];
const get = (url) =>
  execFileSync(
    'curl',
    ['-fsSL', '--retry', '2', '--max-time', '75', '-A', 'EchoBelow/1.0 (fps-game asset build)', url],
    { maxBuffer: 20 * 1024 * 1024 }
  );
const json = (f) => JSON.parse(read(f, 'utf8'));
function cached(path, entry) {
  mkdirSync(dirname(path), { recursive: true });
  const checksum = (data) => createHash('md5').update(data).digest('hex');
  if (existsSync(path) && checksum(read(path)) === entry.md5) return;
  const url = new URL(entry.url);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.polyhaven.com'))
    throw Error('Unexpected source');
  const data = get(url.href);
  if (checksum(data) !== entry.md5) throw Error('Failed integrity check for ' + path);
  write(path, data);
}
function fetchModel(name) {
  const dir = '.cache/props/' + name + '/';
  mkdirSync(dir, { recursive: true });
  if (!existsSync(dir + 'meta.json'))
    write(dir + 'meta.json', get('https://api.polyhaven.com/files/' + name));
  const files = json(dir + 'meta.json').gltf['1k'].gltf;
  cached(dir + 'model.gltf', files);
  for (const [file, entry] of Object.entries(files.include)) {
    if (!/^(?:textures\/)?[A-Za-z0-9_.-]+\.(?:bin|jpg)$/.test(file)) throw Error('Unexpected asset path');
    if (!file.includes('_spec_')) cached(dir + file, entry);
  }
  const model = json(dir + 'model.gltf');
  const blob = read(dir + basename(model.buffers[0].uri));
  function data(index) {
    const a = model.accessors[index],
      b = model.bufferViews[a.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type],
      type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    if (!size || !type || (b.byteStride && b.byteStride !== type.BYTES_PER_ELEMENT * size))
      throw Error('Unsupported glTF data in ' + name);
    return new type(
      blob.buffer,
      blob.byteOffset + (b.byteOffset || 0) + (a.byteOffset || 0),
      size * a.count
    );
  }
  return { dir, model, data };
}
function rotate(x, y, z, [i, j, k, w] = [0, 0, 0, 1]) {
  const a = 2 * (j * z - k * y),
    b = 2 * (k * x - i * z),
    c = 2 * (i * y - j * x);
  return [x + w * a + j * c - k * b, y + w * b + k * a - i * c, z + w * c + i * b - j * a];
}
const maps = [[], [], []],
  parts = [];
const head = Buffer.alloc(8);
head.write('EBP1');
head.writeUInt32LE(models.length, 4);
parts.push(head);
for (const [name, target] of models) {
  const { dir, model, data } = fetchModel(name);
  const mat = model.materials[0],
    pbr = mat.pbrMetallicRoughness;
  for (const [i, m] of [pbr.baseColorTexture, mat.normalTexture, pbr.metallicRoughnessTexture].entries()) {
    const uri = model.images[model.textures[m.index].source].uri;
    if (!/^textures\/[A-Za-z0-9_.-]+\.jpg$/.test(uri)) throw Error('Unexpected texture');
    maps[i].push(dir + uri);
  }
  const xyz = [],
    attributes = [],
    indices = [];
  function node(index, parent = (v) => v) {
    const n = model.nodes[index];
    if (n.matrix || n.scale) throw Error('Unexpected transform ' + name);
    function transform(v, direction = false) {
      const values = rotate(...v, n.rotation);
      if (!direction && n.translation) for (let k = 0; k < 3; k++) values[k] += n.translation[k];
      return parent(values, direction);
    }
    for (const child of n.children || []) node(child, transform);
    if (n.mesh == null) return;

    for (const p of model.meshes[n.mesh].primitives) {
      const vs = data(p.attributes.POSITION),
        ns = data(p.attributes.NORMAL),
        uv = data(p.attributes.TEXCOORD_0);
      const base = xyz.length / 3;
      for (const i of data(p.indices)) indices.push(base + i);
      for (let i = 0; i < vs.length / 3; i++) {
        const j = i * 3;
        const [x, y, z] = transform([vs[j], vs[j + 1], vs[j + 2]]);
        const [nx, ny, nz] = transform([ns[j], ns[j + 1], ns[j + 2]], true);
        xyz.push(x, y, -z);
        attributes.push(nx, ny, -nz, uv[2 * i], uv[2 * i + 1]);
      }
    }
  }
  for (const i of model.scenes[model.scene || 0].nodes) node(i);
  const [tri, error] = simplify.simplifyWithAttributes(
    Uint32Array.from(indices),
    Float32Array.from(xyz),
    3,
    Float32Array.from(attributes),
    5,
    [0.068, 0.068, 0.068, 0.38, 0.38],
    null,
    target * 3,
    0.059,
    ['Permissive', 'Prune']
  );
  const verts = Array.from(new Set(tri)),
    lookup = new Map(verts.map((v, i) => [v, i]));
  if (verts.length > 65535 || !verts.length) throw Error('Vertex count ' + verts.length);
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const v of verts)
    for (let k = 0; k < 3; k++) {
      const value = xyz[v * 3 + k];
      min[k] = Math.min(min[k], value);
      max[k] = Math.max(max[k], value);
    }
  const extent = max.map((x, i) => x - min[i]);
  const out = Buffer.alloc(20 + 16 * verts.length + 2 * tri.length);
  out.writeUInt32LE(verts.length, 0);
  out.writeUInt32LE(tri.length, 4);
  extent.forEach((n, i) => out.writeFloatLE(n, 8 + i * 4));
  const clamp = (n) => Math.max(0, Math.min(1, n));
  let pos = 20,
    wraps = 0;
  for (const id of verts) {
    for (let k = 0; k < 3; k++) {
      out.writeUInt16LE(Math.round(65535 * clamp((xyz[3 * id + k] - min[k]) / extent[k])), pos);
      pos += 2;
    }
    for (let k = 0; k < 3; k++) {
      out.writeInt16LE(Math.round(32767 * attributes[5 * id + k]), pos);
      pos += 2;
    }
    for (let k = 3; k < 5; k++) {
      const value = attributes[5 * id + k] % 1;
      if (value < -0.003 || value > 1.003) wraps++;
      out.writeUInt16LE(Math.round(65535 * clamp(value)), pos);
      pos += 2;
    }
  }
  for (const index of tri) {
    out.writeUInt16LE(lookup.get(index), pos);
    pos += 2;
  }
  parts.push(out);
  console.log(
    name,
    tri.length / 3,
    'triangles, dimensions',
    extent.map((x) => x.toFixed(2)).join(' x '),
    'UV wraps',
    wraps,
    'error',
    error.toFixed(3)
  );
}
write('assets/equipment.bin', Buffer.concat(parts));
// Resize the original colour, normal, roughness and occlusion data as one tile set.
for (const [i, name] of ['color', 'normal', 'arm'].entries()) {
  const side = i === 0 ? 768 : 512;
  execFileSync('montage', [
    ...maps[i],
    '-tile',
    '4x4',
    '-geometry',
    side + 'x' + side + '!+0+0',
    '-sampling-factor',
    '4:4:4',
    '-quality',
    i === 0 ? '92' : '89',
    'assets/equipment-' + name + '.jpg',
  ]);
}
