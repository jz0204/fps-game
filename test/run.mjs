import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const source = (p) => readFileSync(p, 'utf8');
const all = Array.from(source('index.html').matchAll(/<script src="([^"]+)"><\/script>/g), (m) => m[1]);
const run = (paths, s) => Function(paths.map(source).join('\n') + '\n' + s)();
const core = all.slice(0, -1);
console.log('Mission assertions', run([...core, 'test/rules.js'], 'return checkRules()'));
const campaign = run([...core, 'test/pilot.js'], 'return route.map((_,i)=>play(i,1,77,1,90))');
for (const sector of campaign) assert.equal(sector.state, 'done', JSON.stringify(sector));
console.table(campaign);
const played = Number(campaign.reduce((n, q) => n + q.t, 0).toFixed(2));
const interludes = run(
  core,
  'return (route.length-chapters.length)*2.46+passages.slice(1).reduce((n,row)=>n+row[3],0)'
);
console.log('Simulated seconds at 90 Hz', {
  played,
  interludes,
  total: Number((played + interludes).toFixed(2)),
});
assert(played + interludes > 1500 && played + interludes < 2160);

console.log('Screen and controls (DOM / WebGL mocks)', run(['test/shell.js', ...all, 'test/flows.js'], ''));
console.log('Audio packing and sample-table checks', run([...core, 'test/mux.js'], 'return testMux()'));
console.log(
  'Camera path',
  run(
    core,
    `
const f=new Film();let combat=0;
for(let i=0;i<filmRate*filmLength;i++){
  const {g,view,c,hand}=f.sample(i/filmRate);
  if(!g)continue;
  if(hand)combat++;
  const [x,y,z]=view.eye;
  if(![x,y,z,view.yaw,view.pitch,view.fov].every(Number.isFinite))throw Error('invalid camera '+i);
  for(const b of g.map.blocks)if(inside(b,x,z,.1)&&b.h>y-.1)throw Error('camera inside prop '+i)
}
return {frames:filmRate*filmLength,combat};
`
  )
);
