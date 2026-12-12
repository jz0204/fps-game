'use strict';
function pixels(size = 512) {
  const rnd = rng(29251),
    pix = new Uint8Array(size * size * 4);
  const planes = [];
  for (let k = 0; k < 8; k++) {
    const d = 4 << k,
      values = Float32Array.from({ length: d * d }, rnd);
    const val = (x, y) => values[(y % d) * d + (x % d)];
    const smooth = (q) => q * q * (3 - 2 * q);
    planes.push((a, b) => {
      const x = (a * d) / size,
        y = (b * d) / size,
        i = x | 0,
        j = y | 0,
        s = smooth(x - i),
        t = smooth(y - j);
      return lerp(lerp(val(i, j), val(i + 1, j), s), lerp(val(i, j + 1), val(i + 1, j + 1), s), t);
    });
  }
  let i = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const field = planes[0](x, y) * 0.47 + planes[1](x, y) * 0.31 + planes[2](x, y) * 0.22;
      const noise =
        field * 0.41 +
        planes[3](x, y) * 0.2 +
        planes[4](x, y) * 0.15 +
        planes[5](x, y) * 0.11 +
        planes[6](x, y) * 0.08 +
        planes[7](x, y) * 0.05;
      pix[i++] = clamp((noise - 0.5) * 1.52 + 0.5) * 255;
      pix[i++] = rnd() * 255;
      pix[i++] = field * 255;
      pix[i++] = 255 * (1 - clamp(abs(noise - 0.5) * 5));
    }
  return pix;
}
function atmosphere(map, time) {
  const c = map.chapter,
    dark = map.zone === 'deep',
    sunset = c === 5;
  let sun = unit(sunset ? [-0.49, 0.23, 0.75] : c === 2 ? [0.37, 0.52, 0.69] : [-0.49, 0.63, 0.54]);
  let key = sunset ? [2.45, 1.17, 0.49] : c === 2 ? [1.22, 1.37, 1.53] : [1.03, 1.015, 0.92];
  let ambient = sunset ? [0.22, 0.29, 0.39] : [0.29, 0.39, 0.53],
    haze = sunset ? [0.55, 0.34, 0.24] : c === 2 ? [0.38, 0.52, 0.69] : [0.24, 0.347, 0.436],
    density = sunset ? 0.008 : c === 2 ? 0.0095 : 0.0067;
  const flash = (time + map.index * 2.73) % 19.6;
  let storm =
    !map.roof && !sunset
      ? clamp(1 - abs(flash - 13.7) * 12) * 0.92 + clamp(1 - abs(flash - 13.95) * 6) * 0.61
      : 0;
  if (map.roof) {
    key = dark ? [0.15, 0.19, 0.28] : [0.33, 0.4, 0.47];
    sun = unit([-0.49, 0.77, 0.29]);
    ambient = dark ? [0.073, 0.118, 0.171] : [0.155, 0.253, 0.32];
    haze = dark ? [0.039, 0.076, 0.107] : c === 3 ? [0.054, 0.17, 0.178] : [0.098, 0.155, 0.204];
    density = dark ? 0.024 : 0.017;
  } else key = key.map((v) => v + storm * 1.6);
  if (map.underwater) {
    const depth = map.voyage === 1 ? 0.23 : map.voyage === 3 ? 0.48 : 0.96;
    return {
      sun: unit([-0.51, 0.81, 0.36]),
      key: [0.37, 0.79, 0.88],
      ambient: [0.107, 0.24, 0.32],
      density: 0.041 + 0.027 * depth,
      haze: depth > 0.65 ? [0.009, 0.044, 0.088] : [0.022, 0.156, 0.19],
      storm: 0,
      inside: 1,
      tm: time,
      submerged: depth,
    };
  }
  return { sun, key, ambient, haze, density, storm, inside: +!!map.roof, tm: time, submerged: 0 };
}
function eyeView(game) {
  const { p, time } = game,
    j = p.jolt,
    shake = j * 0.037;
  return {
    eye: [p.x, p.y, p.z],
    yaw: p.yaw + shake * sin(time * 163),
    pitch: p.pitch + p.kick + shake * cos(time * 112),
    roll: p.tilt * 0.34 + shake * sin(time * 101),
    fov: ((70 - 26 * p.ads + 4 * p.sprint) * PI) / 180,
  };
}
function camera(view, w, h) {
  const [side, up, front] = frame(view.yaw, view.pitch, view.roll || 0);
  const f = 1 / Math.tan(view.fov / 2);
  return { eye: view.eye, side, up, front, lens: [(f * h) / w, f], screen: [w, h] };
}
function project(cam, x, y, z) {
  const diff = (a) => a[0] * (x - cam.eye[0]) + a[1] * (y - cam.eye[1]) + a[2] * (z - cam.eye[2]);
  const d = diff(cam.front);
  return [
    (1 + (diff(cam.side) * cam.lens[0]) / Math.max(0.01, d)) * 0.5,
    (1 - (diff(cam.up) * cam.lens[1]) / Math.max(0.01, d)) * 0.5,
    d,
  ];
}
class Renderer {
  constructor(canvas, quality = 2, forceSoftware = false) {
    this.canvas = canvas;
    const gl = (this.gl = forceSoftware
      ? null
      : canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          preserveDrawingBuffer: false,
          powerPreference: 'high-performance',
        }));
    this.softCanvas = document.getElementById('software');
    if (!gl) {
      this.software = true;
      this.quality = 0;
      this.exposure = 1;
      this.ready = loadSurfaces(this).catch(() => {});
      return;
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software =
      !!info &&
      /swiftshader|llvmpipe|softpipe|software|warp/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    const program = (v, f) => {
      const p = gl.createProgram();
      for (const [type, src] of [
        [gl.VERTEX_SHADER, v],
        [gl.FRAGMENT_SHADER, f],
      ]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const uniforms = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const u = gl.getActiveUniform(p, i),
          key = u.name.replace('[0]', ''),
          loc = gl.getUniformLocation(p, u.name);
        const fn =
          u.type === gl.FLOAT_VEC3
            ? 'uniform3fv'
            : u.type === gl.FLOAT_VEC2
              ? 'uniform2fv'
              : u.type === gl.FLOAT
                ? 'uniform1f'
                : 'uniform1i';
        uniforms[key] = (value) => gl[fn](loc, value);
      }
      return (values, images = {}) => {
        gl.useProgram(p);
        for (const key in values) if (uniforms[key]) uniforms[key](values[key]);
        let n = 0;
        for (const key in images)
          if (uniforms[key]) {
            gl.activeTexture(gl.TEXTURE0 + n);
            gl.bindTexture(gl.TEXTURE_2D, images[key]);
            uniforms[key](n++);
          }
      };
    };
    this.sky = program(fullscreen, skyFrag);
    this.simpleSky = program(fullscreen, simpleSky);
    this.simpleShade = program(geometryVert, simpleFrag);
    this.sunPass = program(shadowVert, shadowFrag);
    this.shade = program(geometryVert, geometryFrag);
    this.effects = program(geometryVert, fxFrag);
    this.bloom = program(fullscreen, bloomFrag);
    this.grade = program(fullscreen, postFrag);
    this.grain = this.texture(512, 512, pixels(), false, true, true);
    this.letters = this.texture(2048, 2048, makeAtlas(), false, true);
    this.quality = quality;
    this.buffers = {};
    this.shadow = this.target(2048, 2048, false, true);
    this.dynamic = new Mesh(32768);
    this.particles = new Mesh();
    this.contact = new Mesh();
    this.exposure = 1;
    this.ready = loadSurfaces(this).catch((e) => console.warn('Procedural materials enabled', e));
  }
  texture(w, h, data = null, depth = false, mips = false, repeat = false) {
    const gl = this.gl,
      t = gl.createTexture(),
      T = gl.TEXTURE_2D;
    gl.bindTexture(T, t);
    if (depth)
      gl.texImage2D(T, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    else if (data && data.width) gl.texImage2D(T, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, data);
    else gl.texImage2D(T, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(T, a, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      T,
      gl.TEXTURE_MIN_FILTER,
      depth ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    );
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, depth ? gl.NEAREST : gl.LINEAR);
    if (mips) gl.generateMipmap(T);
    return t;
  }
  target(w, h, mips = false, shadow = false) {
    const gl = this.gl,
      fb = gl.createFramebuffer(),
      depth = this.texture(w, h, null, true);
    const color = shadow ? null : this.texture(w, h, null, false, mips);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    else {
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    }
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Incomplete WebGL framebuffer');
    return { w, h, color, depth, fb };
  }
  size(w, h) {
    const { gl, canvas } = this;
    w = Math.max(4, w | 0);
    h = Math.max(4, h | 0);
    if (this.main && canvas.width === w && canvas.height === h) return;
    if (gl)
      for (const t of [this.main, this.reflection, this.halo])
        if (t) {
          gl.deleteFramebuffer(t.fb);
          gl.deleteTexture(t.depth);
          gl.deleteTexture(t.color);
        }
    canvas.width = w;
    canvas.height = h;
    if (!gl) {
      this.main = { w, h };
      return;
    }
    this.main = this.target(w, h);
    this.reflection = this.target(w >> 1, h >> 1, true);
    this.halo = this.target(w >> 2, h >> 2, true);
  }
  bind(t) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
    gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }
  upload(name, m, staticMesh = false) {
    const { gl, buffers } = this;
    let entry = buffers[name];
    if (!entry) {
      entry = buffers[name] = { vao: gl.createVertexArray(), bo: gl.createBuffer() };
      gl.bindVertexArray(entry.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, entry.bo);
      let off = 0;
      [3, 3, 2, 3, 1].forEach((n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off);
        off += n * 4;
      });
      gl.bindVertexArray(null);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, entry.bo);
    if (m.len)
      gl.bufferData(
        gl.ARRAY_BUFFER,
        m.arr.subarray(0, m.len),
        staticMesh ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW
      );
    entry.count = m.len / 12;
  }
  draw(name) {
    const gl = this.gl,
      entry = this.buffers[name];
    if (!entry.count) return;
    gl.bindVertexArray(entry.vao);
    gl.drawArrays(gl.TRIANGLES, 0, entry.count);
    gl.bindVertexArray(null);
  }
  bake(map, light) {
    const gl = this.gl,
      m = buildWorld(map, this.equipment);
    this.bakedEquipment = this.equipment;
    this.upload('world', m, true);
    this.fixedLights = m.lights;
    this.map = map;
    const sx = unit(cross(Y, light.sun)),
      sy = unit(cross(light.sun, sx)),
      span = map.length * 0.63;
    this.sunSpace = {
      shadowCenter: [0, 4, map.length / 2],
      shadowX: sx.map((v) => v / span),
      shadowY: sy.map((v) => v / span),
      shadowZ: light.sun.map((v) => -v / 142),
    };
    this.bind(this.shadow);
    gl.enable(gl.DEPTH_TEST);
    this.sunPass(this.sunSpace);
    this.draw('world');
  }
  illuminate(list, eye, n = 14) {
    const d = (a) => (a.pos[0] - eye[0]) ** 2 + (a.pos[1] - eye[1]) ** 2 + (a.pos[2] - eye[2]) ** 2;
    const nearest = list.sort((a, b) => d(a) - d(b)).slice(0, n);
    if (!nearest.length) return { lights: 0 };
    return {
      lights: nearest.length,
      lp: nearest.flatMap((x) => x.pos),
      lc: nearest.flatMap((x) => x.color),
    };
  }
  render(game, view = eyeView(game), showHand = true) {
    const { gl, main, quality, grain, letters, shadow, reflection, halo } = this,
      { p, time, map } = game;
    if (!gl || (!quality && this.software)) {
      if (!this.compat) this.compat = new SoftwareScene(this.softCanvas);
      this.softCanvas.hidden = false;
      return this.compat.render(game, view, showHand, main.w, main.h, this.images, this.exposure);
    }
    this.softCanvas.hidden = true;
    const atmos = atmosphere(map, time),
      cam = camera(view, main.w, main.h);
    if (map !== this.map || this.bakedEquipment !== this.equipment) this.bake(map, atmos);
    const actorsMesh = this.dynamic.reset();
    instruments(actorsMesh, game);
    for (const e of game.enemies) if (e.hp > 0) drone(actorsMesh, e, time);
    this.upload('actors', actorsMesh);
    const lights = [...actorsMesh.lights, ...this.fixedLights];
    if (p.flash && showHand) lights.push({ pos: add(cam.eye, cam.front), color: [1.6, 3.1, 3.8] });
    for (const fx of game.fx)
      if (fx.kind === 'blast')
        lights.push({
          pos: [fx.a.x, fx.a.y, fx.a.z],
          color: [12, 4, 1].map((v) => (v * fx.life) / fx.max),
        });
    const lightCount = quality ? 14 : 4;
    const shade = quality ? this.shade : this.simpleShade;
    const sky = quality ? this.sky : this.simpleSky;
    const waterline = map.voyage && !map.underwater ? -0.64 : 0;
    const wetLens = quality > 1 && showHand && !map.roof && map.chapter !== 2 && map.chapter !== 5 ? 1 : 0;
    const uniforms = {
      waterline,
      wetLens,
      worklight: showHand && map.roof ? 1 : 0,
      ...atmos,
      ...cam,
      ...this.sunSpace,
      ...this.illuminate(lights, cam.eye, lightCount),
      pass: 0,
      quality,
      exposure: this.exposure,
      hurt: showHand ? Math.max(p.damage, clamp((28 - p.health) / 60)) : 0,
      frost: game.flood >= 0 ? clamp(1 - game.flood / 5) : 0,
    };
    const maps = this.surfaces;
    const textures = {
      grain,
      letters,
      shadowTex: shadow.depth,
      mirrorTex: reflection.color,
      plating: maps?.plating || grain,
      plateNormal: maps?.plateNormal || grain,
      blueSheet: maps?.blueSheet || grain,
      blueNormal: maps?.blueNormal || grain,
      chipped: maps?.chipped || grain,
      worn: maps?.worn || grain,
      equipmentColor: maps?.equipmentColor || grain,
      equipmentNormal: maps?.equipmentNormal || grain,
      equipmentMask: maps?.equipmentMask || grain,
    };
    uniforms.useMaps = +!!maps;
    const skyTex = (map.chapter === 5 ? maps?.sunsetSky : maps?.overcast) || grain;
    const world = (settings, mirror) => {
      gl.disable(gl.DEPTH_TEST);
      sky(settings, { grain, skyTex, coastline: maps?.coastline || grain });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      shade(settings, mirror ? { ...textures, mirrorTex: grain } : textures);
      this.draw('world');
      this.draw('actors');
    };
    if (quality && !map.underwater) {
      const flip = (a) => [a[0], -a[1], a[2]];
      this.bind(reflection);
      world(
        {
          ...uniforms,
          pass: 1,
          eye: [cam.eye[0], 2 * waterline - cam.eye[1], cam.eye[2]],
          front: flip(cam.front),
          side: flip(cam.side),
          up: flip(cam.up),
        },
        true
      );
      gl.bindTexture(gl.TEXTURE_2D, reflection.color);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    this.bind(quality ? main : null);
    world(uniforms, false);
    makeEffects(game, view, this.particles.reset(), this.contact.reset(), quality);
    this.upload('fx', this.particles);
    this.upload('contact', this.contact);
    this.effects(uniforms, { grain });
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.draw('contact');
    gl.blendFunc(gl.ONE, gl.ONE);
    this.draw('fx');
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    if (showHand) {
      this.hand ||= new Mesh(12288);
      const vm = viewTool(p, time, this.hand);
      this.upload('hand', vm);
      const handView = camera({ eye: [0, 0, 0], yaw: 0, pitch: 0, fov: (66 * PI) / 180 }, main.w, main.h);
      if (view.crop) {
        handView.lens[0] *= view.crop;
        handView.lens[1] *= view.crop;
      }
      const handLights = [...vm.lights, { pos: [-0.62, 0.86, -0.32], color: [0.53, 0.61, 0.68] }];
      shade(
        {
          ...uniforms,
          ...handView,
          ...this.illuminate(handLights, [0, 0, 0], lightCount),
          pass: 2,
          sun: [-0.47, 0.74, -0.48],
        },
        textures
      );
      this.draw('hand');
    }
    gl.disable(gl.DEPTH_TEST);
    if (!quality) return cam;
    this.bind(halo);
    this.bloom(uniforms, { imageTex: main.color });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, halo.color);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.bind(null);
    this.grade(uniforms, { grain, imageTex: main.color, zTex: main.depth, glowTex: halo.color });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return cam;
  }
}
function makeEffects(game, view, fx, floor, quality) {
  if (game.map.voyage) return voyageEffects(game, view, fx, quality);
  const { map, p, time } = game,
    rand = rng(617 + map.index);
  const glow = (x, y, z, w, h, c, mat = GLOW, roll = view.roll || 0) => {
    fx.local(x, y, z, view.yaw, view.pitch, roll, () => fx.plane(0, 0, 0, w, h, c, mat));
  };
  const shadow = (x, y, z, w, h, c = 0xffffff) => {
    floor.local(x, y, z, 0, PI / 2, 0, () => floor.plane(0, 0, 0, w, h, c, SOOT));
  };
  glassEffects(game, view, floor, glow);
  if (map.beacon) {
    const { x, z, top } = map.beacon,
      rel = Math.atan2(view.eye[0] - x, view.eye[2] - z);
    const active = map.index !== 23 || game.open;
    const facing = abs(cos(time * 0.62 + 1 - rel));
    const tint = map.index === 23 ? teal : 0xffb966;
    if (active) {
      glow(x + 2.49 * sin(rel), top + 1.81, z + 2.49 * cos(rel), 13, 9, shade(tint, facing ** 19));
      for (let i = 0; i < 18; i++) {
        const t = 1 + i * 0.89,
          c = 0.079 * (1 - i / 18);
        const a = time * 0.62 + 1;
        for (const s of [-1, 1])
          glow(
            x + s * t * sin(a),
            top + 1.8,
            z + s * t * cos(a),
            3.69 + t * 0.27,
            2 + t * 0.18,
            shade(tint, c)
          );
      }
    }
  }
  if (map.index === 23)
    for (let i = 0; i < 13; i++) {
      if (game.goal * 4 + (game.open ? 1 : 0) <= i) continue;
      for (const s of [-1, 1]) glow(s * 3.68, 0.36, map.length - 2 - i * 2.18, 1.23, 0.91, teal);
    }
  for (const b of map.blocks) shadow(b.x, 0.026, b.z, b.w * 1.65, b.d * 1.59);
  for (const e of game.enemies) {
    if (e.hp <= 0) continue;
    shadow(e.x, 0.026, e.z, e.r * 3.6, e.r * 3.6);
    const at = along(e, dir(e.yaw, 0), e.boss ? 2.19 : e.type === 3 ? 0.98 : 0.74);
    const r = e.boss ? 3 : 0.93;
    glow(at.x, at.y + 0.061, at.z, r * 1.74, r * 1.48, e.shield ? 0x47cfff : e.stun > 0 ? teal : red);
    if (e.shield) {
      fx.local(e.x, e.y, e.z, e.yaw, 0, 0, () => {
        const light = 0x1d9de1;
        for (let j = 0; j < 30; j++) {
          const a = (j * TAU) / 30 + time * 0.57;
          fx.local(0, 0, 0, 0, 0, a, () => {
            fx.box(0, 2.91, 2.84, 0.53, 0.029, 0.041, light);
            if (j % 3 === 0) fx.box(0, 2.71, 2.84, 0.046, 0.32, 0.047, light);
          });
        }
      });
    }
    if (e.wind) {
      glow(at.x, at.y, at.z, r * 4.3, r * 0.3, amber);
      if (e.type === 2) fx.beam([e.x, e.y, e.z], [p.x, p.y - 0.3, p.z], 0.025, 0.025, red);
    }
  }
  for (const a of game.spawns) if (a.time - time < 1.18) glow(a.x, a.y, a.z, 1.62, 4.5, red);
  for (const q of game.bolts) {
    glow(q.x, q.y, q.z, q.r * 9, q.r * 9, 0xff521b);
    glow(q.x, q.y, q.z, q.r * 3.2, q.r * 3.2, 0xffd89b);
    const b = along(q, q.v, -0.72);
    fx.beam([q.x, q.y, q.z], [b.x, b.y, b.z], q.r * 0.37, q.r * 0.37, 0xff5718);
  }
  for (const q of game.fx) {
    const { a, b, kind, size } = q,
      s = q.life / q.max;
    if (kind === 'trace') {
      const w = 0.011 * size * s;
      fx.beam([a.x, a.y, a.z], [b.x, b.y, b.z], w, w, 0x73ddff);
      glow(b.x, b.y, b.z, 0.87 * s, 0.87 * s, 0x9de9ff);
    } else if (kind === 'spark') {
      const w = 0.011 * s,
        l = 0.048 * s;
      fx.beam(
        [a.x, a.y, a.z],
        [a.x - l * b.x, a.y - l * b.y, a.z - l * b.z],
        w,
        w,
        q.hue ? teal : 0xff9c32
      );
      glow(a.x, a.y, a.z, size * 3, size * 3, amber);
    } else {
      const r = size * (1 - s) * 5 + 0.3;
      glow(a.x, a.y, a.z, r * 1.27, r, shade(0xff5e14, s));
      glow(a.x, a.y, a.z, r * 0.6, r * 0.5, shade(0xffefd0, s));
      glow(a.x, a.y, a.z, r * 2, r * 0.26, shade(0xff933a, s));
      const spray = rng(8231),
        age = q.max - q.life;
      for (let i = 0; i < 19; i++) {
        const u = spray() * TAU,
          v = spray() * 1.74 + 0.37;
        const x = a.x + cos(u) * age * v,
          y = a.y + (spray() - 0.32) * r * 0.94 + age * 0.63,
          z = a.z + sin(u) * age * v;
        const radius = (0.14 + spray() * 0.71) * Math.sqrt(r) * size;
        glow(x, y, z, radius, radius * (0.7 + spray() * 0.83), shade(i % 3 ? 0xff8426 : 0xfadd75, s * s));
      }
    }
  }
  if (p.pulse > 2) {
    const radius = (4 - p.pulse) * 14;
    for (let k = 0; k < 54; k++)
      fx.local(p.x, 0.055, p.z, (k * TAU) / 54, 0, 0, () =>
        fx.box(0, 0, radius, radius * 0.087, 0.09, 0.04, teal)
      );
  }
  if (game.flood >= 0) {
    const h = 0.082 + clamp(1 - game.flood / 10) * 1.09;
    floor.local(0, h, map.length * 0.5, 0, PI / 2, 0, () =>
      floor.plane(0, 0, 0, map.width, map.length, 0x49737f, FLOOD)
    );
    for (let k = 0; k < 44; k++) {
      const age = (rand() + time * 0.74) % 1;
      const x = (k % 2 ? -1 : 1) * (map.width * 0.5 - 2.1 * age);
      glow(x, h + 1.08 * sin(age * PI), rand() * map.length, 2.4, 2.64, 0x517b84, STEAM);
    }
    for (let k = 2; k < map.length; k += 7) {
      const flash = 0.35 + 0.65 * sin(time * 6 - k) ** 2;
      for (const sign of [-1, 1])
        glow(sign * (map.width * 0.5 - 0.42), 2, k, 2.54, 1.67, shade(red, flash));
    }
  }
  for (const a of game.scars)
    floor.local(a.x, a.y, a.z, view.yaw, view.pitch, 0, () =>
      floor.plane(0, 0, 0, 0.118, 0.118, black, SOOT)
    );
  const [x, y, z] = view.eye,
    interior = map.roof > 0,
    flakes = map.chapter === 2;
  if (quality && interior) {
    // Vapour escapes from alternate vents, with different cycles along the hall.
    for (let k = 0; k < 5; k++) {
      const dir = k % 2 ? 1 : -1,
        ox = dir * (map.width / 2 - 0.49),
        oz = 9.6 + k * 21;
      if (abs(z - oz) > 34) continue;
      for (let j = 0; j < 8; j++) {
        const s = (time * 0.42 + j * 0.125 + 0.14 * k) % 1;
        const w = 0.4 + s * 3.3;
        glow(
          ox - dir * s * 3.67,
          0.7 + s * s * 2.85,
          oz + sin(time + j) * 0.29,
          w * 1.28,
          w,
          shade(0x445860, 1 - s),
          STEAM
        );
      }
    }
  }
  if (quality && !interior && !flakes && map.chapter !== 5 && game.flood < 0) {
    for (let i = 0; i < 145; i++) {
      const dx = rand() * 15 - 7.5,
        dz = rand() * 15 - 7.5,
        age = (rand() + time * 2.7) % 1;
      const radius = 0.043 + 0.28 * age;
      fx.local(x + dx, 0.043, z + dz, 0, PI / 2, 0, () =>
        fx.plane(0, 0, 0, radius, radius, shade(0x627584, 1 - age), RIPPLE)
      );
    }
  }
  const count = (quality ? 1 : 0.44) * (interior ? 84 : flakes ? 620 : map.chapter === 5 ? 88 : 420);
  for (let i = 0; i < count; i++) {
    const span = interior ? 14 : 24;
    const phase = (a, range) => ((a % range) + range) % range;
    const dx = phase(rand() * span + time * (interior ? 0.067 : flakes ? 2.3 : 4.4) - x, span) - span / 2;
    const dz = phase(rand() * span - time * 0.61 - z, span) - span / 2;
    const dy = phase(rand() * 11 - time * (interior ? 0.19 : flakes ? 2 : 15) - y, 11) - 5.5;
    if (y + dy < 0.05 || dx * dx + dy * dy + dz * dz < 0.31) continue;
    const w = 0.012 + rand() * (flakes ? 0.024 : 0.014);
    glow(
      x + dx,
      y + dy,
      z + dz,
      w,
      interior ? w : flakes ? w * 1.55 : 0.46,
      interior ? 0x6b807c : flakes ? 0xbfcad4 : 0x40555c,
      DUST,
      0.28 * cos(view.yaw)
    );
  }
}
