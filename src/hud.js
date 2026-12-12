'use strict';
const ice = '#ecf8f7',
  mint = '#68ffdf',
  orange = '#ffb267',
  danger = '#ff6342',
  shadow = '#071619e8';
const hudFont = 'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
const radio = [
  ['岚　/　引航台', 'LAN  /  PILOT'],
  ['林　/　生态组', 'LIN  /  ECOLOGY'],
];

// Measure once per transmission or viewport change. English lines break at
// word boundaries and Chinese lines favor punctuation near the midpoint.
let lastSubtitle;
function subtitleLayout(ctx, voice, maxWidth) {
  if (lastSubtitle?.voice === voice && lastSubtitle.maxWidth === maxWidth) return lastSubtitle;
  ctx.font = '500 17' + hudFont;
  const measure = (text) => ctx.measureText(text).width;
  const words = english ? voice.split(' ') : Array.from(voice);
  const separator = english ? ' ' : '';
  // Minimize the sum of squared gaps at the ends of lines. Prefer a break
  // between clauses to a slightly more even split through the middle of one.
  const next = [],
    cost = [];
  cost[words.length] = 0;
  for (let i = words.length - 1; i >= 0; i--) {
    cost[i] = Infinity;
    let line = '';
    for (let j = i; j < words.length; j++) {
      line += (j === i ? '' : separator) + words[j];
      const space = maxWidth - measure(line);
      if (space < 0 && j > i) break;
      const penalty = /[，。！？,.!?]$/.test(line) ? 0 : 54 ** 2;
      const score = space ** 2 + penalty + cost[j + 1];
      if (score < cost[i]) {
        cost[i] = score;
        next[i] = j + 1;
      }
    }
  }
  const lines = [];
  for (let i = 0; i < words.length; i = next[i]) lines.push(words.slice(i, next[i]).join(separator));
  const width = Math.min(maxWidth, Math.max(145, ...lines.map(measure)));
  return (lastSubtitle = { voice, maxWidth, lines, width });
}
function overlay(ctx, game, cam, elapsed, hints, touch, gamepad = false, software = false) {
  const { map, p, kind, node, time, tune } = game,
    w = ctx.canvas.width,
    h = ctx.canvas.height;
  const scale = clamp(touch ? Math.min(w / 1110, h / 534) : Math.min(w / 1270, h / 700), 0.56, 2.6);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.scale(scale, scale);
  const W = w / scale,
    H = h / scale,
    cx = W / 2,
    cy = H / 2,
    L = Math.max(25, W * 0.038),
    R = W - L,
    T = H * 0.062;
  const text = (s, x, y, size = 16, c = ice, align = 'left', weight = 500, maxWidth = W - 24) => {
    ctx.fillStyle = c;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.font = weight + ' ' + size + hudFont;
    // One crisp, dark underprint keeps labels legible against snow without
    // issuing a separable blur for every gauge on a software compositor.
    if (software) {
      ctx.fillStyle = '#000b';
      ctx.fillText(s, x, y + 1.2, maxWidth);
      ctx.fillStyle = c;
    }
    ctx.fillText(s, x, y, maxWidth);
  };
  const bar = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  const path = (coords, c, width = 2, fill = false) => {
    ctx.beginPath();
    for (const [x, y] of coords) ctx.lineTo(x, y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
    } else {
      ctx.strokeStyle = c;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  };
  const tag = (s, y, c = ice, size = 16) => {
    ctx.font = '600 ' + size + hudFont;
    const w = Math.min(W - 28, ctx.measureText(s).width + 32);
    bar(cx - w / 2, y - 18, w, 36, shadow);
    text(s, cx, y, size, c, 'center', 600);
  };
  const arc = (x, y, r, t, col, size = 3) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.arc(x, y, r, -PI / 2, TAU * clamp(t) - PI / 2);
    ctx.stroke();
  };
  ctx.shadowColor = '#000a';
  ctx.shadowBlur = software ? 0 : scale * 4;
  const dangerLocked = 'lt'.includes(kind) && game.busy > 0 && distance(node, p) < 8;
  const current = dangerLocked ? 'k' : kind;
  const [objective, hint] = tr(tasks, englishTasks)[current];
  const mission =
    map.index === 23 && kind === 'x' ? tr('点亮航道，前往引航台', 'Reach the pilot station') : objective;
  const use = gamepad ? 'X' : touch ? tr('交互', 'Use') : 'E';
  const pressUse = (touch && !gamepad ? 'tap ' : 'press ') + use;
  const grad = ctx.createLinearGradient(L - 12, 0, L + 340, 0);
  grad.addColorStop(0, '#021113a1');
  grad.addColorStop(1, '#06101500');
  const missionHeight = 'ge'.includes(kind) ? 147 : kind === 'r' ? 129 : 99;
  bar(L - 15, T - 17, 375, missionHeight, grad);
  bar(L - 15, T - 17, 3, missionHeight, mint);
  text(
    pad(map.index + 1) +
      '　/　' +
      sectorName(map.index) +
      '　　 ' +
      pad(Math.min(game.goal + 1, map.nodes.length)) +
      ' · ' +
      pad(map.nodes.length),
    L,
    T,
    14,
    mint
  );
  text(mission, L, T + 32, 23, ice, 'left', 700);
  const helper = english
    ? hint
        .replace('{use}', pressUse)
        .replace('{pulse}', gamepad ? 'Press LB' : touch ? 'Tap Pulse' : 'Press Q')
    : gamepad
      ? hint.replace('按 E', '按 X').replace('Q ', 'LB ')
      : touch
        ? hint.replace('按 E', '点交互').replace('Q ', '干扰　')
        : hint;
  text(helper, L, T + 65, 15);
  if (kind === 'r')
    text(tr('涌水　', 'Flood  ') + Math.ceil(game.flood) + ' s', L, T + 94, 21, danger, 'left', 700);
  if ('ge'.includes(kind)) {
    const inside = distance(p, game.target) < (kind === 'g' ? 6.5 : 7.7);
    bar(L, T + 86, 230, 5, shadow);
    bar(L, T + 86, 230 * node.progress, 5, inside ? mint : orange);
    text(
      (inside ? tr('已连接　', 'Linked  ') : tr('离开范围　', 'Out of range  ')) +
        Math.floor(node.progress * 100) +
        '%',
      L,
      T + 112,
      15,
      inside ? mint : orange
    );
  }
  const metaX = R - (touch ? 62 : 0);
  text('ARC  /  07      ' + clock(elapsed), metaX, T, 14, ice, 'right', 600);
  if (game.busy)
    text(tr('失控信号　', 'Rogue signals  ') + pad(game.busy), metaX, T + 28, 15, orange, 'right');
  const a = (p.yaw * 180) / PI;
  if (W > 950) {
    for (let i = Math.floor(a / 5) - 11; i <= Math.floor(a / 5) + 11; i++) {
      const x = cx + (i * 5 - a) * 3.04;
      ctx.globalAlpha = clamp(1 - abs(x - cx) / 174);
      bar(x, T, 1.25, i % 3 === 0 ? 9 : 4, ice);
      const deg = (((i * 5) % 360) + 360) % 360;
      if (i % 6 === 0) text(deg % 90 === 0 ? 'NESW'[deg / 90] : deg, x, T - 12, 12, ice, 'center', 600);
    }
    ctx.globalAlpha = 1;
    path(
      [
        [cx - 5, T + 11],
        [cx + 5, T + 11],
        [cx, T + 16],
      ],
      mint,
      1,
      true
    );
  }
  function marker(obj, type, small = false) {
    const [sx, sy, z] = project(cam, obj.x, obj.y + (type === 'k' ? obj.r || 0.78 : 0.73), obj.z);
    const x0 = sx * W,
      y0 = sy * H;
    const x = clamp(x0, 44, W - 44),
      y = clamp(y0, 116, H - 137);
    const col = type === 'f' ? orange : type === 'k' ? danger : mint;
    if (z < 0.1 || x !== x0 || y !== y0) {
      if (small) return;
      const rel = angleDiff(Math.atan2(obj.x - p.x, obj.z - p.z) - p.yaw);
      const sign = rel > 0 ? 1 : -1;
      const x1 = z < 0.1 || x !== x0 ? cx + sign * (cx - 41) : x;
      const y1 = z < 0.1 ? cy : y;
      path(
        [
          [x1 - 8 * sign, y1 - 8],
          [x1 + 1 * sign, y1],
          [x1 - 8 * sign, y1 + 8],
        ],
        col,
        3
      );
      text(Math.round(distance(p, obj)) + ' m', x1, y1 + 26, 13, ice, 'center');
      return;
    }
    if (small) {
      path(
        [
          [x - 5, y - 6],
          [x, y],
          [x + 5, y - 6],
        ],
        col,
        2
      );
      if (obj.max) {
        bar(x - 18, y - 13, 36, 2, shadow);
        bar(x - 18, y - 13, (36 * obj.hp) / obj.max, 2, col);
      }
    } else {
      if (type === 'k')
        path(
          [
            [x - 7, y - 7],
            [x, y],
            [x + 7, y - 7],
          ],
          col,
          2.5
        );
      else {
        path(
          [
            [x, y - 11],
            [x + 10, y],
            [x, y + 11],
            [x - 10, y],
            [x, y - 11],
          ],
          col,
          2
        );
        bar(x - 2, y - 2, 4, 4, ice);
      }
      if (distance(p, obj) > 3.1)
        text(Math.round(distance(p, obj)) + ' m', x, y - 23, 14, ice, 'center', 600);
    }
  }
  let target = game.target;
  if (target?.shield) target = game.enemies.find((e) => !e.shield) || game.spawns[0] || target;
  if (dangerLocked)
    target =
      game.enemies.reduce((q, e) => (!q || distance(e, p) < distance(q, p) ? e : q), null) ||
      game.spawns[0] ||
      node;
  if (!tune && target) marker(target, current === 'b' ? 'k' : current);
  if (p.pulse > 0 || time > 100 || current === 'k' || current === 'b')
    for (const e of game.enemies) if (e !== target) marker(e, 'k', true);
  if (p.pulse > 0 && W > 820) {
    // Head-up sonar. Draw the collision map at the same scale as the objectives.
    const radius = touch ? 62 : 82,
      scale = radius / 33;
    const rg = touch ? R - radius - 4 : R - radius;
    const ry = T + 64 + radius;
    ctx.save();
    ctx.translate(rg, ry);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = clamp(p.pulse * 2.4);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.fillStyle = '#041417cf';
    ctx.fill();
    ctx.clip();
    ctx.rotate(-p.yaw);
    const loc = (o) => [(o.x - p.x) * scale, -(o.z - p.z) * scale];
    for (const b of map.blocks) {
      const [x, y] = loc(b);
      bar(x - b.w * scale * 0.5, y - b.d * scale * 0.5, b.w * scale, b.d * scale, '#547379b5');
    }
    for (const s of [-1, 1])
      bar((s * map.width * 0.5 - p.x) * scale, -radius * 3, 1.35, radius * 6, '#afcee2ab');
    for (const item of map.items)
      if (!item.used) {
        const [x, y] = loc(item);
        bar(x - 3, y - 0.7, 6, 1.4, '#a8ffa8');
        bar(x - 0.7, y - 3, 1.4, 6, '#a8ffa8');
      }
    for (const e of game.enemies) {
      const [x, y] = loc(e);
      ctx.beginPath();
      ctx.arc(x, y, e.boss ? 6 : 3.2, 0, TAU);
      ctx.fillStyle = e.stun > 0 ? orange : danger;
      ctx.fill();
    }
    if (target && !'kb'.includes(current)) {
      let [x, y] = loc(target);
      const factor = Math.max(1, Math.hypot(x, y) / (radius - 8));
      x /= factor;
      y /= factor;
      path(
        [
          [x - 5, y],
          [x, y - 5],
          [x + 5, y],
          [x, y + 5],
          [x - 5, y],
        ],
        mint,
        1.5
      );
    }
    ctx.rotate(p.yaw);
    for (let i = 1; i <= 3; i++) arc(0, 0, (radius * i) / 3, 1, '#b1e5ea4d', 1);
    arc(0, 0, radius * (((4 - p.pulse) * 0.82) % 1), 1, '#5ffadd82', 1.5);
    path(
      [
        [-6, 5],
        [0, -9],
        [6, 5],
        [0, 2],
      ],
      ice,
      1,
      true
    );
    ctx.restore();
  }
  const boss = game.enemies.find((e) => e.boss);
  if (boss) {
    const y = T + 57;
    text(
      (map.index === 22 ? tr('缄默者 · 终型', 'Silencer Mk II') : tr('缄默者', 'Silencer')) +
        (boss.shield ? tr('　/　清除护航机', '  /  Clear escorts') : ''),
      cx,
      y,
      16,
      boss.shield ? mint : ice,
      'center',
      700
    );
    bar(cx - 171, y + 19, 342, 5, shadow);
    bar(cx - 171, y + 19, (342 * boss.hp) / boss.max, 5, boss.shield ? mint : danger);
    for (let i of [-1, 1]) bar(cx + i * 57, y + 17, 2, 9, shadow);
  }
  if (!tune) {
    const gap = 5 + p.recoil * 8 + (p.tool === 1 ? 9 : 1) + p.speed * 0.51;
    if (p.ads < 0.82) {
      for (const s of [-1, 1]) {
        bar(cx + s * gap - (s < 0 ? 6 : 0), cy - 1, 6, 2, ice);
        bar(cx - 1, cy + s * gap - (s < 0 ? 6 : 0), 2, 6, ice);
      }
    }
    arc(cx, cy, 1.25, 1, mint, 1.3);
    if (p.hit > 0)
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          path(
            [
              [cx + 6 * s, cy + 6 * t],
              [cx + 13 * s, cy + 13 * t],
            ],
            p.kill ? danger : p.core ? orange : ice,
            2.3
          );
    if (p.damage > 0) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.hurtDir - p.yaw);
      ctx.globalAlpha = clamp(p.damage * 2);
      path(
        [
          [-31, -96],
          [0, -112],
          [31, -96],
          [0, -101],
        ],
        danger,
        1,
        true
      );
      ctx.restore();
    }
    if ('lt'.includes(kind) && distance(node, p) < 3 && !game.busy)
      tag(
        (touch && !gamepad ? use : '[ ' + use + ' ]') +
          (kind === 't' ? tr('　校准', '  Tune') : tr('　接通', '  Link')),
        cy + 76,
        mint
      );
    if (p.reload) {
      arc(cx, cy, 26, 1 - p.reload / guns[p.tool].reload, mint);
      text(tr('充能中', 'Recharging'), cx, cy + 46, 13, ice, 'center');
    }
    if (p.tool === 1) arc(cx, cy, gap + 1, 1, '#e7ffff66', 1);
  } else {
    bar(cx - 203, cy - 92, 406, 184, '#041217ea');
    text(
      tr('相位校准　/　', 'Tune signal  /  ') + (tune.step + 1) + ' · 3',
      cx,
      cy - 58,
      19,
      mint,
      'center',
      700
    );
    bar(cx - 162, cy - 6, 324, 12, '#355054');
    bar(cx - 35, cy - 12, 70, 24, '#58e6b3c0');
    bar(cx - 164 + tune.angle * 324, cy - 20, 4, 40, ice);
    text(
      tr('指针进入绿色区域时按 ' + use, 'When the needle hits green, ' + pressUse),
      cx,
      cy + 51,
      16,
      ice,
      'center'
    );
  }
  const base = H - T;
  const health = p.health < 35 ? danger : ice;
  bar(L, base - 34, 25, 7, health);
  bar(L + 9, base - 43, 7, 25, health);
  text(pad(Math.ceil(p.health)), L + 36, base - 32, 32, health, 'left', 700);
  text(tr('护盾　', 'Shield  ') + Math.ceil(p.shield), L + 122, base - 27, 15, mint);
  bar(L, base - 2, 198, 6, shadow);
  bar(L, base - 2, p.health * 1.98, 6, health);
  for (let i = 0; i < 13; i++) bar(L + i * 15.4, base - 11, 13, 4, i < p.shield / 5 ? mint : shadow);
  if (!touch || W > 980) {
    arc(L + 242, base - 19, 22, 1, shadow, 5);
    arc(L + 242, base - 19, 22, 1 - p.scan / 14, mint, 3);
    text(
      p.scan ? Math.ceil(p.scan) : gamepad ? 'LB' : touch ? tr('波', 'PLS') : 'Q',
      L + 242,
      base - 19,
      15,
      ice,
      'center',
      700
    );
  }
  const g = guns[p.tool],
    ammo = p.ammo[p.tool];
  text(g.label, R, base - 54, 14, mint, 'right', 700);
  text(pad(ammo), R - 52, base - 16, 44, ammo <= g.size * 0.23 ? orange : ice, 'right', 700);
  text('/ ' + pad(g.size), R, base - 11, 18, ice, 'right', 500);
  if (game.btime > 0 && !tune) tag(missionBanner(game), cy + 128, orange, 15);
  else if (hints && time < 19 && map.index === 0 && !tune && !touch) {
    if (gamepad)
      tag(
        time < 6
          ? tr('左摇杆 移动　·　右摇杆 观察', 'Left stick to move  ·  Right stick to look')
          : time < 12
            ? tr('RT 开火　·　LT 瞄准　·　RB 充能', 'RT  Fire  ·  LT  Aim  ·  RB  Recharge')
            : tr('Y 切换　·　LB 干扰　·　X 交互', 'Y  Swap  ·  LB  Pulse  ·  X  Use'),
        cy + 128,
        ice,
        15
      );
    else
      tag(
        time < 6
          ? tr('WASD 移动　·　鼠标观察　·　Shift 冲刺', 'WASD  Move  ·  Mouse  Look  ·  Shift  Sprint')
          : time < 12
            ? tr(
                '左键开火　·　右键瞄准　·　R 充能',
                'Left click  Fire  ·  Right click  Aim  ·  R  Recharge'
              )
            : tr('1 / 2 / 3 切换工具　·　Q 范围干扰', '1 / 2 / 3  Swap tools  ·  Q  Scan & stun'),
        cy + 128,
        ice,
        15
      );
  }
  const voiceTime = time - game.dialogueStart;
  if (voiceTime < 10 && !tune && (!touch || game.btime <= 0)) {
    const speaker = radio[communications[game.dialogue][0]][Number(english)];
    const portrait = H > W;
    const maxWidth = Math.min(portrait ? W * 0.8 : touch ? W * 0.36 - 32 : W * 0.54, english ? 560 : 410);
    const { lines, width } = subtitleLayout(ctx, dialogueText(game.dialogue), maxWidth);
    ctx.globalAlpha = clamp((10 - voiceTime) * 2) * clamp(voiceTime * 6);
    const x = touch && !portrait ? W * 0.445 : cx;
    const y = portrait ? H * 0.27 : H - (touch ? H * 0.31 : 110) - Math.max(0, lines.length - 2) * 12;
    bar(x - width / 2 - 16, y - 33, width + 32, 40 + lines.length * 24, '#020a0ebd');
    text(speaker, x, y - 14, 13, orange, 'center', 600);
    lines.forEach((line, k) => text(line, x, y + 11 + k * 24, 17, ice, 'center', 500, width));
  }
  ctx.restore();
}
