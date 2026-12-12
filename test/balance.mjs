import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const files = ['src/route.js', 'src/game.js', 'test/pilot.js'];
const run = Function(files.map((f) => readFileSync(f, 'utf8')).join('\n') + '\nreturn play')();
for (const [seed, level, profile, hz] of [
  [77, 1, 1, 90],
  [77, 1, 1, 30],
  [77, 0, 1, 90],
  [93, 1, 1, 90],
  [77, 2, 0.8, 90],
]) {
  const maps = [];
  for (let k = 0; k < 24; k++) maps.push(run(k, level, seed, profile, hz));
  if (maps.some((m) => m.state !== 'done')) process.exitCode = 1;
  console.log(
    JSON.stringify({
      seed,
      level,
      profile,
      hz,
      kills: maps.reduce((a, b) => a + b.kills, 0),
      t: Number(maps.reduce((a, b) => a + b.t, 0).toFixed(2)),
      fails: maps.filter((a) => a.state !== 'done').map((a) => [a.index, a.t, a.state, a.goal, a.kind]),
    })
  );
}
