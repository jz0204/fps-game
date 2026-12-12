'use strict';
// A CPU path for virtual desktops or browsers without WebGL. It consumes the
// same meshes and camera as the GPU path. No game logic or collision is skipped.
class SoftwareScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    this.moving = new Mesh(32768, true);
    this.hand = new Mesh(12288);
    this.cameraCache = null;
    this.fx = new Mesh();
    this.floor = new Mesh();
    this.points = Array.from({ length: 5 }, () => ({ x: 0, y: 0, z: 0, u: 0, v: 0 }));
    this.poly = [];
    this.color = [0, 0, 0];
    this.atlas = this.read(makeAtlas(), 1024, 1024);
  }
  read(source, w, h) {
    if (!source) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  }
  load(images) {
    // Only the lower resolution base colour maps are needed on this path.
    this.tiles = [];
    this.skylines = [];
    this.skies = null;
    this.cameraCache = null;
    if (!images) return;
    try {
      const steel = this.read(images.blueSheet, 256, 256),
        rock = this.read(images.worn, 256, 256);
      for (const mat of [PAINT, FLUTE, RUBBER, STEEL]) this.tiles[mat] = steel;
      this.tiles[STONE] = this.tiles[ROCK] = rock;
      this.tiles[DECK] = this.read(images.plating, 256, 256);
      this.equipmentTexture = this.read(images.equipmentColor, 1024, 1024);
      this.snow = this.read(images.coastline, 1024, 512);
      this.skies = [this.read(images.overcast, 1024, 512), this.read(images.sunsetSky, 1024, 512)];
    } catch {
      this.tiles = [];
    }
  }
  render(game, view, showHand, w, h, images, exposure) {
    const { time, map, p } = game,
      cam = camera(view, w, h),
      light = atmosphere(map, time);
    if (!this.tiles || images !== this.images) {
      this.images = images;
      this.load(images);
    }
    if (!this.depth || w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.image = this.ctx.createImageData(w, h);
      this.depth = new Float32Array(w * h);
      this.width = w;
      this.height = h;
      this.pixels = this.image.data;
      this.pixels.fill(255);
      this.packed = new Uint32Array(this.pixels.buffer);
      this.stillDepth = new Float32Array(w * h);
      this.stillColor = new Uint32Array(w * h);
      this.cameraCache = null;
    }
    if (map !== this.map || images?.equipment !== this.equipment) {
      this.map = map;
      this.equipment = images?.equipment;
      this.geometry = buildWorld(map, this.equipment, true);
      this.cameraCache = null;
      this.group(this.geometry);
      this.deck = this.deckLighting(map, this.geometry, light);
    }
    this.depth.fill(0);
    this.density = light.density;
    if (this.exposure !== exposure) this.skylines = [];
    this.exposure = exposure;
    this.fog = light.haze.map((v) => this.tone(v * exposure));
    const moving = this.moving.reset();
    instruments(moving, game);
    for (const e of game.enemies) {
      if (e.hp <= 0) continue;
      // Large machines can extend beyond the centre hit volume. Use a
      // conservative sphere so the silhouette remains visible at screen edges.
      const x = e.x - cam.eye[0],
        y = e.y - cam.eye[1],
        z = e.z - cam.eye[2],
        r = e.boss ? 7 : 2;
      const dot = (v) => x * v[0] + y * v[1] + z * v[2],
        depth = dot(cam.front);
      if (depth < -r || abs(dot(cam.side)) * cam.lens[0] > depth + r * Math.hypot(1, cam.lens[0])) continue;
      drone(moving, e, time);
    }
    const lights = moving.lights.concat(this.geometry.lights);
    const d2 = ({ pos: [x, y, z] }) =>
      (x - cam.eye[0]) ** 2 + (y - cam.eye[1]) ** 2 + (z - cam.eye[2]) ** 2;
    this.lights = lights.sort((a, b) => d2(a) - d2(b)).slice(0, 6);
    // Reuse only the fixed architecture when the camera is stationary.
    // Characters, shutters, precipitation, particles and HUD always advance.
    const sameView = showHand && p.speed < 0.02;
    const key = sameView
      ? [...view.eye, view.yaw, view.pitch, view.roll, view.fov, exposure, light.storm].map((v) =>
          Math.round((v || 0) * 10000)
        )
      : null;
    const cached = this.cameraCache;
    if (key && cached && time - cached.time < 0.45 && key.every((v, i) => v === cached.key[i])) {
      this.depth.set(this.stillDepth);
      this.packed.set(this.stillColor);
    } else {
      this.draw(this.geometry, cam, light, 0);
      this.background(cam, light, map.chapter === 5);
      if (key) {
        this.cameraCache = { key, time };
        this.stillDepth.set(this.depth);
        this.stillColor.set(this.packed);
      } else this.cameraCache = null;
    }
    this.draw(moving, cam, light, 0);
    makeEffects(game, view, this.fx.reset(), this.floor.reset(), 0);
    this.draw(this.floor, cam, light, 1);
    this.draw(this.fx, cam, light, 1);
    if (showHand) {
      const hand = viewTool(p, time, this.hand);
      const eye = camera({ eye: [0, 0, 0], yaw: 0, pitch: 0, fov: (66 * PI) / 180 }, w, h);
      this.lights = hand.lights.slice(0, 3);
      this.draw(hand, eye, { ...light, sun: [-0.47, 0.74, -0.48], ambient: [0.27, 0.38, 0.48] }, 2);
    }
    this.ctx.putImageData(this.image, 0, 0);
    const hurt = showHand ? Math.max(p.damage, clamp((28 - p.health) / 60)) : 0;
    if (hurt > 0.01 || game.flood >= 0) {
      const border = this.ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.22, w * 0.5, h * 0.5, w * 0.58);
      border.addColorStop(0, 'transparent');
      border.addColorStop(1, hurt > 0.01 ? 'rgba(186,24,6,' + hurt + ')' : 'rgba(90,179,237,.34)');
      this.ctx.fillStyle = border;
      this.ctx.fillRect(0, 0, w, h);
    }
    return cam;
  }
  tone(v) {
    return 255 * Math.sqrt(Math.min(1, (v * (2.3 * v + 0.053)) / (v * (2.38 * v + 0.62) + 0.17)));
  }
  // Consecutive triangles normally belong to the same fixture. A sphere around
  // each batch lets us skip off-screen parts of the station before transformation.
  group(mesh) {
    const groups = [],
      a = mesh.arr;
    for (let start = 0; start < mesh.len; start += 48 * 36) {
      const end = Math.min(mesh.len, start + 48 * 36);
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity;
      for (let i = start; i < end; i += 12) {
        x0 = Math.min(x0, a[i]);
        y0 = Math.min(y0, a[i + 1]);
        z0 = Math.min(z0, a[i + 2]);
        x1 = Math.max(x1, a[i]);
        y1 = Math.max(y1, a[i + 1]);
        z1 = Math.max(z1, a[i + 2]);
      }
      groups.push({
        start,
        end,
        x: (x0 + x1) * 0.5,
        y: (y0 + y1) * 0.5,
        z: (z0 + z1) * 0.5,
        r: 0.5 * Math.hypot(x1 - x0, y1 - y0, z1 - z0),
      });
    }
    mesh.groups = groups;
  }
  // Bake a top-down light map once per area. The deck's UVs are in metres.
  deckLighting(map, mesh, light) {
    if (map.voyage) return null;
    const w = 256,
      h = 640;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.scale(w / map.width, h / map.length);
    ctx.translate(map.width * 0.5, 0);
    ctx.fillStyle = map.roof ? '#a9b6bf' : '#c0c5c9';
    ctx.fillRect(-map.width * 0.5, 0, map.width, map.length);
    const shadow = (x, y, ww, hh, falloff) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(ww, hh);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, 'rgba(0,6,12,' + falloff + ')');
      grad.addColorStop(1, 'rgba(0,6,12,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    for (const b of map.blocks) {
      if (!map.roof) {
        const sx = (-light.sun[0] / light.sun[1]) * b.h,
          sz = (-light.sun[2] / light.sun[1]) * b.h;
        const x1 = b.x - b.w / 2,
          x2 = b.x + b.w / 2,
          z1 = b.z - b.d / 2,
          z2 = b.z + b.d / 2;
        ctx.fillStyle = map.chapter === 5 ? '#06101d5c' : '#09142733';
        const near = sx > 0 ? x1 : x2,
          far = sx > 0 ? x2 : x1;
        ctx.beginPath();
        ctx.moveTo(near, z2);
        ctx.lineTo(near, z1);
        ctx.lineTo(near + sx, z1 + sz);
        ctx.lineTo(far + sx, z1 + sz);
        ctx.lineTo(far + sx, z2 + sz);
        ctx.lineTo(far, z2);
        ctx.closePath();
        ctx.fill();
      }
      shadow(b.x, b.z, 0.93 * b.w + 1.44, 0.89 * b.d + 1.5, 0.63);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const {
      pos: [x, y, z],
      color,
    } of mesh.lights) {
      if (y < 0.1 || abs(x) > map.width * 0.56) continue;
      const r = clamp(0.94 + y * 0.66, 1.8, 7.5),
        grad = ctx.createRadialGradient(x, z, 0, x, z, r);
      const c = color.map((v) => Math.round((1.1 * 255 * v) / (3 + y * y * 0.39)));
      grad.addColorStop(0, 'rgb(' + c.join(',') + ')');
      grad.addColorStop(1, '#000000');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    this.deckX = w / map.width;
    this.deckZ = h / map.length;
    return ctx.getImageData(0, 0, w, h).data;
  }
  // Composite the sky and coastline only once per lighting preset. Interpolate
  // the inverse projection in short spans rather than using trigonometry per pixel.
  panorama(light, dusk) {
    const key = dusk ? 5 : light.sun[0] > 0 ? 2 : 0;
    if (this.skylines[key]) return this.skylines[key];
    const sky = this.skies[+dusk],
      snow = this.snow,
      fog = this.fog;
    const shift = 0.6 - Math.atan2(light.sun[0], light.sun[2]) / TAU;
    const tex = new Uint8ClampedArray(1024 * 512 * 4),
      packed = new Uint32Array(tex.buffer);
    const sy = Math.asin(light.sun[1]);
    for (let x = 0; x < 1024; x++) {
      const yaw = x / 1024,
        dx = angleDiff((yaw + shift - 0.6) * TAU);
      const skyX = ((yaw + shift + 1) * 1024) & 1023;
      const sx = abs(((yaw * 2 + 1.384) % 1) * 2 - 1),
        height = 0.52 + 0.16 * sin(yaw * TAU * 2);
      for (let y = 0; y < 512; y++) {
        const pitch = y * (PI / 1022),
          index = 4 * (x + y * 1024);
        const i = (skyX + (clamp(512 * (0.55 - pitch / PI), 0, 511) | 0) * 1024) * 4;
        const ratio = pitch / height,
          k2 = (((sx * 1023) | 0) + (clamp((1 - ratio) * 511, 0, 511) | 0) * 1024) * 4;
        const blend = clamp(pitch * 4.1),
          alpha = (snow[k2 + 3] / 255) * clamp(ratio * 3) * clamp((1 - ratio) * 22);
        const rr = dx * dx + (pitch - sy) * (pitch - sy);
        const sun = dusk ? 0.67 / (0.014 + rr) + clamp((0.0006 - rr) * 23000) * 9 : 0.45 / (0.027 + rr);
        for (let c = 0; c < 3; c++) {
          const base = lerp(fog[c], sky[i + c] * (0.95 + c * 0.066), blend);
          const tint = dusk ? 1 - c * 0.17 : 0.86 + c * 0.065;
          tex[index + c] =
            lerp(base, snow[k2 + c] * tint, alpha * 0.76) + sun * (dusk ? 1.42 - 0.38 * c : 1);
        }
        tex[index + 3] = 255;
      }
    }
    this.skylines[key] = packed;
    return packed;
  }
  background(cam, light, dusk) {
    const { side: s, up: u, front: f, lens: l } = cam;
    const w = this.width,
      h = this.height,
      px = this.packed,
      z = this.depth;
    if (light.inside || !this.skies?.[+dusk] || !this.snow) {
      const [r, g, b] = this.fog,
        fog = 0xff000000 | (b << 16) | (g << 8) | (r | 0);
      for (let j = 0; j < z.length; j++) if (!z[j]) px[j] = fog;
      return;
    }
    const sky = this.panorama(light, dusk);
    for (let y = 0, idx = 0; y < h; y++, idx += w) {
      const v = (1 - (2 * (y + 0.5)) / h) / l[1];
      const a = (1 / w - 1) / l[0];
      let rx = f[0] + u[0] * v + s[0] * a,
        ry = f[1] + u[1] * v + s[1] * a,
        rz = f[2] + u[2] * v + s[2] * a;
      const dx = (s[0] * 32) / (w * l[0]),
        dy = (s[1] * 32) / (w * l[0]),
        dz = (s[2] * 32) / (w * l[0]);
      let x0 = Math.atan2(rx, rz) * (1024 / TAU),
        y0 = Math.atan2(ry, Math.sqrt(rx * rx + rz * rz)) * (1022 / PI);
      for (let x = 0; x < w; x += 16) {
        rx += dx;
        ry += dy;
        rz += dz;
        const x1 = Math.atan2(rx, rz) * (1024 / TAU),
          y1 = Math.atan2(ry, Math.sqrt(rx * rx + rz * rz)) * (1022 / PI);
        const stepX = (x1 - x0 + (x1 - x0 > 512 ? -1024 : x1 - x0 < -512 ? 1024 : 0)) / 16,
          stepY = (y1 - y0) / 16;
        const end = Math.min(x + 16, w) + idx;
        for (let i = idx + x; i < end; i++, x0 += stepX, y0 += stepY) {
          if (!z[i]) px[i] = sky[((x0 + 1024) & 1023) + (Math.max(0, y0) | 0) * 1024];
        }
        x0 = x1;
        y0 = y1;
      }
    }
  }
  draw(mesh, cam, light, pass) {
    const { side, up, front, lens, eye } = cam;
    const a = mesh.arr,
      cut = 0.045,
      hand = pass === 2,
      blend = pass === 1;
    const halfW = this.width * 0.5,
      halfH = this.height * 0.5,
      sx = lens[0] * halfW,
      sy = lens[1] * halfH;
    const P = this.points,
      poly = this.poly,
      colors = this.color,
      lights = this.lights;
    this.pass = pass;
    const groups = mesh.groups;
    const sideScale = Math.hypot(1, lens[0]),
      upScale = Math.hypot(1, lens[1]);
    for (let ix = 0; ix < (groups ? groups.length : 1); ix++) {
      const group = groups?.[ix];
      if (group) {
        const x = group.x - eye[0],
          y = group.y - eye[1],
          z = group.z - eye[2];
        const depth = x * front[0] + y * front[1] + z * front[2];
        if (
          depth + group.r < cut ||
          abs(x * side[0] + y * side[1] + z * side[2]) * lens[0] > depth + group.r * sideScale ||
          abs(x * up[0] + y * up[1] + z * up[2]) * lens[1] > depth + group.r * upScale
        )
          continue;
      }
      const end = group ? group.end : mesh.len;
      for (let i = group ? group.start : 0; i < end; i += 36) {
        const nx = a[i + 3],
          ny = a[i + 4],
          nz = a[i + 5],
          mat = a[i + 11];
        if (
          !blend &&
          mat !== TEXT &&
          (a[i] - eye[0]) * nx + (a[i + 1] - eye[1]) * ny + (a[i + 2] - eye[2]) * nz > 0.01
        )
          continue;
        let code = 31,
          behind = false;
        for (let n = 0; n < 3; n++) {
          const j = i + n * 12,
            q = P[n];
          const dx = a[j] - eye[0],
            dy = a[j + 1] - eye[1],
            dz = a[j + 2] - eye[2];
          const z = (q.z = dx * front[0] + dy * front[1] + dz * front[2]);
          const x = (q.x = (dx * side[0] + dy * side[1] + dz * side[2]) * sx);
          const y = (q.y = -(dx * up[0] + dy * up[1] + dz * up[2]) * sy);
          q.u = a[j + 6];
          q.v = a[j + 7];
          code &=
            (z < cut ? 1 : 0) |
            (x < -halfW * z ? 2 : 0) |
            (x > halfW * z ? 4 : 0) |
            (y < -halfH * z ? 8 : 0) |
            (y > halfH * z ? 16 : 0);
          if (z < cut) behind = true;
        }
        if (code) continue;
        let count = 0;
        if (behind) {
          // Clip the triangle in camera space before dividing by depth.
          let added = 3,
            prev = P[2];
          for (let n = 0; n < 3; n++) {
            const q = P[n];
            if (prev.z < cut !== q.z < cut) {
              const r = P[added++],
                t = (cut - prev.z) / (q.z - prev.z);
              r.x = lerp(prev.x, q.x, t);
              r.y = lerp(prev.y, q.y, t);
              r.z = cut;
              r.u = lerp(prev.u, q.u, t);
              r.v = lerp(prev.v, q.v, t);
              poly[count++] = r;
            }
            if (q.z >= cut) poly[count++] = q;
            prev = q;
          }
        } else {
          poly[0] = P[0];
          poly[1] = P[1];
          poly[2] = P[2];
          count = 3;
        }
        const scale =
          mat === TEXT || mat === EQUIPMENT
            ? 1024
            : blend
              ? 1
              : mat === DECK
                ? 26.55
                : hand
                  ? 249
                  : mat === STONE
                    ? 17
                    : 55;
        for (let n = 0; n < count; n++) {
          const q = poly[n],
            inv = (q.z = 1 / q.z);
          q.x = halfW + q.x * inv;
          q.y = halfH + q.y * inv;
          q.u *= scale * inv;
          q.v *= (mat === DECK ? 16.55 : scale) * inv;
        }
        const b = poly[0],
          c = poly[1],
          d = poly[2];
        if (count === 3 && abs((c.x - b.x) * (d.y - b.y) - (d.x - b.x) * (c.y - b.y)) < 0.37) continue;
        if (blend) {
          for (let j = 0; j < 3; j++) colors[j] = a[i + 8 + j] * 235;
        } else {
          const nl = Math.max(0, nx * light.sun[0] + ny * light.sun[1] + nz * light.sun[2]);
          const emit = mat === LIT || mat === HOT || mat === LAMP;
          const sky = 0.71 + ny * 0.33;
          for (let j = 0; j < 3; j++)
            colors[j] =
              light.ambient[j] * sky +
              light.key[j] * nl * 0.52 +
              (mat === OCEAN ? 1.11 : mat === GLASS || mat === CULTURE ? 0.46 : 0.066);
          if (!emit && mat !== DECK) {
            const mx = (a[i] + a[i + 12] + a[i + 24]) / 3,
              my = (a[i + 1] + a[i + 13] + a[i + 25]) / 3,
              mz = (a[i + 2] + a[i + 14] + a[i + 26]) / 3;
            for (let j = 0; j < lights.length; j++) {
              const pos = lights[j].pos;
              const x = pos[0] - mx,
                y = pos[1] - my,
                z = pos[2] - mz,
                dd = x * x + y * y + z * z;
              if (dd > 128) continue;
              const gain =
                (1.52 * Math.max(0, (nx * x + ny * y + nz * z) / Math.sqrt(0.1 + dd) + 0.14)) / (0.91 + dd);
              const col = lights[j].color;
              colors[0] += gain * col[0];
              colors[1] += gain * col[1];
              colors[2] += gain * col[2];
            }
          }
          for (let j = 0; j < 3; j++) {
            const paint = a[i + 8 + j];
            colors[j] = this.tone(this.exposure * paint * paint * (emit ? 3.82 : colors[j]));
          }
        }
        this.triangle(b, c, d, mat);
        if (count === 4) this.triangle(b, d, poly[3], mat);
      }
    }
  }
  triangle(a, b, c, mat) {
    if (b.y < a.y) {
      const t = b;
      b = a;
      a = t;
    }
    if (c.y < a.y) {
      const t = c;
      c = a;
      a = t;
    }
    if (c.y < b.y) {
      const t = c;
      c = b;
      b = t;
    }
    const height = c.y - a.y;
    if (height < 0.00001) return;
    const ay = Math.max(0, Math.ceil(a.y - 0.5)),
      by = Math.min(this.height, Math.ceil(c.y - 0.5));
    if (ay >= by) return;
    const dy = b.y - a.y,
      long = (c.x - a.x) / height,
      offset = b.x - a.x - dy * long;
    if (abs(offset) < 0.0001) return;
    const before = (b.x - a.x) / (dy || 1),
      after = (c.x - b.x) / (c.y - b.y || 1);
    const zy = (c.z - a.z) / height,
      uy = (c.u - a.u) / height,
      vy = (c.v - a.v) / height;
    const zx = (b.z - a.z - zy * dy) / offset,
      ux = (b.u - a.u - uy * dy) / offset,
      vx = (b.v - a.v - vy * dy) / offset;
    const zbuf = this.depth,
      px = this.pixels,
      tile = this.tiles[mat],
      fog = this.fog;
    const r = this.color[0],
      g = this.color[1],
      bl = this.color[2];
    const bias = this.pass === 2 ? 25 : 0,
      den = bias ? 0 : this.density;
    for (let y = ay; y < by; y++) {
      const d = y + 0.5 - a.y,
        x0 = a.x + d * long,
        x1 = d < dy ? a.x + d * before : b.x + (d - dy) * after;
      const first = Math.max(0, Math.ceil(Math.min(x0, x1) - 0.5)),
        end = Math.min(this.width, Math.ceil(Math.max(x0, x1) - 0.5));
      const left = first + 0.5 - x0;
      let z = a.z + d * zy + zx * left,
        u = a.u + d * uy + ux * left,
        v = a.v + d * vy + vx * left;
      for (let x = first, idx = y * this.width + x; x < end; x++, idx++, z += zx, u += ux, v += vx) {
        if (z + bias <= zbuf[idx]) continue;
        const k = idx * 4,
          recip = 1 / z;
        if (this.pass === 1) {
          const dx = u * recip - 0.5,
            dy = v * recip - 0.5,
            rr = dx * dx + dy * dy;
          if (mat === PANE) {
            px[k] = px[k] * 0.78 + r * 0.17;
            px[k + 1] = px[k + 1] * 0.78 + g * 0.19;
            px[k + 2] = px[k + 2] * 0.78 + bl * 0.2;
          } else if (mat === FLOOD) {
            const wave = (x * 109 + y * 47) & 15;
            px[k] = px[k] * 0.52 + 30 + wave;
            px[k + 1] = px[k + 1] * 0.52 + 56 + wave;
            px[k + 2] = px[k + 2] * 0.52 + 70 + wave;
          } else if (mat === SOOT) {
            const alpha = 1 - 0.24 * Math.max(0, 1 - rr * 4) ** 3;
            px[k] *= alpha;
            px[k + 1] *= alpha;
            px[k + 2] *= alpha;
          } else {
            const alpha =
              mat === GLOW || mat === DUST || mat === STEAM
                ? Math.max(0, 1 - rr * 4) ** 3 * (mat === DUST ? 0.38 : 0.51)
                : 1;
            px[k] += r * alpha;
            px[k + 1] += g * alpha;
            px[k + 2] += bl * alpha;
          }
          continue;
        }
        if (mat === TEXT && this.atlas[(((u * recip) & 1023) + ((v * recip) & 1023) * 1024) * 4 + 3] < 100)
          continue;
        zbuf[idx] = z + bias;
        let value = 1;
        if (tile) {
          const chan = tile[(((u * recip) & 255) + ((v * recip) & 255) * 256) * 4 + 1];
          value = 0.69 + 0.00425 * chan;
        }
        const haze = den / (z + den),
          gain = value * (1 - haze);
        if (mat === DECK && this.deck) {
          const j =
            (((u * recip * (this.deckX / 26.55)) & 255) +
              256 * Math.min(639, (v * recip * (this.deckZ / 16.55)) | 0)) *
            4;
          const wet = Math.max(0, (value - 1) * 86);
          px[k] = ((this.deck[j] * r) / 190 + wet) * gain + fog[0] * haze;
          px[k + 1] = ((this.deck[j + 1] * g) / 190 + wet) * gain + fog[1] * haze;
          px[k + 2] = ((this.deck[j + 2] * bl) / 190 + wet) * gain + fog[2] * haze;
          continue;
        }
        if (mat === EQUIPMENT && this.equipmentTexture) {
          const j = (((u * recip) & 1023) + ((v * recip) & 1023) * 1024) * 4;
          px[k] = (this.equipmentTexture[j] * r * gain) / 226 + fog[0] * haze;
          px[k + 1] = (this.equipmentTexture[j + 1] * g * gain) / 226 + fog[1] * haze;
          px[k + 2] = (this.equipmentTexture[j + 2] * bl * gain) / 226 + fog[2] * haze;
          continue;
        }
        px[k] = r * gain + fog[0] * haze;
        px[k + 1] = g * gain + fog[1] * haze;
        px[k + 2] = bl * gain + fog[2] * haze;
      }
    }
  }
}
