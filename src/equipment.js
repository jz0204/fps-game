'use strict';
const EQUIPMENT = 19;
// File layout is documented by the writer in tools/props.mjs. Expand indexed
// coordinates once, then batch the static fixtures with the level geometry.
function readEquipment(buffer) {
  const data = new DataView(buffer),
    models = [];
  if (data.getUint32(0) !== 0x45425031 || data.getUint32(4, true) !== 16)
    throw Error('Invalid equipment library');
  let cursor = 8;
  for (let id = 0; id < 16; id++) {
    const n = data.getUint32(cursor, true),
      count = data.getUint32(cursor + 4, true);
    const size = [8, 12, 16].map((offset) => data.getFloat32(cursor + offset, true));
    cursor += 20;
    if (n > 65535 || count % 3 || cursor + 16 * n + 2 * count > buffer.byteLength)
      throw Error('Incomplete geometry');
    const v = new Float32Array(n * 8);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < 3; i++)
        v[8 * j + i] = data.getUint16(cursor + i * 2, true) / 65535 - (i === 1 ? 0 : 0.5);
      for (let i = 0; i < 3; i++) v[8 * j + 3 + i] = data.getInt16(cursor + 6 + i * 2, true) / 32767;
      const u = clamp(data.getUint16(cursor + 12, true) / 65535, 0.0025, 0.9975);
      const t = clamp(data.getUint16(cursor + 14, true) / 65535, 0.0025, 0.9975);
      v[8 * j + 6] = ((id % 4) + u) / 4;
      v[8 * j + 7] = (Math.floor(id / 4) + t) / 4;
      cursor += 16;
    }
    const indices = new Uint16Array(buffer, cursor, count);
    cursor += count * 2;
    models.push({ v, indices, size });
  }
  if (cursor !== buffer.byteLength) throw Error('Unexpected equipment data');
  return models;
}
async function loadEquipment() {
  const response = await fetch('assets/equipment.bin');
  if (!response.ok) throw Error('Missing equipment data');
  return readEquipment(await response.arrayBuffer());
}
function model(m, id, x, y, z, w, h, d, yaw = 0) {
  const asset = m.equipment?.[id];
  if (!asset) return false;
  const { v, indices, size } = asset;
  const sx = w || (h * size[0]) / size[1],
    sz = d || (h * size[2]) / size[1];
  const color = [1, 1, 1],
    positions = new Array(v.length / 8),
    normals = new Array(v.length / 8);
  m.local(x, y, z, yaw, 0, 0, () => {
    for (let i = 0; i < positions.length; i++) {
      const j = i * 8;
      positions[i] = turn(m.m, v[j] * sx, v[j + 1] * h, v[j + 2] * sz);
      normals[i] = unit(
        turn(m.m, (v[j + 3] * size[0]) / sx, (v[j + 4] * size[1]) / h, (v[j + 5] * size[2]) / sz)
      );
    }
    for (let j = 0; j < indices.length; j++) {
      const i = indices[j];
      m.vertex(positions[i], normals[i], v[8 * i + 6], v[8 * i + 7], color, EQUIPMENT);
    }
  });
  return true;
}
function dressFixture(m, b) {
  const { w, d, h, fixture: id } = b;
  if (!m.equipment) {
    m.hull(0, h / 2, 0, w, h, d, 0.12, id === 3 ? 0x873526 : 0x556068, FLUTE);
    m.box(0, h * 0.74, 0, w + 0.029, 0.088, d + 0.029, amber);
    return;
  }
  if (id === 10) {
    model(m, id, 0, 0, 0, w, h * 0.72, d);
    model(m, b.lab ? 11 : 12, 0.11, h * 0.72, -0.06, 0, h * 0.28, 0, -0.38);
  } else if (id === 7) {
    model(m, id, 0, 0, 0, w, h, d, b.yaw || 0);
    model(m, 13, 0.21, h * 0.75, -d * 0.5 - 0.026, 0, 0.31, 0);
  } else if (id === 5) {
    model(m, id, 0, 0, 0, w, h * 0.8, d);
    model(m, 12, 0, h * 0.8, 0.014, 0, h * 0.2, 0, 0.34);
  } else model(m, id, 0, 0, 0, w, h, d, b.yaw || 0);
}
