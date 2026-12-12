// Targeted rule checks. Unlike pilot.js these arrange the initial state directly
// so that a failure can be attributed to one mechanic in a specific sector.
function checkRules() {
  let checks = 0;
  const check = (ok, message) => {
    checks++;
    if (!ok) throw Error(message);
  };
  const dt = 1 / 90;
  const step = (m, n, u = {}) => {
    for (let i = 0; i < n; i++) m.tick(dt, u);
  };
  const quiet = (i) => {
    const m = new Mission(i);
    m.spawns.length = 0;
    m.triggered = true;
    return m;
  };
  const place = (m, p) => {
    const q = m.nav.coords[m.nav.nearest(p)];
    m.p.x = q.x;
    m.p.z = q.z;
  };
  for (const [i, [title]] of route.entries()) {
    const m = new Mission(i),
      { map, nav } = m;
    const field = nav.field(m.p);
    check(map.nodes.length === map.sequence.length, 'Missing objective in ' + title);
    check(
      map.nodes.every((node) => node.kind && Number.isFinite(node.x + node.z)),
      'Invalid objective in ' + title
    );
    check(
      nav.open[nav.nearest(m.p)] === 1 && !map.blocks.some((b) => inside(b, m.p.x, m.p.z, 0.36)),
      'Spawn obstructed in ' + title
    );
    for (const destination of [...map.nodes, ...map.items, map.exit]) {
      const nearest = nav.nearest(destination);
      check(field[nearest] !== -1, 'Unreachable position in ' + title);
      const threshold = map.items.includes(destination) ? 1.65 : destination === map.exit ? 2.65 : 3;
      check(distance(nav.coords[nearest], destination) < threshold, 'Interaction too far in ' + title);
    }
  }
  check(
    raySphere(point(0, 0, 0), point(0, 0, 1), point(0.97, 0, -0.5), 1) === Infinity,
    'Ray picked a target behind the camera'
  );
  check(raySphere(point(0, 0, 0), point(0, 0, 1), point(0, 0, 4), 1) === 3, 'Near intersection');
  const health = quiet(23);
  health.hitPlayer(90, point(0, 0, 6));
  check(health.p.shield === 0 && health.p.health === 75, 'Shield overflow');
  step(health, 449);
  check(health.p.shield === 0, 'Shield regenerated too soon');
  step(health, 100);
  check(health.p.shield > 12 && health.p.health === 75, 'Recovery delay');
  place(health, health.map.items[0]);
  step(health, 1);
  check(health.map.items[0].used && health.p.shield === 65 && health.p.health === 100, 'Emergency supply');
  health.hitPlayer(200, health.p);
  const when = health.time;
  step(health, 90, { f: 1, fire: true });
  check(health.state === 'dead' && health.time === when && !health.shots, 'Death freezes simulation');
  const scan = quiet(0);
  scan.release({ ...point(1, 2.5, 8), type: 0 });
  scan.release({ ...point(-1, 2.5, 47), type: 0 });
  step(scan, 1, { scan: true });
  check(scan.p.scan === 14 && scan.enemies[0].stun > 3 && scan.enemies[1].stun === 0, 'Scan radius');
  const stunned = scan.enemies[0].stun;
  step(scan, 9, { scan: true });
  check(scan.p.scan < 14 && scan.enemies[0].stun < stunned, 'Scan cooldown');
  const charge = quiet(23);
  charge.p.ammo[0] = 1;
  step(charge, 1, { fire: true });
  check(charge.shots === 1 && charge.p.reload > 1, 'Automatic recharge');
  step(charge, 20, { fire: true });
  check(charge.shots === 1, 'Firing during recharge');
  step(charge, 1, { tool: 2 });
  check(charge.p.tool === 2 && !charge.p.reload, 'Tool swap cancels recharge');
  step(charge, 43);
  step(charge, 1, { tool: 0 });
  step(charge, 1, { reload: true });
  step(charge, 150);
  check(charge.p.ammo[0] === guns[0].size, 'Charge capacity');
  const move = quiet(0);
  step(move, 1);
  step(move, 1, { jump: true });
  step(move, 35);
  check(!move.p.ground && move.p.base > 1.18, 'Jump height');
  step(move, 50);
  check(move.p.ground && move.p.base === 0, 'Floor collision');
  step(move, 140, { f: -1, low: true });
  check(move.p.z >= 0.36 && move.p.y < 1.09, 'Back wall and crouch');
  const tune = quiet(2);
  tune.goal = 1;
  tune.startObjective();
  tune.triggered = true;
  place(tune, tune.node);
  step(tune, 1, { use: true });
  step(tune, 1, { use: true });
  check(tune.tune?.step === 0 && tune.events.some((e) => e.type === 'miss'), 'Calibration early press');
  for (let i = 0; i < 3; i++) {
    while (tune.tune.angle < 0.49) step(tune, 1);
    step(tune, 1, { use: true });
  }
  check(!tune.tune && tune.goal === 2, 'Three-step calibration');
  const sled = quiet(6),
    start = sled.lift.z;
  sled.p.z = 21;
  step(sled, 90);
  check(sled.lift.z === start, 'Unattended sled moved');
  sled.p.z = 4;
  step(sled, 90);
  check(sled.lift.z > start, 'Escorted sled stuck');
  const flood = quiet(10);
  flood.goal = 1;
  flood.startObjective();
  flood.flood = 0.04;
  step(flood, 5);
  check(flood.p.shield < 65 && flood.flood === 0, 'Flood penalty');
  place(flood, flood.node);
  step(flood, 1);
  check(flood.flood === -1 && flood.goal === 2, 'Flood exit');
  for (const i of [11, 22]) {
    const m = quiet(i);
    m.goal = 1;
    m.startObjective();
    m.activate();
    step(m, 275);
    const boss = m.enemies[0];
    check(boss.boss && boss.final === (i === 22), 'Wrong boss chassis');
    for (const phase of [1, 2]) {
      m.hurtBot(boss, boss.max, boss);
      const boundary = boss.hp;
      check(boss.phase === phase && boss.shield && m.spawns.length === phase + 2, 'Escorts and barrier');
      m.hurtBot(boss, boss.max, boss);
      check(boundary === boss.hp, 'Hit penetrated barrier');
      step(m, 200);
      check(boss.shield && m.enemies.length === phase + 3, 'Barrier dropped before its escorts arrived');
      for (const e of m.enemies) if (e !== boss) m.hurtBot(e, e.max * 2, e);
      step(m, 1);
      check(!boss.shield, 'Barrier stayed up after escorts');
    }
    m.hurtBot(boss, boss.max, boss);
    step(m, 1);
    check(m.kind === 'x' && m.kills === 8 && m.bolts.length === 0, 'Boss clear');
  }
  return checks;
}
