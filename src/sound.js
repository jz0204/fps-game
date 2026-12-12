'use strict';
// Original score and effects. These functions are shared by the realtime mixer and the trailer bounce.
function samples(name, sr, seed = 761) {
  const [duration, base, level, shape] = {
    shot0: [0.58, 118, 0.67, 0],
    shot1: [0.91, 84, 0.95, 0],
    shot2: [0.81, 188, 0.8, 0],
    step: [0.24, 79, 0.34, 1],
    land: [0.56, 66, 0.54, 1],
    switch: [0.21, 680, 0.29, 1],
    reload: [0.82, 341, 0.39, 2],
    ready: [0.29, 527, 0.42, 2],
    hit: [0.21, 791, 0.29, 1],
    burst: [1.56, 69, 0.74, 3],
    roar: [3.35, 51, 0.92, 3],
    shield: [0.53, 138, 0.41, 4],
    hurt: [0.47, 82, 0.56, 1],
    bolt: [0.48, 340, 0.34, 4],
    link: [1.47, 440, 0.4, 5],
    tone: [0.46, 587, 0.4, 5],
    miss: [0.31, 146, 0.3, 5],
    med: [0.88, 392, 0.36, 5],
    finish: [2.8, 329, 0.46, 5],
    warn: [0.52, 888, 0.21, 6],
    alarm: [1.92, 224, 0.57, 6],
    scan: [2.35, 244, 0.52, 7],
    down: [2.62, 96, 0.7, 7],
    spawn: [0.7, 90, 0.21, 4],
    open: [1.28, 174, 0.41, 2],
    click: [0.165, 660, 0.23, 5],
    thunder: [3.5, 42, 0.6, 3],
    boom: [3.3, 57, 0.87, 3],
    pulse: [1.3, 82, 0.6, 8],
    tick: [0.49, 760, 0.26, 2],
    swell: [3.96, 73, 0.56, 9],
  }[name] || [0.45, 330, 0.33, 5];
  const out = new Float32Array(Math.ceil(sr * duration)),
    rand = rng(seed);
  let low = 0,
    mid = 0,
    phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr,
      x = t / duration,
      w = rand() * 2 - 1;
    low += 0.038 * (w - low);
    mid += 0.29 * (w - mid);
    let y = 0;
    const e = (n) => Math.exp(-n * x);
    phase += ((TAU * base) / sr) * (0.54 + 1.4 * Math.exp(-t * 21));
    switch (shape) {
      case 0:
        y =
          sin(phase) * e(8) * 0.78 +
          (w * 0.52 + mid * 1.38) * e(13) +
          low * 1.76 * e(3.66) +
          sin(phase * 6.711) * e(16) * 0.15;
        if (t > 0.047) y += mid * Math.exp(-14 * (t - 0.047)) * 0.58;
        break;
      case 1:
        y = (sin(phase) * 0.57 + mid * 0.98) * e(7) + low * e(3);
        break;
      case 2: {
        const k = t % (duration / 3),
          p = (k * 3) / duration;
        y =
          (mid * 0.84 + w * 0.31 + sin(TAU * base * k) * 0.33) * Math.exp(-10 * p) * (x > 0.64 ? 1 : 0.64) +
          low * 1.3 * sin(PI * x);
        break;
      }
      case 3:
        y =
          sin(phase) * e(5.8) * 0.89 +
          sin(phase * 0.637) * e(4.6) * 0.35 +
          (mid * 1.3 + w * 0.16) * e(11) +
          low * 2.2 * e(3.3);
        break;
      case 4:
        y = (sin(phase * 1.31) * 0.61 + sin(phase * 0.52) * 0.33 + mid) * e(5.3);
        break;
      case 5:
        for (let j = 0; j < 3; j++) {
          const u = t - j * duration * 0.108;
          if (u > 0)
            y +=
              sin(TAU * base * u * [1, 1.5, 2][j]) *
              0.49 *
              Math.exp((-u * 5.1) / duration) *
              clamp(u * 250);
        }
        break;
      case 6:
        y = sin(TAU * t * base) * sin(PI * x * 3) ** 6 * 0.72;
        break;
      case 7:
        y = (sin(phase) * 0.8 + sin(phase * 1.017) * 0.27 + low * 1.83) * e(3) + mid * e(4) * 0.38;
        break;
      case 8:
        y = sin(phase) * e(6.4) + mid * e(22);
        break;
      case 9:
        y = (low * 2.2 + mid * 0.52 + sin(TAU * (base * t * 0.86 + 8 * t * t)) * 0.21) * x * x;
        break;
    }
    out[i] = Math.tanh(y * level * 1.23) * Math.min(1, t * 750, (1 - x) * 21);
  }
  for (const delay of [0.079, 0.154, 0.211]) {
    const n = Math.floor(delay * sr);
    for (let i = n; i < out.length; i++) out[i] += out[i - n] * 0.094;
  }
  return out;
}
function music(seconds, sr, film = false, tense = false) {
  const data = new Float32Array(Math.floor(seconds * sr)),
    noise = rng(10059);
  let rumble = 0,
    air = 0,
    bass = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / sr,
      k = film ? Math.floor(t / 4) : Math.floor(t / 8);
    const f = film
      ? [36.71, 36.71, 32.7, 29.135, 36.71, 43.65, 32.7, 38.89, 36.71, 32.7, 36.71, 36.71][k % 12]
      : [36.71, 29.135, 32.7, 27.5][k % 4];
    const beat = t % 0.5,
      block = t % (film ? 4 : 8),
      wind = noise() * 2 - 1;
    rumble += 0.009 * (wind - rumble);
    air += 0.097 * (wind - air);
    const inc = (TAU * f) / sr;
    bass += inc;
    const mood = film ? (0.38 + 0.62 * clamp((t - 3) / 26)) * (t > 39 ? 0.36 : 1) : tense ? 0.74 : 0.33;
    const wave = 0.5 + 0.5 * sin(0.49 * t + sin(t * 0.27));
    let a = (rumble * 1.24 + air * 0.044) * (0.66 + 0.54 * wave);
    let pad =
      (sin(bass) + sin(bass * 1.0021) * 0.62 + sin(bass * 2.005) * 0.36 + sin(bass * 2.996) * 0.22) * 0.19;
    pad += 0.048 * sin(bass * 4.008 + sin(t * 3)) + 0.031 * sin(bass * 6.013 + sin(t * 4.22));
    a += mood * pad * (0.53 + 0.47 * sin((film ? 0.25 : 0.125) * PI * block));
    if ((film && t >= 8 && t < 39) || (!film && tense)) {
      const seq = [2, 3, 4, 4.5, 3, 4, 6, 4][Math.floor(t * 2) % 8];
      a += mood * 0.102 * sin(bass * seq) * Math.exp(-beat * 6) * clamp(beat * 100);
      if (film && t > 20 && t < 38)
        a += 0.043 * sin(bass * (seq * 2.001)) * Math.exp(-(t % 0.25) * 16) * clamp((t % 0.25) * 140);
    }
    data[i] = a * Math.min(1, t * 1.2, (seconds - t) * 0.86);
  }
  return data;
}
function mixTrack(dst, sr, name, t, volume = 1) {
  const sound = samples(name, sr),
    start = Math.floor(t * sr);
  for (let i = 0; i < sound.length && i + start < dst.length; i++)
    if (i + start >= 0) dst[i + start] += volume * sound[i];
}
// Independent stereo beds for wind, surf, machinery, the algae lab and the deep lift.
// Seeded noise and damped resonances keep the game self contained.
function ambience(zone, channel, sr = 22050) {
  const below = ['pump', 'bay', 'deep', 'lab', 'garden', 'voyage'].includes(zone);
  const ice = zone === 'array' || zone === 'bridge',
    bio = zone === 'lab' || zone === 'garden';
  const deep = zone === 'deep' || zone === 'voyage',
    calm = zone === 'crown';
  const random = rng(778431 + channel * 7143 + zone.charCodeAt(0));
  const duration = 19,
    out = new Float32Array(sr * duration);
  let low = 0,
    mid = 0,
    high = 0,
    drone = 0,
    whistle = 0;
  const tone = deep ? 44 : bio ? 76 : below ? 57 : ice ? 172 : 108;
  for (let j = 0; j < out.length; j++) {
    const n = random() * 2 - 1,
      t = j / sr;
    low += 0.011 * (n - low);
    mid += 0.091 * (n - mid);
    high += 0.41 * (n - high);
    const tide = sin((TAU * t * 3) / duration + channel * 0.19);
    const air = sin((TAU * t * 5) / duration + 1.62 + channel * 0.81);
    drone += (TAU * (tone + 0.54 * air + 0.21 * channel)) / sr;
    whistle += (TAU * (tone * 2.44 + tone * 0.112 * air + 2.4 * channel)) / sr;
    let x;
    if (!below) {
      const gust = 0.64 + 0.32 * tide + 0.19 * air;
      const spray = (mid - low) * 0.219 + (n - high) * 0.045;
      const whine = sin(whistle) * (0.011 + 0.011 * tide);
      x = gust * (low * 1.02 + spray) + (ice ? whine * 1.18 : whine * 0.39);
      if (calm) x *= 0.53;
    } else {
      const motor = sin(drone) + sin(drone * 2.008 + 0.37) * 0.27 + sin(drone * 5.014 + air) * 0.14;
      const swish = (mid * 0.123 + low * 0.48) * (0.51 + air * 0.17 + tide * 0.19);
      x = swish + motor * (bio ? 0.014 : 0.029) * (1 + 0.17 * tide) + (deep ? low * 0.51 : 0);
    }
    out[j] = x * Math.min(1, t * 4, (duration - t) * 4);
  }
  // Small drops and isolated metallic creaks decay under the larger room tone.
  const count = below ? (bio ? 102 : 34) : ice ? 184 : 608;
  for (let k = 0; k < count; k++) {
    const pos = Math.floor((0.23 + random() * (duration - 1.11)) * sr);
    const f = below ? 421 + random() * 1054 : 1240 + random() * 3055;
    const decay = below ? 2.31 + random() * 15 : 22 + random() * 43;
    const volume = (below ? 0.034 : 0.016) * random() ** 2;
    const size = Math.min(out.length - pos, Math.floor((sr * 4) / decay));
    for (let i = 0; i < size; i++) {
      const t = i / sr;
      out[pos + i] += volume * Math.exp(-t * decay) * sin(TAU * t * f * (1 + t * 0.17));
    }
  }
  return out;
}
const radioLines = communications.map((_, i) => [
  'assets/radio/' + pad(i + 1) + '.mp3',
  'assets/radio/en-' + pad(i + 1) + '.mp3',
]);
class Mixer {
  constructor() {
    this.volume = 0.68;
    this.sounds = {};
    this.mode = '';
    this.last = {};
  }
  init() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    this.reflections();
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.knee.value = 15;
    limit.ratio.value = 5;
    this.master.connect(limit).connect(ctx.destination);
    this.stepNumber = 0;
    this.load('assets/steps.mp3')
      .then((bank) => {
        if (bank.duration > 6.4) this.steps = bank;
      })
      .catch(() => {});
  }
  environment(zone = '') {
    if (!this.ctx || this.zone === zone) return;
    const ctx = this.ctx,
      now = ctx.currentTime;
    this.zone = zone;
    if (this.weather) {
      this.weather.level.gain.setTargetAtTime(0, now, 0.21);
      this.weather.source.stop(now + 1.37);
      this.weather = null;
    }
    if (!zone) return;
    const sr = 22050;
    if (this.cachedRoom?.zone !== zone) {
      const stereo = ctx.createBuffer(2, sr * 19, sr);
      for (let i = 0; i < 2; i++) stereo.getChannelData(i).set(ambience(zone, i, sr));
      this.cachedRoom = { zone, stereo };
    }
    const source = ctx.createBufferSource(),
      level = ctx.createGain();
    source.buffer = this.cachedRoom.stereo;
    source.loop = true;
    level.gain.value = 0;
    level.gain.setTargetAtTime(0.69, now, 0.41);
    source.connect(level).connect(this.bus);
    source.start();
    this.weather = { source, level };
    if (this.echo)
      this.echo.gain.setTargetAtTime(
        ['pier', 'array', 'bridge', 'cargo', 'crown'].includes(zone) ? 0.053 : 0.155,
        now,
        0.27
      );
  }
  reflections() {
    const ctx = this.ctx;
    if (!ctx.createDelay || !ctx.createStereoPanner) return;
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.09;
    for (const [time, pan, volume] of [
      [0.063, -0.59, 0.58],
      [0.118, 0.72, 0.42],
      [0.197, -0.39, 0.33],
      [0.291, 0.28, 0.17],
    ]) {
      const wire = ctx.createDelay(),
        speaker = ctx.createStereoPanner();
      const filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      wire.delayTime.value = time;
      speaker.pan.value = pan;
      gain.gain.value = volume;
      filter.type = 'lowpass';
      filter.frequency.value = 3200 - time * 4800;
      this.echo.connect(wire).connect(filter).connect(speaker).connect(gain).connect(this.bus);
    }
  }
  setVolume(x) {
    this.volume = x;
    if (this.ctx) this.master.gain.setTargetAtTime(x, this.ctx.currentTime, 0.052);
  }
  stopRadio() {
    this.voiceTicket = (this.voiceTicket || 0) + 1;
    if (this.voiceSource) {
      const source = this.voiceSource;
      this.voiceOffset += Math.max(0, this.ctx.currentTime - this.voiceStart);
      source.onended = null;
      source.stop();
      this.voiceSource = null;
    }
    if (this.bus) this.bus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.2);
  }
  speak(index, gain, continuing = false) {
    this.stopRadio();
    const sourceURL = radioLines[index][Number(english)];
    if (!continuing || this.radioURL !== sourceURL) this.voiceOffset = 0;
    if (!this.ctx || !gain || this.voiceOffset >= 10) return;
    const ticket = this.voiceTicket,
      ctx = this.ctx;
    if (this.radioURL !== sourceURL) {
      this.radioURL = sourceURL;
      this.recording = this.load(sourceURL).catch(() => null);
    }
    this.recording.then((buffer) => {
      if (!buffer || this.voiceTicket !== ticket || this.voiceOffset >= buffer.duration) return;
      const source = (this.voiceSource = ctx.createBufferSource()),
        volume = ctx.createGain();
      this.voiceStart = ctx.currentTime;
      source.buffer = buffer;
      volume.gain.value = gain;
      source.connect(volume).connect(this.master);
      // Leave the dialogue clear against machinery and the action cue.
      this.bus.gain.setTargetAtTime(0.44, this.voiceStart, 0.065);
      source.onended = () => {
        if (this.voiceTicket !== ticket) return;
        this.voiceOffset = buffer.duration;
        this.voiceSource = null;
        this.bus.gain.setTargetAtTime(1, ctx.currentTime, 0.26);
      };
      source.start(0, this.voiceOffset);
    });
  }
  async load(url) {
    const response = await fetch(url);
    if (!response.ok) throw Error('Cannot read local audio');
    return this.ctx.decodeAudioData(await response.arrayBuffer());
  }
  buffer(data, sr) {
    const b = this.ctx.createBuffer(1, data.length, sr);
    b.getChannelData(0).set(data);
    return b;
  }
  bed(mode) {
    if (!this.ctx || this.mode === mode) return;
    const ctx = this.ctx,
      t = ctx.currentTime;
    this.mode = mode;
    if (this.loop) {
      this.loop.gain.gain.setTargetAtTime(0, t, 0.24);
      this.loop.src.stop(t + 1.3);
    }
    this.loop = null;
    if (!mode) return;
    if (!this.sounds[mode]) {
      const sr = 22050,
        a = music(32, sr, false, mode === 'action');
      for (let i = 0; i < 32; i++)
        if (mode === 'action') {
          mixTrack(a, sr, 'pulse', i, 0.34);
          if (i % 2 === 1) mixTrack(a, sr, 'tick', i + 0.5, 0.26);
        }
      this.sounds[mode] = this.buffer(a, sr);
    }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = this.sounds[mode];
    src.loop = true;
    src.playbackRate.value =
      { pump: 0.944, lab: 1.122, garden: 1.122, deep: 0.841, bridge: 1.059, array: 1.059, crown: 1.189 }[
        this.zone
      ] || 1;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.73, t, 0.28);
    src.connect(gain).connect(this.bus);
    src.start();
    this.loop = { src, gain };
  }
  play(name, volume = 1, pan = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (t - (this.last[name] ?? -1) < 0.035) return;
    this.last[name] = t;
    const stride = this.steps && (name === 'step' || name === 'mech' || name === 'land');
    const b = stride
      ? this.steps
      : this.sounds[name] || (this.sounds[name] = this.buffer(samples(name, 24000), 24000));
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = b;
    src.playbackRate.value = 0.97 + Math.random() * 0.06;
    gain.gain.value = volume;
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = clamp(pan, -1, 1);
      src.connect(stereo).connect(gain);
    } else src.connect(gain);
    if (this.echo && name !== 'click') gain.connect(this.echo);
    gain.connect(this.bus);
    if (stride) {
      const mechanical = name === 'mech';
      const index = mechanical ? 12 : this.surface * 4 + [0, 3, 1, 2, 3, 0, 2, 1][this.stepNumber++ % 8];
      src.playbackRate.value *= mechanical ? 0.84 : name === 'land' ? 0.79 : this.running ? 1.08 : 0.95;
      gain.gain.value *= mechanical ? 0.46 : name === 'land' ? 0.84 : this.running ? 0.66 : 0.47;
      src.start(0, index * 0.5, 0.478);
    } else src.start();
  }
  flush(game) {
    const { p } = game;
    this.surface = game.flood >= 0 ? 2 : !game.map.roof || abs(abs(p.x) - 2.4) < 0.34 ? 1 : 0;
    this.running = p.sprint > 0.48;
    for (const e of game.events) {
      const d = distance(p, e.p);
      const pan =
        e.type === 'step'
          ? this.stepNumber % 2
            ? 0.117
            : -0.117
          : d
            ? (0.85 * ((e.p.x - p.x) * cos(p.yaw) - (e.p.z - p.z) * sin(p.yaw))) / d
            : 0;
      const direct = d < 3 || clear(game.map, p, e.p);
      const attenuation = (direct ? 1 : 0.48) / (1 + 0.079 * d);
      const level = e.type === 'thunder' ? 0.67 : e.type === 'step' && game.flood >= 0 ? 0.62 : 1;
      this.play(e.type, level * attenuation, pan);
    }
    game.events.length = 0;
  }
}
