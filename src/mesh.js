'use strict';
// Local object frames are column vectors. Compose small rigid parts on the CPU into draw batches.
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(a) {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
}
const rgb = (n) => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
function shade(n, s) {
  const c = rgb(n).map((v) => Math.floor(clamp(v * s) * 255));
  return (c[0] << 16) | (c[1] << 8) | c[2];
}
function frame(yaw = 0, pitch = 0, roll = 0) {
  const a = cos(yaw),
    b = sin(yaw),
    c = cos(pitch),
    d = sin(pitch),
    e = cos(roll),
    f = sin(roll);
  return [
    [a * e - b * d * f, c * f, -b * e - a * d * f],
    [-a * f - b * d * e, c * e, b * f - a * d * e],
    [b * c, d, a * c],
  ];
}
function turn(M, x, y, z) {
  return [
    M[0][0] * x + M[1][0] * y + M[2][0] * z,
    M[0][1] * x + M[1][1] * y + M[2][1] * z,
    M[0][2] * x + M[1][2] * y + M[2][2] * z,
  ];
}
function add(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
const PAINT = 0,
  STONE = 1,
  DECK = 2,
  FLUTE = 3,
  RUBBER = 4,
  STEEL = 5,
  GLASS = 6,
  LIT = 7,
  TEXT = 8,
  ICE = 9,
  SEA = 10,
  HOT = 11,
  LAMP = 12,
  GRATE = 13,
  ROCK = 14,
  GLOW = 15,
  SOOT = 16,
  CLOTH = 17,
  DUST = 18,
  FLOOD = 20,
  RIPPLE = 21,
  STEAM = 22,
  CULTURE = 23,
  OCEAN = 24,
  PANE = 25,
  KELP = 26;
const black = 0x181f24,
  steel = 0x809199,
  iron = 0x404b50,
  amber = 0xf4a537,
  teal = 0x55f6df,
  red = 0xff3b1c,
  white = 0xe0e5df,
  ivory = 0xb8c2be,
  deep = 0x1c343e;
class Mesh {
  constructor(size = 16384, compact = false) {
    this.compact = compact;
    this.arr = new Float32Array(size * 12);
    this.len = 0;
    this.o = [0, 0, 0];
    this.m = [X, Y, Z];
    this.lights = [];
  }
  reset() {
    this.len = 0;
    this.lights.length = 0;
    return this;
  }
  local(x, y, z, yaw, pitch, roll, build) {
    const m = this.m,
      o = this.o;
    this.o = add(o, turn(m, x, y, z));
    this.m = frame(yaw, pitch, roll).map((v) => turn(m, ...v));
    build();
    this.o = o;
    this.m = m;
  }
  vertex(v, n, u, w, c, mat) {
    if (this.len + 12 > this.arr.length) {
      const a = new Float32Array(this.arr.length * 2);
      a.set(this.arr);
      this.arr = a;
    }
    const a = this.arr,
      i = this.len;
    this.len += 12;
    a[i] = v[0] + this.o[0];
    a[i + 1] = v[1] + this.o[1];
    a[i + 2] = v[2] + this.o[2];
    a[i + 3] = n[0];
    a[i + 4] = n[1];
    a[i + 5] = n[2];
    a[i + 6] = u;
    a[i + 7] = w;
    a[i + 8] = c[0];
    a[i + 9] = c[1];
    a[i + 10] = c[2];
    a[i + 11] = mat;
  }
  quad(a, b, c, d, n, col, mat, u = 1, v = 1, s = 0, t = 0) {
    const color = rgb(col);
    this.vertex(a, n, s, t, color, mat);
    this.vertex(b, n, s + u, t, color, mat);
    this.vertex(c, n, s + u, t + v, color, mat);
    this.vertex(a, n, s, t, color, mat);
    this.vertex(c, n, s + u, t + v, color, mat);
    this.vertex(d, n, s, t + v, color, mat);
  }
  box(x, y, z, w, h, d, c = iron, mat = PAINT) {
    const m = this.m,
      l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2,
      f = z - d / 2,
      k = z + d / 2;
    const A = turn(m, l, b, f),
      B = turn(m, r, b, f),
      C = turn(m, r, t, f),
      D = turn(m, l, t, f);
    const E = turn(m, l, b, k),
      F = turn(m, r, b, k),
      G = turn(m, r, t, k),
      H = turn(m, l, t, k);
    this.quad(A, B, C, D, turn(m, 0, 0, -1), c, mat, w, h);
    this.quad(F, E, H, G, m[2], c, mat, w, h);
    this.quad(E, A, D, H, turn(m, -1, 0, 0), c, mat, d, h);
    this.quad(B, F, G, C, m[0], c, mat, d, h);
    this.quad(D, C, G, H, m[1], c, mat, w, d);
    this.quad(E, F, B, A, turn(m, 0, -1, 0), c, mat, w, d);
  }
  // Chamfered casing along Z, with separate bevel normals.
  hull(x, y, z, w, h, d, bevel, color, mat = PAINT, taper = 1) {
    if (this.compact && bevel < 0.11 && taper > 0.85 && w * h * d < 0.64)
      return this.box(x, y, z, w, h, d, color, mat);
    const u = w / 2,
      v = h / 2,
      r = Math.min(bevel, u * 0.95, v * 0.95),
      m = this.m,
      c = rgb(color);
    const outline = [
      [-u + r, -v],
      [u - r, -v],
      [u, -v + r],
      [u, v - r],
      [u - r, v],
      [-u + r, v],
      [-u, v - r],
      [-u, -v + r],
    ];
    const ring = (a, f) => outline.map(([i, j]) => turn(m, x + i * a, y + j * a, z + d * f));
    const front = ring(1, -0.5),
      back = ring(taper, 0.5),
      neg = turn(m, 0, 0, -1);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        dx = outline[j][0] - outline[i][0],
        dy = outline[j][1] - outline[i][1],
        length = Math.hypot(dx, dy);
      const normal = unit(turn(m, dy, -dx, ((dy * outline[i][0] - dx * outline[i][1]) * (1 - taper)) / d));
      this.quad(front[i], front[j], back[j], back[i], normal, color, mat, length, d);
      if (i > 0 && i < 7)
        for (const k of [0, i, i + 1]) {
          this.vertex(front[k], neg, ...outline[k], c, mat);
        }
      if (i > 0 && i < 7) for (const k of [0, j, i]) this.vertex(back[k], m[2], ...outline[k], c, mat);
    }
  }
  tube(a, b, r, color = iron, mat = STEEL, count = 10, r2 = r, caps = true) {
    if (this.compact) count = Math.min(count, r < 0.12 ? 4 : r < 0.56 ? 6 : 10);
    const m = this.m,
      A = turn(m, ...a),
      B = turn(m, ...b);
    const axis = B.map((v, i) => v - A[i]),
      length = Math.hypot(...axis);
    if (length < 1e-6) return;
    const n = unit(axis),
      neg = n.map((v) => -v),
      u = unit(cross(n, abs(n[1]) > 0.94 ? Z : Y)),
      v = cross(n, u);
    const c = rgb(color),
      tau = TAU / count;
    let prev;
    for (let i = 0; i <= count; i++) {
      const co = cos(i * tau),
        si = sin(i * tau),
        dir = u.map((x, k) => x * co + v[k] * si);
      const side = r2 === r ? dir : unit(dir.map((x, k) => x + (n[k] * (r - r2)) / length));
      const curr = {
        a: A.map((x, k) => x + dir[k] * r),
        b: B.map((x, k) => x + dir[k] * r2),
        side,
        co,
        si,
      };
      if (i) {
        const s = (i - 1) * tau * r,
          t = i * tau * r;
        this.vertex(prev.a, prev.side, s, 0, c, mat);
        this.vertex(curr.a, side, t, 0, c, mat);
        this.vertex(curr.b, side, t, length, c, mat);
        this.vertex(prev.a, prev.side, s, 0, c, mat);
        this.vertex(curr.b, side, t, length, c, mat);
        this.vertex(prev.b, prev.side, s, length, c, mat);
        if (caps) {
          this.vertex(A, neg, 0, 0, c, mat);
          this.vertex(curr.a, neg, co * r, si * r, c, mat);
          this.vertex(prev.a, neg, prev.co * r, prev.si * r, c, mat);
          this.vertex(B, n, 0, 0, c, mat);
          this.vertex(prev.b, n, prev.co * r2, prev.si * r2, c, mat);
          this.vertex(curr.b, n, co * r2, si * r2, c, mat);
        }
      }
      prev = curr;
    }
  }
  cord(a, b, sag, r, color = black, steps = 9) {
    if (this.compact) steps = Math.min(steps, 4);
    let prev = a;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        p = a.map((x, i) => lerp(x, b[i], t));
      p[1] -= t * (1 - t) * 4 * sag;
      this.tube(prev, p, r, color, RUBBER, 5, r, false);
      prev = p;
    }
  }
  plane(x, y, z, w, h, color, mat = GLOW) {
    const m = this.m,
      pt = (i, j) => turn(m, x + w * i, y + h * j, z);
    this.quad(pt(-0.5, -0.5), pt(0.5, -0.5), pt(0.5, 0.5), pt(-0.5, 0.5), turn(m, 0, 0, -1), color, mat);
  }
  label(x, y, z, w, h, index, color = white) {
    const m = this.m,
      pt = (i, j) => turn(m, x + w * i, y + h * j, z);
    this.quad(
      pt(-0.5, -0.5),
      pt(0.5, -0.5),
      pt(0.5, 0.5),
      pt(-0.5, 0.5),
      turn(m, 0, 0, -1),
      color,
      TEXT,
      0.25,
      -0.0625,
      (index % 4) * 0.25,
      (Math.floor(index / 4) + 1) * 0.0625
    );
  }
  beam(a, b, w, h, color, mat = PAINT) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    this.local(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      Math.atan2(dx, dz),
      Math.atan2(dy, Math.hypot(dx, dz)),
      0,
      () => this.box(0, 0, 0, w, h, Math.hypot(dx, dy, dz), color, mat)
    );
  }
  light(x, y, z, color, power) {
    this.lights.push({ pos: add(this.o, turn(this.m, x, y, z)), color: rgb(color).map((v) => v * power) });
  }
}
