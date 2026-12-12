'use strict';
// Small ISO BMFF writer. One chunk per track, no network or native binaries.
const u8 = (...v) => Uint8Array.of(...v),
  u16 = (n) => u8(n >>> 8, n),
  u32 = (n) => u8(n >>> 24, n >>> 16, n >>> 8, n);
const fourCC = (s) => u8(...Array.from(s, (c) => c.charCodeAt(0)));
function bytes(...parts) {
  const a = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let i = 0;
  for (const p of parts) {
    a.set(p, i);
    i += p.length;
  }
  return a;
}
function atom(name, ...parts) {
  return bytes(u32(8 + parts.reduce((s, p) => s + p.length, 0)), fourCC(name), ...parts);
}
const full = (name, version, flags, ...parts) =>
  atom(name, u8(version, flags >>> 16, flags >>> 8, flags), ...parts);
const blank = (n) => new Uint8Array(n);
const matrix = () => bytes(u32(65536), blank(12), u32(65536), blank(12), u32(0x40000000));
function videoEntry(codec, w, h, config) {
  const ext =
    codec === 'avc1'
      ? atom('avcC', config)
      : codec === 'vp09'
        ? full('vpcC', 1, 0, u8(0, 40, 0x82, 1, 1, 1), u16(0))
        : blank(0);
  return atom(
    codec,
    blank(6),
    u16(1),
    blank(16),
    u16(w),
    u16(h),
    u32(0x480000),
    u32(0x480000),
    u32(0),
    u16(1),
    blank(32),
    u16(24),
    u16(65535),
    ext
  );
}
function track(id, rate, packets, description, offset, w = 0, h = 0) {
  const audio = !w;
  const ticks = packets.reduce((a, p) => a + p.dt, 0),
    ms = Math.round((ticks * 1000) / rate);
  const tkhd = full(
    'tkhd',
    0,
    7,
    blank(8),
    u32(id),
    u32(0),
    u32(ms),
    blank(12),
    u16(audio ? 256 : 0),
    u16(0),
    matrix(),
    u32(w * 65536),
    u32(h * 65536)
  );
  const mdhd = full('mdhd', 0, 0, blank(8), u32(rate), u32(ticks), u16(0x55c4), u16(0));
  const hdlr = full(
    'hdlr',
    0,
    0,
    u32(0),
    fourCC(audio ? 'soun' : 'vide'),
    blank(12),
    fourCC(audio ? 'Echo below - audio' : 'Echo below - video'),
    u8(0)
  );
  const media = audio ? full('smhd', 0, 0, u32(0)) : full('vmhd', 0, 1, blank(8));
  const dinf = atom('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1)));
  const times = [],
    keys = [],
    sizes = new Uint8Array(packets.length * 4),
    dv = new DataView(sizes.buffer);
  packets.forEach((p, i) => {
    if (p.key) keys.push(u32(i + 1));
    const last = times.at(-1);
    if (last && last.dt === p.dt) last.n++;
    else times.push({ n: 1, dt: p.dt });
    dv.setUint32(i * 4, p.data.length);
  });
  const stbl = atom(
    'stbl',
    full('stsd', 0, 0, u32(1), description),
    full('stts', 0, 0, u32(times.length), ...times.map((t) => bytes(u32(t.n), u32(t.dt)))),
    full('stsc', 0, 0, u32(1), u32(1), u32(packets.length), u32(1)),
    full('stsz', 0, 0, u32(0), u32(packets.length), sizes),
    full('stco', 0, 0, u32(1), u32(offset)),
    !audio && keys.length ? full('stss', 0, 0, u32(keys.length), ...keys) : blank(0)
  );
  return atom('trak', tkhd, atom('mdia', mdhd, hdlr, atom('minf', media, dinf, stbl)));
}
function muxMP4(video, audio, w, h, rate) {
  const ftyp = atom(
    'ftyp',
    fourCC('isom'),
    u32(512),
    fourCC('isomiso2mp41' + (video.codec === 'avc1' ? 'avc1' : ''))
  );
  const duration = Math.round((1000 * video.packets.length) / rate);
  const mvhd = full(
    'mvhd',
    0,
    0,
    blank(8),
    u32(1000),
    u32(duration),
    u32(65536),
    u16(256),
    blank(10),
    matrix(),
    blank(24),
    u32(3)
  );
  const sum = (arr) => arr.reduce((s, p) => s + p.data.length, 0);
  const size = sum(video.packets),
    total = size + sum(audio.packets);
  const desc = videoEntry(video.codec, w, h, video.config);
  const header = (offset) =>
    atom(
      'moov',
      mvhd,
      track(1, rate, video.packets, desc, offset, w, h),
      track(2, audio.sr, audio.packets, audio.desc, offset + size)
    );
  const moov = header(ftyp.length + header(0).length + 8);
  return [
    ftyp,
    moov,
    u32(total + 8),
    fourCC('mdat'),
    ...video.packets.map((p) => p.data),
    ...audio.packets.map((p) => p.data),
  ];
}
function soundDescription(sr, name, config) {
  return atom(name, blank(6), u16(1), blank(8), u16(1), u16(16), u32(0), u32(sr * 65536), config);
}
// Uncompressed ALAC frames for browsers without a system AAC encoder.
function lossless(samples, sr) {
  const packets = [];
  for (let i = 0; i < samples.length; i += 4096) {
    const n = Math.min(samples.length - i, 4096),
      data = new Uint8Array(8 + n * 2);
    data[2] = 0x12;
    // Header is 23 bits followed by the 32-bit frame length, then big-endian PCM.
    data[5] = n >>> 7;
    data[6] = n << 1;
    for (let j = 0; j < n; j++) {
      const v = Math.round(clamp(samples[i + j], -1, 1) * 32767) & 65535;
      data[6 + j * 2] |= v >>> 15;
      data[7 + j * 2] = v >>> 7;
      data[8 + j * 2] = v << 1;
    }
    data[6 + n * 2] |= 1;
    data[7 + n * 2] = 0xc0;
    packets.push({ dt: n, data });
  }
  const config = full(
    'alac',
    0,
    0,
    u32(4096),
    u8(0, 16, 40, 10, 14, 1),
    u16(255),
    u32(8200),
    u32(sr * 16),
    u32(sr)
  );
  return { packets, sr, desc: soundDescription(sr, 'alac', config) };
}
async function encodeMusic(pcm, sr) {
  const cfg = { codec: 'mp4a.40.2', sampleRate: sr, numberOfChannels: 1, bitrate: 128000 };
  try {
    if (typeof AudioEncoder === 'undefined' || !(await AudioEncoder.isConfigSupported(cfg)).supported)
      return lossless(pcm, sr);
    const packets = [];
    let config, error;
    const enc = new AudioEncoder({
      output: (chunk, meta) => {
        if (meta?.decoderConfig?.description) config = new Uint8Array(meta.decoderConfig.description);
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        packets.push({ data, dt: 1024 });
      },
      error: (e) => (error = e),
    });
    enc.configure(cfg);
    for (let i = 0; i < pcm.length; i += 8192) {
      const data = pcm.subarray(i, i + 8192);
      const block = new AudioData({
        format: 'f32-planar',
        sampleRate: sr,
        numberOfFrames: data.length,
        numberOfChannels: 1,
        timestamp: Math.round((i * 1e6) / sr),
        data,
      });
      enc.encode(block);
      block.close();
    }
    await enc.flush();
    enc.close();
    if (!packets.length || error) throw Error('AAC unavailable');
    const asc = config || u8(0x11, 0x88);
    const descriptor = (id, ...p) => {
      const a = bytes(...p);
      return bytes(u8(id, a.length), a);
    };
    const esds = full(
      'esds',
      0,
      0,
      descriptor(
        3,
        u16(2),
        u8(0),
        descriptor(4, u8(0x40, 0x15, 0, 0, 0), u32(128000), u32(128000), descriptor(5, asc)),
        descriptor(6, u8(2))
      )
    );
    return { packets, sr, desc: soundDescription(sr, 'mp4a', esds) };
  } catch {
    return lossless(pcm, sr);
  }
}
async function videoWriter(w, h, fps) {
  const video = { packets: [], codec: 'jpeg' };
  const options = [
    ['avc1', 'avc1.420028'],
    ['avc1', 'avc1.4d0028'],
    ['vp09', 'vp09.00.40.08'],
  ];
  if (typeof VideoEncoder !== 'undefined')
    for (const [name, codec] of options) {
      const cfg = {
        codec,
        width: w,
        height: h,
        bitrate: w >= 1920 ? 16500000 : 8500000,
        framerate: fps,
        latencyMode: 'realtime',
      };
      if (name === 'avc1') cfg.avc = { format: 'avc' };
      if (!(await VideoEncoder.isConfigSupported(cfg)).supported) continue;
      let error;
      const enc = new VideoEncoder({
        output: (chunk, meta) => {
          if (meta?.decoderConfig?.description)
            video.config = new Uint8Array(meta.decoderConfig.description);
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          video.packets.push({ data, key: chunk.type === 'key', dt: 1 });
        },
        error: (e) => (error = e),
      });
      enc.configure(cfg);
      video.codec = name;
      return {
        add: async (canvas, i) => {
          if (error) throw error;
          const frame = new VideoFrame(canvas, {
            timestamp: Math.round((i * 1e6) / fps),
            duration: Math.round(1e6 / fps),
          });
          enc.encode(frame, { keyFrame: i % (fps * 2) === 0 });
          frame.close();
          while (enc.encodeQueueSize > 5 && !error) await new Promise((r) => setTimeout(r, 5));
          if (error) throw error;
        },
        finish: async () => {
          await enc.flush();
          enc.close();
          if (error) throw error;
          if (name === 'avc1' && !video.config) throw Error('AVC configuration missing');
          return video;
        },
        close: () => {
          if (enc.state !== 'closed') enc.close();
        },
      };
    }
  return {
    add: async (canvas) => {
      const b = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.86));
      if (!b) throw Error('JPEG frame encoding failed');
      video.packets.push({ data: new Uint8Array(await b.arrayBuffer()), key: true, dt: 1 });
    },
    finish: async () => video,
    close: () => {},
  };
}
// The browser muxer has a mono fallback for platforms without WebCodecs AAC.
async function movieMusic(buffer, sr) {
  if (buffer && typeof OfflineAudioContext !== 'undefined') {
    const offline = new OfflineAudioContext(1, filmLength * sr, sr);
    const src = offline.createBufferSource();
    src.buffer = buffer;
    src.connect(offline.destination);
    src.start();
    return (await offline.startRendering()).getChannelData(0);
  }
  return soundtrack(sr);
}
async function exportFilm(renderer, progress, aborted, hd = true, musicBuffer) {
  const w = hd ? 1920 : 1280,
    h = hd ? 1080 : 720,
    canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { alpha: false });
  const film = new Film(),
    sr = 48000,
    frames = filmLength * filmRate;
  const writer = await videoWriter(w, h, filmRate);
  const old = renderer.quality;
  renderer.size(w, h);
  renderer.quality = 2;
  try {
    for (let i = 0; i < frames; i++) {
      if (aborted()) return null;
      const at = i / filmRate,
        { c, g, view, hand } = film.sample(at);
      if (g) {
        renderer.render(g, view, hand);
        ctx.drawImage(renderer.gl ? renderer.canvas : renderer.softCanvas, 0, 0);
      }
      filmOverlay(ctx, at, c);
      await writer.add(canvas, i);
      if (i % 4 === 0) {
        progress(i / frames, canvas);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    const video = await writer.finish();
    if (video.packets.length !== frames) throw Error('Missing video frames');
    progress(1, canvas);
    const audio = await encodeMusic(await movieMusic(musicBuffer, sr), sr);
    return new Blob(muxMP4(video, audio, w, h, filmRate), { type: 'video/mp4' });
  } finally {
    writer.close();
    renderer.quality = old;
  }
}
