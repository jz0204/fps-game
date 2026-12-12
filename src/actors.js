'use strict';
// The final machine carries the station's missing beacon lens. The outer
// segments split apart as the optical cage loses power during each phase.
function crownLens(m, e, t) {
  const lit = e.shield ? 0x45e3fe : e.wind ? 0xffbf55 : 0xec5428;
  const spin = t * 0.125 + 0.034 * sin(t * 2),
    open = 0.14 * e.phase + (e.shield ? 0.38 : 0);
  for (const side of [-1, 1]) {
    m.beam([side * 1.77, 0.27, 0.56], [side * 2.65, 2.56, 0.46], 0.64, 0.55, 0x293a42, STEEL);
    m.tube([side * 2.55, 2.39, 0.5], [side * 2.7, 3.17, 0.37], 0.09, steel);
    m.tube([side * 2.7, 3.17, 0.37], [side * 2.74, 3.38, 0.34], 0.107, lit, HOT);
    m.cord([side * 2.6, 2.63, 0.47], [side * 1.2, 1.45, 0.82], 0.91, 0.086);
    m.cord([side * 2.66, 2.41, 0.42], [side * 4.75, 0.93, -0.41], 0.74, 0.066);
    m.local(side * 2.44, 1.71, 0.7, 0, 0.05, -side * 0.39, () => {
      m.hull(0, 0, 0, 1.27, 1.12, 0.91, 0.26, 0xc1602e, PAINT, 0.88);
      m.hull(0, 0, 0.46, 1.01, 0.81, 0.21, 0.15, iron, STEEL);
      for (let i = -2; i <= 2; i++)
        m.box(0, 0.13 * i, 0.57, 0.81, 0.052, 0.049, i === 0 ? lit : black, i === 0 ? LAMP : RUBBER);
    });
  }
  for (let j = 0; j < 20; j++) {
    const step = TAU / 20,
      angle = j * step + spin;
    m.local(0, 0, 1.81, 0, 0, angle, () => {
      m.tube([-0.336, 2.09, 0.29], [0.336, 2.09, 0.29], 0.098, black, RUBBER, 6);
      if ((e.phase === 2 && j % 5 === 0) || (e.phase === 1 && j % 10 === 0)) return;
      const r = 2.04 + open + 0.033 * cos(t * 3 + j * step * 4);
      m.beam([0, 1.49, -0.06], [0, r, 0.37], 0.167, 0.183, steel, STEEL);
      m.local(0, r, 0.45, 0, -0.23 - open * 0.37, 0, () => {
        m.hull(0, 0, 0, 0.59, 0.71, 0.39, 0.08, j % 5 ? 0x263840 : 0xe09629, PAINT, 0.82);
        m.hull(0, 0, 0.19, 0.46, 0.6, 0.14, 0.069, iron, STEEL, 0.82);
        m.box(0, -0.108, 0.265, 0.366, 0.122, 0.065, lit, LIT);
        m.box(0, 0.15, 0.267, 0.24, 0.043, 0.058, j % 2 ? steel : ivory, PAINT);
        for (const s of [-1, 1])
          m.tube([s * 0.18, 0.222, 0.249], [s * 0.18, 0.222, 0.314], 0.034, black, RUBBER, 6);
      });
    });
  }
  m.light(0, 2.6, 2.61, lit, 4.4);
}
function drone(m, e, time) {
  const { type, boss, wind, stun } = e;
  const hot = e.shield ? 0x45e3fe : stun > 0 ? teal : wind ? 0xffbc40 : red,
    coat = e.hit > 0.107 ? 0xffd6ab : type === 2 ? 0x9ea7a4 : type === 3 ? 0x454b48 : 0x5a6b70;
  const t = time + e.seed;
  m.local(e.x, e.y, e.z, e.yaw, 0, e.roll, () => {
    if (boss) {
      // Four articulated engine pods, an external service frame and a revolving optical cage.
      if (e.final) crownLens(m, e, t);
      const trim = e.phase > 0 ? 0xc85625 : 0xcca448;
      m.hull(0, 0, 0, 4.54, 3.26, 3.72, 0.56, 0x283538, STEEL, 0.71);
      m.hull(0, 0, 0.68, 4.72, 2.83, 1.28, 0.42, coat, PAINT, 0.82);
      m.hull(0, 1.55, 0, 2.66, 1.22, 2.3, 0.32, amber, PAINT, 0.9);
      m.box(0, 1.61, 1.14, 1.88, 0.48, 0.16, black, GLASS);
      m.box(0, 1.95, 1.1, 1.77, 0.086, 0.123, iron);
      m.local(0, 1.78, 1.25, PI, 0, 0, () => m.label(0, 0, 0, 1.27, 0.19, 13));
      for (const s of [-1, 1]) {
        m.hull(s * 1.46, 0.06, 1.91, 0.51, 1.76, 0.48, 0.14, 0x343b3a, STEEL, 0.83);
        for (let k = -2; k <= 2; k++) m.box(s * 1.48, k * 0.22, 2.161, 0.26, 0.093, 0.026, black, RUBBER);
        for (const k of [-1, 1]) {
          m.cord([s * 1.27, k * 0.62, 1.76], [s * 2.71, k * 0.41, 1.47], 0.54, 0.059, black);
          m.tube([s * 1.1, k * 0.97, 1.45], [s * 1.89, k * 0.6, 1.29], 0.091, steel, STEEL, 7);
          m.box(s * 1.12, k * 1.16, 1.69, 0.19, 0.18, 0.29, trim);
        }
        m.tube([s * 1.11, 1.19, 0.88], [s * 1.57, 1.98, 0.32], 0.051, steel);
        m.box(s * 1.57, 1.99, 0.32, 0.108, 0.16, 0.108, hot, LIT);
      }
      m.hull(0, -1.4, -0.37, 2.78, 0.67, 2.88, 0.19, black, RUBBER, 0.87);
      for (let k = -6; k <= 6; k++) m.box(k * 0.13, -1.72, -0.44, 0.054, 0.074, 1.58, steel, STEEL);
      for (const s of [-1, 1]) {
        m.local(s * 2.05, 0, 0, 0, 0.13, s * sin(t) * 0.18, () => {
          m.hull(s * 0.85, 0, 0, 1.94, 1.68, 4.48, 0.32, coat, PAINT, 0.63);
          m.hull(s * 1.9, 0, 0.1, 0.63, 2.27, 2.85, 0.16, 0xd58834);
          const a = s * 0.86;
          m.hull(a, 0, 2.21, 1.19, 1.04, 0.22, 0.15, 0x222b2e, STEEL, 0.89);
          m.hull(a, 0, 2.35, 0.89, 0.77, 0.09, 0.06, black, RUBBER);
          for (let j = -3; j <= 3; j++) m.box(a, j * 0.091, 2.405, 0.69, 0.044, 0.037, iron, STEEL);
          for (const k of [-1, 1]) {
            m.tube([a + k * 0.49, 0.36, 2.24], [a + k * 0.49, 0.36, 2.348], 0.048, steel, STEEL, 6);
            m.tube([a + k * 0.49, -0.36, 2.24], [a + k * 0.49, -0.36, 2.348], 0.048, steel, STEEL, 6);
            m.box(a + k * 0.48, 0, 2.334, 0.048, 0.43, 0.031, trim);
            m.hull(a, k * 0.78, -0.17, 1.67, 0.21, 2.99, 0.061, iron, PAINT, 0.82);
          }
          m.box(a, -0.77, 1.34, 0.66, 0.14, 0.096, hot, LIT);
          m.local(a, 0, 2.423, PI, 0, 0, () => m.label(0, 0, 0, 0.39, 0.19, 0, white));
          for (const k of [-1, 1]) {
            const px = s * 2.82,
              pz = k * 1.22;
            for (const y of [-0.41, 0.56])
              m.tube([px, y, pz], [px, y + 0.14, pz], y > 0 ? 1.01 : 0.92, 0x262d30, STEEL, 20);
            m.tube([px, -0.84, pz], [px, -0.69, pz], 0.82, 0x161f20, STEEL, 24, 0.86, false);
            m.tube([px, -0.88, pz], [px, -0.74, pz], 0.47, 0x182124, STEEL, 16);
            m.tube([px, -0.91, pz], [px, -0.88, pz], 0.29, iron, STEEL, 16);
            for (let i = 0; i < 12; i++) {
              m.local(px, 0, pz, (i * TAU) / 12, 0, 0, () => {
                m.beam([0, -0.51, 0.842], [0, 0.93, 1], 0.071, 0.067, 0x485357, STEEL);
                m.box(0, 0.84, 1.02, 0.115, 0.14, 0.083, i % 3 === 0 ? trim : 0x525e5d);
                m.box(0, -0.79, 0.622, 0.036, 0.052, 0.381, steel, STEEL);
              });
            }
            m.tube([s * 1.88, 0, k * 1.22], [s * 2.62, 0.29, k * 1.22], 0.27, iron);
            m.tube([s * 2.82, -0.65, k * 1.22], [s * 2.82, 0.98, k * 1.22], 0.83, iron, STEEL, 14, 1);
            m.tube([s * 2.82, -0.65, k * 1.22], [s * 2.82, -0.74, k * 1.22], 0.69, hot, LIT, 12);
            m.tube([s * 2.82, 0.98, k * 1.22], [s * 2.82, 1.08, k * 1.22], 1.09, amber, PAINT, 12);
          }
          for (let k = 0; k < 6; k++) m.box(s * 0.91, -0.46 + 0.18 * k, 1.86, 0.71, 0.064, 0.14, hot, LIT);
        });
        m.cord([s * 2.9, 0, -1], [s * 0.71, -0.62, -1], 1.62, 0.11, black);
        m.tube([s * 0.66, 1.72, -0.4], [s * 0.77, 3.3, -0.4], 0.062, steel, STEEL, 7, 0.024);
      }
      const glow = e.shield ? 0x56ceff : hot;
      m.tube([0, 0, 1.06], [0, 0, 1.89], 1.34, black, STEEL, 24, 0.97);
      m.tube([0, 0, 1.89], [0, 0, 2], 0.83, 0x121a1d, GLASS, 32, 0.73);
      m.tube([0, 0, 2], [0, 0, 2.05], 0.67, glow, LIT, 32, 0.63);
      m.tube([0, 0, 2.06], [0, 0, 2.17], 0.51, black, STEEL, 32, 0.53);
      m.tube([0, 0, 2.17], [0, 0, 2.19], 0.42, glow, HOT, 24, 0.32);
      for (let j = 0; j < 18; j++)
        m.local(0, 0, 0, 0, 0, (j * TAU) / 18 - t * 0.5, () => {
          m.box(0, 0.68, 2.082, 0.051, 0.34, 0.083, iron, STEEL);
          m.box(0.04, 0.84, 2.102, 0.074, 0.058, 0.077, j % 2 ? trim : steel);
        });
      for (let j = 0; j < 9; j++)
        m.local(0, 0, 0, 0, 0, (j * TAU) / 9 + t * 0.27, () => {
          m.hull(0, 1.13, 1.84, 0.63, 0.46, 0.57, 0.09, steel, STEEL, 0.78);
          m.hull(0, 1.13, 2.13, 0.438, 0.22, 0.058, 0.037, black);
          m.box(0, 1.13, 2.17, 0.31, 0.042, 0.037, glow, LIT);
          m.box(0, 1.361, 1.84, 0.226, 0.035, 0.39, trim);
        });
      m.light(0, 0, 2.42, glow, 1.53);
      return;
    }
    const scale = type === 3 ? 1.38 : 1;
    m.hull(0, 0, 0, 1.02 * scale, 0.72 * scale, 0.94 * scale, 0.174, black, STEEL, 0.78);
    m.hull(0, 0.14, 0, 1.06 * scale, 0.55 * scale, 0.68 * scale, 0.14, coat, PAINT, 0.96);
    m.hull(0, 0.05, 0.41 * scale, 0.78 * scale, 0.36 * scale, 0.26, 0.11, 0x152029, GLASS);
    m.tube([0, 0.067, 0.47 * scale], [0, 0.067, 0.61 * scale], 0.163 * scale, steel, STEEL, 12);
    m.tube([0, 0.067, 0.61 * scale], [0, 0.067, 0.64 * scale], 0.119 * scale, hot, HOT, 12);
    m.tube([0, 0.067, 0.642 * scale], [0, 0.067, 0.654 * scale], 0.084 * scale, 0x0b181a, GLASS, 16);
    m.tube([0, 0.067, 0.655 * scale], [0, 0.067, 0.664 * scale], 0.052 * scale, hot, HOT, 16);
    m.box(0, 0.067, 0.666 * scale, 0.47, 0.012, 0.017, hot, LIT);
    m.hull(0, 0.329 * scale, 0, 0.71 * scale, 0.281 * scale, 0.72 * scale, 0.082, coat, PAINT, 0.8);
    m.box(0, 0.32 * scale, 0.373 * scale, 0.47 * scale, 0.124, 0.048, black);
    m.local(0, 0.32 * scale, 0.404 * scale, PI, 0, 0, () => m.label(0, 0, 0, 0.382, 0.088, 0));
    for (let i = 0; i < 6; i++)
      m.box(0, 0.471 * scale, (-0.24 + i * 0.067) * scale, 0.418 * scale, 0.011, 0.029, black, RUBBER);
    m.box(0, -0.27 * scale, 0.29, 0.44, 0.079, 0.26, amber);
    m.light(0, 0, 0.97, hot, wind ? 3.5 : 1.14);
    for (const s of [-1, 1]) {
      m.box(s * 0.42 * scale, 0.05 * scale, 0.13, 0.14, 0.52 * scale, 0.46, 0xb46a23);
      m.box(s * 0.43 * scale, 0.23, -0.16, 0.069, 0.42, 0.075, iron);
      m.box(s * 0.375 * scale, 0.165 * scale, 0.431 * scale, 0.083, 0.131, 0.05, iron, STEEL);
      m.box(s * 0.29 * scale, -0.064, 0.554 * scale, 0.082, 0.024, 0.024, white, LIT);
      m.tube(
        [s * 0.385 * scale, -0.193, 0.314 * scale],
        [s * 0.385 * scale, -0.193, 0.422 * scale],
        0.068,
        iron,
        STEEL,
        8
      );
      m.cord([s * 0.37 * scale, 0.027, 0.24], [s * 0.58 * scale, 0.06, 0.08], 0.33, 0.024, black, 5);
      if (type === 1) {
        for (let k = -1; k <= 1; k++) {
          const a = e.travel * 4.7 + k * 2.41 + (s + 1) * 1.57;
          const hip = [s * 0.37, 0, k * 0.27],
            knee = [s * (0.84 - abs(k) * 0.17), 0.18 + cos(a) * 0.084, k * 0.74],
            foot = [
              s * (1.05 - 0.19 * abs(k)),
              -0.695 + Math.max(0, sin(a)) * 0.36,
              k * 0.93 + cos(a) * 0.24,
            ];
          m.beam(hip, knee, 0.15, 0.2, coat);
          m.tube(knee, foot, 0.12, iron, STEEL, 6, 0.048);
          m.box(...knee, 0.21, 0.24, 0.23, amber);
          m.box(...foot, 0.13, 0.084, 0.19, black);
        }
      } else {
        if (type === 3) {
          m.hull(s * 0.94, -0.12, 0.11, 0.62, 1.52, 0.83, 0.14, coat);
          m.hull(s * 0.94, -0.13, 0.57, 0.52, 1.34, 0.19, 0.07, iron);
          m.box(s * 0.94, 0.22, 0.68, 0.36, 0.13, 0.044, hot, LIT);
          m.tube([s * 0.94, -0.84, 0], [s * 0.94, -0.96, 0], 0.23, 0x9bddff, LAMP, 10);
        } else {
          for (const k of [-1, 1]) {
            const a = s * 0.86,
              b = k * 0.51;
            m.beam([s * 0.32, 0.13, k * 0.14], [a, 0.17, b], 0.095, 0.114, iron);
            m.tube([a, 0.014, b], [a, 0.31, b], 0.39, coat, PAINT, 14, 0.413, false);
            m.tube([a, 0.025, b], [a, 0.061, b], 0.406, 0x1b282c, STEEL, 14, 0.406, false);
            m.tube([a, 0.274, b], [a, 0.332, b], 0.422, 0x273335, STEEL, 14, 0.422, false);
            m.tube([a, 0.172, b], [a, 0.201, b], 0.409, 0xbc7833, PAINT, 14, 0.412, false);
            for (let j = 0; j < 5; j++)
              m.local(a, 0, b, (j * TAU) / 5, 0, 0, () => {
                m.box(0, 0.17, 0.407, 0.044, 0.244, 0.035, iron);
                m.box(0, 0.034, 0.21, 0.034, 0.031, 0.389, black);
              });
            m.tube([a, 0.13, b], [a, 0.32, b], 0.089, black, STEEL, 6);
            m.local(a, 0.235, b, t * 29 * s, 0, 0, () => m.box(0, 0, 0, 0.74, 0.034, 0.094, black));
            m.box(a, 0.12, b + 0.39, 0.2, 0.042, 0.05, k > 0 ? hot : teal, LIT);
          }
        }
        if (type === 2) {
          m.tube([s * 0.25, 0.23, -0.29], [s * 0.36, 0.93, -0.32], 0.029, black, STEEL, 6);
          m.hull(s * 0.68, -0.13, 0, 0.41, 0.83, 1.29, 0.091, 0x727777);
          m.hull(s * 0.68, -0.177, 0.644, 0.346, 0.46, 0.092, 0.048, 0x1b272b, STEEL);
          m.box(s * 0.68, -0.181, 0.701, 0.217, 0.037, 0.033, hot, LIT);
          for (let j = 0; j < 4; j++)
            m.box(s * 0.68, -0.239 - j * 0.04, 0.697, 0.183, 0.02, 0.032, steel, STEEL);
        }
      }
    }
  });
}
// Floating instruments and objective beacons.
function instruments(m, game) {
  if (game.map.voyage) return voyageActors(m, game);
  const { map, time, goal, open } = game;
  marineLife(m, game);
  workingMachinery(m, game);
  for (const { x, z, phase, rate } of map.turbines || []) {
    for (let k = 0; k < 3; k++)
      m.local(x, 26, z - 3.7, 0, 0, (k * TAU) / 3 + phase + time * rate, () => {
        m.tube([0, 0, 0], [0, 5, 0], 0.52, ivory, PAINT, 8, 1.02);
        m.tube([0, 5, 0], [0, 20, 0], 1.02, ivory, PAINT, 8, 0.17);
        m.tube([0, 20, 0], [0, 21, 0], 0.17, 0xb35b37, PAINT, 6, 0.069);
      });
    m.tube([x, 26, z - 2.86], [x, 26, z - 5.65], 1.21, ivory, PAINT, 12, 0.38);
  }
  for (const q of game.fx) {
    if (q.kind !== 'blast') continue;
    const age = q.max - q.life,
      r = rng(1283),
      s = Math.min(q.size, 1.74);
    for (let j = 0; j < 19; j++) {
      const u = TAU * r(),
        v = s * (1.1 + 4 * r()),
        h = r() * 0.09 + 0.052;
      const x = q.a.x + cos(u) * v * age,
        z = q.a.z + sin(u) * v * age;
      const y = q.a.y + (r() - 0.42) * v * age - 4.905 * age * age;
      if (y < 0) continue;
      m.local(x, y, z, u + age * 13, u * 4 + age * 9, -u + age * 11, () =>
        m.box(0, 0, 0, h * 1.7, h * 0.53, h * 2.2, j % 4 === 0 ? amber : iron, j % 6 ? STEEL : LIT)
      );
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (1.22 + open * 2.39),
      z = map.length;
    m.box(x, 2.22, z, 2.42, 4.55, 0.22, 0x455258, STEEL);
    m.box(x, 2.22, z - 0.14, 2.06, 3.73, 0.18, 0x344148, FLUTE);
    m.box(x - s * 1.09, 2.26, z - 0.16, 0.09, 4.4, 0.04, open ? teal : 0xcd4829, LIT);
    m.box(x, 2.33, z - 0.25, 2.28, 0.29, 0.07, amber);
    m.label(x, 2.33, z - 0.294, 1.77, 0.21, open ? 6 : 11, black);
  }
  if (open) m.light(0, 2, zExit(map), teal, 4);
  for (const item of map.items)
    if (!item.used) {
      m.local(item.x, 0, item.z, time * 0.48, 0, 0, () => {
        m.hull(0, 0.34, 0, 1, 0.65, 0.65, 0.09, 0xd4dbcb);
        m.box(0, 0.52, 0, 1.016, 0.085, 0.66, 0x1c675e);
        m.box(0, 0.34, -0.346, 0.38, 0.39, 0.06, 0x1c644e);
        m.label(0, 0.34, -0.38, 0.24, 0.26, 51);
        m.box(0, 1.05 + 0.09 * sin(time * 3), 0, 0.46, 0.108, 0.071, teal, HOT);
        m.box(0, 1.05 + 0.09 * sin(time * 3), 0, 0.108, 0.46, 0.071, teal, HOT);
      });
    }
  for (const [i, node] of map.nodes.entries()) {
    const { x, z, kind, complete } = node;
    const active = goal === i,
      color = active ? teal : complete ? 0x44867c : 0x896348;
    if ('lt'.includes(kind)) {
      m.local(x, 1.53, z, 0, 0.23, 0, () => {
        m.hull(0, 0, 0, 1.19, 0.84, 0.39, 0.071, black);
        for (const s of [-1, 1]) {
          m.box(0, 0, s * 0.205, 1, 0.62, 0.042, 0x0a2022, GLASS);
          for (let k = 0; k < 6; k++) {
            const w = 0.55 + 0.21 * sin(k + time * 2);
            m.box(w / 2 - 0.42, 0.116 - k * 0.058, s * 0.232, w, 0.023, 0.014, color, LIT);
          }
          m.box(0, 0.216, s * 0.239, 0.86, 0.074, 0.021, color, LIT);
        }
      });
      if (active) {
        m.box(x, 1.14, z, 1.43, 0.088, 1.1, color, HOT);
        m.light(x, 2, z - 0.61, teal, 3.4);
      }
    }
    if (kind === 'f' && !complete) {
      const c = active ? 0xff922a : 0x83573c;
      m.local(x, 2, z, time * 0.71, 0.61, time * 0.26, () => {
        m.hull(0, 0, 0, 1.07, 1.07, 1.07, 0.21, c, active ? LIT : PAINT);
        for (let j = 0; j < 4; j++)
          m.local(0, 0, 0, 0, 0, (j * PI) / 2, () => {
            m.hull(0.52, 0.52, 0, 0.25, 0.24, 1.31, 0.03, iron, STEEL);
            m.box(0, 0.55, 0, 1.19, 0.041, 0.176, black);
          });
      });
      if (active) m.light(x, 1.41, z, c, 5);
    }
    if (active && 'rge'.includes(kind)) {
      const radius = kind === 'g' ? 6.5 : kind === 'e' ? 1.75 : 3.5;
      for (let j = 0; j < 44; j++)
        m.local(x, 0.063, z, (TAU * j) / 44 + time * 0.12, 0, 0, () => {
          m.box(0, 0, radius, radius * 0.098, 0.046, 0.084, color, LIT);
          if (j % 11 === 0) m.box(0, 0.43, radius, 0.065, 0.86, 0.095, color, LIT);
        });
      m.light(x, 0.78, z, color, 3.7);
    }
  }
  if (game.lift) {
    const q = game.lift;
    m.local(q.x, q.y, q.z, q.yaw || 0, 0, 0, () => {
      m.hull(0, 0, 0, 1.22, 0.66, 1.66, 0.16, amber);
      m.hull(0, 0.44, 0, 0.88, 0.29, 0.87, 0.09, iron);
      m.box(0, -0.25, 0, 1.17, 0.135, 1.69, teal, LIT);
      m.label(0, 0, -0.84, 0.71, 0.176, 0, black);
      m.light(0, -0.21, 0, teal, 2);
    });
  }
}
function zExit(map) {
  return map.length - 1;
}
function actors(game) {
  const m = new Mesh(24576);
  instruments(m, game);
  for (const e of game.enemies) drone(m, e, game.time);
  return m;
}
// View-space salvage gauntlet and three interchangeable field tools.
function glove(m, elbow, wrist, hand, side) {
  const tip = add(hand, [side * 0.025, 0.025, 0.072]);
  m.tube(elbow, wrist, 0.096, 0x303937, CLOTH, 12, 0.063);
  for (let i = 1; i <= 5; i++) {
    const at = (f) => elbow.map((v, k) => lerp(v, wrist[k], f));
    const r = 0.094 - 0.0062 * i;
    m.tube(at(i * 0.16 - 0.05), at(i * 0.16 + 0.036), r + 0.01, 0x444b46, CLOTH, 12, r - 0.001);
  }
  m.tube(wrist, hand, 0.071, 0x1a2324, RUBBER, 12, 0.064);
  m.tube(hand, tip, 0.068, 0x2f3432, CLOTH, 10, 0.052);
  m.tube(wrist, add(wrist, [0, 0.025, 0.028]), 0.075, black, RUBBER, 12);
  for (let j = 0; j < 4; j++) {
    const a = add(hand, [side * 0.038, 0.015, 0.019 + j * 0.026]),
      b = add(a, [-side * 0.021, 0.061, -0.017]),
      c = add(b, [-side * 0.055, 0.019, 0.003]);
    m.tube(a, b, 0.017, 0x2c3334, CLOTH, 7, 0.015);
    m.tube(b, c, 0.016, 0x1e2324, RUBBER, 7, 0.014);
  }
  m.tube(
    add(hand, [-side * 0.038, 0.014, 0.03]),
    add(hand, [-side * 0.066, 0.075, 0.097]),
    0.026,
    black,
    CLOTH,
    8,
    0.02
  );
}
function viewTool(p, time, buffer) {
  const m = buffer ? buffer.reset() : new Mesh(12288),
    tool = p.tool,
    aim = p.ads,
    sprint = p.sprint;
  const c = tool === 0 ? 0x5cf4ff : tool === 1 ? 0xff9638 : 0x94aaff;
  const skin = [0x526367, 0x867053, 0x9fa6a3][tool],
    energy = p.ammo[tool] / guns[tool].size;
  const walk = clamp(p.speed / 4) * (1 - aim * 0.75),
    bounce = sin(p.bob) * 0.014 * walk;
  const reload = p.reload / guns[tool].reload,
    change = sin(PI * reload),
    equip = sin((PI * p.swap) / 0.38);
  const x = lerp(0.214, 0, aim) + bounce + 0.042 * sprint - 0.041 * change;
  const y =
    lerp(-0.228, -0.152, aim) +
    0.007 * cos(p.bob * 2) * walk +
    0.0022 * sin(time * 2) -
    0.096 * sprint -
    0.07 * change -
    0.25 * equip;
  const z = 0.485 - 0.071 * p.recoil - 0.029 * sprint + 0.035 * aim;
  m.local(
    x,
    y,
    z,
    lerp(-0.151, 0, aim) - sprint * 0.63 + 0.34 * change,
    0.022 * (1 - aim) + p.recoil * 0.094 - 0.08 * sprint + 0.34 * change,
    p.tilt - 0.073 * sprint + 0.73 * change,
    () => {
      glove(m, [0.19, -0.24, -0.32], [0.035, -0.162, -0.145], [0.009, -0.111, -0.051], 1);
      const lift = 0.21 * change;
      glove(
        m,
        [-0.46, -0.23, -0.28],
        [-0.092 - lift * 0.5, -0.129 - lift, 0.19 - lift],
        [-0.049 - lift * 0.4, -0.087 - lift, 0.27 - lift],
        -1
      );
      m.hull(0, -0.003, 0, 0.152, 0.161, 0.406, 0.034, 0x202729, STEEL);
      m.hull(0, 0.018, -0.064, 0.164, 0.139, 0.245, 0.032, skin, PAINT, 0.98);
      m.hull(0, 0.012, -0.193, 0.162, 0.135, 0.027, 0.027, 0x303b41, RUBBER);
      m.hull(0, 0.017, -0.21, 0.129, 0.094, 0.014, 0.014, 0x171c1e, STEEL);
      m.box(0, 0.023, -0.219, 0.102, 0.056, 0.007, 0x0c171b, GLASS);
      for (let j = 0; j < 10; j++)
        m.box(
          -0.042 + j * 0.0092,
          0.015,
          -0.224,
          0.006,
          0.009,
          0.003,
          j < energy * 10 ? c : iron,
          j < energy * 10 ? LIT : PAINT
        );
      m.box(-0.014, 0.034, -0.224, 0.062, 0.003, 0.004, c, LIT);
      m.label(0.002, -0.02, -0.22, 0.085, 0.009, 56 + tool);
      m.hull(0, -0.127, -0.045, 0.086, 0.151, 0.106, 0.013, black, RUBBER);
      m.hull(0, -0.067, 0.115, 0.105, 0.127, 0.13, 0.012, iron);
      m.hull(-0.091 * change, -0.129 - change * 0.131, 0.114, 0.086, 0.111, 0.098, 0.014, amber);
      m.hull(0, 0, 0.269, 0.121, 0.137, 0.35, 0.019, black, RUBBER);
      for (let j = 0; j < 7; j++)
        m.hull(0, 0, 0.159 + j * 0.037, 0.144, 0.16, 0.019, 0.022, j === 4 ? amber : iron, STEEL);
      for (const sign of [-1, 1]) {
        const a = sign * 0.078;
        m.box(a, 0.01, 0.228, 0.007, 0.031, 0.321, black);
        m.box(a + sign * 0.005, 0.016, 0.211, 0.005, 0.004, 0.216, c, LIT);
        m.hull(a, 0.035, -0.024, 0.022, 0.039, 0.196, 0.006, 0x3b4547, STEEL);
        m.box(a, 0.06, -0.114, 0.018, 0.008, 0.04, amber);
        m.tube([a, 0.014, -0.155], [a, 0.014, 0.083], 0.012, steel, STEEL, 8);
        for (let i = 0; i < 3; i++)
          m.tube([a, 0.014, -0.14 + i * 0.083], [a, 0.014, -0.13 + i * 0.083], 0.015, black, STEEL, 8);
        for (const y of [-0.021, 0.061]) {
          m.tube([sign * 0.061, y, -0.203], [sign * 0.061, y, -0.212], 0.006, steel, STEEL, 6);
          m.box(sign * 0.061, y, -0.213, 0.007, 0.001, 0.001, black);
        }
      }
      if (tool === 1) {
        m.hull(0, -0.011, 0.326, 0.195, 0.23, 0.31, 0.036, skin, PAINT, 0.88);
        for (let j = 0; j < 4; j++)
          m.hull(
            0,
            0,
            0.32 + 0.05 * j,
            0.196,
            0.226,
            0.019,
            0.033,
            j === 2 ? c : iron,
            j === 2 ? LIT : STEEL
          );
      } else {
        m.tube([0, 0, 0.348], [0, 0, 0.573], 0.075, iron, STEEL, 16, 0.057);
        for (let j = 0; j < 5; j++)
          m.tube(
            [0, 0, 0.4 + j * 0.027],
            [0, 0, 0.413 + j * 0.027],
            0.071,
            j % 2 ? c : skin,
            j % 2 ? LIT : STEEL,
            16
          );
        if (tool === 2)
          for (const s of [-1, 1])
            m.hull(s * 0.063, 0.015, 0.531, 0.036, 0.12, 0.324, 0.01, skin, PAINT, 0.55);
      }
      // Casing seams, service marks and capacitive charge indicators.
      m.hull(0, 0.084, -0.127, 0.106, 0.025, 0.106, 0.008, 0x273233, STEEL);
      m.box(0, 0.097, -0.134, 0.073, 0.002, 0.043, black);
      for (let i = 0; i < 5; i++)
        m.box(
          -0.027 + 0.0135 * i,
          0.099,
          -0.134,
          0.008,
          0.001,
          0.026,
          i / 5 < energy ? c : iron,
          i / 5 < energy ? LIT : PAINT
        );
      for (const s of [-1, 1]) {
        m.tube([0.059 * s, 0.087, -0.17], [0.059 * s, 0.087, -0.067], 0.008, iron, STEEL, 8);
        m.tube([0.059 * s, 0.087, -0.176], [0.059 * s, 0.087, -0.159], 0.0087, black, STEEL, 8);
        m.box(0.072 * s, 0.037, -0.166, 0.03, 0.058, 0.012, 0x192225);
        m.hull(0.056 * s, 0.123, -0.031, 0.019, 0.043, 0.1, 0.004, 0x2b383b, STEEL);
        m.box(0.056 * s, 0.126, -0.084, 0.021, 0.023, 0.012, iron, STEEL);
        m.tube([0.056 * s, 0.127, -0.089], [0.056 * s, 0.127, -0.093], 0.007, steel, STEEL, 8);
        m.box(0.056 * s, 0.127, -0.094, 0.009, 0.0015, 0.001, black);
        for (let i = 0; i < 6; i++)
          m.box(s * 0.088, 0.043, -0.043 + 0.015 * i, 0.006, 0.022, 0.008, 0x242b2b);
        m.local(0.089 * s, 0.039, -0.088, (-s * PI) / 2, 0, 0, () =>
          m.label(0, 0, 0, 0.044, 0.009, 59, ivory)
        );
        m.box(0.046 * s, 0.165, -0.049, 0.009, 0.002, 0.005, 0xb3b6b0);
        m.tube([s * 0.055, 0.128, -0.013], [s * 0.076, 0.128, -0.013], 0.018, black, STEEL, 14);
        m.tube([s * 0.076, 0.128, -0.013], [s * 0.079, 0.128, -0.013], 0.014, iron, STEEL, 12);
        m.box(0.058 * s, 0.091, -0.109, 0.008, 0.006, 0.031, 0xd28e41);
      }
      m.label(0, 0.093, -0.101, 0.062, 0.01, 15, ivory);
      // Optical window.
      m.hull(0, 0.093, -0.031, 0.115, 0.033, 0.136, 0.006, 0x242f35, STEEL);
      for (const sign of [-1, 1]) {
        m.box(sign * 0.046, 0.143, -0.029, 0.009, 0.081, 0.039, black);
        m.box(sign * 0.046, 0.119, -0.052, 0.005, 0.012, 0.005, teal, LIT);
        m.local(sign * 0.035, 0.192, -0.029, 0, 0, sign * 0.75, () =>
          m.box(0, 0, 0, 0.01, 0.032, 0.039, iron)
        );
      }
      m.box(0, 0.203, -0.029, 0.052, 0.009, 0.039, iron);
      m.box(0, 0.209, -0.024, 0.03, 0.003, 0.023, black, RUBBER);
      m.box(0, 0.101, -0.102, 0.018, 0.006, 0.008, c, LIT);
      if (aim > 0.55) m.box(0, 0.152, -0.034, 0.003, 0.003, 0.001, c, HOT);
      if (p.flash > 0) {
        m.light(0, 0.09, 0.47, c, 1.7);
        m.tube([0, 0, 0.51], [0, 0, 1.11], 0.085, c, HOT, 7, 0.015);
        for (let j = 0; j < 8; j++)
          m.local(0, 0, 0.59, 0, 0, j * 0.79 + time * 37, () =>
            m.tube([0, 0, 0], [0.129, 0, 0.28 + 0.14 * sin(j * 4)], 0.034, c, HOT, 4, 0.001)
          );
      }
    }
  );
  return m;
}
