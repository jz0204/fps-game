'use strict';
function inside(b, x, z, r = 0) {
  return abs(x - b.x) < b.w * 0.5 + r && abs(z - b.z) < b.d * 0.5 + r;
}
function rayBox(p, d, b) {
  const dx = d.x || 1e-8,
    dy = d.y || 1e-8,
    dz = d.z || 1e-8;
  const x = (b.x - p.x) / dx,
    a = abs((b.w * 0.5) / dx);
  const y = (b.y + b.h * 0.5 - p.y) / dy,
    c = abs((b.h * 0.5) / dy);
  const z = (b.z - p.z) / dz,
    e = abs((b.d * 0.5) / dz);
  const t = Math.max(0, x - a, y - c, z - e);
  return t <= Math.min(x + a, y + c, z + e) ? t : Infinity;
}
function raySphere(p, d, o, r) {
  const x = o.x - p.x,
    y = o.y - p.y,
    z = o.z - p.z;
  const t = x * d.x + y * d.y + z * d.z;
  const q = r * r - x * x - y * y - z * z + t * t;
  if (q < 0 || (t < 0 && t * t > q)) return Infinity;
  return Math.max(0, t - Math.sqrt(q));
}
function trace(map, p, d, limit = 250) {
  let t = limit;
  for (const b of map.blocks) t = Math.min(t, rayBox(p, d, b));
  if (d.y < 0) t = Math.min(t, -p.y / d.y);
  if (d.y > 0 && map.roof) t = Math.min(t, (map.roof - p.y) / d.y);
  if (d.z < 0) t = Math.min(t, -p.z / d.z);
  if (d.z > 0) t = Math.min(t, (map.length - p.z) / d.z);
  if (map.roof && d.x) t = Math.min(t, (((d.x < 0 ? -1 : 1) * map.width) / 2 - p.x) / d.x);
  return t;
}
function vector(a, b) {
  const x = b.x - a.x,
    y = b.y - a.y,
    z = b.z - a.z,
    l = Math.hypot(x, y, z) || 0.00001;
  return { x: x / l, y: y / l, z: z / l, l };
}
function clear(map, a, b) {
  const v = vector(a, b);
  return trace(map, a, v, v.l) > v.l - 0.01;
}
function walk(map, p, dx, dz, r, base) {
  const x = p.x,
    z = p.z;
  p.x = clamp(x + dx, -map.width / 2 + r, map.width / 2 - r);
  for (const b of map.blocks)
    if (b.h > base + 0.03 && inside(b, p.x, z, r))
      p.x = b.x + Math.sign(x - b.x || -dx || 1) * (b.w / 2 + r + 0.001);
  p.z = clamp(z + dz, r, map.length - r);
  for (const b of map.blocks)
    if (b.h > base + 0.03 && inside(b, p.x, p.z, r))
      p.z = b.z + Math.sign(z - b.z || -dz || 1) * (b.d / 2 + r + 0.001);
}
// Cardinal flood field. A blocked target (e.g. an electrical cabinet) snaps to the nearest free cell.
class Nav {
  constructor(map, r = 0.6) {
    this.w = Math.ceil(map.width);
    this.h = Math.ceil(map.length);
    this.open = new Uint8Array(this.w * this.h);
    this.coords = [];
    this.neighbors = [];
    this.q = new Int32Array(this.open.length);
    for (let k = 0; k < this.open.length; k++) {
      const x = (k % this.w) - this.w / 2 + 0.5,
        z = Math.floor(k / this.w) + 0.5;
      this.coords.push(point(x, 0, z));
      this.open[k] = +(
        abs(x) < map.width / 2 - r &&
        z > r &&
        z < map.length - r &&
        !map.blocks.some((b) => inside(b, x, z, r))
      );
    }
    for (let k = 0; k < this.open.length; k++)
      this.neighbors.push([k + 1, k - 1, k + this.w, k - this.w].filter((n) => this.open[n]));
  }
  nearest(p) {
    let k =
      clamp(Math.floor(p.z), 0, this.h - 1) * this.w + clamp(Math.floor(p.x + this.w / 2), 0, this.w - 1);
    if (this.open[k]) return k;
    let d = Infinity;
    for (let i = 0; i < this.open.length; i++)
      if (this.open[i]) {
        const a = this.coords[i],
          q = (a.x - p.x) ** 2 + (a.z - p.z) ** 2;
        if (q < d) {
          d = q;
          k = i;
        }
      }
    return k;
  }
  field(goal) {
    const field = new Int16Array(this.open.length).fill(-1);
    let tail = 1;
    this.q[0] = this.nearest(goal);
    field[this.q[0]] = 0;
    for (let i = 0; i < tail; i++) {
      const a = this.q[i];
      for (const b of this.neighbors[a])
        if (field[b] === -1) {
          field[b] = field[a] + 1;
          this.q[tail++] = b;
        }
    }
    return field;
  }
  next(p, field, goal) {
    let k = this.nearest(p);
    if (field[k] <= 0) return goal;
    let best = -1,
      score = Infinity;
    for (const n of this.neighbors[k])
      if (field[n] >= 0 && field[n] < field[k]) {
        const d = distance(this.coords[n], goal);
        if (d < score) {
          best = n;
          score = d;
        }
      }
    if (best < 0) return goal;
    return this.coords[best];
  }
}

const guns = [
  {
    name: '脉冲',
    label: 'TIDE / 01',
    size: 32,
    damage: 21,
    time: 0.111,
    spread: 0.013,
    kick: 0.009,
    reload: 1.52,
    pellets: 1,
  },
  {
    name: '弧光',
    label: 'ARC / 02',
    size: 7,
    damage: 21,
    time: 0.69,
    spread: 0.117,
    kick: 0.039,
    reload: 1.95,
    pellets: 9,
  },
  {
    name: '聚焦',
    label: 'HALO / 03',
    size: 10,
    damage: 96,
    time: 0.54,
    spread: 0.004,
    kick: 0.021,
    reload: 1.84,
    pellets: 1,
  },
];
const bots = [
  { name: '巡游机', r: 0.72, h: 2.5, hp: 88, speed: 3.7, cycle: 3.5, damage: 12 },
  { name: '攀爬机', r: 0.78, h: 0.72, hp: 121, speed: 4.9, cycle: 1.9, damage: 17 },
  { name: '警戒机', r: 0.83, h: 3.3, hp: 152, speed: 2.9, cycle: 4.1, damage: 19 },
  { name: '潜航机', r: 1.03, h: 1.64, hp: 282, speed: 2.1, cycle: 4.9, damage: 16 },
  { name: '缄默者', r: 2.65, h: 4.3, hp: 1850, speed: 1.3, cycle: 3.8, damage: 21 },
];
const difficulty = [
  { name: '剧情', hurt: 0.54, health: 0.79, assist: 0.022 },
  { name: '标准', hurt: 1, health: 1, assist: 0.008 },
  { name: '深潜', hurt: 1.34, health: 1.18, assist: 0 },
];
class Mission {
  constructor(index, diff = 1, seed = 77) {
    this.map = makeMap(index);
    this.diff = diff;
    this.rule = difficulty[diff];
    this.rnd = rng(seed + index * 181);
    this.time = 0;
    this.state = 'play';
    this.p = {
      ...point(0, 1.66, 3.4),
      vx: 0,
      vz: 0,
      vy: 0,
      base: 0,
      yaw: 0,
      pitch: 0,
      health: 100,
      shield: 65,
      damage: 0,
      regen: 0,
      fire: 0,
      reload: 0,
      tool: 0,
      ammo: guns.map((g) => g.size),
      swap: 0,
      ads: 0,
      scan: 0,
      pulse: 0,
      bob: 0,
      speed: 0,
      crouch: 0,
      sprint: 0,
      tilt: 0,
      recoil: 0,
      kick: 0,
      hit: 0,
      kill: 0,
      core: 0,
      flash: 0,
      jolt: 0,
      hurtDir: 0,
    };
    this.nav = new Nav(this.map);
    this.path = this.nav.field(this.p);
    this.flood = -1;
    this.navTime = 0;
    this.kills = 0;
    this.shots = 0;
    this.hits = 0;
    this.goal = 0;
    this.enemies = [];
    this.events = [];
    this.bolts = [];
    this.fx = [];
    this.scars = [];
    this.streak = 0;
    this.spawns = [];
    this.pending = 0;
    this.lift = null;
    this.tune = null;
    this.banner = '';
    this.btime = 0;
    this.dialogue = index;
    this.dialogueStart = 0;
    this.additional = false;
    this.keyId = 0;
    this.open = 0;
    this.startObjective();
  }
  get node() {
    return this.map.nodes[this.goal] || this.map.exit;
  }
  get busy() {
    return this.enemies.length + this.spawns.length;
  }
  get kind() {
    return this.goal < this.map.nodes.length ? this.node.kind : this.busy ? 'k' : 'x';
  }
  get target() {
    if (this.kind === 'e') return this.lift;
    if (this.kind === 'k' || this.kind === 'b') {
      let nearest = null;
      for (const e of this.enemies)
        if (!nearest || distance(this.p, e) < distance(this.p, nearest)) nearest = e;
      return nearest || this.spawns[0] || this.node;
    }
    return this.node;
  }
  event(type, p = this.p) {
    this.events.push({ type, p: point(p.x, p.y, p.z) });
  }
  say(s, time = 2.5) {
    this.banner = s;
    this.btime = time;
  }
  startObjective() {
    const { map, node, kind } = this,
      i = map.index;
    this.triggered = false;
    this.goalTime = 0;
    if (kind === 'e') {
      if (!this.lift) this.lift = point(0, 0.87, 6);
      this.lift.path = this.nav.field(node);
      this.lift.initial = distance(this.lift, node);
      this.lift.wait = 0;
    }
    if (kind === 'r') {
      this.event('alarm');
      this.flood = Math.max(9.5, distance(this.p, node) / 3.8 + 5);
      this.triggered = true;
    }
    if (kind === 'b') this.bossStarted = false;
    if (kind === 'x' || kind === 'k') this.triggered = true;
    if (!this.goal || kind === 'g' || kind === 'e') this.activate();
    if (i === 23) this.triggered = true;
  }
  activate() {
    if (this.triggered) return;
    this.triggered = true;
    const { map, kind, node } = this;
    if (map.index === 23) return;
    if (kind === 'b') {
      this.spawn(4, node.x, node.z, 3);
      this.bossStarted = true;
      this.event('alarm', node);
      return;
    }
    const n =
      map.index === 0
        ? this.goal
          ? 3
          : 2
        : 3 + Math.floor(map.chapter * 0.48) + (this.goal === 1 ? 1 : 0);
    this.wave(n, node, this.goal ? 0.5 : 2.4);
  }
  wave(n, center, delay = 0) {
    const { map, rnd } = this;
    for (let k = 0; k < n; k++) {
      const t = rnd(),
        type =
          t < 0.15 && map.index >= 4
            ? 3
            : t < 0.4 && map.index >= 2
              ? 2
              : t < 0.73 && map.index >= 1
                ? 1
                : 0;
      let x, z;
      for (let tries = 0; tries < 40; tries++) {
        x = clamp(center.x + (rnd() - 0.5) * 34, -map.width / 2 + 2, map.width / 2 - 2);
        z = clamp(center.z + 4 + rnd() * 15, 5, map.length - 3);
        if (tries > 15) z = clamp(center.z + (rnd() - 0.5) * 38, 5, map.length - 3);
        if (
          distance({ x, z }, this.p) > 10 &&
          !map.blocks.some((b) => inside(b, x, z, 1.2)) &&
          !this.spawns.some((s) => distance(s, { x, z }) < 2.7)
        )
          break;
      }
      const spot = this.nav.coords[this.nav.nearest({ x, z })];
      this.spawn(type, spot.x, spot.z, delay + k * 0.58);
    }
  }
  spawn(type, x, z, delay) {
    this.spawns.push({ ...point(x, bots[type].h, z), type, time: this.time + delay, delay });
  }
  release(s) {
    const { rnd, rule, map } = this,
      b = bots[s.type],
      boss = s.type === 4;
    const hp = b.hp * rule.health * (boss && map.index > 12 ? 1.55 : 1);
    this.enemies.push({
      ...point(s.x, s.y, s.z),
      home: s.x,
      homeZ: s.z,
      phase: 0,
      shield: 0,
      born: this.time,
      type: s.type,
      id: ++this.keyId,
      boss,
      final: boss && map.index === 22,
      r: b.r,
      hp,
      max: hp,
      cool: 1.5 + rnd() * 1.8,
      wind: 0,
      seed: rnd() * TAU,
      side: rnd() < 0.5 ? -1 : 1,
      yaw: PI,
      roll: 0,
      hit: 0,
      stun: 0,
      stuck: 0,
      travel: 0,
      last: point(s.x, 0, s.z),
      check: 1,
    });
    this.event(boss ? 'roar' : 'spawn', s);
  }
  complete() {
    const { kind, node } = this;
    node.complete = true;
    node.progress = 1;
    if (kind === 'r') this.flood = -1;
    if (kind === 't') this.tune = null;
    this.event('link', node);
    this.say('连接成功　/　' + pad(this.goal + 1) + ' · ' + pad(this.map.nodes.length), 1.75);
    this.goal++;
    this.startObjective();
  }
  hitPlayer(n, source) {
    const p = this.p;
    if (this.state !== 'play') return;
    n *= this.rule.hurt;
    const loss = Math.min(n, p.shield);
    p.shield -= loss;
    p.health = Math.max(0, p.health - n + loss);
    p.damage = 0.85;
    p.regen = 5;
    p.jolt = Math.max(p.jolt, 0.14);
    p.hurtDir = Math.atan2(source.x - p.x, source.z - p.z);
    this.event(loss ? 'shield' : 'hurt');
    if (p.health <= 0) {
      this.state = 'dead';
      this.event('down');
    }
  }
  particle(a, b, life, kind, hue = 0, size = 1) {
    this.fx.push({ a: point(a.x, a.y, a.z), b, life, max: life, kind, hue, size });
  }
  sparks(at, count, hue = 0) {
    for (let k = 0; k < count; k++) {
      const r = this.rnd;
      this.particle(
        at,
        point((r() - 0.5) * 8, r() * 6, (r() - 0.5) * 8),
        0.15 + r() * 0.7,
        'spark',
        hue,
        0.02 + r() * 0.06
      );
    }
  }
  hurtBot(e, n, hit) {
    if (e.hp <= 0) return;
    if (e.shield) {
      this.sparks(hit, 2, 1);
      return;
    }
    e.hit = 0.15;
    e.hp -= n;
    const p = this.p;
    p.hit = 0.16;
    this.sparks(hit, 3);
    if (e.boss && e.phase < 2 && e.hp <= (e.max * (2 - e.phase)) / 3) {
      e.hp = (e.max * (2 - e.phase)) / 3;
      e.phase++;
      e.shield = 1;
      this.wave(2 + e.phase, e, 0.1);
      this.say('屏障启动　·　先清除护航机');
      this.event('alarm', e);
    } else if (e.hp <= 0) {
      p.kill = 0.26;
      this.kills++;
      this.event(e.boss ? 'roar' : 'burst', e);
      this.sparks(e, e.boss ? 100 : 28);
      this.particle(e, e, e.boss ? 1.35 : 0.58, 'blast', 0, e.r);
      if (e.boss) {
        this.complete();
        this.bolts.length = 0;
      }
    } else this.event('hit', hit);
  }
  shoot() {
    const { p, rnd, map } = this,
      g = guns[p.tool];
    if (p.fire > 0 || p.reload || p.swap > 0.14 || this.tune || this.state !== 'play') return;
    if (!p.ammo[p.tool]) return this.reload();
    p.ammo[p.tool]--;
    p.fire = g.time;
    p.flash = 0.082;
    p.recoil = 1;
    this.shots++;
    this.event('shot' + p.tool);
    let connected = false;
    for (let j = 0; j < g.pellets; j++) {
      const a = rnd() * TAU,
        w = Math.sqrt(rnd()) * g.spread * (1 - p.ads * 0.68) * (1 + p.speed * 0.055);
      const d = dir(p.yaw + sin(a) * w, p.pitch + p.kick + cos(a) * w);
      let end = trace(map, p, d, 135),
        obj = null;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const t = raySphere(p, d, e, e.r + (this.rule.assist + (this.touchAssist || 0)) * distance(p, e));
        if (t < end) {
          obj = e;
          end = t;
        }
      }
      const goal = this.node;
      if (this.kind === 'f') {
        const t = raySphere(p, d, goal, 0.88);
        if (t < end) {
          obj = goal;
          end = t;
        }
      }
      const hit = along(p, d, end);
      const side = 0.24 * (1 - p.ads);
      const from = offset(along(p, d, 0.77), side * cos(p.yaw), -0.21 + p.ads * 0.09, -side * sin(p.yaw));
      this.particle(from, hit, 0.054, 'trace', 1, p.tool === 2 ? 2 : 1);
      if (obj) {
        connected = true;
        if (obj === goal) {
          goal.hp -= g.damage;
          this.sparks(hit, 6);
          p.hit = 0.16;
          this.event('hit', hit);
          if (goal.hp <= 0) {
            this.sparks(goal, 45);
            this.particle(goal, goal, 0.65, 'blast', 0, 1.1);
            this.complete();
          }
        } else {
          // Test proximity to the centre line. The first hit lies on the
          // outer shell, so measuring its distance to the centre cannot work.
          const x = obj.x - p.x,
            y = obj.y - p.y,
            z = obj.z - p.z;
          const axis = x * d.x + y * d.y + z * d.z;
          const core = x * x + y * y + z * z - axis * axis < (obj.r * 0.24) ** 2;
          if (core && !obj.shield) p.core = 0.15;
          this.hurtBot(obj, g.damage * (core ? 1.35 : 1), hit);
        }
      } else if (end < 134) {
        this.sparks(hit, 3);
        this.scars.push(along(p, d, Math.max(0, end - 0.018)));
        if (this.scars.length > 70) this.scars.shift();
      }
    }
    if (connected) this.hits++;
    p.kick += g.kick * (1 - p.ads * 0.45);
    if (!p.ammo[p.tool]) this.reload();
  }
  reload() {
    const p = this.p;
    if (!p.reload && p.ammo[p.tool] < guns[p.tool].size) {
      p.reload = guns[p.tool].reload;
      this.event('reload');
    }
  }
  player(dt, u) {
    const { p, map } = this;
    const dec = (k) => (p[k] = Math.max(0, p[k] - dt));
    for (const k of [
      'damage',
      'regen',
      'fire',
      'swap',
      'scan',
      'pulse',
      'hit',
      'kill',
      'core',
      'flash',
      'jolt',
    ])
      dec(k);
    if (!p.regen) p.shield = clamp(p.shield + dt * 12, 0, 65);
    if (!p.regen && p.health < 40) p.health = clamp(p.health + dt * 3, 0, 40);
    if (p.reload && !dec('reload')) {
      p.ammo[p.tool] = guns[p.tool].size;
      this.event('ready');
    }
    p.kick *= Math.exp(-dt * 12);
    p.recoil *= Math.exp(-dt * 15);
    const aiming = u.aim && !p.reload && !this.tune;
    p.ads = damp(p.ads, +!!aiming, 15, dt);
    p.yaw += u.dx || 0;
    p.pitch = clamp(p.pitch + (u.dy || 0), -1.46, 1.46);
    if (!this.tune) {
      if (u.tool !== undefined && guns[u.tool] && u.tool !== p.tool) {
        p.tool = u.tool;
        p.reload = 0;
        p.swap = 0.38;
        this.event('switch');
      }
      if (u.reload) this.reload();
      if (u.scan && !p.scan) {
        p.scan = 14;
        p.pulse = 4;
        this.event('scan');
        for (const e of this.enemies)
          if (distance(e, p) < 21 && !e.boss) {
            e.stun = 3.6;
            e.wind = 0;
            e.cool = 1;
          }
      }
      if (u.fire) this.shoot();
    }
    const f = u.f || 0,
      s = u.s || 0,
      running = u.run && f > 0 && !aiming && !u.fire && !u.low;
    const speed =
      (this.tune ? 0 : running ? 7.2 : aiming ? 2.2 : u.low ? 2 : 4.15) / Math.max(1, Math.hypot(f, s));
    p.crouch = damp(p.crouch, +!!u.low, 14, dt);
    const gain = p.base <= 0.01 ? 14 : 4;
    p.vx = damp(p.vx, (f * sin(p.yaw) + s * cos(p.yaw)) * speed, gain, dt);
    p.vz = damp(p.vz, (f * cos(p.yaw) - s * sin(p.yaw)) * speed, gain, dt);
    p.tilt = damp(p.tilt, -s * 0.028, 9, dt);
    if (u.jump && p.ground && !this.tune) {
      p.vy = 6.35;
      p.ground = false;
      this.event('step');
    }
    p.vy -= 15 * dt;
    let floor = 0;
    walk(map, p, p.vx * dt, p.vz * dt, 0.36, p.base);
    for (const b of map.blocks)
      if (inside(b, p.x, p.z, 0.359) && p.base >= b.h - 0.03) floor = Math.max(floor, b.h);
    p.base += p.vy * dt;
    if (p.base <= floor) {
      if (p.vy < -3) {
        this.event('land');
        p.jolt = 0.08;
      }
      p.vy = 0;
      p.base = floor;
      p.ground = true;
    } else p.ground = false;
    p.speed = Math.hypot(p.vx, p.vz);
    p.sprint = damp(p.sprint, running ? p.speed / 7.2 : 0, 10, dt);
    const old = p.bob;
    if (p.ground) p.bob += p.speed * dt * 1.84;
    if (Math.floor(old / PI) !== Math.floor(p.bob / PI)) this.event('step');
    p.y = p.base + 1.66 - p.crouch * 0.64 + 0.032 * sin(p.bob * 2) * clamp(p.speed / 4);
    for (const m of map.items)
      if (!m.used && distance(p, m) < 1.65 && (p.health < 100 || p.shield < 64)) {
        m.used = true;
        p.health = Math.min(100, p.health + 55);
        p.shield = 65;
        this.say('应急补给　·　护盾已恢复');
        this.event('med', m);
      }
  }
  launch(e, spread = 0, speed = 14) {
    const { p } = this,
      b = bots[e.type];
    const lead = e.type === 2 ? 0.24 : 0.02;
    const aim = offset(p, p.vx * lead, -0.21, p.vz * lead);
    const d = vector(e, aim),
      v = point(d.x * cos(spread) + d.z * sin(spread), d.y, d.z * cos(spread) - d.x * sin(spread));
    this.bolts.push({
      ...along(e, v, e.r * 0.6),
      v,
      speed,
      n: b.damage,
      life: 5,
      r: e.boss ? 0.36 : 0.17,
      source: point(e.x, e.y, e.z),
    });
    this.event('bolt', e);
  }
  enemy(e, dt) {
    const { p, map, nav, path, rnd, time } = this,
      b = bots[e.type],
      t = time + e.seed;
    if (e.hp <= 0) return;
    e.hit = Math.max(0, e.hit - dt);
    if (e.stun > 0) {
      e.stun -= dt;
      return;
    }
    const d = distance(p, e);
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z);
    e.y = b.h + (e.type === 1 ? 0.024 : 0.31) * sin(t * (e.type === 1 ? 13 : 1.56));
    if (e.boss) {
      e.x = e.home + sin(t * 0.51) * 4.25;
      e.z = e.homeZ + sin(t * 0.93) * 1.25;
      if (e.shield && this.busy === 1) {
        e.shield = 0;
        this.say('屏障解除　·　内核暴露');
      }
    }
    const sight = clear(map, e, p) && d < (e.boss ? 70 : 43);
    const melee = e.type === 1;
    if (!e.boss) {
      const ox = e.x,
        oz = e.z;
      let ix = 0,
        iz = 0;
      if (!sight || d > (melee ? 1.68 : e.type === 3 ? 9 : 14)) {
        let target = nav.next(e, path, p);
        if (d < 2.9 && sight) target = p;
        const l = distance(e, target) || 1;
        ix = (target.x - e.x) / l;
        iz = (target.z - e.z) / l;
      } else if (!melee) {
        const move = d < 5 ? -0.74 : 0,
          slide = 0.72 * sin(t * 1.6) * e.side;
        ix = sin(e.yaw) * move + cos(e.yaw) * slide;
        iz = cos(e.yaw) * move - sin(e.yaw) * slide;
      }
      for (const a of this.enemies)
        if (a !== e && !a.boss) {
          const dd = distance(a, e);
          if (dd < 2.05) {
            const force = ((2.05 - dd) * 0.45) / (dd || 1);
            ix += (e.x - a.x) * force;
            iz += (e.z - a.z) * force;
          }
        }
      const speed = dt * b.speed * (e.wind ? 0.18 : 1) * (e.stuck > 0 ? 1.13 : 1);
      walk(map, e, ix * speed, iz * speed, 0.48, 0);
      e.roll = damp(e.roll, clamp((e.x - ox) / dt, -3, 3) * -0.07, 7, dt);
      const lastStride = Math.floor(e.travel / 1.04);
      e.travel += Math.hypot(e.x - ox, e.z - oz);
      if (melee && d < 18 && Math.floor(e.travel / 1.04) !== lastStride) this.event('mech', e);
      if ((e.check -= dt) < 0) {
        e.check = 1;
        if (distance(e, e.last) < 0.38 && (!sight || (melee && d > 2.1))) e.stuck++;
        else e.stuck = 0;
        if (e.stuck > 1) {
          const cell = nav.coords[nav.nearest(e)];
          e.x = cell.x;
          e.z = cell.z;
          e.stuck = 0;
        }
        e.last = point(e.x, 0, e.z);
      }
    }
    e.cool -= dt;
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        if (melee) {
          if (d < 2.6 && sight && p.base < 1.18) this.hitPlayer(b.damage, e);
          this.sparks(e, 5);
        } else if (sight) {
          const n = e.boss ? 3 + e.phase : e.type === 3 ? 1 : 0;
          for (let j = -n; j <= n; j++)
            this.launch(e, j * (e.boss ? 0.154 : 0.11), e.type === 2 ? 25 : e.boss ? 16 : 13);
        }
        e.wind = 0;
        e.cool = b.cycle * (0.78 + rnd() * 0.45) - (e.boss ? e.phase * 0.48 : 0);
      }
    } else if (e.cool <= 0 && sight && (!melee || d <= 1.98)) {
      e.wind = melee ? 0.42 : e.type === 2 ? 1.24 : e.boss ? 1.35 : 0.83;
      this.event('warn', e);
    }
  }
  updateFx(dt) {
    for (const a of this.fx) {
      a.life -= dt;
      if (a.kind === 'spark') {
        a.a = along(a.a, a.b, dt);
        a.b.y -= dt * 14;
        if (a.a.y < 0) {
          a.a.y = 0.01;
          a.b.y *= -0.35;
        }
      }
    }
    this.fx = this.fx.filter((a) => a.life > 0);
    const { map, p } = this;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const q = this.bolts[i],
        l = q.speed * dt,
        wall = trace(map, q, q.v, l + 0.01);
      const hit = Math.min(
        raySphere(q, q.v, p, 0.39 + q.r),
        raySphere(q, q.v, offset(p, 0, -0.52, 0), 0.46 + q.r)
      );
      if (hit < wall && hit <= l) {
        this.hitPlayer(q.n, q.source);
        this.bolts.splice(i, 1);
      } else if (wall <= l || (q.life -= dt) <= 0) {
        this.sparks(q, 5);
        this.bolts.splice(i, 1);
      } else Object.assign(q, along(q, q.v, l));
    }
  }
  objective(dt, u) {
    const { node, p, kind, time, map } = this,
      d = distance(p, node);
    this.goalTime += dt;
    if (!this.triggered && (d < 34 || p.z >= node.z - 19)) this.activate();
    if (kind === 'k') return;
    if (kind === 'x') {
      this.open = clamp(this.open + dt * 0.64);
      if (this.open > 0.78 && d < 2.65) {
        this.state = 'done';
        this.event('finish');
      }
    } else if (kind === 'r') {
      this.flood = Math.max(0, this.flood - dt);
      if (this.flood === 0) this.hitPlayer(dt * 18, p);
      if (d < 3.5) this.complete();
    } else if (kind === 'e') {
      const car = this.lift;
      if (distance(p, car) < 7.7) {
        const next = this.nav.next(car, car.path, node),
          l = distance(car, next) || 1;
        const ds = Math.min(l, dt * 1.52);
        car.x += ((next.x - car.x) * ds) / l;
        car.z += ((next.z - car.z) * ds) / l;
        car.y = 0.87 + 0.08 * sin(time * 3);
        car.yaw = Math.atan2(next.x - car.x, next.z - car.z);
        node.progress = clamp(1 - distance(car, node) / car.initial);
        if (!node.mid && node.progress > 0.47) {
          node.mid = true;
          this.wave(map.chapter + 1, node, 0.5);
        }
        if (distance(car, node) < 1.45) this.complete();
      }
    } else if (kind === 'g') {
      if (d < 6.5) {
        const duration = 29 + map.chapter * 3;
        node.progress += dt / duration;
        if (!node.mid && node.progress > 0.29) {
          node.mid = true;
          this.wave(3, node, 1);
        }
        if (!node.end && node.progress > 0.68) {
          node.end = true;
          this.wave(3 + Math.floor(map.chapter / 2), node, 0.5);
        }
        if (node.progress >= 1) this.complete();
      }
    } else if (kind === 'l' || kind === 't') {
      if (this.tune) {
        const t = this.tune;
        t.angle = (t.angle + dt * (0.28 + 0.05 * t.step)) % 1;
        if (u.use) {
          if (abs(t.angle - 0.5) < 0.108) {
            t.angle = 0;
            t.step++;
            this.event('tone');
            if (t.step === 3) this.complete();
          } else {
            this.event('miss');
            t.angle = 0;
          }
        }
        if (u.cancel || d > 3.3) this.tune = null;
      } else if (d < 3 && u.use) {
        if (this.busy) this.say('控制台锁定　·　清除周围的失控机器');
        else if (kind === 'l') this.complete();
        else {
          this.event('tone');
          this.tune = { step: 0, angle: 0 };
        }
      }
    }
  }
  tick(dt, u = {}) {
    if (this.state !== 'play' || dt <= 0) return;
    this.time += dt;
    this.btime -= dt;
    if (!this.map.roof && this.map.chapter !== 5) {
      const lightning = (this.time + this.map.index * 2.73) % 19.6;
      if (lightning >= 14.64 && lightning < 14.64 + dt) this.event('thunder');
    }
    this.player(dt, u);
    if ((this.navTime -= dt) < 0) {
      this.navTime = 0.34;
      this.path = this.nav.field(this.p);
    }
    for (let i = this.spawns.length - 1; i >= 0; i--)
      if (this.spawns[i].time <= this.time) this.release(this.spawns.splice(i, 1)[0]);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    for (const e of this.enemies) this.enemy(e, dt);
    this.updateFx(dt);
    if (this.state === 'play') this.objective(dt, u);
    if (!this.additional && this.goal > 0 && this.time > 13 && !this.tune && this.state === 'play') {
      this.additional = true;
      this.dialogue = route.length + 1 + this.map.index;
      this.dialogueStart = this.time;
    }
  }
}
