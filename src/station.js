'use strict';
// Landmarks on the far side of the handrails and above the playable volume.
// The last tower receives the same three connections as the final console.
function beaconTower(m, x, z, top) {
  const side = x < 0 ? -1 : 1;
  m.local(x, 0, z, 0, 0, 0, () => {
    m.tube([0, -8, 0], [0, 1.22, 0], 4.81, iron, STEEL, 20, 4.39);
    for (let i = 0; i < 5; i++) {
      const lo = 1.22 + (i * (top - 1.22)) / 5,
        hi = 1.22 + ((i + 1) * (top - 1.22)) / 5;
      m.tube(
        [0, lo, 0],
        [0, hi, 0],
        4.06 - 0.36 * i,
        i % 2 ? 0x99372c : 0xcfc9b7,
        PAINT,
        24,
        3.7 - 0.36 * i
      );
      m.tube([0, lo, 0], [0, lo + 0.13, 0], 4.16 - 0.36 * i, iron, STEEL, 24);
      for (let a = 0; a < 8; a++)
        m.local(0, lo, 0, (a * TAU) / 8, 0, 0, () => {
          m.hull(0, 1.31, -3.98 + 0.36 * i, 0.69, 1.16, 0.38, 0.12, iron);
          m.box(
            0,
            1.38,
            -4.19 + 0.36 * i,
            0.48,
            0.87,
            0.093,
            i % 2 ? deep : 0xffdb8c,
            i % 2 ? GLASS : LAMP
          );
        });
    }
    m.tube([0, top - 0.4, 0], [0, top + 0.1, 0], 3.82, iron, STEEL, 24);
    m.tube([0, top, 0], [0, top + 0.26, 0], 2.27, amber, PAINT, 20, 2.08);
    m.tube([0, top + 0.26, 0], [0, top + 3.5, 0], 1.98, 0x1e343e, GLASS, 20);
    for (let i = 0; i < 24; i++)
      m.local(0, top, 0, (i * TAU) / 24, 0, 0, () => {
        m.box(0, 0.69, 3.63, 0.075, 1.24, 0.072, ivory);
        m.tube([-0.48, 1.32, 3.63], [0.48, 1.32, 3.63], 0.05, steel, STEEL, 6);
        if (i % 2 === 0) m.box(0, 1.78, 2.04, 0.105, 3.42, 0.096, black);
      });
    m.tube([0, top + 3.56, 0], [0, top + 5.2, 0], 2.64, 0xaa4032, PAINT, 20, 0.67);
    m.tube([0, top + 5.18, 0], [0, top + 8.32, 0], 0.17, steel, STEEL, 8, 0.058);
    m.box(0, top + 8.31, 0, 0.21, 0.25, 0.21, red, HOT);
    m.cord([0, top - 1, 0], [-side * 11, 4, 3], 3.55, 0.084);
  });
}
function suspension(m, map) {
  const x = map.width / 2 + 1.49,
    l = map.length;
  for (const s of [-1, 1]) {
    for (const z of [16, 47, 78]) {
      m.box(s * x, 19.2, z, 1.79, 8.41, 2.16, 0x925442);
      m.box(s * x, 23.48, z, 2.21, 0.43, 2.53, iron);
      m.box(s * x, 23.9, z, 0.45, 0.49, 0.48, red, HOT);
      for (const end of [-1, 1]) {
        if ((z !== 16 && end === -1) || (z !== 78 && end === 1)) continue;
        for (let k = 1; k <= 6; k++) {
          const from = [s * x, 23 - k * 0.84, z],
            to = [s * (x - 0.72), 0.1, clamp(z + end * (k * 3 + 2), 0, l)];
          m.tube(from, to, 0.112, steel, STEEL, 6);
        }
      }
      if (z >= 78) continue;
      const saddle = (t) => [s * x, 23.24 - 9.15 * 4 * t * (1 - t), z + 31 * t];
      for (let j = 0; j < 16; j++) {
        const a = saddle(j / 16),
          b = saddle((j + 1) / 16);
        m.tube(a, b, 0.211, 0xb76c48, PAINT, 8);
        if (j % 2) m.tube(a, [s * x, 0, a[2]], 0.053, steel, STEEL, 5);
      }
    }
  }
}
function pressureArch(m, map, z, index) {
  const w = map.width / 2,
    h = map.roof,
    dark = map.zone === 'deep';
  const col = dark ? 0xf17829 : 0xb99354;
  for (const s of [-1, 1]) {
    m.box(s * (w - 0.07), 3.68, z, 0.68, 7.41, 1.07, 0x454b51);
    const a = [s * (w - 0.33), h - 4.14, z],
      b = [s * (w - 6.1), h - 1.96, z];
    m.beam(a, b, 0.77, 0.65, 0x34535a, STEEL);
    m.beam([a[0], a[1] - 0.35, z - 0.11], [b[0], b[1] - 0.35, z - 0.11], 0.68, 0.082, col, LIT);
    m.box(s * (w / 2 - 3), h - 1.95, z, w - 5.87, 0.86, 1.06, iron);
    for (let j = 0; j < 4; j++)
      m.box(s * (w * 0.52 + j * 0.61), h - 2.88 + j * 0.23, z - 0.39, 0.29, 0.12, 0.43, ivory);
  }
  m.hull(0, h - 1.97, z, 3.11, 1.23, 1.3, 0.15, 0x243239);
  m.label(0, h - 1.93, z - 0.66, 2.58, 0.56, 8 + (index % 2), ivory);
  m.light(0, h - 2.8, z, col, 6.7);
}
function structures(m, map) {
  const { index: i, length: l, width, zone } = map;
  map.beacon = null;
  if (zone === 'pier' || zone === 'crown') {
    const tower = (map.beacon = {
      x: (i === 20 ? -1 : 1) * (width / 2 + 9),
      z: l * (i === 3 ? 0.34 : 0.69),
      top: i < 10 ? 17 : 23,
    });
    beaconTower(m, tower.x, tower.z, tower.top);
  }
  if (zone === 'bridge') suspension(m, map);
  if (zone === 'deep' || zone === 'pump') {
    for (let z = 17, k = 0; z < l - 11; z += 31, k++) pressureArch(m, map, z, k);
  }
  if (zone === 'bay' || zone === 'cargo') {
    const roof = map.roof ? map.roof - 1.68 : 15.35;
    for (let s of [-1, 1]) {
      const x = s * (width * 0.5 - 0.7);
      m.box(x, roof, l / 2, 0.42, 0.96, l, 0x965f22);
      for (let i = 2; i < l; i += 9) m.box(x, roof + 0.53, i, 0.46, 0.67, 0.38, iron);
    }
  }
}
function workingMachinery(m, game) {
  const { map, time: t } = game,
    { zone, width, length: l } = map;
  if (map.beacon) {
    const { x, z, top } = map.beacon;
    const final = map.index === 23;
    m.local(x, top + 1.8, z, t * 0.62 + 1, 0, 0, () => {
      for (const s of [-1, 1]) {
        m.tube([0, 0, s * 1.91], [0, 0, s * 2.21], 0.96, iron, STEEL, 14, 0.94);
        m.tube(
          [0, 0, s * 2.21],
          [0, 0, s * 2.25],
          0.82,
          final && game.open ? teal : amber,
          final && !game.open ? GLASS : HOT,
          14
        );
      }
    });
  }
  if (map.index === 23) {
    for (let j = 0; j < 13; j++) {
      const lit = game.goal * 4 + (game.open ? 1 : 0) > j;
      for (const s of [-1, 1]) {
        const x = s * 3.68,
          z = l - 2 - j * 2.18;
        m.box(x, 0.1, z, 0.4, 0.15, 0.41, black);
        m.box(x, 0.18, z, 0.26, 0.05, 0.26, lit ? teal : iron, lit ? HOT : GLASS);
      }
    }
  }
  if (zone === 'bay' || zone === 'cargo') {
    const roof = map.roof ? map.roof - 1.68 : 15.35;
    const z = 0.47 * l + 12.7 * sin(t * 0.082),
      x = width * 0.25 * cos(t * 0.116);
    m.box(0, roof - 0.44, z, width - 1.14, 0.86, 1.74, 0xcd822b);
    m.box(0, roof - 0.83, z, width - 1.07, 0.19, 1.88, iron);
    m.local(x, roof - 1, z, 0, 0, 0, () => {
      m.box(0, 0, 0, 3.08, 0.83, 2.14, black);
      m.label(0, 0.1, -1.102, 2.26, 0.39, 54, amber);
      for (const s of [-1, 1]) {
        m.box(s * 1.25, 0.12, -1.14, 0.14, 0.16, 0.16, red, HOT);
        m.tube([s * 0.78, -0.3, 0], [s * 0.78, -1.4, 0], 0.057, steel);
        m.tube([s * 0.11, -1.45, -0.21], [s * 0.11, -1.45, 0.21], 0.32, amber, PAINT, 10);
      }
      m.box(0, -1.35, 0, 1.84, 0.64, 0.42, 0xc28128);
      m.tube([0, -1.45, 0], [0, -2.07, 0], 0.121, steel);
      for (let j = 0; j < 7; j++) {
        const pos = (k) => [0.27 - 0.27 * cos(k * 0.63), -2.06 - 0.27 * sin(k * 0.63), 0];
        m.tube(pos(j), pos(j + 1), 0.085, black);
      }
    });
  }
  if (map.roof && !map.windows?.length) {
    for (let z = 12; z < l - 5; z += 24) {
      const sign = Math.floor(z / 24) % 2 ? 1 : -1;
      m.local(sign * (width * 0.5 - 0.6), 3.81, z, (sign * PI) / 2, 0, 0, () => {
        for (let j = 0; j < 9; j++)
          m.local(0, 0, 0, 0, 0, (j * TAU) / 9 + t * sign * (game.goal ? 0.85 : 0.24), () => {
            m.local(0, 0.92, -0.14, 0.29, 0, 0.34, () =>
              m.hull(0, 0, 0, 0.42, 1.24, 0.082, 0.063, steel, STEEL)
            );
          });
      });
    }
  }
}
