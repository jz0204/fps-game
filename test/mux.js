function testMux() {
  const assert = (p, name) => {
    if (!p) throw Error(name);
  };
  const sr = 48000,
    pcm = soundtrack(sr),
    audio = lossless(pcm, sr);
  let sample = 0,
    peak = 0,
    rms = 0;
  for (const packet of audio.packets) {
    const a = packet.data,
      n = (a[5] << 7) | (a[6] >> 1);
    assert(a[0] === 0 && a[1] === 0 && a[2] === 18 && n === packet.dt, 'ALAC header');
    for (let j = 0; j < n; j++, sample++) {
      let word = ((a[6 + j * 2] & 1) << 15) | (a[7 + j * 2] << 7) | (a[8 + j * 2] >>> 1);
      if (word >= 32768) word -= 65536;
      assert(Math.round(pcm[sample] * 32767) === word, 'ALAC sample');
      peak = Math.max(peak, abs(pcm[sample]));
      rms += pcm[sample] ** 2;
    }
    assert(a.at(-2) & 1 && a.at(-1) === 0xc0, 'ALAC end');
  }
  assert(sample === pcm.length, 'audio length');
  const frames = Array.from({ length: filmLength * filmRate }, (_, i) => ({
    key: i % 48 === 0,
    dt: 1,
    data: u8(255, 216, i, 255, 217),
  }));
  const file = muxMP4({ codec: 'jpeg', packets: frames }, audio, 1920, 1080, filmRate);
  const raw = bytes(...file),
    dv = new DataView(raw.buffer),
    offsets = [];
  function walkAtoms(a, b) {
    while (a < b) {
      const len = dv.getUint32(a),
        tag = String.fromCharCode(...raw.subarray(a + 4, a + 8));
      assert(len >= 8 && a + len <= b, 'length ' + tag);
      if (['moov', 'trak', 'mdia', 'minf', 'stbl'].includes(tag)) walkAtoms(a + 8, a + len);
      if (tag === 'stco') offsets.push(dv.getUint32(a + 16));
      if (tag === 'mdhd')
        assert(dv.getUint32(a + 24) / dv.getUint32(a + 20) === filmLength, 'track length');
      if (tag === 'mvhd') assert(dv.getUint32(a + 24) === filmLength * 1000, 'movie length');
      a += len;
    }
    assert(a === b, 'atom alignment');
  }
  walkAtoms(0, raw.length);
  assert(offsets[0] === file[0].length + file[1].length + 8, 'video offset');
  assert(offsets[1] === offsets[0] + frames.length * 5, 'audio offset');
  return {
    sr,
    peak,
    rms: Math.sqrt(rms / sample),
    samples: sample,
    frames: frames.length,
    seconds: sample / sr,
    offsets,
  };
}
