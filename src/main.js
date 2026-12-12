'use strict';
const $ = (id) => document.getElementById(id);
const storeKey = 'echo-below-v1';
const defaultSave = {
  index: 0,
  unlocked: 0,
  started: false,
  finished: false,
  seconds: 0,
  kills: 0,
  downs: 0,
  rounds: 0,
  hits: 0,
  settings: {
    difficulty: 1,
    language: 0,
    volume: 0.62,
    voice: 0.88,
    sensitivity: 1,
    quality: 2,
    exposure: 1,
    hints: true,
    adaptive: 1,
    reduceMotion: 0,
  },
};
function loadProgress() {
  const fallback = { ...defaultSave, settings: { ...defaultSave.settings } };
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey));
    if (!raw || !Number.isInteger(raw.index) || !route[raw.index] || !raw.settings) return fallback;
    const number = (value, base, min, max) => (Number.isFinite(value) ? clamp(value, min, max) : base);
    const s = { ...fallback, index: raw.index, started: !!raw.started, finished: !!raw.finished };
    s.unlocked = Math.floor(number(raw.unlocked, raw.index, raw.index, route.length - 1));
    for (const key of ['kills', 'rounds', 'hits', 'seconds', 'downs']) s[key] = number(raw[key], 0, 0, 1e9);
    for (const [key, low, high] of [
      ['difficulty', 0, 2],
      ['language', 0, 1],
      ['quality', 0, 3],
      ['lastTool', 0, 2],
      ['hints', 0, 1],
      ['adaptive', 0, 1],
      ['reduceMotion', 0, 1],
      ['volume', 0, 1],
      ['voice', 0, 1],
      ['sensitivity', 0.22, 2.4],
      ['exposure', 0.65, 1.7],
    ]) {
      const x = number(raw.settings[key], Number(defaultSave.settings[key] || 0), low, high);
      s.settings[key] = ['volume', 'voice', 'sensitivity', 'exposure'].includes(key) ? x : Math.round(x);
    }
    return s;
  } catch {
    return fallback;
  }
}
const progress = loadProgress(),
  settings = progress.settings,
  mixer = new Mixer();
let persistent = true;
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(progress));
  } catch {
    persistent = false;
  }
}
let renderer,
  game,
  attract,
  film,
  mode = 'home',
  lastFrame = 0,
  clockTime = 0,
  transition = 0,
  acc = 0;
let settingsFrom = 'home',
  refresh = true,
  slowFrames = 0,
  limitQuality = 3;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const needsStill = () =>
  !!(settings.reduceMotion || reducedMotion || !renderer.gl || (settings.adaptive && renderer.software));

let filmAudio,
  filmStart = 0,
  filmPCM,
  wasLocked = false,
  quiet = 0;
let exporting = false,
  cancelExport = false,
  touchActive = matchMedia('(pointer: coarse)').matches;
let down = new Set(),
  once = new Set(),
  mx = 0,
  my = 0,
  joystick = [0, 0],
  gesture = null,
  panTouch = null,
  drag = null;
const controller = new PadInput();
const display = $('scene'),
  hud = $('hud'),
  ctx = hud.getContext('2d');
const staticLabels = Array.from(document.querySelectorAll('[data-en]'), (element) => [
  element,
  element.textContent,
]);
function applyLanguage() {
  english = !!settings.language;
  document.documentElement.lang = tr('zh-CN', 'en');
  document.title = tr('沉潮　/　ECHO BELOW', 'ECHO BELOW');
  for (const [element, zh] of staticLabels) element.textContent = tr(zh, element.dataset.en);
  $('language').lang = tr('en', 'zh-CN');
  $('fs').title = tr('全屏', 'Full screen');
  $('fs').setAttribute('aria-label', $('fs').title);
  $('movie').setAttribute('aria-label', tr('沉潮预告片', 'Echo Below trailer'));
  $('timeline').setAttribute('aria-label', tr('预告片播放进度', 'Trailer timeline'));
  $('touchPause').setAttribute('aria-label', tr('暂停', 'Pause'));
  $('captions').title = tr('切换字幕语言', 'Change subtitles');
  captionLanguage = settings.language;
  captionLabel();
}
function switchLanguage(value) {
  if (value !== settings.language) filmPCM = null;
  settings.language = value;
  applyLanguage();
  save();
  // If this was a shared language link, a reload should respect the new choice.
  if (window.location?.search) {
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      try {
        window.history.replaceState(null, '', url);
      } catch {}
    }
  }
  if (mode === 'settings') {
    options(settingsFrom);
    $('opt-language').focus();
  } else home();
}
function fail(error) {
  console.error(error);
  $('error').hidden = false;
  $('error').textContent =
    tr(
      '无法启动「沉潮」\n请使用已开启硬件加速的新版 Chrome 或 Edge。\n\n',
      'Unable to start Echo Below.\nTry a recent version of Chrome or Edge with hardware acceleration enabled.\n\n'
    ) + (error.message || error);
}
function resize() {
  if (!renderer || exporting) return;
  const base = Math.min(window.devicePixelRatio || 1, 1.75);
  const quality =
    !renderer.gl || (settings.adaptive && renderer.software)
      ? 0
      : settings.adaptive
        ? Math.min(settings.quality, limitQuality)
        : settings.quality;
  const maxWidth = quality === 0 && renderer.software ? 576 : [880, 1280, 1920, 2880][quality];
  // The ultra preset also supersamples on 1x displays. Keep the HUD at native resolution.
  const sceneScale = quality === 3 ? Math.min(2, base * 1.375) : base;
  const scale = Math.min(sceneScale, maxWidth / innerWidth, (maxWidth * 0.81) / innerHeight);
  renderer.size(Math.round(innerWidth * scale), Math.round(innerHeight * scale));
  hud.width = Math.round(innerWidth * base);
  hud.height = Math.round(innerHeight * base);
  renderer.quality = quality;
  renderer.exposure = settings.exposure;
  refresh = true;
}
function resetInput() {
  down.clear();
  once.clear();
  fingers.clear();
  mx = my = 0;
  joystick = [0, 0];
  gesture = panTouch = drag = null;
  $('stick').firstElementChild.style.transform = '';
}
function releasePointer() {
  wasLocked = false;
  if (document.pointerLockElement) document.exitPointerLock();
}
function lock() {
  if (controller.active || touchActive || document.pointerLockElement || !display.requestPointerLock)
    return;
  try {
    const request = display.requestPointerLock();
    if (request?.catch) request.catch(() => {});
  } catch {}
}
function screenMode(next) {
  mixer.stopRadio();
  mode = next;
  refresh = true;
  resetInput();
  ctx.clearRect(0, 0, hud.width, hud.height);
  $('panel').className = next === 'settings' ? 'options' : '';
  const shell = ['home', 'paused', 'settings', 'credits', 'chapters', 'dead', 'ending', 'confirm'].includes(
    next
  );
  hud.hidden = shell;
  $('shell').hidden = !shell;
  $('home').hidden = next !== 'home';
  $('language').hidden = next !== 'home';
  $('panel').hidden = next === 'home';
  $('panel').innerHTML = '';
  $('touch').hidden = next !== 'play' || !touchActive;
  $('filmbar').hidden = next !== 'film';
  $('skip').hidden = true;
  const title =
    next === 'home' ||
    next === 'chapters' ||
    next === 'confirm' ||
    ((next === 'settings' || next === 'credits') && settingsFrom === 'home');
  $('cover').hidden = !title || !needsStill();
  if (shell || next === 'film') releasePointer();
  document.body.style.cursor = next === 'play' ? 'none' : 'auto';
  const zone =
    next === 'play' ? game.map.zone : next === 'transition' && passage ? passage.game.map.zone : '';
  mixer.environment(zone);
  if (next !== 'play' && next !== 'transition') mixer.bed(next === 'film' ? '' : 'ambient');
  $('status').textContent =
    (persistent ? '' : tr('仅本次会话　·　', 'Session only  ·  ')) +
    (progress.started
      ? tr('上次记录　/　', 'Last save  /  ') +
        pad(progress.index + 1) +
        '　' +
        sectorName(progress.index) +
        '　·　' +
        clock(progress.seconds)
      : tr('单人战役　/　', 'Campaign  /  ') + difficultyName(settings.difficulty));
  if (next === 'home')
    $('begin').textContent = progress.finished
      ? tr('重新开始', 'Play Again')
      : progress.started
        ? tr('继续行动', 'Continue')
        : tr('开始行动', 'Start Game');
}
function button(name, action, primary = false) {
  const b = document.createElement('button');
  b.textContent = name;
  if (primary) b.className = 'primary';
  b.onclick = () => {
    mixer.init();
    mixer.play('click');
    action();
  };
  $('panel').appendChild(b);
  return b;
}
function panel(kicker, title, desc = '') {
  $('panel').innerHTML =
    '<small>' + kicker + '</small><h2>' + title + '</h2>' + (desc ? '<p>' + desc + '</p>' : '');
}
function home() {
  stopFilm();
  passage = null;
  screenMode('home');
}
function chooseChapter() {
  screenMode('chapters');
  panel(tr('CAMPAIGN　/　航行记录', 'CAMPAIGN'), tr('章节选择', 'Chapters'));
  chapters.forEach(([title, en], i) => {
    const ok = i * 4 <= progress.unlocked;
    const label = tr(title + (ok ? '　·　' + en : '　·　未解锁'), en + (ok ? '' : '  ·  Locked'));
    button(pad(i + 1) + '　' + label, () => confirmStart(i * 4)).disabled = !ok;
  });
  button(tr('返回', 'Back'), home);
}
function confirmStart(index) {
  if (!progress.started) return start(index, true);
  screenMode('confirm');
  panel(
    tr('CAMPAIGN　/　检查点', 'CAMPAIGN  /  CHECKPOINT'),
    tr('从这里开始？', 'Start here?'),
    tr(
      '将替换当前任务进度，保留已解锁的章节和设置。',
      'This replaces your current checkpoint. Your unlocked chapters and settings will carry over.'
    )
  );
  button(tr('开始　·　', 'Start  ·  ') + sectorName(index), () => start(index, true), true);
  button(tr('取消', 'Cancel'), home);
}
function credits() {
  const from = settingsFrom;
  screenMode('credits');
  panel(tr('ECHO BELOW　/　制作资料', 'ECHO BELOW  /  CREDITS'), tr('声音与影像', 'Sound & Visuals'));
  const info = document.createElement('div');
  info.className = 'attribution';
  const textures = '<a href="https://polyhaven.com/license">Poly Haven · CC0</a>';
  const steps =
    '<a href="https://opengameart.org/content/footsteps-on-different-surfaces">Footsteps on different surfaces · congusbongus</a>';
  const license = '<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>';
  info.innerHTML =
    tr(
      `<p>弧光站、机械角色、镜头与乐曲为本作设计。冰川远景使用生成式图像。天空、地表与工业设备取自 ${textures}。</p>
    <p>岚与林的中英文合成语音使用 Kokoro 和 sherpa-onnx 生成。游戏可离线运行。</p>
    <p>脚步声根据 ${steps} 选段、调整音量与淡出并转码。素材按 ${license} 授权。</p>`,
      `<p>Arc Light Station, the machines, cinematography and score were created for Echo Below. The distant glacier uses a generated image. Sky, surfaces and equipment from ${textures}.</p>
    <p>Lan and Lin speak Mandarin and English using synthetic voices generated with Kokoro and sherpa-onnx. The campaign runs offline.</p>
    <p>Excerpts from ${steps} were trimmed, mixed, faded and converted under ${license}.</p>`
    ) +
    `
    <p><a href="https://freesound.org/people/Eelke/sounds/462598/">fboots on aluminum ladder 01 · Eelke</a><br>
    <a href="https://freesound.org/people/EminYILDIRIM/sounds/608663/">Water Footsteps · EminYILDIRIM</a><br>
    <a href="https://freesound.org/people/swuing/sounds/38873/">footstep-concrete.wav · swuing</a><br>
    <a href="https://archive.org/details/Berklee44Barkovich">Robotic mechanic step sounds · Lee Barkovich</a></p>`;
  for (const link of info.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  $('panel').append(info);
  button(tr('返回', 'Back'), () => options(from), true);
  $('panel').scrollTop = 0;
}
function options(from) {
  settingsFrom = from;
  screenMode('settings');
  panel(tr('SYSTEM　/　系统', 'SYSTEM'), tr('设置与操作', 'Settings & Controls'));
  const qualityLabels = tr(['性能', '平衡', '高', '超高'], ['Performance', 'Balanced', 'High', 'Ultra']);
  const toggles = tr(['关', '开'], ['Off', 'On']);
  const grid = document.createElement('div');
  grid.className = 'option-grid';
  $('panel').append(grid);
  const output = document.createElement('div');
  output.className = 'active-mode';
  const updateMode = () => {
    const stats = output.firstElementChild || document.createElement('span');
    if (!output.firstElementChild) output.append(stats);
    stats.textContent =
      (renderer.software && !renderer.quality
        ? tr('软件渲染', 'Software')
        : qualityLabels[renderer.quality]) +
      '　·　' +
      renderer.main.w +
      ' × ' +
      renderer.main.h;
  };
  const input = (name, key, min, max, step, labels) => {
    const row = document.createElement('label');
    row.textContent = name;
    const elem = document.createElement(labels ? 'select' : 'input');
    if (labels) labels.forEach((name, i) => elem.add(new Option(name, i)));
    else {
      elem.type = 'range';
      elem.min = min;
      elem.max = max;
      elem.step = step;
    }
    elem.value = +settings[key];
    elem.id = 'opt-' + key;
    row.append(elem);
    grid.append(row);
    elem.oninput = () => {
      if (key === 'language') return switchLanguage(Number(elem.value));
      settings[key] = Number(elem.value);
      mixer.setVolume(settings.volume);
      if (['quality', 'exposure', 'adaptive', 'reduceMotion'].includes(key)) {
        if (key === 'quality' || key === 'adaptive') {
          limitQuality = 3;
          slowFrames = 0;
        }
        resize();
        $('cover').hidden = settingsFrom !== 'home' || !needsStill();
        updateMode();
      }
      save();
    };
  };
  input(
    tr('难度 · 下一区域生效', 'Difficulty · next area'),
    'difficulty',
    0,
    2,
    1,
    difficulty.map((_, i) => difficultyName(i))
  );
  input(tr('语言', 'Language'), 'language', 0, 1, 1, ['简体中文', 'English']);
  input(tr('渲染质量', 'Quality'), 'quality', 0, 3, 1, qualityLabels);
  input(tr('总音量', 'Master volume'), 'volume', 0, 1, 0.01);
  input(tr('按设备调整画质', 'Auto quality'), 'adaptive', 0, 1, 1, toggles);
  input(tr('无线电语音', 'Radio volume'), 'voice', 0, 1, 0.01);
  input(tr('减少镜头晃动', 'Reduce motion'), 'reduceMotion', 0, 1, 1, toggles);
  input(tr('视角灵敏度', 'Look sensitivity'), 'sensitivity', 0.22, 2.4, 0.02);
  input(tr('操作提示', 'Control hints'), 'hints', 0, 1, 1, toggles);
  input(tr('曝光', 'Exposure'), 'exposure', 0.65, 1.7, 0.025);
  const creditLink = document.createElement('button');
  creditLink.textContent = tr('制作与许可　→', 'Credits & licenses  →');
  creditLink.onclick = credits;
  $('panel').append(output);
  updateMode();
  output.append(creditLink);
  const keys = document.createElement('p');
  keys.className = 'keys';
  keys.textContent = touchActive
    ? tr(
        '左侧拖动移动，右侧滑动观察，推满摇杆冲刺。\n请横屏游玩，点击圆形按钮操作。',
        'Play in landscape. Drag on the left to move and swipe on the right to look.\nPush the stick all the way to sprint. Tap the round buttons to act.'
      )
    : tr(
        'WASD 移动　Shift 冲刺　空格 跳跃　C 蹲伏\n鼠标左键 开火　右键 瞄准　R 充能　1–3 或滚轮 切换\nE 交互　Q 干扰与扫描　Esc / P 暂停　F 全屏\n若浏览器未锁定鼠标，可拖动视角，或使用方向键观察、J 开火、K 瞄准。',
        'WASD  Move　 Shift  Sprint　 Space  Jump　 C  Crouch\nLeft click  Fire　 Right click  Aim　 R  Recharge　 1–3 / Wheel  Swap\nE  Use　 Q  Scan & stun　 Esc / P  Pause　 F  Full screen\nMouse unlocked? Drag or use arrow keys to look. J to fire, K to aim.'
      );
  if (controller.active)
    keys.textContent = tr(
      '左摇杆 移动　按左摇杆 冲刺　右摇杆 观察　A 跳跃　B 蹲伏\nRT 开火　LT 瞄准　RB 充能　Y 切换　LB 干扰　X 交互\n方向键 选择或调整　A 确认　B 返回　菜单键 暂停',
      'Left stick  Move　 L3  Sprint　 Right stick  Look　 A  Jump　 B  Crouch\nRT  Fire　 LT  Aim　 RB  Recharge　 Y  Swap　 LB  Pulse　 X  Use\nD-pad  Navigate or adjust　 A  Select　 B  Back　 Menu  Pause'
    );
  $('panel').append(keys);
  button(tr('返回', 'Back'), from === 'paused' ? pause : from === 'dead' ? deathPanel : home, true);
  $('panel').scrollTop = 0;
}
function start(index, fresh = false) {
  mixer.init();
  passage = null;
  if (fresh) settings.lastTool = 0;
  if (fresh) Object.assign(progress, { kills: 0, downs: 0, hits: 0, rounds: 0, seconds: 0 });
  Object.assign(progress, {
    index,
    started: true,
    finished: false,
    unlocked: Math.max(progress.unlocked, index),
  });
  save();
  game = new Mission(index, settings.difficulty);
  game.touchAssist = touchActive && settings.difficulty !== 2 ? 0.021 : 0;
  game.heard = game.dialogue;
  game.p.tool = settings.lastTool || 0;
  quiet = game.busy ? 0 : 4;
  acc = 0;
  screenMode('play');
  lock();
  mixer.bed(game.busy ? 'action' : 'ambient');
  mixer.play('open', 0.7);
  mixer.speak(index, settings.voice);
}
function resume() {
  screenMode('play');
  lock();
  mixer.init();
  acc = 0;
  if (game.time - game.dialogueStart < 10) {
    if (mixer.radioURL !== radioLines[game.dialogue][settings.language]) game.dialogueStart = game.time;
    mixer.speak(game.dialogue, settings.voice, true);
  }
}
function pause() {
  if (!game) return;
  screenMode('paused');
  panel(
    tr('PAUSED　/　', 'SECTOR  /  ') + pad(game.map.index + 1) + '　' + sectorName(game.map.index),
    tr('行动暂停', 'Paused'),
    dialogueText(game.dialogue)
  );
  button(tr('继续行动', 'Resume'), resume, true);
  button(tr('重新挑战本区', 'Restart Area'), () => start(game.map.index));
  button(tr('设置与操作', 'Settings'), () => options('paused'));
  button(tr('回到主菜单', 'Main Menu'), home);
}
function outcome() {
  const { state, map, time, kills, shots, hits } = game;
  progress.seconds += time;
  progress.kills += kills;
  progress.rounds += shots;
  progress.hits += hits;
  if (state === 'dead') {
    progress.downs++;
    save();
    deathPanel();
    return;
  }
  nextArea(map);
}
function deathPanel() {
  const map = game.map;
  screenMode('dead');
  panel(
    tr('SIGNAL LOST　/　连接中断', 'ARC LIGHT  /  LINK OFFLINE'),
    tr('失去信号', 'Signal Lost'),
    tr('检查点　·　', 'Checkpoint  ·  ') +
      sectorName(map.index) +
      tr(
        '\n护盾在停止受损五秒后开始恢复。留意绿色补给箱和充能中的干扰波。',
        '\nYour shield starts recovering after five seconds without damage. Look for green supply crates and watch your pulse cooldown.'
      )
  );
  button(tr('从本区重试', 'Retry Area'), () => start(map.index), true);
  button(tr('设置与操作', 'Settings'), () => options('dead'));
  button(tr('返回主菜单', 'Main Menu'), home);
  return;
}
function nextArea(map) {
  const final = map.index === route.length - 1;
  if (final) progress.finished = true;
  else {
    progress.index = map.index + 1;
    progress.unlocked = Math.max(progress.unlocked, progress.index);
    settings.lastTool = game.p.tool;
  }
  save();
  beginPassage(final ? 6 : progress.index % 4 ? 0 : progress.index / 4);
}
let passage = null;
function beginPassage(number) {
  passage = number ? new Passage(number) : null;
  transition = 0;
  screenMode('transition');
  mixer.bed('ambient');
  if (passage) {
    $('skip').hidden = false;
    $('skip').textContent = controller.active
      ? tr('A　/　跳过', 'A  /  Skip')
      : touchActive
        ? tr('跳过　›', 'Skip  ›')
        : tr('空格　/　跳过', 'Space  /  Skip');
    mixer.play(number === 6 ? 'finish' : 'swell', 0.58);
  }
}
function finishPassage() {
  if (mode !== 'transition') return;
  progress.seconds += transition;
  if (passage?.number === 6) {
    save();
    screenMode('ending');
    mixer.play('link');
    panel(
      tr('TRANSMISSION RECEIVED　/　接收到回信', 'TRANSMISSION RECEIVED'),
      tr('十三人，全员抵达。', 'All thirteen are safe.'),
      tr('林　「', 'Lin  “') +
        dialogueText(route.length) +
        tr('」\n\n行动时长　', '”\n\nMission time  ') +
        clock(progress.seconds) +
        tr('　　失联　', '　　Signal losses  ') +
        progress.downs +
        tr(' 次\n清除机器　', '\nMachines cleared  ') +
        progress.kills +
        tr('　　命中率　', '　　Accuracy  ') +
        Math.round((100 * progress.hits) / Math.max(1, progress.rounds)) +
        '%'
    );
    button(tr('观看预告片', 'Watch Trailer'), playFilm, true);
    button(tr('章节选择', 'Chapters'), chooseChapter);
    button(tr('回到主菜单', 'Main Menu'), home);
    return;
  }
  start(progress.index);
}
function passageFrame(dt) {
  const before = transition;
  transition += dt;
  if (!passage) {
    drawTransition();
    if (transition >= 2.46) finishPassage();
    return;
  }
  const { duration, number } = passage;
  if (number === 6 && before < 1 && transition >= 1) mixer.speak(route.length, settings.voice);
  if (number === 4) {
    for (let i = 0; i < 7; i++) {
      const at = 4.88 + i * 0.33;
      if (before < at && transition >= at) mixer.play(i === 6 ? 'link' : 'tick', 0.58);
    }
  }
  const view = passage.sample(transition);
  if (settings.reduceMotion || reducedMotion) view.roll = 0;
  renderer.render(passage.game, view, false);
  passageOverlay(ctx, passage, transition);
  if (transition >= duration) finishPassage();
}
function drawTransition() {
  const w = hud.width,
    h = hud.height,
    i = progress.index;
  const title = sectorName(i),
    chapter = chapters[i >> 2],
    details = tr([chapter[2], chapter[4]], englishChapters[i >> 2]);
  ctx.save();
  ctx.fillStyle = '#050e12';
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = clamp(transition * 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = mint;
  ctx.font = 'bold ' + h * 0.021 + 'px sans-serif';
  ctx.fillText('ACT ' + pad((i >> 2) + 1) + '　/　' + chapter[1], w * 0.5, h * 0.409);
  ctx.fillStyle = ice;
  ctx.font = 'bold ' + h * 0.072 + 'px sans-serif';
  ctx.fillText(pad(i + 1) + '　' + title, w * 0.5, h * 0.527, w * 0.9);
  ctx.font = h * 0.022 + 'px sans-serif';
  ctx.fillText(details[i % 4 ? 0 : 1], w * 0.5, h * 0.604, w * 0.9);
  ctx.restore();
}
const movie = $('movie');
const moviePath = () => tr(movie.dataset.movie, movie.dataset.movieEn);
let filmRequest = 0,
  nativeFilm = false,
  filmCursor = 0,
  filmPaused = false,
  captionLanguage = 0;
const timeline = $('timeline'),
  caption = $('caption');
function showTime(t) {
  const line = filmCaptions.find(([start, end]) => t >= start && t < end);
  const text = line?.[2 + captionLanguage] || '';
  if (caption.textContent !== text) caption.textContent = text;
  caption.hidden = !text;
  timeline.value = t;
  $('recordState').textContent = clock(t) + '　/　' + clock(filmLength);
}
function captionLabel() {
  $('captions').textContent = tr(['字幕　中', 'CC　EN', '字幕　关'], ['CC  ZH', 'CC  EN', 'CC  Off'])[
    captionLanguage
  ];
}
function changeCaptions() {
  captionLanguage = (captionLanguage + 1) % 3;
  captionLabel();
  if (!exporting) showTime(nativeFilm ? movie.currentTime : filmCursor);
}
function setFilmClock(t, paused) {
  filmCursor = t;
  filmPaused = paused;
  filmStart = performance.now() - t * 1000;
  if (filmAudio) {
    filmAudio.stop();
    filmAudio = null;
  }
  if (!paused && mixer.ctx && filmPCM) {
    filmAudio = mixer.ctx.createBufferSource();
    filmAudio.buffer = filmPCM;
    filmAudio.connect(mixer.master);
    filmAudio.start(0, t);
  }
  $('toggleFilm').textContent = paused ? tr('继续', 'Resume') : tr('暂停', 'Pause');
  showTime(t);
}
timeline.oninput = () => {
  if (exporting || mode !== 'film') return;
  const at = Math.min(filmLength - 1 / filmRate, Number(timeline.value));
  if (nativeFilm) movie.currentTime = at;
  else if (film) setFilmClock(at, filmPaused);
};
function stopFilm() {
  filmRequest++;
  caption.hidden = true;
  timeline.disabled = true;
  if (filmAudio) {
    try {
      filmAudio.stop();
    } catch {}
    filmAudio = null;
  }
  if (nativeFilm) {
    nativeFilm = false;
    movie.pause();
    movie.hidden = true;
    movie.removeAttribute('src');
    movie.load();
  }
  film = null;
}
function toggleFilm() {
  if (mode !== 'film' || exporting) return;
  if (!nativeFilm) {
    if (film) setFilmClock(filmCursor, !filmPaused);
    return;
  }
  if (movie.paused) movie.play().catch(() => {});
  else movie.pause();
}
movie.onended = () => {
  if (mode === 'film' && nativeFilm) home();
};
movie.onpause = () => {
  $('toggleFilm').textContent = tr('继续', 'Resume');
};
movie.onplay = () => {
  $('toggleFilm').textContent = tr('暂停', 'Pause');
};
movie.onclick = toggleFilm;
async function playFilm() {
  if (exporting) return;
  stopFilm();
  const ticket = filmRequest;
  screenMode('film');
  filmCursor = 0;
  timeline.value = 0;
  $('captions').disabled = false;
  $('recordState').textContent = tr('正在接收信号…', 'Receiving signal…');
  $('toggleFilm').hidden = true;
  $('export').disabled = true;
  $('export').textContent = tr('下载 MP4', 'Download MP4');
  mixer.init();
  // The full package plays the exact mastered movie, even with software graphics.
  // A single standalone game file can still replay and export the in-engine edit.
  if (movie.canPlayType?.('video/mp4; codecs="avc1.640028, mp4a.40.2"')) {
    nativeFilm = true;
    movie.volume = settings.volume;
    movie.src = moviePath();
    try {
      await movie.play();
      if (mode !== 'film' || ticket !== filmRequest) return;
      movie.hidden = false;
      timeline.disabled = false;
      $('toggleFilm').hidden = false;
      $('export').disabled = false;
      return;
    } catch {
      if (ticket !== filmRequest) return;
      nativeFilm = false;
      movie.removeAttribute('src');
      movie.load();
    }
  }
  if (mixer.ctx && !filmPCM) {
    let score;
    try {
      score = await mixer.load(tr('assets/echo-below.mp3', 'assets/echo-below-en.mp3'));
    } catch {
      score = mixer.buffer(soundtrack(24000), 24000);
    }
    if (ticket !== filmRequest) return;
    filmPCM = score;
  }
  if (mode !== 'film' || ticket !== filmRequest) return;
  $('export').disabled = false;
  $('export').textContent = tr('导出 MP4', 'Export MP4');
  film = new Film();
  timeline.disabled = false;
  $('toggleFilm').hidden = false;
  setFilmClock(0, false);
}
function showFilm(now) {
  if (nativeFilm) {
    if (!movie.hidden) showTime(movie.currentTime);
    return;
  }
  if (!film) return;
  const t = filmPaused ? filmCursor : Math.max(0, (now - filmStart) / 1000);
  filmCursor = t;
  if (t >= filmLength) {
    home();
    return;
  }
  const { c, g, view, hand } = film.sample(t);
  if (g) renderer.render(g, view, hand);
  ctx.clearRect(0, 0, hud.width, hud.height);
  filmOverlay(ctx, t, c);
  showTime(t);
}
function downloadMovie(url) {
  const a = document.createElement('a');
  a.download = moviePath().split('/').pop();
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
}
async function saveTrailer() {
  if (nativeFilm) {
    downloadMovie(movie.src);
    return;
  }
  if (exporting) {
    cancelExport = true;
    return;
  }
  exporting = true;
  cancelExport = false;
  timeline.disabled = true;
  caption.hidden = true;
  $('captions').disabled = true;
  $('toggleFilm').hidden = true;
  if (filmAudio) {
    filmAudio.stop();
    filmAudio = null;
  }
  $('export').textContent = tr('取消', 'Cancel');
  $('recordState').textContent = tr('准备导出…', 'Preparing export…');
  $('back').disabled = true;
  try {
    const result = await exportFilm(
      renderer,
      (ratio, surface) => {
        ctx.drawImage(surface, 0, 0, hud.width, hud.height);
        $('recordState').textContent =
          ratio < 1
            ? tr('渲染中　', 'Rendering  ') + Math.floor(ratio * 100) + '%'
            : tr('正在混音…', 'Mixing audio…');
      },
      () => cancelExport,
      settings.quality >= 2,
      filmPCM
    );
    if (result) {
      const url = URL.createObjectURL(result);
      downloadMovie(url);
      setTimeout(() => URL.revokeObjectURL(url), 90000);
    }
  } catch (err) {
    console.error(err);
    alert(
      tr(
        '导出失败。请使用新版 Chrome 并开启硬件加速。\n',
        'Export failed. Try the latest Chrome with hardware acceleration enabled.\n'
      ) + err.message
    );
  } finally {
    exporting = false;
    resize();
    $('back').disabled = false;
    home();
  }
}
function setFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function action(id, func) {
  $(id).onclick = () => {
    mixer.init();
    mixer.play('click', 0.51);
    func();
  };
}
action('begin', () => (progress.finished ? confirmStart(0) : start(progress.index)));
action('chapters', chooseChapter);
action('showfilm', playFilm);
action('settings', () => options('home'));
action('language', () => switchLanguage(1 - settings.language));
action('fs', setFullscreen);
action('captions', changeCaptions);
action('skip', finishPassage);
action('back', home);
action('toggleFilm', toggleFilm);
action('export', saveTrailer);
function look(x, y) {
  const s = settings.sensitivity * 0.00207 * (game?.p.ads > 0.4 ? 0.63 : 1);
  mx += clamp(x, -350, 350) * s;
  my -= clamp(y, -350, 350) * s;
}
function press(key) {
  if (!down.has(key)) once.add(key);
  down.add(key);
}
function controllerFrame() {
  if (!window.navigator?.getGamepads) return;
  let device;
  try {
    device = Array.from(window.navigator.getGamepads()).find(
      (p) => p?.mapping === 'standard' && p.connected
    );
  } catch {
    controller.sample(null);
    return;
  }
  controller.sample(device);
  if (!controller.active || document.hasFocus?.() === false || exporting) return;
  const hit = (i) => controller.pressed(i);
  if (mode === 'play') {
    if (hit(9)) {
      pause();
      return;
    }
    if (hit(0)) once.add('Space');
    if (hit(2)) once.add('KeyE');
    if (hit(4)) once.add('KeyQ');
    if (hit(5)) once.add('KeyR');
    if (hit(3) || hit(15)) once.add('next');
    if (hit(14)) once.add('prev');
    if (hit(7)) once.add('fire');
    return;
  }
  if (!controller.taps) return;
  if (mode === 'transition') {
    if (passage && (hit(0) || hit(9))) finishPassage();
    return;
  }
  if (mode === 'film') {
    if (hit(1)) home();
    else if (hit(0) || hit(9)) toggleFilm();
    else if (hit(3)) changeCaptions();
    else if (hit(14) || hit(15)) {
      timeline.value = clamp(Number(timeline.value) + (hit(15) ? 5 : -5), 0, filmLength);
      timeline.oninput();
    }
    return;
  }
  if (hit(1) || (mode === 'paused' && hit(9))) {
    if (mode === 'paused') resume();
    else if (mode === 'credits') options(settingsFrom);
    else if (mode === 'settings' && settingsFrom === 'paused') pause();
    else if (mode === 'settings' && settingsFrom === 'dead') deathPanel();
    else if (mode !== 'home') home();
    return;
  }
  const items = Array.from(
    $(mode === 'home' ? 'home' : 'panel').querySelectorAll('button:enabled,select,input')
  );
  if (mode === 'home') items.push($('language'));
  if (!items.length) return;
  const index = items.indexOf(document.activeElement);
  if (hit(12) || hit(13)) {
    items[index < 0 ? 0 : (items.length + index + (hit(13) ? 1 : -1)) % items.length].focus();
    return;
  }
  const current = items[Math.max(0, index)];
  if (current.tagName === 'BUTTON') {
    if (hit(0)) current.click();
  } else if (hit(14) || hit(15) || hit(0)) {
    const delta = hit(14) ? -1 : 1;
    if (current.tagName === 'SELECT')
      current.selectedIndex = clamp(current.selectedIndex + delta, 0, current.length - 1);
    else current.valueAsNumber += delta * Number(current.step) * 4;
    current.dispatchEvent(new Event('input'));
  }
}
function input(dt) {
  const key = (k) => +down.has(k),
    tap = (k) => once.has(k);
  const u = {
    f: key('KeyW') - key('KeyS') + joystick[1],
    s: key('KeyD') - key('KeyA') + joystick[0],
    dx: mx + (key('ArrowRight') - key('ArrowLeft')) * dt * 1.83,
    dy: my + (key('ArrowUp') - key('ArrowDown')) * dt * 1.42,
    run: key('ShiftLeft') || key('ShiftRight') || joystick[1] > 0.88,
    low: key('KeyC') || key('ControlLeft'),
    jump: tap('Space'),
    use: tap('KeyE'),
    scan: tap('KeyQ'),
    fire: key('fire') || key('KeyJ') || tap('fire') || tap('KeyJ'),
    aim: key('aim') || key('KeyK'),
    reload: tap('KeyR'),
  };
  if (controller.active) {
    u.f += controller.f;
    u.s += controller.s;
    const rate = dt * settings.sensitivity * (game.p.ads > 0.4 ? 0.55 : 1);
    u.dx += controller.yaw * rate * 2.97;
    u.dy += controller.pitch * rate * 2.13;
    u.run ||= controller.held(10);
    u.low ||= controller.held(1) || controller.held(11);
    u.aim ||= controller.held(6);
    u.fire ||= controller.held(7);
  }
  for (let i = 0; i < 3; i++) if (tap('Digit' + (i + 1))) u.tool = i;
  if (tap('next')) u.tool = (game.p.tool + 1) % 3;
  if (tap('prev')) u.tool = (game.p.tool + 2) % 3;
  mx = my = 0;
  once.clear();
  return u;
}
window.addEventListener('keydown', (e) => {
  controller.active = false;
  if (e.repeat) return;
  if (mode === 'transition' && passage && ['Space', 'Escape', 'Enter'].includes(e.code)) {
    e.preventDefault();
    finishPassage();
    return;
  }
  if (e.code === 'KeyF') return setFullscreen();
  if (e.code === 'Space' && mode === 'film') {
    e.preventDefault();
    toggleFilm();
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (exporting) {
      cancelExport = true;
      return;
    }
    if (mode === 'play') {
      pause();
      return;
    }
    if (mode === 'paused') {
      resume();
      return;
    }
    if (mode === 'credits') {
      options(settingsFrom);
      return;
    }
    if (mode === 'settings' && settingsFrom === 'paused') {
      pause();
      return;
    }
    if (mode === 'settings' && settingsFrom === 'dead') {
      deathPanel();
      return;
    }
    if (mode !== 'transition') home();
    return;
  }
  if (mode !== 'play') return;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  press(e.code);
});
window.addEventListener('keyup', (e) => down.delete(e.code));
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'play') once.add(e.deltaY > 0 ? 'next' : 'prev');
  },
  { passive: true }
);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === display) {
    wasLocked = true;
    drag = null;
  } else if (wasLocked && mode === 'play') {
    wasLocked = false;
    pause();
  }
});
window.addEventListener('blur', () => {
  if (mode === 'play') pause();
  else resetInput();
});
window.addEventListener('resize', resize);
const touchKeys = { fire: 'fire', aim: 'aim', scan: 'KeyQ', use: 'KeyE', jump: 'Space', swap: 'next' };
const fingers = new Map();
// Pointer Events only report the first pressed and last released mouse button.
// Individual mouse events keep the two buttons independent while aiming.
window.addEventListener('mousedown', (e) => {
  controller.active = false;
  if (mode !== 'play' || e.sourceCapabilities?.firesTouchEvents) return;
  if (!document.pointerLockElement) {
    lock();
    drag = { x: e.clientX, y: e.clientY };
  }
  if (e.button === 0) press('fire');
  if (e.button === 2) press('aim');
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) down.delete('fire');
  if (e.button === 2) down.delete('aim');
  if (!e.buttons) drag = null;
});
window.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || e.pointerType !== 'touch') return;
  controller.active = false;
  e.preventDefault();
  e.target.setPointerCapture?.(e.pointerId);
  touchActive = true;
  game.touchAssist = game.diff === 2 ? 0 : 0.021;
  $('touch').hidden = false;
  const action = e.target.dataset.k;
  if (action === 'pause') {
    pause();
    return;
  }
  if (action) {
    press(touchKeys[action]);
    fingers.set(e.pointerId, touchKeys[action]);
    return;
  }
  if (e.clientX < innerWidth * 0.39) gesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
  else panTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
window.addEventListener('mousemove', (e) => {
  if (mode !== 'play') return;
  if (document.pointerLockElement) look(e.movementX, e.movementY);
  else if (drag) {
    look(e.clientX - drag.x, e.clientY - drag.y);
    drag = { x: e.clientX, y: e.clientY };
  }
});
window.addEventListener('pointermove', (e) => {
  if (mode !== 'play' || e.pointerType !== 'touch') return;
  if (gesture && e.pointerId === gesture.id) {
    let x = e.clientX - gesture.x,
      y = e.clientY - gesture.y;
    const d = Math.max(49, Math.hypot(x, y));
    joystick = [x / d, -y / d];
    $('stick').firstElementChild.style.transform =
      'translate(' + (42 * x) / d + 'px,' + (42 * y) / d + 'px)';
  } else if (panTouch && e.pointerId === panTouch.id) {
    look(2.1 * (e.clientX - panTouch.x), 2.1 * (e.clientY - panTouch.y));
    panTouch.x = e.clientX;
    panTouch.y = e.clientY;
  }
});
function liftFinger(e) {
  if (e.pointerType === 'touch') {
    if (gesture?.id === e.pointerId) {
      gesture = null;
      joystick = [0, 0];
      $('stick').firstElementChild.style.transform = '';
    }
    if (panTouch?.id === e.pointerId) panTouch = null;
    const key = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (key && ![...fingers.values()].includes(key)) down.delete(key);
  }
}
window.addEventListener('pointerup', liftFinger);
window.addEventListener('pointercancel', liftFinger);
function frameLoop(now) {
  const elapsed = (now - lastFrame) / 1000;
  const dt = Math.min(0.15, Math.max(0, elapsed));
  lastFrame = now;
  clockTime += dt;
  try {
    controllerFrame();
    if (exporting) {
    } else if (mode === 'play') {
      if (settings.adaptive && renderer.quality > 0) {
        // Accumulate sustained missed frames. Streaming a new zone or a single
        // shader compilation should not force the rest of the trip to low detail.
        slowFrames = elapsed > 0.037 ? slowFrames + (elapsed > 0.079 ? 4 : 1) : Math.max(0, slowFrames - 2);
        if (slowFrames >= 28) {
          limitQuality = renderer.quality - 1;
          slowFrames = 0;
          resize();
        }
      }
      acc += dt;
      const step = 1 / 90;
      while (acc >= step && game.state === 'play') {
        game.tick(step, input(step));
        acc -= step;
      }
      if (game.heard !== game.dialogue) {
        game.heard = game.dialogue;
        mixer.speak(game.dialogue, settings.voice);
      }
      mixer.flush(game);
      if (game.busy) quiet = 0;
      else quiet += dt;
      mixer.bed(game.enemies.length || quiet < 3 ? 'action' : 'ambient');
      const view = eyeView(game);
      if (settings.reduceMotion || reducedMotion) {
        view.roll = 0;
        view.yaw = game.p.yaw;
        view.pitch = game.p.pitch + game.p.kick * 0.5;
        view.eye[1] = game.p.base + 1.66 - game.p.crouch * 0.64;
        view.fov = ((70 - 26 * game.p.ads) * PI) / 180;
      }
      const cam = renderer.render(game, view);
      overlay(
        ctx,
        game,
        cam,
        progress.seconds + game.time,
        settings.hints,
        touchActive,
        controller.active,
        renderer.software && !renderer.quality
      );
      if (game.state !== 'play') outcome();
    } else if (mode === 'transition') passageFrame(dt);
    else if (mode === 'ending') {
      if (refresh) {
        const view = passage.sample(passage.duration);
        renderer.render(passage.game, view, false);
        refresh = false;
      }
    } else if (mode === 'film') showFilm(now);
    else if (
      mode === 'paused' ||
      mode === 'dead' ||
      ((mode === 'settings' || mode === 'credits') && settingsFrom !== 'home')
    ) {
      if (refresh) {
        renderer.render(game);
        refresh = false;
      }
    } else if (!needsStill()) {
      attract.time = clockTime;
      const e = attract.enemies[0];
      e.x = 11 + 0.84 * sin(clockTime * 0.27);
      e.y = 3.1 + 0.42 * cos(clockTime * 0.78);
      e.z = 18.8 + 0.9 * sin(clockTime * 0.47);
      e.roll = 0.07 * sin(clockTime);
      e.yaw = 2.73 + 0.39 * sin(clockTime * 0.43);
      renderer.render(attract, menuView(attract, clockTime), false);
    }
    requestAnimationFrame(frameLoop);
  } catch (e) {
    fail(e);
  }
}
function installRenderer(software = false) {
  try {
    renderer = new Renderer(display, settings.quality, software);
  } catch (error) {
    if (software) throw error;
    console.warn('Falling back to the software renderer.', error);
    renderer = new Renderer(display, 0, true);
  }
  resize();
  const current = renderer;
  current.ready.then(() => {
    if (current === renderer) refresh = true;
  });
}
// A driver reset can happen mid-campaign on a laptop or after switching apps.
// Keep the live mission and checkpoint intact while rebuilding GPU resources.
display.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  if (mode === 'play') pause();
  if (exporting) cancelExport = true;
  installRenderer(true);
  if (mode === 'home') $('cover').hidden = false;
});
display.addEventListener('webglcontextrestored', () => {
  installRenderer();
  if (mode === 'home') $('cover').hidden = !needsStill();
});
try {
  const requested = new URLSearchParams(window.location?.search).get('lang');
  if (requested === 'en' || requested === 'zh') {
    settings.language = Number(requested === 'en');
    save();
  }
  applyLanguage();
  $('cover').src = 'assets/title.jpg';
  installRenderer();
  mixer.setVolume(settings.volume);
  attract = new Mission(0);
  attract.spawns.length = 0;
  attract.release({ ...point(11, 3, 19), type: 2 });
  home();
  requestAnimationFrame(frameLoop);
} catch (e) {
  fail(e);
}
