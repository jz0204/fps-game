'use strict';
const markings = [
  'ARC   /   07',
  'A R C L I G H T',
  'HIGH VOLTAGE',
  'AUTHORIZED ONLY',
  'DANGER',
  'MIND THE STEP',
  '↑   TRANSIT   ↑',
  'O₂   ·   RESCUE',
  'HYDRAULIC',
  'SECTOR',
  '←     07     →',
  'DO NOT OPEN',
  'S A L V A G E',
  'POLAR   RESEARCH',
  'TIDAL  SYSTEMS',
  'T  7  /  B',
  '01',
  '02',
  '03',
  '04',
  '05',
  '06',
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
  '▲',
  'B - 1 7',
  'ARCTIC  LINE',
  'HOLD FAST',
  'CONTROL',
  'ECHO',
  'SEA WATER',
  'COOLANT',
  'P R E S S U R E',
  'DEEP  CORE',
  'VOL / 350',
  '+',
  'L I F T',
  'FLOOD  ZONE',
  'C A U T I O N',
  '0518-092',
  'TIDE  /  01',
  'ARC  /  02',
  'HALO  /  03',
  'INDUCTION',
  '03:17 UTC',
  'AUX POWER',
  'NO STEP',
  'S.O.S.',
];
function makeAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 2048;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  markings.forEach((s, i) => {
    ctx.save();
    ctx.translate((i % 4) * 512 + 256, Math.floor(i / 4) * 128 + 64);
    ctx.font = '900 110px Arial, sans-serif';
    ctx.scale(480 / Math.max(1, ctx.measureText(s).width), 1.16);
    ctx.fillText(s, 0, 3);
    ctx.restore();
  });
  return c;
}
function container(m, z, c, num) {
  m.box(0, 1.39, z, 2.78, 2.66, 6.06, c, FLUTE);
  for (const side of [-1, 1]) {
    m.box(side * 0.68, 1.4, z - 3.05, 1.34, 2.5, 0.06, shade(c, 0.85), FLUTE);
    for (const x of [0.21, 1.1]) {
      m.box(side * x, 1.39, z - 3.11, 0.052, 2.49, 0.06, steel, STEEL);
      for (const y of [0.33, 1.29, 2.4]) m.box(side * x, y, z - 3.152, 0.133, 0.071, 0.08, iron, STEEL);
    }
    m.box(side * 0.68, 1.07, z - 3.165, 0.48, 0.047, 0.05, steel);
    for (const y of [0.075, 2.71]) {
      m.box(0, y, z + side * 3.04, 2.9, 0.15, 0.143, c);
      m.box(side * 1.38, y, z, 0.105, 0.125, 6.14, c);
    }
    for (const sign of [-1, 1]) {
      m.box(side * 1.37, 1.38, z + sign * 3.036, 0.13, 2.76, 0.134, c);
      m.box(side * 1.347, 2.69, z + sign * 3.04, 0.163, 0.18, 0.16, iron);
    }
    m.local(side * 1.4, 1.6, z, (-side * PI) / 2, 0, 0, () =>
      m.label(0, 0, 0, 4.76, 0.78, num % 2 ? 42 : 1, ivory)
    );
  }
  m.label(0.65, 2.09, z - 3.122, 0.69, 0.19, 55);
  m.box(-0.71, 0.75, z - 3.104, 0.52, 0.26, 0.017, amber);
  m.label(-0.71, 0.75, z - 3.12, 0.49, 0.095, 54, black);
}
function crate(m, h) {
  m.box(0, h / 2, 0, 2.34, h - 0.16, 2.34, 0x58645e, PAINT);
  for (const side of [-1, 1]) {
    for (const a of [-1, 1]) {
      m.box(side * 1.13, h / 2, a * 1.13, 0.18, h, 0.18, black);
      m.box(side * 0.75, h / 2, a * 1.19, 0.095, h, 0.068, 0x303635, RUBBER);
      m.box(side * 1.19, h / 2, a * 0.76, 0.067, h, 0.117, black);
      m.box(side * 1.185, h - 0.3, a * 1.13, 0.096, 0.14, 0.13, amber);
    }
    m.box(side * 0.75, h - 0.055, 0, 0.085, 0.069, 2.35, black);
  }
  for (const y of [0.13, h - 0.13]) m.box(0, y, 0, 2.47, 0.14, 2.47, 0x394041);
  m.box(0, h * 0.56, -1.18, 1.12, 0.47, 0.034, iron);
  m.label(0, h * 0.56, -1.204, 0.83, 0.15, 0);
}
function vessel(m, b, bio) {
  const h = b.h,
    w = b.w,
    d = b.d,
    r = w * 0.48;
  const color = bio ? 0x42695d : 0x71838b;
  m.tube([0, 0.12, 0], [0, h - 0.09, 0], r, color, bio ? CULTURE : PAINT, 28);
  for (const y of [0.15, 0.58, h * 0.62, h - 0.23])
    m.tube([0, y - 0.09, 0], [0, y + 0.09, 0], r + 0.061, iron, STEEL, 20);
  m.box(0, 0.16, 0, w, 0.32, d, iron);
  for (const side of [-1, 1]) {
    const x = side * r * 0.81;
    const z = -r * 0.63;
    m.tube([x, 0, z], [x, h, z], 0.086, steel, STEEL, 8);
    m.tube(
      [x - 0.09 * side, 0.69, z],
      [x - 0.09 * side, h - 0.4, z],
      0.04,
      bio ? 0x67ffc3 : amber,
      bio ? LIT : PAINT,
      6
    );
    m.tube([x, 0, 0.4 * d], [x, h, 0.4 * d], r * 0.18, iron, STEEL, 8);
  }
  if (!bio) {
    for (const sign of [-1, 1]) {
      const x = sign * r * 0.62;
      // Return pipe and a small gauge on the weather side.
      m.tube([x, 0.43, -r * 0.84], [x, 2.68, -r * 0.84], 0.093, 0x99633a, STEEL, 10);
      for (const y of [0.58, 1.07, 2.62])
        m.tube([x, y, -r * 0.84], [x, y + 0.083, -r * 0.84], 0.13, iron, STEEL, 10);
      m.tube([x, 1.43, -r * 0.84], [x, 1.43, -r * 0.94], 0.15, black, STEEL, 18);
      m.tube([x, 1.43, -r * 0.94], [x, 1.43, -r * 0.94 - 0.008], 0.12, ivory, PAINT, 18);
      m.beam([x, 1.43, -r * 0.94 - 0.018], [x + 0.05 * sign, 1.495, -r * 0.94 - 0.018], 0.017, 0.01, red);
      m.tube([x, 2.68, -r * 0.84], [x, 2.88, 0], 0.096, 0x99633a, STEEL, 9);
    }
    m.label(0, Math.min(3.64, h * 0.73), -r - 0.014, 0.88, 0.64, 16 + (b.id % 24), 0xafbabb);
  }
  if (bio) {
    m.light(0, 2, -r - 0.4, 0x36efac, 1.6);
    for (let j = 1; j < 9; j++) {
      const y = 0.71 + (j * (h - 2)) / 9;
      m.box(0.33 * r, y, -r, 0.3, 0.028, 0.091, teal, LIT);
    }
  }
  m.box(0, 1.61, -r, 0.92, 0.52, 0.126, deep);
  m.label(0, 1.64, -r - 0.068, 0.76, 0.13, bio ? 50 : 46);
  m.label(0, 1.45, -r - 0.068, 0.47, 0.083, 55, amber);
}
function mast(m, h, roof) {
  m.box(0, 0.41, 0, 2.1, 0.82, 2.1, 0x596167, STONE);
  for (const side of [-1, 1]) {
    m.box(side * 0.65, h * 0.5, 0, 0.22, h, 1.46, iron);
    m.box(0, h * 0.5, side * 0.66, 1.55, h, 0.19, steel);
    m.box(side * 0.69, 1.26, -0.79, 0.18, 0.72, 0.07, amber);
  }
  for (let y = 1; y < h; y += 2.8) {
    m.box(0, y, 0, 1.68, 0.12, 1.68, black);
    m.box(0, y + 0.16, 0, 1.69, 0.1, 1.69, iron);
  }
  if (!roof) {
    m.tube([0, h, 0], [0, h + 6.5, 0], 0.19, iron, STEEL, 7, 0.065);
    for (let y = 0; y < 4; y++) m.box(0, h + 1 + y, 0, 3 - y * 0.38, 0.1, 0.18, steel);
    m.box(0, h + 6.5, 0, 0.2, 0.26, 0.2, red, HOT);
    m.local(0, h + 1, -1, -0.45, -0.44, 0, () => {
      m.tube([0, 0, 0.28], [0, 0, -0.56], 0.57, ivory, PAINT, 20, 2.24);
      m.tube([0, 0, -0.54], [0, 0, -0.57], 2.13, 0x66747b, PAINT, 20);
      for (const s of [-1, 1]) m.tube([s * 2, 0, -0.62], [0, 0, -2], 0.043, iron);
      m.tube([0, 0, -1.9], [0, 0, -2.3], 0.18, black);
    });
  }
}
function obstacle(m, b, map) {
  const { x, z, w, h, d, kind } = b;
  m.local(x, 0, z, 0, 0, 0, () => {
    switch (kind) {
      case 'fixture':
        dressFixture(m, b);
        break;
      case 'h':
        if (m.equipment && map.zone !== 'lab' && map.zone !== 'garden') {
          const modelId = (b.id + map.index) % 3 === 0 ? 1 : 0;
          for (const side of [-1, 1])
            model(m, modelId, side * w * 0.25, 0, 0, w * 0.498, h, d * 0.94, side > 0 ? 0 : PI);
          break;
        }
        m.box(0, 0.53, 0, w, 1.05, d, 0x717b7b, STONE);
        m.box(0, 1.045, 0, w + 0.04, 0.109, d, iron);
        for (const sign of [-1, 1]) {
          m.box(0, 0.77, sign * (d * 0.5 + 0.008), w, 0.23, 0.019, 0xc38939);
          for (let i = -3; i <= 3; i++)
            m.local(i * 0.43, 0.77, sign * (d * 0.5 + 0.022), 0, 0, -0.82, () =>
              m.box(0, 0, 0, 0.188, 0.32, 0.013, black)
            );
          m.box(sign * (w / 2 - 0.19), 0.55, 0, 0.146, 1.09, d + 0.07, iron);
        }
        break;
      case 'c':
        container(m, 0, [0x325361, 0x8b4530, 0x42565c, 0xcc692a, 0x31656a][(b.id + map.index) % 5], b.id);
        if (h > 4) m.local(0, 2.79, 0, 0, 0, 0, () => container(m, 0, 0x6e787e, b.id + 1));
        break;
      case 'k':
        if (m.equipment && map.zone === 'cargo') {
          for (let row = 0; row < (h > 2 ? 2 : 1); row++)
            for (const side of [-1, 1])
              model(m, 9, side * 0.622, row * 1.43, 0, 1.228, 1.46, 2.44, side > 0 ? PI : 0);
          break;
        }
        crate(m, 1.49);
        if (h > 2) m.local(0, 1.49, 0, 0.04, 0, 0, () => crate(m, 1.45));
        break;
      case 'p':
      case 'v':
        vessel(m, b, kind === 'v');
        break;
      case 's':
        mast(m, h, map.roof);
        break;
      case 'panel':
        m.hull(0, 0.58, 0, 1.4, 1.16, 1.08, 0.13, iron);
        m.hull(0, 0.48, 0, 1.27, 0.76, 1.13, 0.05, black, RUBBER);
        m.box(0, 0.96, 0, 1.4, 0.14, 1.15, 0xd98637);
        m.label(0, 0.56, -0.573, 0.82, 0.19, 44);
        for (let i = 0; i < 5; i++) m.box(-0.39 + i * 0.19, 0.26, -0.576, 0.14, 0.041, 0.021, steel);
        break;
    }
  });
}
function barrier(m, x, len, off = 0) {
  m.box(x, 0.085, off + len / 2, 0.18, 0.17, len, 0x677478);
  for (let y of [0.56, 1.1]) m.box(x, y, off + len / 2, 0.066, 0.072, len, 0xd69134);
  for (let i = 0; i < len; i += 2.44) m.box(x, 0.58, i + off, 0.071, 1.14, 0.083, iron);
}
function overhead(m, x, y, z, width, color, power, side = false) {
  m.box(x, y, z, width + 0.25, 0.21, 0.33, black);
  m.box(x, y - 0.108, z, width, 0.086, 0.24, color, LAMP);
  for (let s of [-1, 1]) m.box(x + s * width * 0.48, y - 0.11, z, 0.062, 0.124, 0.28, steel);
  m.light(x, y - 0.54, z + (side ? 1 : 0), color, power);
}
function gate(m, map, end) {
  const l = map.width / 2,
    roof = map.roof || 8.4;
  m.local(0, 0, end ? map.length : 0, end ? 0 : PI, 0, 0, () => {
    for (const s of [-1, 1]) {
      m.box((s * (l + 2.4)) / 2, roof / 2, 0.66, l - 2.4, roof, 1.3, 0x667178, FLUTE);
      m.box(s * 2.69, 2.5, -0.18, 0.71, 5, 0.71, iron);
      m.box(s * 2.46, 2.35, -0.61, 0.19, 4.62, 0.17, amber);
      m.box(s * 2.71, 3.33, -0.59, 0.073, 1.28, 0.1, end ? teal : red, LIT);
      m.box(s * 5.72, 2.84, -0.13, 4.12, 2.27, 0.25, deep);
      m.label(s * 5.72, 2.96, -0.275, 2.31, 1.58, 16 + map.index, 0xe5e1cd);
      m.label(s * 5.72, 1.98, -0.28, 2.76, 0.21, 9, amber);
      for (let i = 0; i < 4; i++) {
        m.box(s * (l - i * 1.21 - 0.8), roof / 2, -0.08, 0.175, roof, 0.19, iron);
      }
      m.tube([s * 3.36, 0, -0.24], [s * 3.36, roof, -0.24], 0.17, 0x743e2d);
    }
    model(m, 13, -3.95, 1.48, -0.089, 0, 0.32, 0);
    model(m, 8, 3.97, 1.02, -0.29, 0.84, 0.92, 0.51);
    m.box(0, (roof + 4.5) / 2, 0.56, 5.75, roof - 4.5, 1.27, 0x475359, FLUTE);
    m.box(0, 4.78, -0.39, 6.12, 0.61, 0.66, iron);
    m.label(0, 4.78, -0.727, 3, 0.42, end ? 6 : 12);
    overhead(m, 0, 4.47, -0.83, 3.54, end ? 0x93f4ec : 0xfbb673, 4);
    if (!end) m.box(0, 2.25, 0.18, 5.1, 4.5, 0.42, iron, FLUTE);
    else {
      m.box(0, 2.25, 4.9, 5, 4.5, 0.25, black);
      m.box(0, 0, 2.5, 5, 0.1, 5, iron, GRATE);
      m.box(0, 4.52, 2.5, 5, 0.1, 5, steel);
      for (let s of [-1, 1]) m.box(s * 2.53, 2.2, 2.5, 0.12, 4.4, 5, iron, FLUTE);
    }
    if (!map.roof) {
      m.box(-5, roof + 1, 2, 11, 2.1, 3.2, steel, FLUTE);
      m.box(-5, roof + 1, 0.31, 10.5, 1.55, 0.19, deep, GLASS);
      for (let i = 0; i < 11; i++) m.box(-10 + i, roof + 1, 0.16, 0.09, 1.67, 0.21, black);
      m.box(-5, roof + 2.11, 2, 11.35, 0.24, 4.02, iron);
      m.tube([-9, roof + 2, 1], [-9, roof + 7, 1], 0.1, black);
      m.box(-9, roof + 7, 1, 0.18, 0.23, 0.18, red, HOT);
    }
  });
}
function derrick(m, x, z, yaw, rnd) {
  const h = 13 + rnd() * 18;
  m.local(x, -5, z, yaw, 0, 0, () => {
    m.box(0, 3, 0, 8, 6, 10, iron, FLUTE);
    for (let s of [-1, 1])
      for (let a of [-1, 1]) {
        m.beam([s * 3, 6, a * 3], [s * 1.25, h, a * 1.25], 0.65, 0.53, 0xab6231);
        m.beam([s * 3, 6, a * 3], [s * 1.25, h, -a * 1.25], 0.19, 0.23, iron);
      }
    m.box(0, h, 0, 5.1, 1.45, 10.3, 0xc47c38);
    m.box(0, h + 2, -2, 4.6, 3.5, 5.6, iron, FLUTE);
    m.box(1.78, h + 0.9, 2.85, 1.8, 2.3, 3.3, amber);
    m.box(1.78, h + 1.04, 3, 1.88, 1.26, 3.38, deep, GLASS);
    for (const s of [-1, 1]) {
      m.beam([s * 1.6, h, 0], [s * 0.95, h + 10, -1], 0.34, 0.36, iron);
      m.tube([s * 0.95, h + 10, -1], [s * 0.72, h + 7, 24], 0.079, black, RUBBER, 5);
      m.tube([s * 0.95, h + 10, -1], [s * 1.74, h, -4], 0.079, black, RUBBER, 5);
      for (let i = 0; i < 9; i++) {
        const y = h + 0.74 * i;
        m.beam(
          [s, y + (i % 2) * 1.42, i * 2.7],
          [s, y + 0.74 + ((i + 1) % 2) * 1.42, (i + 1) * 2.7],
          0.135,
          0.13,
          0xcd7534
        );
      }
      for (const y of [h, h + 1.42]) m.beam([s, y, 0], [s, y + 6.66, 24.3], 0.24, 0.24, 0xc77a3c);
    }
    m.tube([0, h + 7, 23], [0, h - 4, 23], 0.067, black);
    m.box(0, h - 4, 23, 1.24, 1.78, 1.24, amber);
    m.box(0, h + 10, -1, 2.2, 0.25, 0.28, iron);
    m.box(0, h + 10.4, -1, 0.46, 0.6, 0.46, red, HOT);
  });
}
function coast(m, map, rand) {
  const w = map.width,
    s = map.length;
  m.box(0, -5.52, s / 2, 800, 0.1, 800, 0x244653, SEA);
  // Keep the distribution of buoys and auxiliary platforms stable across detail settings.
  rand = rng(2318 + map.index);
  map.turbines = [];
  for (let i = 0; i < 42; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (w / 2 + rand() * 107 + 6),
      z = rand() * (s + 160) - 80;
    if (i % 3) {
      m.local(x, -5.91, z, rand() * TAU, (rand() - 0.5) * 0.15, (rand() - 0.5) * 0.2, () =>
        m.hull(0, 0, 0, rand() * 13 + 1, rand() * 3 + 1, rand() * 11 + 2, 0.62, 0xb2c7ce, ICE, 0.67)
      );
    } else {
      m.tube([x, -6, z], [x, 1, z], 0.62, amber, PAINT, 8, 0.41);
      m.tube([x, -4.6, z], [x, -3.4, z], 1.3, iron, PAINT, 10, 0.88);
      m.box(x, 1, z, 0.49, 0.55, 0.49, red, HOT);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = side * (w / 2 + 34 + rand() * 38),
        z = (i * 0.64 - 0.14) * s;
      if (map.zone === 'bridge' || map.zone === 'crown' || map.zone === 'array') {
        m.tube([x, -6, z], [x, 27, z], 2.4, 0xb5bec0, PAINT, 12, 1.22);
        m.box(x, 26, z, 3, 4, 6, ivory);
        map.turbines.push({ x, z, phase: i + 0.42 * side, rate: 0.32 + i * 0.069 });
        m.box(x, 28, z, 0.53, 0.61, 0.53, red, HOT);
      } else derrick(m, x, z, -side * 1.21, rand);
    }
  }
}
function exterior(m, map, rand) {
  const w = map.width / 2,
    l = map.length;
  for (const side of [-1, 1]) {
    barrier(m, side * (w - 0.16), l);
    for (let k = 0; k < l; k += 8) {
      const x = (w + 0.56) * side;
      m.box(x, 0.24, k, 1.03, 1.18, 0.94, iron);
      m.box(x, 0.96, k, 0.74, 0.2, 0.61, amber);
      m.box(x, 1.16, k, 0.3, 0.27, 0.3, k % 16 ? red : teal, LIT);
      if (k % 16 === 0) {
        m.tube([x, 0, k], [x, 6.9, k], 0.115, iron, STEEL, 7, 0.065);
        m.beam([x, 6, k], [x - 1.7 * side, 6.85, k], 0.12, 0.1, steel);
        overhead(m, x - 1.93 * side, 6.86, k, 1.24, 0xffdda1, 6.8);
        if (k + 16 < l) m.cord([x, 6.52, k], [x, 6.52, k + 16], 1.42, 0.039);
      }
      for (let j = 0; j < 3; j++) {
        const dx = x + side * j * 0.47;
        m.tube([dx, 0.07, k], [dx, 0.07, k + 8], 0.21, j === 1 ? 0x955331 : iron, STEEL, 8, 0.21, false);
      }
    }
    if (map.zone === 'bridge' || map.zone === 'cargo') {
      for (let z = 16; z < l; z += 31) {
        const x = side * (w + 1.45);
        m.box(x, 6, z, 1.8, 20, 2.2, 0x885340);
        m.box(x * 0.5, 15.9, z, w + 2, 1.49, 2.2, 0x815542);
        m.beam([x, 8, z], [x * 0.54, 16, z], 1.08, 0.78, iron);
        m.cord([x, 15, z], [x * 0.35, 15, z + 5], 3, 0.064);
        m.box(x, 16.99, z, 0.25, 0.42, 0.26, red, HOT);
      }
    }
  }
  coast(m, map, rand);
}
function interior(m, map, rand) {
  const w = map.width / 2,
    h = map.roof,
    l = map.length,
    lab = map.zone === 'lab' || map.zone === 'garden';
  const deepHall = map.zone === 'deep';
  map.windows = [];
  const key = lab ? 0xb8fff2 : deepHall ? 0xff8949 : 0xffce94;
  m.box(0, h + 0.14, l / 2, 2 * w, 0.27, l, black, FLUTE);
  for (const side of [-1, 1]) {
    const x = w * side;
    if (lab || deepHall) observationWall(m, map, side);
    else m.box(x + 0.3 * side, h / 2, l / 2, 0.59, h, l, 0x596064, STONE);
    for (const y of [0.28, 1.12, h - 1.55]) m.box(x - side * 0.08, y, l / 2, 0.18, 0.31, l, iron);
    m.box(x - side * 0.05, 1.4, l / 2, 0.12, 0.175, l, lab ? 0x457c73 : amber);
    for (let i = 0; i < 5; i++) {
      const px = side * (w - 1.22 - 0.84 * i);
      const py = h - 0.54 - (i % 2) * 0.24;
      m.tube([px, py, 0], [px, py, l], 0.37, i % 2 ? steel : 0x865239, STEEL, 12);
      for (let k = 2; k < l; k += 9) m.tube([px, py, k], [px, py, k + 0.19], 0.42, iron, STEEL, 8);
    }
    for (let z = 2; z < l; z += 8) {
      m.box(x - side * 0.19, h * 0.5, z, 0.43, h, 0.47, iron);
      m.beam([x - side * 0.24, h - 3, z], [x * 0.62, h - 0.31, z], 0.31, 0.48, steel);
      m.box(x * 0.5, h - 1.36, z, w, 0.36, 0.58, iron);
      m.box(x * 0.52, h - 1.3, z, 0.76, 1.24, 0.87, steel);
      m.box(x - side * 0.43, 3.1, z, 0.13, 2, 0.13, lab ? teal : 0xff914d, LAMP);
      if (z + 6 < l) {
        if (!lab && !deepHall) {
          for (let i = 0; i < 4; i++) {
            m.box(x - side * 0.12, 3.6 + i * 0.43, z + 4, 0.21, 0.33, 5, black, FLUTE);
            m.box(x - side * 0.25, 3.73 + i * 0.43, z + 4, 0.29, 0.06, 5, steel);
          }
        }
        if (!lab && !deepHall)
          m.local(x - side * 0.27, 2, z + 4, (side * PI) / 2, 0, 0, () =>
            m.label(0, 0, 0, 3.81, 0.51, 48, ivory)
          );
      }
      const fx = side * (w * 0.36);
      overhead(
        m,
        fx,
        h - 1.76,
        z,
        deepHall ? 2.12 : 3.8,
        (z - 2) % 24 === 0 ? 0x8cb3d5 : key,
        deepHall ? 7 : 13
      );
      if (z + 8 < l && rand() > 0.25) {
        const sag = rand() * 1.53 + 0.49;
        for (let a = 0; a < 3; a++)
          m.cord(
            [side * (w - 3) + a * 0.19, h - 1.45, z],
            [side * (w - 3) + a * 0.19, h - 1.45, z + 8],
            sag + a * 0.13,
            0.052
          );
      }
      if (deepHall) m.light(x - side, 1.9, z, 0xff5b2b, 5);
    }
  }
}
function buildWorld(map, equipment, compact = false) {
  if (map.voyage) return voyageWorld(map, compact);
  const m = new Mesh(131072, compact),
    l = map.length,
    w = map.width / 2,
    rand = rng(8736 + map.index);
  m.equipment = equipment;
  m.box(0, -0.28, l / 2, map.width, 0.56, l, map.roof ? 0x555f61 : 0x59656a, DECK);
  for (const side of [-1, 1]) {
    for (const x of [w - 1.05, 3.1]) {
      m.box(side * x, 0.004, l / 2, 0.12, 0.008, l, 0xd39c43);
      m.box(side * (x + 0.17), 0.006, l / 2, 0.025, 0.01, l, ivory);
    }
    m.box(side * 2.4, 0.012, l / 2, 0.56, 0.022, l, 0x363f42, GRATE);
    for (let z = 1; z < l; z += 4.6) {
      m.box(side * 3.42, 0.008, z, 0.35, 0.016, 1.48, 0xc1b590);
      m.box(side * (w - 1.41), 0.019, z, 0.23, 0.04, 0.87, z % 3 < 1.3 ? teal : ivory, LAMP);
    }
  }
  for (let z = 6; z < l; z += 16) {
    for (const a of [-1, 1])
      m.local(a * 0.41, 0.016, z, a * -0.86, 0, 0, () => m.box(0, 0, 0, 0.24, 0.014, 1.27, 0xb1b4a6));
    m.local(0, 0.024, z - 1.34, 0, -PI / 2, 0, () =>
      m.label(0, 0, 0, 1.71, 1.23, 16 + map.index, 0x9faaa6)
    );
  }
  if (map.roof) {
    interior(m, map, rand);
    utilities(m, map);
  } else {
    exterior(m, map, rand);
    substructure(m, map, rand);
  }
  structures(m, map);
  gate(m, map, true);
  gate(m, map, false);
  for (const b of map.blocks) obstacle(m, b, map);
  for (let i = 0; i < l * 0.55; i++) {
    const x = (rand() - 0.5) * map.width,
      z = rand() * l;
    m.local(x, 0, z, rand() * PI, 0, 0, () => {
      if (i % 4 === 0) {
        for (let a = 0; a < 3; a++)
          m.cord([0, 0.036, a * 0.06], [rand() * 2, 0.045, rand() * 2], -0.055, 0.023, black, 4);
      } else
        m.box(0, 0.032, 0, 0.09 + rand() * 0.1, 0.048, 0.13 + rand() * 0.5, i % 2 ? iron : 0x96795b, STEEL);
    });
  }
  return m;
}
// Seaward details also visible from the establishing shot and deck edge.
function substructure(m, map, rand) {
  const w = map.width / 2,
    l = map.length,
    bridge = map.zone === 'bridge';
  m.box(0, -1.13, l * 0.5, map.width - 0.16, 1.58, l - 0.12, 0x3b494d, FLUTE);
  for (const s of [-1, 1]) {
    const x = s * (w + 0.083);
    m.box(x, -1.27, l * 0.5, 0.26, 0.32, l, 0xb37838);
    m.box(x, -2.07, l * 0.5, 0.34, 0.32, l, iron);
    for (const y of [-0.83, -1.67]) {
      m.tube([x, y, 0], [x, y, l], 0.14, 0x824535, STEEL, 7);
      for (let k = 3; k < l; k += 4.6) m.box(x, y, k, 0.53, 0.44, 0.14, iron);
    }
    for (let k = 2; k < l; k += 13.21) {
      const xx = x - s * 1.73;
      m.tube([xx, -11, k], [xx, -1.82, k], 1.24, 0x465358, PAINT, 10, 1.46);
      m.tube([xx, -4.72, k], [xx, -4.12, k], 1.42, 0xb5692e, PAINT, 10);
      m.box(xx, -2.47, k, 3.06, 0.82, 3.37, 0x465258, STEEL);
      if (k + 13.21 < l) {
        m.beam([xx, -6, k], [xx, -1.9, k + 13.21], 0.44, 0.46, iron);
        m.beam([xx, -1.9, k], [xx, -6, k + 13.21], 0.44, 0.46, iron);
      }
      m.box(x, -0.29, k, 0.38, 0.22, 1.11, black);
      m.box(x + 0.19 * s, -0.29, k, 0.044, 0.092, 0.85, 0xffce81, LAMP);
      if (bridge) continue;
      m.tube([x, -3.1, k + 1], [x, -0.1, k + 1], 0.42, black, RUBBER, 8);
      m.tube([x, -3.1, k + 1.96], [x, -0.1, k + 1.96], 0.42, black, RUBBER, 8);
    }
    if (map.zone === 'pier' || map.zone === 'cargo' || map.zone === 'crown') {
      const z = l * (s === 1 ? 0.59 : 0.32);
      m.local(x + s * 4.07, -3.97, z, 0.06 * s, 0, 0.03, () => {
        m.hull(0, -0.21, 0, 4.39, 2.26, 13.4, 0.42, 0x973e24, PAINT, 0.81);
        m.hull(0, 0.28, 0, 4.61, 0.42, 13.58, 0.17, black, RUBBER, 0.82);
        m.hull(0, 0.47, 7.6, 3.76, 0.32, 2.53, 0.12, black, RUBBER, 0.083);
        m.hull(0, -0.19, 7.6, 3.54, 1.79, 2.53, 0.27, 0xad461d, PAINT, 0.071);
        m.hull(0, 1.02, -0.06, 3.18, 1.36, 6.19, 0.19, 0xe1793b);
        m.hull(0, 2.25, -0.51, 3.25, 1.44, 4.83, 0.21, ivory);
        m.hull(0, 2.37, -0.51, 3.29, 0.82, 4.87, 0.16, 0x192d35, GLASS);
        m.box(0, 3.05, -0.51, 3.62, 0.14, 5.01, steel);
        m.tube([0, 3, -1], [0, 5.88, -1], 0.11, black);
        m.tube([0, 5.8, -1], [0, 6.17, -1], 0.19, red, HOT);
        for (const a of [-1, 1]) {
          m.box(a * 1.54, 1.04, 0, 0.39, 0.57, 6.39, 0xe2682e);
          for (let i = -2; i <= 2; i++) m.box(a * 1.63, 2.37, i * 0.82 - 0.51, 0.15, 0.86, 0.092, ivory);
        }
      });
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = (i % 2 ? 1 : -1) * (w + 66 + rand() * 60),
      z = rand() * l;
    m.local(x, -0.54, z, rand() * TAU, 0, 0, () => {
      const h = 12 + rand() * 18;
      m.box(0, 0.04, 0, 22, 3.6, 12, 0x37454b, STONE);
      m.box(0, 4, 0, 17, 5.9, 9.4, 0x676d6c, FLUTE);
      m.box(0, 7, 0, 18, 0.27, 10, black);
      for (const s of [-1, 1]) {
        for (const k of [-1, 1]) m.box(s * 8, -4.71, k * 4, 1.9, 6, 1.8, iron);
        m.box(0, 4.6, s * 4.78, 15, 0.68, 0.21, 0xffc87c, LIT);
        m.tube([s * 6, 7, 0], [s * 6, h, 0], 1.4, 0x805543, PAINT, 12, 0.87);
        m.tube([s * 6, h - 0.84, 0], [s * 6, h, 0], 0.91, ivory, PAINT, 10);
        m.box(s * 6, h + 0.28, 0, 0.34, 0.46, 0.34, red, HOT);
      }
    });
  }
}
function utilities(m, map) {
  const w = map.width / 2,
    h = map.roof;
  for (let z = 12; z < map.length - 5; z += 24) {
    const sign = Math.floor(z / 24) % 2 ? 1 : -1;
    if (!map.windows?.length)
      m.local(sign * (w - 0.6), 3.81, z, (PI / 2) * sign, 0, 0, () => {
        m.tube([0, 0, 0.27], [0, 0, -0.06], 1.83, 0x253337, STEEL, 20);
        m.tube([0, 0, -0.06], [0, 0, -0.101], 1.6, black, RUBBER, 20);
        m.tube([0, 0, -0.1], [0, 0, -0.31], 0.42, iron, STEEL, 12);
        for (let j = 0; j < 9; j++)
          m.local(0, 0, 0, 0, 0, (j * TAU) / 9, () => {
            m.box(0, 1.71, -0.13, 0.08, 0.081, 0.07, ivory);
          });
        for (let k = -5; k <= 5; k++)
          m.box(0, k * 0.274, -0.342, 2 * Math.sqrt(2.6 - (k * 0.274) ** 2), 0.05, 0.05, black);
      });
    m.local(0, h - 2.42, z + 0.36, 0, 0, 0, () => {
      m.box(0, 0, 0, 4.29, 1.26, 0.29, 0x16343b);
      m.label(-0.61, 0.037, -0.154, 2.36, 0.42, 6, ivory);
      m.box(1.33, 0, -0.16, 1.2, 1.09, 0.034, 0xc77930);
      m.label(1.33, 0.01, -0.181, 0.87, 0.79, map.index + 16, white);
      for (const s of [-1, 1]) m.box(s * 1.87, 1.47, 0, 0.098, 2.08, 0.11, steel);
      m.box(0, 0.628, 0, 4.34, 0.05, 0.32, teal, LIT);
    });
  }
}
