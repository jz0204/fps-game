'use strict';
const filmLength = 48,
  filmRate = 24;
// Cue times are shared by the in-game player and both timed-text tracks in the movie.
const filmCaptions = [
  [3.39, 6.16, '回收员，能听见吗？', 'Recovery, do you copy?'],
  [7.23, 10.48, '那不是录音。有人还活着。', "That's a live signal.\nSomeone's still down there."],
  [12.61, 14.65, '我们的空气，快用完了。', "We're running out of air."],
  [26.18, 27.88, '带他们回家。', 'Bring them home.'],
  [39.85, 41.68, '我看到你们的灯了。', 'I can see your lights.'],
];
const edit = [
  [0, 0, 'approach'],
  [4, 1, 'landing'],
  [8, -1, 'ping'],
  [10, 12, 'descent'],
  [14, 17, 'sled'],
  [16, 4, 'pulse'],
  [20, 8, 'span'],
  [23, 12, 'rush'],
  [26, -1, 'promise'],
  [28, 11, 'rise'],
  [31, 15, 'focus'],
  [34, 21, 'hangar'],
  [36, 18, 'surge'],
  [37, 22, 'charge'],
  [39, 23, 'afterglow'],
  [42, -1, 'title'],
];
function looking(eye, at, deg, roll = 0) {
  const [x, y, z] = at.map((v, i) => v - eye[i]);
  return {
    eye,
    yaw: Math.atan2(x, z),
    pitch: Math.atan2(y, Math.hypot(x, z)),
    fov: (deg * PI) / 180,
    roll,
  };
}
function menuView(g, t) {
  return looking(
    [15.2 + 1.07 * sin(0.085 * t), 3.1 + 0.17 * sin(0.23 * t), 9 + 2.2 * sin(t * 0.12)],
    [-8, 5.1, 36],
    49,
    -0.023
  );
}
function cut(t) {
  let i = 0;
  while (i < edit.length - 1 && t >= edit[i + 1][0]) i++;
  const [start, level, shot] = edit[i],
    duration = (edit[i + 1]?.[0] || filmLength) - start;
  return { i, start, level, shot, duration, t: t - start, u: clamp((t - start) / duration) };
}
class Film {
  constructor() {
    this.last = -1;
  }
  sample(at) {
    const c = cut(at),
      { shot, level, u, t } = c;
    if (level < 0) return { c };
    if (shot === 'descent' || shot === 'afterglow') {
      const under = shot === 'descent';
      if (c.i !== this.last) {
        this.passage = new Passage(under ? 3 : 6);
        this.last = c.i;
      }
      this.passage.sample(under ? 3.65 + t * 1.57 : 1.86 + t * 1.53);
      const g = this.passage.game,
        sub = g.sub,
        b = g.boat;
      const view = under
        ? looking(
            [-2.2 + 4.5 * u, sub.y - 0.25 + 1.52 * u, 2 + 4.33 * u],
            [sub.x - 0.82, sub.y + 0.14, sub.z],
            48 - 0.9 * u,
            -0.044 + 0.082 * u
          )
        : looking(
            [11.32 + 3.59 * u, 3.66 + 2.34 * u, -4.64 - 0.46 * u],
            [b.x + 1.74, b.y + 3.03 + 0.29 * u, b.z],
            53 - 6 * u,
            0.01 - 0.022 * u
          );
      return { c, g, view, hand: false };
    }
    if (c.i !== this.last) {
      this.g = new Mission(level);
      this.last = c.i;
    }
    const g = this.g,
      p = g.p;
    g.time = at + 7.8;
    g.enemies.length = g.fx.length = g.bolts.length = 0;
    g.events.length = 0;
    g.spawns.length = 0;
    g.keyId = 0;
    g.rnd = rng(51 + c.i);
    g.lift = null;
    p.flash = p.recoil = p.kick = p.sprint = p.pulse = p.ads = 0;
    p.tool = 0;
    p.speed = 0;
    let view,
      hand = false;
    function bot(type, x, y, z, yaw = PI, wind = 0) {
      g.release({ ...point(x, y, z), type });
      const e = g.enemies.at(-1);
      e.yaw = yaw;
      e.wind = wind;
      e.travel = t * 4.8;
      e.roll = 0.14 * sin(at * 2.5 + x);
      return e;
    }
    function fp(x, y, z, tx, ty, tz, tool = 0, aim = 0) {
      hand = true;
      view = looking([x, y, z], [tx, ty, tz], 64 - 17 * aim, 0.018 * sin(t * 6));
      Object.assign(p, { x, y, z, tool, ads: aim, bob: t * 9, speed: 4, yaw: view.yaw, pitch: view.pitch });
    }
    function shotFx(target, interval, death) {
      const phase = t % interval;
      p.ammo[p.tool] = Math.max(1, guns[p.tool].size - Math.floor(t / interval));
      if (t > death) {
        target.hp = 0;
        const s = t - death;
        const shake = 0.026 * Math.exp(-s * 6.1);
        view.yaw += sin(t * 54) * shake;
        view.roll += sin(t * 41) * shake;
        view.pitch += cos(t * 39) * shake;
        if (s < 0.82) {
          g.particle(target, target, 0.82, 'blast', 0, target.r);
          g.fx[0].life -= s;
          const rand = rng(115);
          for (let j = 0; j < 44; j++) {
            const vel = point(rand() * 12 - 6, rand() * 10 - 3, rand() * 12 - 6);
            const a = along(target, vel, s);
            a.y -= 6.5 * s * s;
            g.particle(a, vel, 0.9 - s, 'spark', 0, 0.059);
          }
        }
      } else if (t > 0.14) {
        const recoil = Math.exp(-phase * 22);
        p.recoil = 0.87 * recoil;
        p.flash = phase < 0.069 ? 0.07 : 0;
        view.pitch += recoil * 0.013;
        view.roll += recoil * 0.012;
        if (phase < 0.087) {
          target.hit = phase < 0.03 ? 0.13 : 0.056;
          const b = along(target, vector(target, p), target.r * 0.88);
          g.particle(offset(p, 0.11, -0.19, 0.47), b, 0.12, 'trace', 1, 2);
          g.rnd = rng(3224 + Math.floor(t / interval));
          g.sparks(b, 14);
          for (const spark of g.fx) if (spark.kind === 'spark') spark.a = along(spark.a, spark.b, phase);
        }
      }
    }
    function incoming(e, to, offset = 0, speed = 1.32) {
      const progress = ((t + offset) % speed) / speed;
      const v = vector(e, to),
        q = along(e, v, progress * v.l);
      g.bolts.push({ ...q, v, r: 0.22 });
    }
    if (shot === 'approach') {
      view = looking([45 - u * 14, 9.5 - u * 4, -21 + u * 23], [-1, 4, 31 + u * 7], 44, -0.035 + 0.033 * u);
    } else if (shot === 'landing') {
      view = looking([-3 + u * 5, 0.54 + 0.54 * u, 5 + u * 4], [2, 2.2, 18], 39, 0.032 - 0.07 * u);
      bot(0, 1.7 - 1.5 * u, 2.84 + 0.34 * sin(2 * t), 19 - 5 * u, PI + 0.21);
      bot(0, 5.64 - 2.6 * u, 3.51 + 0.19 * cos(t * 3), 24 - 4 * u);
      bot(1, -1.6 + u, 0.71, 22 - 8 * u, PI);
    } else if (shot === 'sled') {
      g.lift = point(0.36, 0.85 + 0.11 * sin(4 * t), 9 + 9 * u);
      view = looking([2.6 - u, 0.48 + u * 0.5, 5 + 9 * u], [0, 1, 10 + 9 * u], 54, -0.09 + u * 0.07);
    } else if (shot === 'pulse') {
      const a = bot(2, -2.5 + u * 5.9, 2.42 + 0.31 * sin(t * 4), 17 - u * 3.1, PI, 0.24);
      const b = bot(0, -0.4 - 3.5 * u, 2.94, 24 - u * 5);
      incoming(b, point(1, 1.4, 5), 0.47);
      fp(0.45 + u * 1.7, 1.62 + 0.036 * cos(9 * t), 5 + 4 * u, a.x, a.y, a.z, 0, 0.38);
      shotFx(a, 0.129, 3.38);
    } else if (shot === 'span') {
      view = looking([10 - 13 * u, 14 - 8 * u, 3 + 19 * u], [-2, 2, 31 + 17 * u], 57, 0.13 - u * 0.17);
      for (let k = 0; k < 4; k++) bot(0, -4 + 2.2 * k, 4 + sin(t * 3 + k), 31 + 3 * k - u * 12, PI - 0.12);
    } else if (shot === 'rush') {
      const e = bot(1, 1.22 - 2.1 * u, 0.74, 21 - u * 9.8);
      bot(1, 4.24 - 1.45 * u, 0.71, 24 - u * 7);
      fp(-1.15 + 2.6 * u, 1.51 + 0.08 * sin(t * 10), 5 + 4.8 * u, e.x, e.y, e.z, 1);
      shotFx(e, 0.64, 2.34);
    } else if (shot === 'rise') {
      const e = bot(4, -0.88 + 0.72 * u, 3.26 + 1.5 * u, 67.85, PI + 0.02, 0.76);
      view = looking(
        [-3.6 + 5.21 * u, 0.76 + 1.17 * u, 52.5 + 5 * u],
        [e.x, e.y - 0.33, e.z],
        44 - 5 * u,
        0.084 - 0.12 * u
      );
    } else if (shot === 'focus') {
      const a = bot(3, -1.2 + u * 1.58, 1.76 + 0.11 * sin(t * 3), 22 - 3 * u);
      const b = bot(0, 3.6, 2.92 + 0.31 * cos(t * 4), 18 - 4 * u, PI + 0.14, 0.32);
      incoming(b, point(1.4, 1.46, 6));
      fp(-0.7 + 1.4 * u, 1.63, 4 + 3 * u, a.x, a.y, a.z, 2, clamp(0.32 + t * 1.24));
      shotFx(a, 0.54, 2.41);
    } else if (shot === 'hangar') {
      view = looking([-6 + u * 9, 1.34 + 0.28 * u, 4.2 + u * 3], [1, 2.6, 14], 51, -0.098 + u * 0.134);
      for (let i = -1; i <= 1; i++) {
        const e = bot(
          i + 1,
          i * 3.25,
          i === 0 ? 0.72 : 2.83 + 0.38 * sin(t * 2),
          16 + 2 * i - 4 * u,
          PI + 0.1 * i,
          0.63
        );
        incoming(e, point(2 * i, 1, 4), i * 0.34 + 0.48);
      }
    } else if (shot === 'surge') {
      const a = bot(3, -0.13, 1.69, 13 - 3 * u);
      fp(1.6 - 1.7 * u, 1.51, 4.2 + u, a.x, a.y, a.z, 1);
      shotFx(a, 0.34, 0.67);
    } else if (shot === 'charge') {
      const b = bot(4, 1.81 - 2.7 * u, 4.45 + 0.29 * sin(t * 3), 62.35, PI, 0.93);
      fp(-1 + 2 * u, 1.5 + 0.036 * sin(t * 8), 46 + 5 * u, b.x, b.y, b.z);
      for (let i = -3; i <= 3; i++) incoming(b, point(i * 2.25, 1.36, 45), 0.22, 1.64);
      shotFx(b, 0.12, 1.78);
    }
    return { c, g, view, hand };
  }
}
function filmOverlay(ctx, at, c) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height,
    { shot, t, u, duration } = c;
  const black = '#030506',
    bar = Math.round((h - w / 2.39) / 2);
  const type = (s, y, size, tracking, col, weight = 600) => {
    ctx.font = weight + ' ' + size + 'px "Arial","Microsoft YaHei",sans-serif';
    const letters = Array.from(s),
      widths = letters.map((a) => ctx.measureText(a).width);
    let x = (w - widths.reduce((a, b) => a + b, 0) - tracking * (letters.length - 1)) * 0.5;
    ctx.fillStyle = col;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    letters.forEach((a, i) => {
      ctx.fillText(a, x, y);
      x += widths[i] + tracking;
    });
  };
  ctx.save();
  if (c.level < 0) {
    ctx.fillStyle = black;
    ctx.fillRect(0, 0, w, h);
    const y = h * 0.5;
    const grad = ctx.createRadialGradient(w * 0.48, y, 0, w * 0.48, y, w * 0.53);
    grad.addColorStop(0, '#173439');
    grad.addColorStop(0.83, '#071013');
    grad.addColorStop(1, '#030607');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const rand = rng(910);
    for (let j = 0; j < 390; j++) {
      ctx.globalAlpha = rand() * 0.45;
      const size = rand() * w * 0.00112;
      ctx.fillStyle = ice;
      ctx.fillRect(w * ((rand() + t * 0.007) % 1), h * ((rand() + t * 0.01) % 1), size, size);
    }
    ctx.globalAlpha = clamp(t * 3) * clamp((duration - t) * 1.83);
    if (english) {
      if (shot === 'title') {
        type('ECHO BELOW', y - h * 0.02, w * (0.068 + 0.003 * u), w * (0.011 + 0.004 * u), ice, 900);
        type('ARC LIGHT STATION    /    NORTH ATLANTIC', y + h * 0.128, w * 0.01, w * 0.0035, mint);
      } else {
        type(
          shot === 'ping' ? '13 LIFE SIGNS' : 'BRING THEM HOME',
          y,
          w * 0.034,
          w * (0.006 + 0.002 * u),
          ice
        );
        if (shot === 'ping') type('212 METERS BELOW', y + h * 0.1, w * 0.012, w * 0.005, mint);
      }
    } else if (shot === 'title') {
      type('沉潮', y - h * 0.047, w * (0.105 + 0.004 * u), w * (0.032 + 0.012 * u), ice, 900);
      type('ECHO BELOW', y + h * 0.119, w * 0.015, w * (0.011 + 0.002 * u), mint, 600);
      type('弧光站　／　北大西洋', y + h * 0.258, w * 0.0092, w * 0.0047, '#d8e1de', 500);
    } else {
      type(
        shot === 'ping' ? '海下 212 米，十三人被困' : '带他们回家',
        y - h * 0.024,
        w * 0.034,
        w * (0.006 + 0.002 * u),
        ice
      );
      type(
        shot === 'ping' ? '13 LIFE SIGNS' : 'BRING THEM HOME',
        y + h * 0.086,
        w * 0.0104,
        w * 0.006,
        mint
      );
    }
  } else {
    if (shot === 'approach') {
      ctx.save();
      ctx.globalAlpha = clamp((t - 0.38) * 1.6) * clamp((4 - t) * 1.64);
      const x = w * 0.085,
        y = h * 0.757;
      ctx.shadowColor = '#021924';
      ctx.shadowBlur = 8;
      ctx.fillStyle = ice;
      ctx.font = '600 ' + w * 0.017 + 'px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(tr('弧光海上研究站', 'ARC LIGHT RESEARCH STATION'), x, y);
      ctx.font = '500 ' + w * 0.009 + 'px monospace';
      ctx.fillText('NORTH ATLANTIC     64°12′ N    17°43′ W', x, y + h * 0.036);
      ctx.fillStyle = mint;
      ctx.fillRect(x - w * 0.012, y - h * 0.028, w * 0.002, h * 0.069);
      ctx.restore();
    }
    const alpha = at < 2 ? clamp(1 - at * 0.95) : shot === 'afterglow' ? clamp((t - 2.27) * 1.36) : 0;
    ctx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
    ctx.fillRect(0, 0, w, h);
    if ((shot === 'charge' && t > 1.76) || (shot === 'afterglow' && t < 0.47)) {
      ctx.fillStyle =
        'rgba(255,239,213,' + (shot === 'charge' ? clamp((t - 1.76) * 5) : 1 - t / 0.47) + ')';
      ctx.fillRect(0, 0, w, h);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = black;
  ctx.fillRect(0, 0, w, Math.max(0, bar));
  ctx.fillRect(0, h - bar, w, Math.max(0, bar));
  ctx.restore();
}
function soundtrack(sr = 48000) {
  const a = music(filmLength, sr, true);
  const hit = (t, n, v = 1) => mixTrack(a, sr, n, t, v);
  for (const [t, n, v] of [
    [0, 'thunder', 0.7],
    [0.03, 'swell', 0.68],
    [4, 'boom', 0.76],
    [6.65, 'warn', 0.9],
    [8, 'scan', 0.93],
    [10, 'pulse'],
    [10.4, 'tone', 0.35],
    [12, 'swell'],
    [14, 'reload'],
    [16, 'boom', 0.72],
    [19.38, 'burst'],
    [20, 'roar', 0.69],
    [22.7, 'ready'],
    [25.34, 'burst'],
    [26, 'tone'],
    [28, 'roar', 0.86],
    [30.5, 'ready'],
    [33.4, 'burst'],
    [34, 'alarm', 0.54],
    [35, 'swell'],
    [36.68, 'burst'],
    [38.8, 'boom'],
    [39.69, 'tone', 0.6],
    [42, 'boom', 0.83],
    [42.24, 'link', 0.6],
    [44.35, 'scan', 0.43],
  ])
    hit(t, n, v);
  for (let i = 0; i < 48; i++) {
    const t = 12 + i * 0.5;
    if (t >= 26 && t < 28) continue;
    hit(t, i % 2 === 0 ? 'pulse' : 'tick', i % 4 === 0 ? 0.7 : 0.35);
  }
  for (let i = 0; i < 9; i++) hit(36 + i * 0.25, 'pulse', 0.34 + 0.04 * i);
  for (const [t, d, s, key] of [
    [16, 3.38, 0.129, 0],
    [23, 2.34, 0.64, 1],
    [31, 2.41, 0.54, 2],
    [36, 0.67, 0.34, 1],
    [37, 1.78, 0.12, 0],
  ]) {
    for (let k = s; k < d; k += s) hit(t + k, 'shot' + key, key ? 0.6 : 0.4);
  }
  for (const [t, d] of [
    [16.85, 1.32],
    [31, 1.32],
    [34.14, 0.34],
    [37, 1.64],
  ])
    for (let i = 0; i < 2; i++) hit(t + d * i, 'bolt', 0.35);
  for (let i = 0; i < a.length; i++)
    a[i] = Math.tanh(a[i] * 1.36) * 0.946 * clamp((a.length - i) / (sr * 0.64));
  return a;
}
