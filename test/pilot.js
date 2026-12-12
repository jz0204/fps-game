'use strict';
// Black-box playthrough. The pilot only sends normal movement, aim and action inputs.
// This is a deterministic pacing and reachability check, not a human playtest.
function play(index, level = 1, seed = 77, profile = 1, hz = 30) {
  const m = new Mission(index, level, seed),
    dt = 1 / hz,
    random = rng(seed * 75 + index),
    { nav, map, p } = m;
  let locked = null,
    react = 0,
    offsetX = 0,
    offsetY = 0,
    adjust = 0,
    stop = 0,
    stuck = 0,
    last = point(0, 0, 3),
    mark = 0;
  const checkpoints = [];
  let goal = -1,
    path,
    source,
    nextNav = 0;
  for (let frame = 0; frame < hz * 270; frame++) {
    const { kind, node, time } = m;
    if (goal !== m.goal) {
      goal = m.goal;
      checkpoints.push(Math.round(time));
      stop = time + profile * 0.62;
      source = null;
    }
    let u = {};
    const targets = m.enemies.filter((e) => e.hp > 0 && !e.shield && clear(map, p, e));
    targets.sort((a, b) => distance(a, p) - distance(b, p));
    let target =
      targets.includes(locked) && distance(locked, p) < distance(targets[0], p) + 9 ? locked : targets[0];
    if (!target && kind === 'f' && clear(map, p, node) && distance(p, node) < 32) target = node;
    if (target !== locked) {
      locked = target;
      react = time + (0.35 + 0.69 * random()) * profile;
      adjust = time;
    }
    if (target && time >= adjust) {
      const precision = (random() < 0.62 ? 0.023 : 0.078) * profile;
      offsetX = (random() * 2 - 1) * precision;
      offsetY = (random() * 2 - 1) * precision;
      adjust = time + 0.17 + random() * 0.19;
    }
    const active = (kind === 'l' || kind === 't') && m.busy && distance(node, p) < 3;
    const car = kind === 'e';
    let dest = car ? m.lift : node;
    if ((active || kind === 'k' || kind === 'b') && m.enemies.length) dest = m.target;
    // Follow the same supply markers and recharging shield shown in the HUD.
    const kit =
      kind === 'b' &&
      p.health < 78 &&
      map.items.filter((x) => !x.used).sort((a, b) => distance(a, p) - distance(b, p))[0];
    if (kit) dest = kit;
    const aim = target || dest;
    const l = distance(aim, p);
    const yaw = Math.atan2(aim.x - p.x, aim.z - p.z) + (target ? offsetX : 0);
    const pit = Math.atan2(aim.y - p.y, l) + (target ? offsetY : 0);
    const turn = angleDiff(yaw - p.yaw);
    u.dx = clamp(turn, -dt * 3.4, dt * 3.4);
    u.dy = clamp(pit - p.pitch, -dt * 2.5, dt * 2.5);
    if (target && time >= react && abs(turn) < 0.1) {
      u.fire = true;
      u.aim = l > 16;
      if (!p.scan && l < 14) u.scan = true;
    }
    if (!target && !p.reload && p.ammo[p.tool] < 16) u.reload = true;
    if (!m.busy && (kind === 't' || kind === 'l') && distance(node, p) < 2.85 && time > stop) {
      u.use = !m.tune || abs(m.tune.angle - 0.5) < 0.036;
    }
    const moving = distance(p, dest) > (car ? 3.8 : kind === 'g' ? 3 : kind === 'f' ? 1.8 : 1.55);
    if (
      time > stop &&
      moving &&
      !m.tune &&
      (kit || !target || kind === 'r' || distance(aim, p) > 29 || profile === 0)
    ) {
      if (dest !== source || time > nextNav) {
        path = nav.field(dest);
        nextNav = time + 0.38;
        source = dest;
      }
      const next = nav.next(p, path, dest);
      const rot = Math.atan2(next.x - p.x, next.z - p.z) - p.yaw - u.dx;
      const rate = kit || profile === 0 || kind === 'r' ? 1 : 0.79;
      u.f = cos(rot) * rate;
      u.s = sin(rot) * rate;
      u.run = !!kit || kind === 'r' || profile === 0;
      if (time - mark > 1) {
        stuck = distance(p, last) < 0.25 ? stuck + 1 : 0;
        mark = time;
        last = point(p.x, 0, p.z);
      }
      if (stuck > 1) {
        u.f = 0.6;
        u.s = frame % (hz * 2) < hz ? 1 : -1;
        u.jump = true;
      }
    } else if (target && distance(p, aim) < 18 && !m.tune && kind !== 'r') {
      u.s = Math.sin(time * 2.3) > 0.1 ? 0.7 : -0.7;
      u.f = distance(p, aim) < 5 ? -0.48 : 0;
      stuck = 0;
    }
    if (m.tune) u.fire = false;
    if (kit && distance(p, kit) > 5) {
      u.fire = false;
      u.aim = false;
      u.run = true;
    }
    m.events.length = 0;
    m.tick(dt, u);
    if (m.state !== 'play') break;
  }
  return {
    index,
    state: m.state,
    t: Math.round(m.time * 100) / 100,
    checkpoints,
    kills: m.kills,
    shots: m.shots,
    acc: Math.round((m.hits / Math.max(1, m.shots)) * 100),
    hp: Math.round(p.health),
    ...(m.state !== 'done'
      ? {
          kind: m.kind,
          goal: m.goal,
          at: [p.x, p.z],
          node: m.node,
          left: m.enemies.map((e) => [e.type, e.x, e.z, e.hp]),
        }
      : {}),
  };
}
