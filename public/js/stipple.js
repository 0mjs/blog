const TAU = Math.PI * 2;
const FLAT = 0.27;
const FLIGHT = 1700;
const LAG = 1050;
const WHOLE = FLIGHT + LAG;
const STRIDE = 12;
const VERTEX = `
attribute vec2 a_from;
attribute vec2 a_rest;
attribute vec2 a_to;
attribute vec2 a_size;
attribute vec2 a_when;
attribute float a_seed;
attribute float a_kind;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_now;
// Where each print stands: its middle (x, y), the height of the ground it lies down on, and its own height
uniform vec4 u_s0;
uniform vec4 u_s1;
uniform vec4 u_s2;
uniform float u_spin;
uniform float u_wave;
uniform float u_melt;
uniform vec4 u_h;
// The clearing each print stands in: its middle and its two radii
uniform vec4 u_hole0;
uniform vec4 u_hole1;
uniform vec4 u_hole2;
uniform vec3 u_ptr;
uniform vec3 u_ink;
uniform vec3 u_light;
uniform vec2 u_tilt;
uniform vec3 u_orb;
varying vec4 v_col;

float inout_(float t) {
  return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
}
float horizon(float x) {
  float k = (x - u_h.x) / u_h.z;
  return u_h.y + u_h.w * (1.0 - sqrt(max(0.0, 1.0 - k * k)));
}
float clearing(vec2 p, vec4 hole) {
  return smoothstep(0.86, 1.12, length((p - hole.xy) / hole.zw));
}
void main() {
  vec2 p;
  float size;
  float alpha = 1.0;
  if (a_kind < 0.5 || a_kind > 3.5) {
    vec4 st = a_kind < 0.5 ? u_s0 : (a_kind < 4.5 ? u_s1 : u_s2);
    // One flight, from where the dot was to its place in the picture now on show
    float e = inout_(clamp((u_time - a_when.x * ${LAG}.0) / ${FLIGHT}.0, 0.0, 1.0));
    float th = mix(a_from.y, a_to.y, e);
    float r = mix(a_from.x, a_to.x, e);
    // In the air it is thrown clear of both pictures, some dots towards the eye and some away from it
    float air = sin(3.14159265 * e);
    float near = (a_when.y - 0.5) * air;
    p = st.xy + (r * vec2(cos(th), sin(th)) + a_rest * air) * (1.0 + near * 0.8);
    size = mix(a_size.x, a_size.y, e) * (1.0 + near * 1.3);
    // 1 in its place, 0 at the height of its flight
    float up = 1.0 - air;
    // A light wind: the picture sways together, more the higher it stands
    float high = clamp((st.z - p.y) / st.w, 0.0, 1.0);
    float gust = sin(u_now * 0.85 + p.y * 0.012 + p.x * 0.006) + 0.35 * sin(u_now * 1.9 + a_seed * 6.2832);
    p.x += gust * (0.4 + 2.1 * high) * up;
    p.y += cos(u_now * 0.6 + p.x * 0.01) * 0.6 * high * up;
    // The print is a shallow relief: heavier dots stand nearer, so it turns a little towards the pointer
    float depth = a_size.y - 0.8;
    p.x = st.x + (p.x - st.x) * (1.0 - 0.05 * abs(u_tilt.x)) + depth * 34.0 * u_tilt.x * up;
    p.y += depth * 16.0 * u_tilt.y * up;
    // Scrolling away takes the print apart: each dot lets go at its own moment and drifts up and out into the sky,
    // further the longer it has been loose, and smaller as it goes
    float loose = smoothstep(a_seed * 0.5, a_seed * 0.5 + 0.5, u_melt);
    vec2 way = normalize(a_rest + vec2(0.001, -0.75 * length(a_rest) - 1.0));
    p += way * st.w * (0.55 + 2.6 * a_when.y) * loose * (0.35 + 0.65 * u_melt);
    p.x += sin(a_seed * 40.0 + u_melt * 5.0) * st.w * 0.12 * loose;
    size *= mix(1.0, 0.55, loose);
  } else if (a_kind > 2.5) {
    // The orb: dots on a sphere, turning, lit from the upper left; only the near side shows
    float ang = u_now * 0.2 + u_tilt.x * 0.7;
    vec3 q = vec3(a_from.x, a_from.y, a_rest.x);
    q = vec3(q.x * cos(ang) + q.z * sin(ang), q.y, -q.x * sin(ang) + q.z * cos(ang));
    q = vec3(q.x, q.y * 0.94 - q.z * 0.34, q.y * 0.34 + q.z * 0.94);
    p = u_orb.xy + q.xy * u_orb.z + u_tilt * 12.0;
    float lit = clamp(dot(q, vec3(-0.46, -0.55, 0.69)), 0.0, 1.0);
    size = a_size.x * (0.3 + 1.25 * lit);
    alpha = smoothstep(-0.05, 0.15, q.z) * (0.12 + 0.88 * lit);
  } else if (a_kind > 1.5) {
    // Stars: a few quiet dots in the sky, drifting and twinkling, each at its own depth
    p = a_from + u_tilt * (3.0 + 10.0 * a_seed);
    p.x += sin(u_now * 0.06 + a_seed * 6.2832) * 6.0;
    float tw = 0.5 + 0.5 * sin(u_now * (0.5 + a_seed * 1.4) + a_seed * 31.0);
    size = a_size.x * (0.75 + 0.45 * tw);
    alpha = (0.18 + 0.62 * tw) * (1.0 - smoothstep(horizon(p.x) - 70.0, horizon(p.x) - 10.0, p.y));
  } else {
    float r = a_from.x;
    // A ripple runs out through the rings when a picture pours into them
    float ripple = exp(-pow((r - u_wave * 430.0) / 80.0, 2.0)) * step(0.0, u_wave) * exp(-u_wave * 0.55);
    r += ripple * 16.0;
    float th = a_from.y + u_spin * a_rest.x;
    p = vec2(u_s0.x + r * cos(th), u_s0.z + r * sin(th) * ${FLAT});
    // Nearer dots are a little larger
    size = a_size.x * (0.8 + 0.45 * clamp((p.y - u_s0.z + 60.0) / 200.0, 0.0, 1.0)) * (1.0 + ripple * 0.5);
    // The spiral runs out at the horizon, and leaves a clearing for each print to stand in
    alpha = smoothstep(horizon(p.x) + 3.0, horizon(p.x) + 26.0, p.y);
    alpha *= clearing(p, u_hole0) * clearing(p, u_hole1) * clearing(p, u_hole2);
  }
  // The pointer parts the dots a little
  vec2 away = p - u_ptr.xy;
  float near = u_ptr.z * (1.0 - smoothstep(0.0, 110.0, length(away)));
  p += normalize(away + vec2(0.0001)) * near * near * 26.0;

  float below = smoothstep(-1.0, 1.0, p.y - horizon(p.x));
  v_col = vec4(mix(u_light, u_ink, below), alpha);
  gl_Position = vec4(p.x / u_res.x * 2.0 - 1.0, 1.0 - p.y / u_res.y * 2.0, 0.0, 1.0);
  gl_PointSize = size * 2.0 * u_dpr + 1.0;
}`;
const FRAGMENT = `
precision mediump float;
varying vec4 v_col;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.3, 0.5, d)) * v_col.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(v_col.rgb * a, a);
}`;
const inout = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
const turn = (from, to, least) => from + ((to - from - least) % TAU + TAU) % TAU + least;
const read = /* @__PURE__ */ new Map();
function points(src, count, tall, bias = 1.15) {
  const key = `${src}|${count}|${tall}|${bias}`;
  let made = read.get(key);
  if (!made) {
    made = sample(src, count, tall, bias);
    read.set(key, made);
    made.catch(() => read.delete(key));
  }
  return made;
}
async function sample(src, count, tall, bias) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  const W = 260, H = Math.round(W * img.naturalHeight / img.naturalWidth);
  const sheet = document.createElement("canvas");
  sheet.width = W;
  sheet.height = H;
  const pen = sheet.getContext("2d", { willReadFrequently: true });
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, W, H);
  pen.drawImage(img, 0, 0, W, H);
  const px = pen.getImageData(0, 0, W, H).data;
  const ink = new Float32Array(W * H);
  const sum = new Float32Array(W * H);
  let total = 0;
  for (let i = 0; i < W * H; i++) {
    const r = px[i * 4] / 255, g = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255;
    const dark = 1 - (0.2126 * r + 0.7152 * g + 0.0722 * b);
    const strong = Math.max(r, g, b) - Math.min(r, g, b);
    const v = clamp(dark * 1.25 + strong * 0.5 - 0.05, 0, 1);
    ink[i] = v;
    total += Math.pow(v, bias);
    sum[i] = total;
  }
  if (total <= 0) throw new Error("nothing painted");
  const raw = new Float32Array(count * 3);
  const xs = new Float32Array(count), ys = new Float32Array(count);
  for (let n = 0; n < count; n++) {
    const want = Math.random() * total;
    let lo = 0, hi = W * H - 1;
    while (lo < hi) {
      const mid = lo + hi >> 1;
      if (sum[mid] < want) lo = mid + 1;
      else hi = mid;
    }
    const x = (lo % W + Math.random()) / W;
    const y = (Math.floor(lo / W) + Math.random()) / W;
    raw[n * 3] = xs[n] = x;
    raw[n * 3 + 1] = ys[n] = y;
    raw[n * 3 + 2] = ink[lo];
  }
  xs.sort();
  ys.sort();
  const at = (a, f) => a[Math.floor((count - 1) * f)];
  const x0 = at(xs, 0.02), x1 = at(xs, 0.98), y0 = at(ys, 0.02), y1 = at(ys, 0.98);
  const scale = 1 / Math.max(x1 - x0, (y1 - y0) / tall, 0.05);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const order = Array.from({ length: count }, (_, n) => n);
  const angle = new Float32Array(count);
  for (let n = 0; n < count; n++) {
    raw[n * 3] = (raw[n * 3] - cx) * scale;
    raw[n * 3 + 1] = (raw[n * 3 + 1] - cy) * scale;
    angle[n] = Math.atan2(raw[n * 3 + 1], raw[n * 3]);
  }
  order.sort((a, b) => angle[a] - angle[b]);
  const sorted = new Float32Array(count * 3);
  order.forEach((from, to) => sorted.set(raw.subarray(from * 3, from * 3 + 3), to * 3));
  return sorted;
}
function createStipple(canvas, ground, stage, colours) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 47.99rem)").matches;
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) {
    canvas.dataset.nogl = "";
    return { show: () => {
    }, destroy: () => {
    } };
  }
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const attribute = (name, size, offset) => {
    const at2 = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at2);
    gl.vertexAttribPointer(at2, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
  };
  attribute("a_from", 2, 0);
  attribute("a_rest", 2, 2);
  attribute("a_to", 2, 4);
  attribute("a_size", 2, 6);
  attribute("a_when", 2, 8);
  attribute("a_seed", 1, 10);
  attribute("a_kind", 1, 11);
  const names = ["u_res", "u_dpr", "u_time", "u_now", "u_s0", "u_s1", "u_s2", "u_spin", "u_wave", "u_melt", "u_h", "u_hole0", "u_hole1", "u_hole2", "u_ptr", "u_ink", "u_light", "u_tilt", "u_orb"];
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.uniform3f(u.u_ink, ...rgb(colours.ink));
  gl.uniform3f(u.u_light, ...rgb(colours.light));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  const stand = (n, kind, tall, wide, bias) => ({ n, first: 0, kind, tall, wide, bias, x: 0, y: 0, disc: 0, box: 0, shown: null });
  const stands = [stand(small ? 8e3 : 16e3, 0, 0.7, 1, 1.15)];
  if (colours.sides && !small) stands.push(stand(12e3, 4, 0.95, 0.72, 2.1), stand(6e3, 5, 0.75, 0.55, 1.4));
  let N = 0;
  for (const st of stands) {
    st.first = N;
    N += st.n;
  }
  const main = stands[0];
  let w = 0, h = 0;
  let ringCount = 0;
  let data = new Float32Array(0);
  let began = -1e9, rippled = 1e12;
  let asked = 0, dead = false;
  let frame = 0, last = 0, clock = Math.random() * 600;
  let seen = true;
  let melt = 0, meltWant = 0;
  const ptr = { x: -999, y: -999, s: 0, want: 0 };
  const tilt = { x: 0, y: 0, wx: 0, wy: 0 };
  const at = (st, i) => (ringCount + st.first + i) * STRIDE;
  function where(st, i, time) {
    const o = at(st, i);
    const e = inout(clamp((time - data[o + 8] * LAG) / FLIGHT, 0, 1));
    const th = mix(data[o + 1], data[o + 5], e);
    const r = mix(data[o], data[o + 4], e);
    const air = Math.sin(Math.PI * e);
    const near = (data[o + 9] - 0.5) * air;
    const x = (r * Math.cos(th) + data[o + 2] * air) * (1 + near * 0.8);
    const y = (r * Math.sin(th) + data[o + 3] * air) * (1 + near * 0.8);
    return [st.x + x, st.y + y, mix(data[o + 6], data[o + 7], e) * (1 + near * 1.3)];
  }
  function aim(st, i, to, n) {
    const o = at(st, i);
    const x = to[n * 3] * st.box, y = to[n * 3 + 1] * st.box;
    data[o + 4] = Math.hypot(x, y);
    data[o + 5] = turn(data[o + 1], Math.atan2(y, x), -Math.PI * 0.4);
    data[o + 7] = (small ? 0.78 : 0.85) * (0.62 + 0.7 * to[n * 3 + 2]) * (st === main ? 1 : 0.74);
  }
  function toss(st, i, far = 1) {
    const o = at(st, i);
    const way = Math.random() * TAU, reach = st.box * (0.14 + 0.62 * Math.random() ** 2) * far;
    data[o + 2] = Math.cos(way) * reach;
    data[o + 3] = Math.sin(way) * reach - st.box * 0.14 * far;
    data[o + 9] = Math.random();
  }
  function upload() {
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  }
  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const g = ground.getBoundingClientRect();
    const hx = g.left + g.width / 2 - rect.left, top = g.top - rect.top;
    const horizon = (x) => top + g.height / 2 * (1 - Math.sqrt(Math.max(0, 1 - ((x - hx) / (g.width / 2)) ** 2)));
    const place = (st, x, box2) => {
      st.box = box2;
      st.x = x;
      st.y = horizon(x) + box2 * st.tall * 0.24;
      st.disc = st.y + box2 * st.tall * 0.43;
    };
    place(main, w / 2, clamp(w * 0.3, 250, 430) * (colours.size ?? 1));
    const between = clamp(w * 0.045, 28, 70);
    for (const [st, way] of [[stands[1], -1], [stands[2], 1]]) {
      if (st) place(st, w / 2 + way * (main.box / 2 + main.box * st.wide / 2 + between), main.box * st.wide);
    }
    gl.uniform2f(u.u_res, w, h);
    gl.uniform1f(u.u_dpr, dpr);
    gl.uniform4f(u.u_h, hx, top, g.width / 2, g.height / 2);
    for (let k = 0; k < 3; k++) {
      const st = stands[k];
      gl.uniform4f(u[`u_s${k}`], st?.x ?? 0, st?.y ?? 0, st?.disc ?? 0, st ? st.box * st.tall : 1);
      if (st) gl.uniform4f(u[`u_hole${k}`], st.x, st.y + st.box * st.tall * 0.04, st.box * 0.58, st.box * st.tall * 0.62);
      else gl.uniform4f(u[`u_hole${k}`], -9999, -9999, 1, 1);
    }
    const box = main.box;
    const r0 = box * 0.6, gap = box * 0.26;
    const far = Math.hypot(w / 2, (h - main.disc) / FLAT) * 1.04;
    const turns = Math.max(0.5, (far - r0) / gap);
    const length = Math.PI * turns * (2 * r0 + gap * turns);
    const rings = Math.round(clamp(length * 0.85, 1500, 26e3));
    const stars = small ? 46 : 130;
    const orb = small ? 0 : 900;
    const orbR = clamp(w * 0.03, 26, 46);
    gl.uniform3f(u.u_orb, w * 0.91, top - orbR - 64, orbR);
    const next = new Float32Array((rings + stars + orb + N) * STRIDE);
    for (let i = 0; i < rings; i++) {
      const o = i * STRIDE;
      const t = (-r0 + Math.sqrt(r0 * r0 + 2 * gap * Math.random() * (r0 * turns + gap * turns * turns / 2))) / gap;
      const r = r0 + gap * t + (Math.random() < 0.16 ? (Math.random() - 0.5) * gap : bell() * gap * 0.16);
      next[o] = r;
      next[o + 1] = TAU * t;
      next[o + 2] = Math.sqrt(r0 / r);
      next[o + 6] = (small ? 0.72 : 0.8) + Math.random() * 0.55;
      next[o + 10] = Math.random();
      next[o + 11] = 1;
    }
    for (let i = 0; i < stars; i++) {
      const o = (rings + i) * STRIDE;
      next[o] = Math.random() * w;
      next[o + 1] = Math.random() * Math.max(60, top + 40);
      next[o + 6] = 0.7 + Math.random() * Math.random() * 1.5;
      next[o + 10] = Math.random();
      next[o + 11] = 2;
    }
    for (let i = 0; i < orb; i++) {
      const o = (rings + stars + i) * STRIDE;
      const y = 1 - 2 * (i + 0.5) / orb, rad = Math.sqrt(1 - y * y), th = i * 2.399963;
      next[o] = rad * Math.cos(th);
      next[o + 1] = y;
      next[o + 2] = rad * Math.sin(th);
      next[o + 6] = 0.95 + Math.random() * 0.25;
      next[o + 10] = Math.random();
      next[o + 11] = 3;
    }
    const fixed = rings + stars + orb;
    if (data.length) next.set(data.subarray(ringCount * STRIDE), fixed * STRIDE);
    data = next;
    ringCount = fixed;
    for (const st of stands) {
      if (!st.shown) continue;
      for (let i = 0; i < st.n; i++) {
        const o = at(st, i);
        aim(st, i, st.shown, i);
        toss(st, i);
        data[o] = data[o + 4];
        data[o + 1] = data[o + 5];
        data[o + 6] = data[o + 7];
      }
      began = -1e9;
    }
    upload();
    kick();
  }
  function draw(now) {
    frame = 0;
    const dt = Math.min(64, now - last);
    last = now;
    const time = now - began;
    if (!still) clock += dt / 1e3;
    ptr.s += (ptr.want - ptr.s) * Math.min(1, dt / 220);
    melt += (meltWant - melt) * Math.min(1, dt / 260);
    gl.uniform1f(u.u_time, time);
    gl.uniform1f(u.u_now, clock);
    gl.uniform1f(u.u_spin, clock * 0.015);
    gl.uniform1f(u.u_wave, clamp((now - rippled) / 1e3, -1, 60));
    gl.uniform1f(u.u_melt, melt);
    tilt.x += (tilt.wx - tilt.x) * Math.min(1, dt / 380);
    tilt.y += (tilt.wy - tilt.y) * Math.min(1, dt / 380);
    gl.uniform2f(u.u_tilt, tilt.x, tilt.y);
    gl.uniform3f(u.u_ptr, ptr.x, ptr.y, ptr.s);
    gl.clear(gl.COLOR_BUFFER_BIT);
    let drawn = 0;
    for (const st of stands) if (st.shown) drawn = st.first + st.n;
    gl.drawArrays(gl.POINTS, 0, ringCount + drawn);
    const settling = time < WHOLE || Math.abs(meltWant - melt) > 2e-3;
    if (seen && !dead && document.visibilityState === "visible" && (!still || settling)) frame = requestAnimationFrame(draw);
  }
  function kick() {
    if (frame || dead) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
  function change(st, to, time) {
    if (!st.shown) {
      for (let i = 0; i < st.n; i++) {
        const o = at(st, i);
        data[o] = st.box * (0.55 + 1.5 * Math.random());
        data[o + 1] = Math.PI * (1 + Math.random());
        data[o + 6] = 0.45;
        data[o + 10] = Math.random();
        data[o + 11] = st.kind;
        toss(st, i, 0.4);
        aim(st, i, to, i);
        data[o + 8] = clamp(0.5 - to[i * 3 + 1] / st.tall, 0, 1) * 0.6 + Math.random() * 0.4;
      }
    } else {
      const n = st.n;
      const order = Array.from({ length: n }, (_, i) => i);
      const angle = new Float32Array(n), reach = new Float32Array(n), across = new Float32Array(n), size = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const [x, y, big] = where(st, i, time);
        angle[i] = Math.atan2(y - st.y, x - st.x);
        reach[i] = Math.hypot(x - st.x, y - st.y);
        across[i] = clamp((x - st.x) / st.box + 0.5, 0, 1);
        size[i] = big;
      }
      order.sort((a, b) => angle[a] - angle[b]);
      const on = Math.round(n * 0.06);
      order.forEach((i, rank) => {
        const o = at(st, i);
        data[o] = reach[i];
        data[o + 1] = angle[i];
        data[o + 6] = size[i];
        data[o + 8] = across[i] * 0.62 + Math.random() * 0.38;
        toss(st, i);
        aim(st, i, to, (rank + on) % n);
      });
    }
    st.shown = to;
  }
  function show(pictures) {
    const token = ++asked;
    if (!pictures[0]) return;
    const wanted = stands.map((st, k) => pictures[k] ? points(pictures[k], st.n, st.tall, st.bias).catch(() => null) : Promise.resolve(null));
    Promise.all(wanted).then((found) => {
      if (dead || token !== asked || !found[0]) return;
      if (!w) layout();
      const now = performance.now();
      const first = !main.shown;
      const time = now - began;
      stands.forEach((st, k) => found[k] && change(st, found[k], time));
      began = now;
      if (!first) rippled = now + 700;
      if (still) began = -1e9;
      upload();
      kick();
    }).catch(() => {
    });
  }
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    ptr.x = e.clientX - rect.left;
    ptr.y = e.clientY - rect.top;
    ptr.want = 1;
    tilt.wx = clamp((ptr.x - w / 2) / (w / 2), -1, 1);
    tilt.wy = clamp((ptr.y - h / 2) / (h / 2), -1, 1);
  };
  const leave = () => {
    ptr.want = 0;
    tilt.wx = tilt.wy = 0;
  };
  const scroll = () => {
    const rect = stage.getBoundingClientRect();
    const gone = clamp(-rect.top / Math.max(1, rect.height), 0, 1);
    const t = clamp((gone - 0.1) / 0.56, 0, 1);
    meltWant = still ? 0 : t * t * (3 - 2 * t);
    kick();
  };
  const watch = new ResizeObserver(layout);
  const sight = new IntersectionObserver(([entry]) => {
    seen = !!entry?.isIntersecting;
    if (seen) kick();
  });
  const wake = () => document.visibilityState === "visible" && kick();
  watch.observe(canvas);
  watch.observe(ground);
  sight.observe(canvas);
  if (!still) {
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
  }
  addEventListener("scroll", scroll, { passive: true });
  document.addEventListener("visibilitychange", wake);
  layout();
  scroll();
  return {
    show,
    destroy() {
      dead = true;
      cancelAnimationFrame(frame);
      watch.disconnect();
      sight.disconnect();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", wake);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}
export {
  createStipple,
  points
};
