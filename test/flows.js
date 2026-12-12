check(mode === 'home', 'home failed');
// Restoring a bad save should always leave a playable campaign and bounded settings.
for (const bad of [
  '{',
  'null',
  '{"index":-1,"settings":{}}',
  '{"index":24,"settings":{}}',
  '{"index":2.5}',
  '{}',
]) {
  storage[storeKey] = bad;
  const restored = loadProgress();
  check(restored.index === 0 && !restored.started && restored.settings.difficulty === 1, 'save recovery');
}
storage[storeKey] = JSON.stringify({
  started: true,
  index: 13,
  unlocked: 4,
  kills: -1,
  shots: 'oops',
  settings: { quality: 100, difficulty: -1, lastTool: 88, sensitivity: 'bad', volume: -8 },
});
const recovered = loadProgress();
check(recovered.index === 13 && recovered.unlocked === 13 && recovered.kills === 0, 'save validation');
check(
  recovered.settings.quality === 3 &&
    recovered.settings.difficulty === 0 &&
    recovered.settings.lastTool === 2 &&
    recovered.settings.sensitivity === 1 &&
    recovered.settings.volume === 0,
  'settings validation'
);
delete storage[storeKey];
let now = 400;
const advance = (count = 1, step = 50) => {
  for (let i = 0; i < count; i++) {
    now += step;
    nextFrame(now);
    check(!$('error').textContent, 'page error');
  }
};
const key = (code, up = false) => listeners[up ? 'keyup' : 'keydown']({ code, preventDefault: noop });
advance();
$('begin').onclick();
check(mode === 'play', 'start failed');
advance();
key('KeyW');
advance(3);
key('KeyW', true);
check(game.p.z > 3.5, 'movement');
key('Digit2');
advance();
key('Digit2', true);
check(game.p.tool === 1, 'switch');
advance(8);
key('KeyJ');
advance();
key('KeyJ', true);
check(game.p.ammo[1] === 6, 'shot');
key('KeyR');
advance();
key('KeyR', true);
check(game.p.reload > 0, 'reload');
key('KeyP');
key('KeyP', true);
const when = game.time;
advance(2);
check(mode === 'paused' && game.time === when, 'pause');
options('paused');
check(mode === 'settings', 'settings');
$('panel').children.at(-1).onclick();
check(mode === 'paused', 'settings return');
resume();
advance();
game.hitPlayer(400, game.p);
advance();
check(mode === 'dead' && progress.downs === 1, 'death');
$('panel').children[0].onclick();
advance();
check(game.p.health === 100, 'retry');
game.state = 'done';
advance();
check(mode === 'transition' && loadProgress().index === 1, 'checkpoint');
transition = 3;
advance();
check(mode === 'play' && game.map.index === 1, 'map transition');
key('KeyQ');
advance();
key('KeyQ', true);
check(game.p.scan > 0, 'scan');
start(3);
game.state = 'done';
advance(2);
check(mode === 'transition' && passage.number === 1, 'act interlude');
key('Space');
key('Space', true);
advance();
check(mode === 'play' && game.map.index === 4, 'skip');
start(23);
game.state = 'done';
advance(2);
check(mode === 'transition' && passage.number === 6, 'final sequence');
transition = 15.99;
advance(2);
check(mode === 'ending' && loadProgress().finished, 'end');
chooseChapter();
check($('panel').children.length === 7, 'chapters');
home();
advance();
$('begin').onclick();
check(mode === 'confirm' && loadProgress().finished, 'replay must confirm');
$('panel').children.at(-1).onclick();
check(mode === 'home' && loadProgress().finished, 'cancel replay');
const originalWrite = localStorage.setItem;
localStorage.setItem = () => {
  throw new Error('Storage denied');
};
save();
check(!persistent && progress.finished, 'no local storage');
localStorage.setItem = originalWrite;
for (let i = 0; i < 24; i++) {
  const q = new Mission(i);
  q.tick(0.02);
  const cam = camera(eyeView(q), 1280, 720);
  overlay(canvasMock, q, cam, 87, true, false);
  q.tune = { angle: 0.52, step: 2 };
  overlay(canvasMock, q, cam, 0, false, true);
}
const f = new Film();
for (const [t] of edit) {
  const { c, g, view, hand } = f.sample(t + 0.21);
  if (g) renderer.render(g, view, hand);
  filmOverlay(canvasMock, t + 0.21, c);
}
// The English HUD must resolve every sector name, task and line in both input layouts.
$('language').onclick();
check(english && loadProgress().settings.language === 1, 'language toggle');
check(englishRadio.length === communications.length && englishRadio.every(Boolean), 'dialogue coverage');
check(
  sectorNames.length === route.length && englishChapters.length === chapters.length,
  'chapter coverage'
);
check(
  Object.keys(tasks).every((k) => englishTasks[k]?.length === 2),
  'objective coverage'
);
const drawLabel = canvasMock.fillText;
canvasMock.fillText = (value, ...args) => {
  check(
    value != null && !/[\p{Script=Han}]|undefined|\{use\}|\{pulse\}/u.test(value),
    'untranslated label ' + value
  );
  drawLabel(value, ...args);
};
for (let i = 0; i < route.length; i++) {
  const q = new Mission(i);
  const cam = camera(eyeView(q), 1280, 720);
  for (const node of q.map.nodes) {
    overlay(canvasMock, q, cam, 80, true, false);
    q.complete();
  }
  q.dialogue = route.length + 1 + i;
  overlay(canvasMock, q, cam, 80, true, true);
  q.tune = { angle: 0.5, step: 1 };
  overlay(canvasMock, q, cam, 80, true, false, true);
}
for (let i = 1; i < passages.length; i++) passageOverlay(canvasMock, new Passage(i), 10);
for (const [t] of edit) filmOverlay(canvasMock, t + 0.21, cut(t + 0.21));
check(uploads && draws && types, 'empty loop');
return {
  draws,
  uploads,
  labels: types,
  mode,
  started: loadProgress().started,
  complete: loadProgress().finished,
};
