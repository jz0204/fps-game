'use strict';
// The pressure wall still bounds movement and visibility for the simulation.
// The cut-outs are true openings. Fish can pass from pane to pane outside them.
function frond(m, curve, steps, width, color, angle) {
  // Curved kelp ribbons taper into the current and twist about the stem.
  if (m.compact) steps = 4;
  let left, right;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      [x, y, z] = curve(t);
    const r = width * (0.052 + Math.pow(Math.max(0, sin(PI * t)), 0.64));
    const a = angle + t * 2.2 + 0.24 * sin(t * 12 + angle);
    const l = [x - sin(a) * r, y, z - cos(a) * r],
      u = [x + sin(a) * r, y, z + cos(a) * r];
    if (i) {
      const norm = [cos(a), 0, -sin(a)],
        c = shade(color, 0.66 + t * 0.41);
      m.quad(left, right, u, l, norm, c, KELP);
      m.quad(
        right,
        left,
        l,
        u,
        norm.map((x) => -x),
        c,
        KELP
      );
    }
    left = l;
    right = u;
  }
}
function observationWall(m, map, side) {
  const deep = map.zone === 'deep',
    w = map.width * 0.5,
    h = map.roof,
    l = map.length;
  const frameColor = deep ? 0x384b54 : 0x688488,
    rand = rng(118 + map.index * 811 + side);
  const wall = side * w,
    span = h - 3,
    low = 1.47,
    high = low + span;
  m.box(wall + side * 0.3, low / 2, l / 2, 0.59, low, l, frameColor, STONE);
  m.box(wall + side * 0.3, (h + high) / 2, l / 2, 0.59, h - high, l, frameColor, STONE);
  let start = 0;
  for (let z = 2; z + 7.5 < l; z += 8) {
    const center = z + 4,
      left = center - 3.34;
    m.box(
      wall + side * 0.3,
      low + span / 2,
      (start + left) / 2,
      0.59,
      span,
      left - start,
      frameColor,
      STONE
    );
    start = center + 3.34;
    m.local(wall, low, center, (side * PI) / 2, 0, 0, () => {
      for (const y of [0, span]) {
        m.box(0, y, 0, 7.14, 0.35, 0.85, iron, STEEL);
        m.box(0, y, -0.367, 6.85, 0.141, 0.18, black, RUBBER);
        m.box(0, y, -0.464, 5.68, 0.039, 0.028, deep ? 0xd87940 : 0x71cdd4, LAMP);
      }
      for (const sign of [-1, 1]) {
        m.box(sign * 3.24, span / 2, 0.06, 0.29, span, 0.75, iron, STEEL);
        m.box(sign * 2.25, span / 2, 0.14, 0.129, span, 0.4, iron, STEEL);
        m.box(sign * 2.25, span / 2, -0.072, 0.065, span, 0.036, steel);
        for (const y of [0, span]) {
          const off = y === 0 ? 1 : -1;
          m.beam([sign * 3.19, y + off * 0.53, 0.04], [sign * 2.74, y, 0.04], 0.24, 0.23, iron, STEEL);
          m.box(sign * 2.25, y + off * 0.2, -0.11, 0.24, 0.43, 0.34, frameColor);
        }
        for (let i = 0; i < 6; i++)
          m.tube(
            [sign * 3.24, 0.36 + (i * (span - 0.7)) / 5, -0.33],
            [sign * 3.24, 0.36 + (i * (span - 0.7)) / 5, -0.39],
            0.053,
            steel,
            STEEL,
            6
          );
      }
      m.box(0, 0.03, -0.28, 1.22, 0.19, 0.44, black);
      m.label(0, 0.042, -0.51, 1, 0.117, deep ? 49 : 13, ivory);
    });
    map.windows.push({ x: wall, z: center, side, low, span, deep });
  }
  m.box(wall + side * 0.3, low + span / 2, (start + l) / 2, 0.59, span, l - start, frameColor, STONE);
  // Open sea beyond the research station. The far plane carries animated light shafts.
  m.box(wall + side * 26, 0, l / 2, 0.5, 97, l + 117, deep ? 0x11395b : 0x197e88, OCEAN);
  m.box(wall + side * 12, -8, l / 2, 27, 1, l + 55, 0x1e4352, ROCK);
  for (let k = -1; k < l / 9 + 1; k++) {
    const z = 4 + k * 9;
    const x = wall + side * (10.1 + 7 * rand()),
      r = 1.1 + rand();
    m.tube([x, -11, z], [x, 27, z], r, 0x164554, STEEL, 12);
    for (let j = -1; j < 3; j++) {
      const y = j * 6.38 + 1.45;
      m.tube([x, y, z], [x, y + 0.55, z], r + 0.17, iron, STEEL, 14);
      m.tube([x, y + 0.24, z], [x, y + 0.34, z], r + 0.18, deep ? 0x419bce : 0x57d0bb, LAMP, 14);
    }
    m.cord([x, 7.36, z], [wall + side, 5.2, z + 8.21], 2.11, 0.11, 0x13343f);
    for (let j = 0; j < 5; j++) {
      const px = wall + side * (2.4 + rand() * 13),
        pz = z + rand() * 11;
      m.local(px, -4.6 + rand() * 2, pz, rand() * 6, rand() * 0.32, rand() * 0.5, () => {
        m.hull(0, 0, 0, rand() * 7 + 2, rand() * 5 + 3, rand() * 8 + 1, 0.93, 0x1d4444, ROCK, 0.6);
      });
    }
    if (deep) continue;
    for (let j = 0; j < (m.compact ? 3 : 7); j++) {
      const x = wall + side * (0.96 + rand() * 6),
        pz = z + rand() * 9;
      const length = 2.34 + rand() * 6,
        spread = 0.064 + rand() * 0.11;
      const start = rand() * TAU;
      const blade = (t) => [
        x + sin(t * 4.1 + start) * 0.25,
        -1.8 + t * length,
        pz + 0.34 * sin(start + 4 * t) + t * 0.82,
      ];
      frond(m, blade, 12, spread, 0x347f60, start);
      for (let i = 1; i < 6; i++) {
        const sign = i % 2 ? 1 : -1,
          [x0, y0, z0] = blade(i * 0.13);
        const dx = rand() * 0.46 - 0.23,
          dz = sign * (0.46 + rand() * 0.59),
          dy = 1.04 + rand() * 0.88;
        frond(
          m,
          (q) => [x0 + dx * q + 0.14 * sin(6 * q), y0 + q * dy, z0 + dz * sin(2.7 * q) + q * 0.34],
          8,
          spread * (1.3 - 0.096 * i),
          j % 2 ? 0x2a7655 : 0x4b8252,
          start + i
        );
      }
    }
  }
}
function marineLife(m, game) {
  const { map, p, time: t } = game,
    deep = map.zone === 'deep';
  if (!map.windows?.length) return;
  if (deep) {
    // Bioluminescent bells contract with a travelling wave along their filaments.
    for (const { x, z, side } of map.windows) {
      if (abs(z - p.z) > (m.compact ? 14 : 29)) continue;
      const phase = t * 1.7 + z * 3.46 + side,
        pulse = sin(phase);
      const r = 0.45 + pulse * 0.057;
      const y = 3.4 + 0.81 * sin(z + t * 0.35) + 0.16 * cos(phase);
      const col = shade(0x6fe3f9, 0.41 + 0.24 * (1 + pulse));
      m.local(
        x + side * (3.5 + 0.87 * sin(z)),
        y,
        z + 1.4 * sin(t * 0.52 + z),
        0,
        0.12 * pulse,
        0.18,
        () => {
          m.tube([0, 0, 0], [0, r * 0.61, 0], r, 0x326997, GLASS, 14, r * 0.79);
          m.tube([0, r * 0.61, 0], [0, r * 0.82, 0], r * 0.79, col, LAMP, 14, r * 0.33);
          m.tube([0, -0.047, 0], [0, 0.03, 0], r * 1.08, col, LAMP, 16, r, false);
          for (let k = 0; k < 6; k++) {
            const phi = (k * TAU) / 6;
            const strand = (i) => [
              r * cos(phi) * 0.6 + 0.07 * sin(phase - i * 0.53 + k),
              -i * (k % 2 ? 0.21 : 0.3),
              r * sin(phi) * 0.72 - i * 0.064 + 0.13 * cos(phase - i * 0.52),
            ];
            for (let i = 0; i < 5; i++)
              m.tube(
                strand(i),
                strand(i + 1),
                0.021 - i * 0.0028,
                shade(col, 1 - i * 0.162),
                i ? GLASS : LIT,
                4,
                0.016 - i * 0.002,
                false
              );
          }
        }
      );
    }
  } else {
    for (const side of [-1, 1]) {
      const rand = rng(406 + map.index + side);
      for (let j = 0; j < (m.compact ? 16 : 38); j++) {
        const sign = j % 2 ? 1 : -1;
        const x = side * (map.width / 2 + 2.22 + rand() * 4.68);
        const z = (((j % 5) * map.length) / 5 + rand() * 12 + t * (1.56 + 0.07 * (j % 3))) * sign;
        const pos = (((z % (map.length + 12)) + map.length + 12) % (map.length + 12)) - 6;
        const y = 2.86 + rand() * 2.32 + sin(t * 0.79 + j) * 0.42;
        const size = 0.41 + rand() * 0.89;
        if (abs(p.z - pos) > 26) continue;
        m.local(x, y, pos, (-sign * PI) / 2, 0, 0, () => surveyFish(m, 0, 0, 0, t * 0.83 + j, size, 1));
      }
    }
  }
}
function glassEffects(game, view, contact, glow) {
  if (!game.map.windows?.length) return;
  const t = game.time;
  for (const { x, z, side, low, span, deep } of game.map.windows) {
    if (abs(z - view.eye[2]) > 41) continue;
    contact.local(x + side * 0.22, low + span * 0.5, z, (side * PI) / 2, 0, 0, () => {
      contact.plane(0, 0, 0, 6.68, span, deep ? 0x1e4b85 : 0x288581, PANE);
    });
    const rand = rng(z + 405);
    for (let j = 0; j < 15; j++) {
      const a = rand() * 5.3;
      const y = low + ((t * 0.47 + rand() * span) % span);
      const r = 0.04 + rand() * 0.085;
      glow(x + side * (1.2 + rand() * 2.4), y, z - 2.65 + a + sin(t + j) * 0.28, r, r, 0x5ba8bb, DUST);
    }
  }
}
