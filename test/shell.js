// Browser contract checks for UI logic only. Real WebGL compilation is tested separately when a browser is available.
function check(ok, why) {
  if (!ok) throw Error(why);
}
const listeners = {},
  events = (name, f) => {
    listeners[name] = f;
  },
  nodes = {},
  storage = {};
const matchMedia = () => ({ matches: false }),
  innerWidth = 1280,
  innerHeight = 720,
  window = { addEventListener: events, devicePixelRatio: 1 };
const localStorage = { getItem: (k) => storage[k], setItem: (k, v) => (storage[k] = v) };
let nextFrame,
  uploads = 0,
  draws = 0,
  types = 0;
function requestAnimationFrame(cb) {
  nextFrame = cb;
}
function Option() {}
const noop = () => {};
const glMock = new Proxy(
  {
    createShader: () => ({}),
    createProgram: () => ({}),
    getShaderParameter: () => true,
    getProgramParameter: (p, k) => (k === 'LINK_STATUS' ? true : 0),
    createVertexArray: () => ({}),
    createFramebuffer: () => ({}),
    createBuffer: () => ({}),
    createTexture: () => ({}),
    checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
    drawArrays: (t, start, n) => {
      check(n % 3 === 0 && n > 0, 'invalid triangles');
      draws++;
    },
    bufferData: (target, data) => {
      check(data.every(Number.isFinite), 'invalid geometry');
      uploads++;
    },
  },
  { get: (o, k) => (k in o ? o[k] : k.toUpperCase() === k ? k : noop) }
);
const canvasMock = new Proxy(
  {
    canvas: { width: 1280, height: 720 },
    measureText: (s) => ({ width: s.length * 9 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    fillText: (str, x, y) => {
      check(isFinite(x + y), 'NaN text');
      types++;
    },
  },
  { get: (o, k) => (k in o ? o[k] : noop) }
);
function node(tag = '') {
  const n = {
    tag,
    getContext: (key) => (key === 'webgl2' ? glMock : canvasMock),
    hidden: true,
    width: 2,
    height: 2,
    children: [],
    style: {},
    add: noop,
    addEventListener: noop,
    setAttribute: noop,
    querySelectorAll: () => [],
    firstElementChild: { style: {} },
    append(...q) {
      this.children.push(...q);
    },
    appendChild(...q) {
      this.children.push(...q);
    },
    set innerHTML(v) {
      this.html = v;
      this.children.length = 0;
    },
  };
  return n;
}
const document = {
  documentElement: node(),
  querySelectorAll: () => [],
  createElement: node,
  getElementById: (k) => (nodes[k] ||= node(k)),
  addEventListener: events,
  body: node(),
};
