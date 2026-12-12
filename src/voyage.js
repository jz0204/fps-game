'use strict';
// The lifts, survey cameras and recovery vessel bridge the changes of depth.
// A passage is saved on arrival at its start. Skipping it never loses a checkpoint.
const passages = [
  null,
  ['盐跃层', 'BALLAST  01', '下潜至 18 米', 14.5],
  ['风暴眼', 'ARRAY  02', '返回海面', 12.5],
  ['温室环廊', 'HABITAT  06', '下潜至 86 米', 15.5],
  ['回声井', 'SONAR  13', '下潜至 212 米', 15.5],
  ['上浮航道', 'ASCENT  01', '穿越浮冰区', 14],
  ['归航', 'RECOVERY', '十三个生命信号', 16],
];
function lifeboat(m) {
  // Fully enclosed rescue capsule, positive Z points towards the bow.
  const orange = 0xe56020;
  m.hull(0, -0.62, 0, 3.52, 1.59, 8.12, 0.62, 0x252e35, RUBBER, 0.91);
  m.hull(0, -0.62, 4.94, 3.2, 1.45, 1.84, 0.65, black, RUBBER, 0.09);
  m.hull(0, 0.28, 0, 3.67, 2.28, 8.17, 0.91, orange, PAINT, 0.91);
  m.hull(0, 0.19, 4.97, 3.33, 2.11, 1.82, 0.84, orange, PAINT, 0.067);
  m.hull(0, -0.038, 0, 3.78, 0.23, 8.19, 0.088, black, RUBBER, 0.92);
  m.hull(0, -0.038, 5, 3.47, 0.23, 1.84, 0.075, black, RUBBER, 0.079);
  m.hull(0, 1.25, -1.27, 2.32, 1.34, 3.35, 0.38, orange);
  m.hull(0, 1.37, -1.27, 2.36, 0.67, 3.41, 0.23, 0x11202a, GLASS);
  m.box(0, 1.95, -1.32, 2.07, 0.11, 3.46, ivory);
  m.tube([0, 1.99, -2.62], [0, 3.42, -2.62], 0.048, black, STEEL, 7, 0.027);
  m.tube([0, 3.36, -2.62], [0, 3.54, -2.62], 0.096, 0xff5c26, HOT);
  for (const s of [-1, 1]) {
    m.tube([s * 0.7, 1.44, 1.4], [s * 0.7, 1.67, 1.4], 0.19, black);
    m.box(0.66 * s, 1.63, 1.62, 0.35, 0.24, 0.19, 0xffdf9d, LAMP);
    m.tube([s * 1.39, 1.35, 0.27], [s * 1.39, 1.35, 3.44], 0.035, steel);
    for (let i = -3; i <= 3; i++) {
      m.box(
        s * (1.75 - i * 0.017),
        0.422,
        i * 1.07,
        0.09,
        0.28,
        0.207,
        i === -2 ? teal : ivory,
        i === -2 ? LIT : PAINT
      );
      m.tube([s * 1.24, 1.19, i], [s * 1.41, 1.36, i], 0.032, steel);
    }
    for (let j = -1; j <= 1; j++) m.box(s * 1.18, 1.4, -1.24 + j, 0.041, 0.59, 0.074, iron);
    m.local(s * 1.77, 0.74, -2.31, (-s * PI) / 2, 0, 0, () => m.label(0, 0, -0.108, 1.38, 0.36, 0, white));
    m.box(s * 1.44, -0.11, -4.18, 0.27, 0.19, 0.11, red, HOT);
  }
  // Sealed aft access hatch and a recessed life ring.
  m.hull(0, 0.55, -4.104, 1.58, 1.47, 0.095, 0.24, 0x96330e);
  m.hull(0, 0.55, -4.17, 1.29, 1.25, 0.084, 0.22, orange);
  m.local(0, 0.58, -4.24, 0, 0, 0, () => {
    for (let k = 0; k < 16; k++) {
      const a = (TAU * k) / 16,
        b = (TAU * (k + 1)) / 16;
      m.tube(
        [0.4 * cos(a), 0.4 * sin(a), 0],
        [0.4 * cos(b), 0.4 * sin(b), 0],
        0.091,
        k % 4 ? 0xe2390c : ivory,
        PAINT,
        7
      );
    }
    for (const side of [-1, 1]) {
      m.box(side * 0.93, -0.4, 0.08, 0.49, 0.106, 0.093, ivory);
      m.box(side * 1.31, 0.12, 0.09, 0.35, 0.081, 0.103, red, LIT);
      m.tube([side * 1.22, 0.27, 0], [side * 1.22, 0.71, 0], 0.063, black);
    }
  });
  m.box(0, 1.56, -3.014, 1.62, 0.18, 0.08, black);
  m.label(0, 1.56, -3.06, 1.24, 0.145, 0, white);
  m.tube([0.59, 1.98, -1.36], [0.59, 2.38, -1.36], 0.077, iron);
  m.tube([0.59, 2.28, -1.36], [0.59, 2.56, -1.36], 0.25, ivory, PAINT, 12, 0.18);
  m.tube([0, 2.78, -2.62], [0.39, 3.12, -2.62], 0.03, black);
  m.tube([-0.64, 3.13, -2.62], [0.64, 3.13, -2.62], 0.028, iron);
  for (const s of [-1, 1]) {
    m.box(s * 1.86, 0.31, -0.28, 0.051, 0.068, 6.91, ivory);
    for (let i = 0; i < 3; i++) m.box(s * 0.91, 1.46, 1.24 + i * 0.85, 0.17, 0.032, 0.41, steel);
    m.box(s * 0.71, 1.85, -2.9, 0.35, 0.16, 0.23, 0xffeeac, LAMP);
    m.cord([s * 1.2, 1.39, -3.62], [s * 1.2, 1.52, -3.19], 0.22, 0.021, black);
  }
  m.light(0, 2.1, 0.94, amber, 2);
}
function researchShip(m) {
  const redHull = 0x893525;
  m.hull(0, -0.31, 0, 11.6, 5.82, 39.1, 1.54, redHull, PAINT, 1.05);
  m.hull(0, -0.31, 24.85, 12.19, 5.82, 10.6, 1.6, redHull, PAINT, 0.079);
  m.hull(0, 1.51, 0, 11.76, 1.74, 39.12, 0.51, 0x1b3440, PAINT, 1.05);
  m.hull(0, 1.51, 24.86, 12.35, 1.74, 10.62, 0.55, 0x1b3440, PAINT, 0.078);
  m.box(0, 2.59, 0, 11.89, 0.23, 39.12, steel);
  m.hull(0, 5.41, 5.8, 9.29, 5.68, 14, 0.42, ivory);
  for (const h of [4.3, 6.8, 8.25]) m.box(0, h, 5.8, 9.88, 0.15, 14.57, white);
  m.hull(0, 9.59, 8.1, 10.32, 2.67, 8.49, 0.24, ivory);
  m.hull(0, 9.97, 8.1, 10.45, 1.38, 8.68, 0.21, 0x265160, GLASS);
  m.box(0, 10.99, 8.1, 11.21, 0.27, 8.94, ivory);
  for (let i = -6; i <= 6; i++) m.box(i * 0.75, 9.96, 12.49, 0.09, 1.48, 0.084, ivory);
  for (const s of [-1, 1]) {
    for (let i = -18; i <= 18; i += 2) m.box(s * 5.68, 3.18, i, 0.069, 1.18, 0.071, ivory);
    m.tube([s * 5.68, 3.71, -18], [s * 5.68, 3.71, 18], 0.058, ivory);
    for (let j = -3; j <= 3; j++) {
      m.box(s * 5.23, 9.97, 8.1 + j * 1.14, 0.085, 1.49, 0.11, ivory);
      for (let h of [3.7, 5.66, 7.59])
        m.box(
          s * 4.65,
          h,
          5.8 + j * 1.76,
          0.13,
          0.43,
          0.93,
          (j + h) % 3 < 1 ? amber : deep,
          (j + h) % 3 < 1 ? LAMP : GLASS
        );
    }
    m.local(s * 5.97, 1.43, -0.6, (-s * PI) / 2, 0, 0, () => m.label(0, 0, -0.12, 6.17, 0.88, 1, ivory));
    m.tube([s * 2.1, 7, -0.24], [s * 2.1, 13.3, -0.24], 1.14, 0x963624, PAINT, 14);
    m.tube([s * 2.1, 12.86, -0.24], [s * 2.1, 13.97, -0.24], 1.16, black, PAINT, 14);
    m.tube([s * 3.62, 2.68, -11], [s * 3.62, 8.44, -11], 0.38, amber);
    m.beam([s * 3.62, 7.81, -11], [s * 5.48, 11.81, -17], 0.6, 0.72, amber);
    m.tube([s * 5.48, 11.81, -17], [s * 5.48, 4.2, -17], 0.039, iron);
    for (const z of [-15.1, -9.1, -3.1, 14.1]) {
      m.box(s * 5.65, 3.72, z, 0.4, 0.25, 0.62, 0xffcb84, LAMP);
      m.light(s * 6, 3.7, z, 0xffbb65, 3.2);
    }
    m.box(s * 5.35, 11.36, 8.01, 0.43, 0.38, 0.36, s > 0 ? red : teal, HOT);
    m.tube([s * 2.68, 10.88, 11.5], [s * 2.68, 11.84, 11.5], 0.27, steel);
    m.tube([s * 2.68, 11.79, 11.5], [s * 2.68, 12.68, 11.5], 0.74, white, PAINT, 13, 0.18);
  }
  m.tube([0, 11, 6], [0, 19.1, 6], 0.4, steel, STEEL, 8, 0.14);
  for (let j = 0; j < 4; j++) m.box(0, 14 + j * 1.14, 6, 8 - j * 1.64, 0.17, 0.33, ivory);
  m.box(0, 19.21, 6, 0.36, 0.46, 0.38, 0xff5830, HOT);
  for (const s of [-1, 1]) m.cord([0, 18.52, 6], [s * 4.07, 10.92, 10.19], 0.16, 0.036, iron);
  m.box(0, 3.93, -7.83, 4.5, 2.74, 9.87, 0xe16823, FLUTE);
  for (const s of [-1, 1]) {
    for (const z of [4.41, 6.49, 9.85]) {
      m.box(s * 5.04, z - 0.4, 5.77, 0.71, 0.14, 14.36, iron);
      m.tube([s * 5.33, z + 0.41, -1.27], [s * 5.33, z + 0.41, 12.95], 0.042, steel);
      for (let i = -1; i <= 13; i++) m.box(s * 5.33, z, i, 0.056, 0.81, 0.052, ivory);
    }
    for (let j = 0; j < 10; j++) m.box(s * 5.96, 0.65, 16 - j * 3.68, 0.17, 0.11, 0.6, 0xe9dabb);
    m.tube([s * 4.73, 3.09, -4.1], [s * 4.73, 14, -4.1], 0.1, iron);
    m.cord([s * 4.73, 13.84, -4.1], [s * 3.6, 11.3, 6.6], 0.87, 0.038, black);
    m.box(s * 4.75, 14, -4.11, 0.21, 0.33, 0.22, red, HOT);
    for (let i = 0; i < 4; i++) m.box(s * 4.7, 11.84, 6.77 + 1.46 * i, 0.16, 0.28, 0.31, 0xffdc9b, HOT);
  }
}
function pressureColumn(m, x, z, height, bio, index) {
  m.local(x, 0, z, 0, 0, 0, () => {
    const hue = bio ? 0x278568 : 0x5d746f;
    m.tube([0, -54, 0], [0, height + 42, 0], 3.86, hue, bio ? GLASS : STEEL, 24);
    for (let y = height + 18; y > -40; y -= 8) {
      m.tube([0, y - 0.44, 0], [0, y + 0.44, 0], 4.34, iron, STEEL, 24);
      m.tube([0, y - 0.1, 0], [0, y + 0.1, 0], 4.38, bio ? teal : 0xffaf59, LAMP, 24);
      for (let k = 0; k < 14; k++)
        m.local(0, y, 0, (k * TAU) / 14, 0, 0, () => {
          m.box(0, -4, -3.86, 0.124, 7.48, 0.16, black);
          m.box(0, 0, -4.37, 0.29, 1, 0.15, black);
        });
      m.box(0, y - 3.83, -3.98, 3.79, 3.28, 0.41, 0x273c43);
      m.label(0, y - 3.63, -4.198, 2.96, 1.55, 16 + index, white);
      m.label(0, y - 4.92, -4.21, 2.98, 0.27, 10, amber);
      m.light(0, y, -4.85, bio ? teal : amber, 5);
    }
    for (const side of [-1, 1]) {
      m.tube([side * 4.68, -53, -1.34], [side * 4.68, 45, -1.34], 0.44, 0x70382b, STEEL, 12);
      for (let j = -9; j <= 9; j++)
        m.tube([side * 4.68, j * 5, -1.34], [side * 4.68, j * 5 + 0.28, -1.34], 0.59, iron, STEEL, 9);
    }
  });
}
function voyageWorld(map, compact = false) {
  const number = map.voyage,
    rand = rng(349 + number),
    m = new Mesh(65536, compact);
  if (!map.underwater) {
    // Tessellate around the recovery channel for three moving wave trains.
    const edges = [];
    for (let i = -55; i <= 55; i += compact ? 5 : 1) edges.push(i * 0.63 + i ** 3 * 0.00152);
    for (let i = 1; i < edges.length; i++)
      for (let k = 1; k < edges.length; k++) {
        const a = edges[i - 1],
          b = edges[i],
          c = edges[k - 1] + 15,
          d = edges[k] + 15;
        m.quad(
          [a, -0.64, c],
          [b, -0.64, c],
          [b, -0.64, d],
          [a, -0.64, d],
          Y,
          0x1c3d4c,
          SEA,
          b - a,
          d - c,
          a,
          c
        );
      }
    m.local(
      number === 6 ? 12 : 32,
      -0.28,
      number === 6 ? 39 : 69,
      number === 6 ? -1.24 : -1.87,
      0,
      -0.016,
      () => researchShip(m)
    );
    for (let j = 0; j < 43; j++) {
      const s = j % 2 ? 1 : -1,
        x = s * (19 + rand() * 93),
        z = rand() * 102 - 28;
      if (z > 19 && z < 71 && x > 0 && x < 48) continue;
      m.local(x, -1.1, z, rand() * TAU, rand() * 0.13, rand() * 0.086, () =>
        m.hull(0, 0, 0, rand() * 11 + 2, rand() * 3.2 + 0.81, rand() * 16 + 1, 0.58, 0x98b7c4, ICE, 0.41)
      );
    }
    for (const s of [-1, 1]) {
      for (let z = 7; z <= 59; z += 21) {
        const x = s * 12.6;
        m.tube([x, -1.4, z], [x, 0.12, z], 0.89, amber, PAINT, 12, 0.64);
        m.tube([x, 0, z], [x, 1.88, z], 0.22, amber);
        m.tube([x, 1.83, z], [x, 2.2, z], 0.23, s < 0 ? teal : red, HOT);
      }
    }
    return m;
  }
  // Pressure stacks, a glazed ring bridge and the descent shaft.
  const bio = number === 3;
  pressureColumn(m, -13, 26, 11, bio, number * 4);
  pressureColumn(m, 13, 36, 12, bio, number * 4 + 1);
  pressureColumn(m, 3, 75, 26, false, number * 4 + 2);
  for (const y of [-19, 4, 28]) {
    const a = [-13, y, 26],
      b = [13, y, 36];
    m.tube(a, b, 2.15, 0x28565b, GLASS, 18);
    for (let j = 0; j < 18; j++) {
      const v = j / 18;
      const band = (t) => [lerp(-13, 13, t), y, lerp(26, 36, t)];
      m.tube(band(v), band(v + 0.008), 2.31, iron, STEEL, 12);
    }
    m.tube([-13, y - 1.92, 25], [13, y - 1.92, 35], 0.24, bio ? teal : amber, LAMP);
    m.cord([-12, y - 2, 26], [12, y - 2, 35], 5.27, 0.18);
  }
  for (const s of [-1, 1]) {
    const x = s * 7.64;
    m.tube([x, -66, 5], [x, 61, 5], 0.36, 0x4f5a62, STEEL, 12);
    for (let j = -9; j <= 9; j++) {
      m.tube([x, j * 5, 5], [x, j * 5 + 0.34, 5], 0.48, iron, STEEL, 10);
      m.box(x, j * 5, 4.52, 0.35, 0.12, 0.041, amber, HOT);
    }
    for (let j = 0; j < 3; j++) m.cord([x, -33, 5], [s * 14 + j, 11, 24], 5.9, 0.082 + j * 0.013);
  }
  for (let j = 0; j < 55; j++) {
    const x = rand() * 106 - 53,
      z = rand() * 104 - 24;
    m.local(x, -33 + rand() * 3, z, rand() * TAU, rand() * 0.42, rand() * 0.82, () =>
      m.hull(0, 0, 0, rand() * 14 + 5, rand() * 11 + 3, rand() * 17 + 4, 2, 0x35423d, ROCK, 0.57)
    );
  }
  return m;
}
function surveyFish(m, x, y, z, t, r, speed) {
  m.local(x, y, z, speed > 0 ? PI / 2 : -PI / 2, 0.13 * sin(t), 0.12 * cos(t * 0.71), () => {
    m.tube([0, 0, -r * 0.61], [0, 0, r * 0.24], r * 0.046, 0x425750, STEEL, 6, r * 0.17);
    m.tube([0, 0, r * 0.24], [0, 0, r * 0.64], r * 0.17, 0x4d646a, STEEL, 6, r * 0.019);
    m.local(0, r * 0.16, 0, 0, -0.41, 0, () =>
      m.hull(0, 0, 0, 0.038 * r, 0.13 * r, 0.38 * r, 0.006 * r, 0x2c3d44)
    );
    for (const side of [-1, 1]) {
      m.tube(
        [side * r * 0.11, r * 0.044, r * 0.35],
        [side * r * 0.128, r * 0.044, r * 0.35],
        0.028 * r,
        black,
        RUBBER,
        5
      );
      m.beam(
        [side * 0.076 * r, -0.06 * r, r * 0.22],
        [side * 0.26 * r, -0.16 * r, -0.02 * r],
        0.078 * r,
        0.03 * r,
        0x2d4248
      );
    }
    m.local(0, 0, -r * 0.61, 0.72 * sin(t * 7), 0, 0, () => {
      m.hull(0, 0, -r * 0.12, r * 0.034, r * 0.36, r * 0.27, r * 0.008, 0x2a3839, PAINT, 0.11);
    });
  });
}
function voyageActors(m, g) {
  const t = g.time,
    n = g.map.voyage,
    rand = rng(272 + n);
  if (!g.map.underwater) {
    const q = g.boat;
    m.local(q.x, q.y, q.z, q.yaw, 0.036 * sin(t * 1.52), 0.044 * sin(t * 1.13), () => lifeboat(m));
    if (n === 6)
      m.local(12, -0.28, 39, -1.24, 0, -0.016, () => {
        for (let i = 0; i < 13; i++) {
          const glow = clamp((t * 0.92 - i * 0.37) * 3);
          if (glow) m.box(-4.96, 7.36, 11.7 - i * 0.97, 0.17, 0.18, 0.39, shade(teal, glow), LAMP);
        }
      });
    return;
  }
  if (n !== 4)
    for (let j = 0; j < 33; j++) {
      const sign = n === 1 ? 1 : -1;
      const z = 8 + rand() * 12,
        theta = rand() * 12 + t;
      const x = sign * (-24 + 2.46 * t + rand() * 16);
      const y = rand() * 7 - 3 + sin(theta * 0.93) * 0.57 + sin(t * 0.74) + x * 0.19;
      surveyFish(m, x, y, z, theta, 0.4 + rand() * 0.54, sign);
    }
  const q = g.sub;
  m.local(q.x, q.y, q.z, q.yaw, -0.09, 0.06 * cos(t), () => {
    m.hull(0, 0, 0, 2.62, 1.48, 3.77, 0.39, 0xe39528, PAINT, 0.88);
    m.hull(0, 0.28, 0.19, 2.69, 0.67, 3.52, 0.23, 0x192a31, GLASS, 0.92);
    m.hull(0, 0.78, -0.18, 1.88, 0.29, 2.11, 0.094, ivory);
    m.label(0, 0.35, -1.912, 1.61, 0.38, 44, black);
    for (const s of [-1, 1]) {
      m.tube([s * 1.36, -0.34, -1.66], [s * 1.36, -0.34, 1.63], 0.51, iron, STEEL, 15);
      m.tube([s * 1.36, -0.34, 1.51], [s * 1.36, -0.34, 1.66], 0.39, black, RUBBER, 12);
      m.tube([s * 0.84, -0.31, 1.6], [s * 0.84, -0.31, 1.88], 0.26, 0xd7fff9, HOT, 10);
      m.tube([s * 0.84, -0.31, 1.88], [s * 0.84, -0.31, 1.92], 0.11, teal, HOT, 10);
      m.tube([s * 1.29, 0.51, -1.45], [s * 1.29, 0.51, -1.56], 0.18, red, HOT, 10);
      m.box(s * 0.91, -1.19, 0, 0.15, 0.12, 4.41, iron);
      for (const side of [-1, 1]) m.box(s * 0.91, -0.91, side * 1.68, 0.12, 0.52, 0.19, steel);
    }
    // Tether saddle, raised sight ports, strakes and thruster guards.
    m.tube([0, 0.91, 0], [0, 1.06, 0], 0.37, iron, STEEL, 16, 0.31);
    m.tube([0, 1.06, 0], [0, 1.17, 0], 0.14, black, RUBBER, 10);
    for (const side of [-1, 1]) {
      const x = side * 1.36;
      for (const z of [-1.41, -0.91, 0.82, 1.34]) {
        m.tube([x, -0.34, z], [x, -0.34, z + 0.117], 0.533, 0xd88e23, PAINT, 18);
        m.tube([x, -0.34, z + 0.12], [x, -0.34, z + 0.152], 0.541, black, RUBBER, 18);
      }
      m.tube([x, -0.34, -1.66], [x, -0.34, -1.81], 0.515, amber, PAINT, 16, 0.45, false);
      for (let i = 0; i < 7; i++)
        m.local(x, -0.34, -1.741, 0, 0, (i * TAU) / 7 + t * 9, () => {
          m.box(0, 0.24, 0, 0.081, 0.428, 0.048, black);
        });
      m.tube([x, -0.34, -1.76], [x, -0.34, -1.87], 0.112, steel, STEEL, 8, 0.083);
      m.box(side * 1.865, -0.34, 0, 0.054, 0.32, 1.47, 0x203037);
      m.local(side * 1.906, -0.339, 0, (-side * PI) / 2, 0, 0, () =>
        m.label(0, 0, 0, 1.23, 0.23, 0, white)
      );
      m.tube([side * 1.65, 0.11, -1.44], [side * 1.65, 0.11, 1.41], 0.04, steel);
      m.tube([x, 0.14, -1.16], [x, 0.14, 1.11], 0.029, black);
      for (const z of [-1.21, -0.38, 0.39, 1.22]) {
        m.beam([x, 0.001, z], [x * 0.77, 0.672, z], 0.078, 0.097, 0xd68d28);
        m.box(side * 1.693, -0.727, z, 0.18, 0.049, 0.106, ivory);
        m.tube([x, -0.96, z], [x, -0.841, z], 0.062, iron);
      }
      m.box(side * 1.1, 0.623, 0, 0.094, 0.071, 2.8, amber);
      m.tube([side * 0.772, 0.96, -1.25], [side * 0.772, 0.96, 1.11], 0.048, steel);
      for (const z of [-1.24, 0.38, 1.1])
        m.tube([side * 0.77, 0.79, z], [side * 0.77, 0.96, z], 0.042, iron);
      m.tube([side * 0.75, 0.35, 1.917], [side * 0.75, 0.35, 2.06], 0.173, iron, STEEL, 12, 0.15);
      m.tube([side * 0.75, 0.35, 2.06], [side * 0.75, 0.35, 2.077], 0.127, 0xfff1c8, HOT, 12);
      for (let i = 0; i < 3; i++)
        m.box(side * 1.83, -0.34, 1.04 - i * 0.098, 0.063, 0.116, 0.043, teal, LAMP);
    }
    m.light(0, 0.31, 2.31, 0xccfdff, 12);
    m.light(0, 1.16, -1.77, red, 3.9);
  });
  m.cord([q.x, q.y + 1.11, q.z], [-6, 30, 7], 7.2, 0.071, black, 19);
}
function voyageEffects(g, view, fx, quality) {
  const t = g.time,
    rand = rng(231),
    q = g.sub;
  const glow = (x, y, z, w, h, c, mat = GLOW, rot = 0) =>
    fx.local(x, y, z, view.yaw, view.pitch, rot, () => fx.plane(0, 0, 0, w, h, c, mat));
  if (g.map.underwater) {
    for (let j = 0; j < (quality ? 435 : 165); j++) {
      const y = ((rand() * 40 + t * (rand() * 0.55 + 0.26)) % 40) - 20;
      const s = 0.018 + rand() ** 3 * 0.086;
      glow(rand() * 34 - 17 + sin(t * 0.41 + j) * 0.45, y, rand() * 26 - 5, s, s, 0x7498a1, DUST);
    }
    const lights = dir(q.yaw, -0.09);
    for (let j = 0; j < 12; j++) {
      const pos = along(q, lights, j * 0.58 + 1.96),
        r = 0.38 * j + 1.19;
      glow(pos.x, pos.y, pos.z, r * 1.8, r, shade(0x9eefff, j === 0 ? 0.65 : 0.16 / (1 + j * 0.18)));
    }
    for (let j = 0; j < 43; j++) {
      const u = (j * 0.379 + t * 0.24) % 1,
        side = j % 2 ? 1 : -1;
      const x = q.x - 1.85 * lights.x + side * 1.21 + 0.48 * sin(j + u * 10);
      glow(
        x,
        q.y + u * 7,
        q.z - 1.67 * lights.z - 0.5 * u,
        0.09 + u * 0.165,
        0.18,
        shade(0x8bdde6, 1 - u),
        DUST
      );
    }
  } else {
    const b = g.boat;
    for (let j = 0; j < 167; j++) {
      const age = (t * 0.31 + rand()) % 1,
        side = j % 2 ? 1 : -1;
      const w = 1.21 + age * 5.55 + rand() * 0.71;
      const x = b.x + side * w * cos(b.yaw) - (age * 10 + 2) * sin(b.yaw);
      const z = b.z - side * w * sin(b.yaw) - (age * 10 + 2) * cos(b.yaw);
      const h = rand() * 0.5 + 0.1;
      glow(
        x,
        -0.35 + sin(age * PI) * h * rand(),
        z,
        1.29,
        h,
        shade(0x9fc5cc, 0.82 * (1 - age)),
        DUST,
        0.08 * side
      );
    }
    if (g.map.voyage === 6) {
      for (let i = 0; i < 7; i++) {
        const u = 11.7 - i * 1.94;
        glow(
          12 - 5.07 * cos(-1.24) + u * sin(-1.24),
          7.08,
          39 + 5.07 * sin(-1.24) + u * cos(-1.24),
          2.45,
          1.63,
          shade(teal, clamp((t * 0.92 - i * 0.74) * 3) * 0.53)
        );
      }
    }
    glow(
      b.x - sin(b.yaw) * 2.62,
      b.y + 3.5,
      b.z - cos(b.yaw) * 2.62,
      1.3,
      1.33,
      shade(red, 0.22 + 0.78 * abs(sin(4 * t)) ** 7)
    );
  }
}
class Passage {
  constructor(number) {
    this.number = number;
    this.duration = passages[number][3];
    const g = (this.game = new Mission(number === 6 ? 23 : number === 2 ? 9 : number * 4));
    g.spawns.length = 0;
    g.enemies.length = 0;
    if (number !== 2) {
      g.map = {
        index: Math.min(number * 4, 23),
        chapter: number > 4 ? 5 : number,
        zone: 'voyage',
        length: 123,
        width: 68,
        underwater: [1, 3, 4].includes(number),
        voyage: number,
        roof: 0,
        blocks: [],
        items: [],
        nodes: [],
      };
    }
    this.sample(0);
  }
  sample(t) {
    const n = this.number,
      u = clamp(t / this.duration),
      g = this.game,
      roll = 0.013 * sin(t * 0.774);
    g.time = t;
    if (n === 2) {
      const eye = [-35 + u * 39, 19 - 8 * u + sin(t * 0.56), -6 + 47 * u];
      return looking(eye, [6, 6 + 3.1 * u, 41 + u * 22], 48, roll + 0.026);
    }
    if (n >= 5) {
      const end = n === 6;
      g.boat = {
        x: end ? 6 - 7 * u : -10 + 16 * u,
        y: 0.086 * sin(t * 2),
        z: end ? 4 + 21 * u : 6 + 17 * u,
        yaw: end ? -0.29 : 0.75,
      };
      const eye = end
        ? [-9 - 11 * u, 3.48 + 4.87 * u, -4 + u * 18]
        : [10.2 + u * 6.8, 1.53 + 7.9 * u, 7.6 - u * 3];
      const center = end ? [4, 2.5 + u * 1.26, 9 + u * 21] : [-6 + u * 11, 1.61 + u * 2.64, 6 + u * 19];
      return looking(eye, center, 45 + u * 2, roll);
    }
    const deep = n === 4,
      green = n === 3,
      travel = deep ? 22 : green ? 13 : 17;
    const height = (deep ? 10 : green ? 8 : 10) - travel * u;
    g.sub = {
      x: green ? 7 - 13 * u : deep ? -6 + 8 * u : 4.1 - 9 * u,
      y: height - 0.6 + sin(t * 0.64) * 0.59,
      z: green ? 14.6 - 2 * u : deep ? 15 - 6 * u : 10.8 + 5 * u,
      yaw: green ? -1.81 : deep ? 2.12 : -2.46,
    };
    const eye = [(green ? -2 : 1) + sin(t * 0.32) * 1.97, height, -3 + u * 4.41];
    return looking(eye, [g.sub.x * 0.45, height - 0.63 + sin(t * 0.4), 14], 52 + 3 * green, roll);
  }
}
function passageOverlay(ctx, journey, t) {
  const n = journey.number,
    end = n === 6,
    d = journey.duration;
  const [name, code, depth] = passages[n];
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    bar = Math.max(0, Math.min(0.108 * h, (h - w / 2.39) / 2));
  const unit = Math.min(w / 1280, h / 720),
    L = w * 0.071;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#020507';
  ctx.fillRect(0, 0, w, bar);
  ctx.fillRect(0, h - bar, w, bar);
  const shade = ctx.createLinearGradient(0, h * 0.69, 0, h - bar);
  shade.addColorStop(0, '#02071100');
  shade.addColorStop(1, '#020711aa');
  ctx.fillStyle = shade;
  ctx.fillRect(0, h * 0.69, w, h * 0.31 - bar);
  const text = (s, x, y, size, weight, color) => {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + unit * size + 'px "Segoe UI","Microsoft YaHei",sans-serif';
    ctx.fillText(s, x, y);
  };
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#001119';
  ctx.shadowBlur = 9 * unit;
  const alpha = clamp((t - 0.43) * 1.12) * clamp((d - t - 1) * 0.73);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = mint;
  ctx.fillRect(L - 17 * unit, h * 0.692, 3 * unit, h * 0.128);
  text(code + '    /    ' + (end ? '18:12' : chapters[n][3]), L, h * 0.698, 15, 600, mint);
  text(tr(name, englishPassages[n][0]), L, h * 0.751, 31, 700, ice);
  text(tr(depth, englishPassages[n][1]), L, h * 0.806, 16, 500, ice);
  if (!end && t > d * 0.55) {
    ctx.globalAlpha = alpha * clamp(t - d * 0.55);
    ctx.textAlign = 'right';
    text('ACT  ' + pad(n + 1) + tr('     /     ' + chapters[n][1], ''), w - L, h * 0.74, 16, 600, mint);
    text(tr(chapters[n][0], chapters[n][1]), w - L, h * 0.798, 35, 750, ice);
  } else if (end) {
    ctx.globalAlpha = clamp((t - 0.8) * 2) * clamp(8.6 - t);
    ctx.textAlign = 'center';
    text(
      tr('林　「', 'Lin  “') + dialogueText(route.length) + tr('」', '”'),
      w * 0.5,
      h * 0.94,
      19,
      600,
      ice
    );
    ctx.globalAlpha = clamp(t - 8.9) * clamp(d - 1 - t);
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = t > 8.8 + i * 0.27 ? mint : '#abcdef3b';
      ctx.fillRect(w * 0.5 + unit * (i * 16 - 101), h * 0.933, 10 * unit, 4 * unit);
    }
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = clamp(Math.max(1 - t * 1.5, end ? 0 : 1 - (d - t) * 1.27));
  ctx.fillStyle = '#040a0d';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
