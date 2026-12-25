// When the panel starts: thousands of grains of light move through a small world, become the time, and leave for the page.
// Everything is worked out on the graphics card from the clock alone, so a slow moment never makes it jump.
// Gives back two moments: when the page behind may be shown, and when all is over.
export const STYLES = { line: 0, rain: 1, stars: 2, embers: 3, sea: 4, orbit: 5, sound: 6 }
// The one that goes with a background.
const SUITS = { rain: 'rain', bubbles: 'embers', smoke: 'embers', fire: 'embers', sparks: 'embers', sea: 'sea', pool: 'sea', aurora: 'sea', waves: 'sea', stars: 'stars', mountains: 'stars', moon: 'orbit', planet: 'orbit', earth: 'orbit', sun: 'orbit', hole: 'orbit', sound: 'sound', cover: 'sound' }
export const suits = field => SUITS[field || 'waves'] || 'line'

const LEAVE = 2.5, LAST = 4.05, COUNT = 17000
// The middle of the screen is 0, y goes down and z comes towards you. aim: a place in the digits, and 1 for a grain that stays outside them.
const VERTEX = `#version 300 es
precision highp float;
uniform float T, G; uniform vec2 R; uniform int K; uniform vec3 A, B;
in vec2 q; in vec4 aim, s; out vec3 tint; out vec2 at; out float soft_;
const float TAU = 6.2831853, D = 800.;
float soft(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
float quick(float x) { return 1. - pow(1. - clamp(x, 0., 1.), 4.); }
// Turns like smoke: nothing gathers and nothing thins out.
vec3 flow(vec3 p, float t) { return vec3(sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * .7), sin(p.z * 1.5 + t * 1.1) + sin(p.x * 2.1 + t * .6), sin(p.x * 1.9 - t) + sin(p.y * 2.7 + t * .8)) * .5; }
float swell(vec2 p, float t) { return sin(p.x * .009 + t * 1.9) * 15. + sin(p.x * .017 - p.y * .012 + t * 2.7) * 9. + sin(p.y * .021 + t * 2.2) * 11.; }
float beat(float t) { return exp(-mod(t, .5) * 5.5); }
float bar(float n, float t) { return .06 + (.25 + .75 * beat(t)) * pow(abs(sin(n * 1.37 + floor(t / .5) * 1.9) * cos(n * .41 + t * 1.3)), .8); }

// The world before the time, and around it.
vec3 world(float t) {
  float W = R.x, H = R.y; bool out_ = aim.w > .5;
  if (K == 0) { // Strings that are struck and swing.
    float row = floor(s.y * 9.) - 4., x = (s.x - .5) * W * 1.35 * quick(t / .7), up = smoothstep(.1, .8, t) * exp(-max(0., t - .8) * .35);
    return vec3(x, up * H * (.17 * sin(x * .008 + t * 5. + row * .35) * sin(t * 2.3 + row * .22) + .07 * sin(x * .021 - t * 8. + row)) + row * 3. * up, row * 46. * up);
  }
  if (K == 1) { float h = H * 1.9; return vec3((s.x - .5) * W * 1.7, mod(s.y * h + t * H * (1.7 + s.z * .5), h) - h * .5, -420. + s.w * 760.); }
  if (K == 2) { float go = 700. * t + 1500. * (1. - exp(-t * 1.7)) + 2600. * pow(max(0., t - ${LEAVE.toFixed(2)}), 2.); return vec3((s.x - .5) * W * 2.6, (s.w - .5) * H * 3., mod(s.y * 3200. + go, 3200.) - 2500.); }
  if (K == 3) { float h = H * 1.5, up = mod(s.y * h + t * H * (.35 + .75 * s.z * s.z), h), k = up / h, x = s.x * 2. - 1.; vec3 p = vec3(x * abs(x) * W * (.52 + .2 * k) + sin(up * .012 - t * 3. + s.w * 3.) * 60. * k, H * .62 - up, -260. + s.w * 560.); return p + flow(p / 130., t * 1.9) * (16. + 70. * k); }
  if (K == 4) { vec2 p = vec2((s.x - .5) * W * 2.6, 330. - 1500. * s.y); return vec3(p.x, H * .27 + swell(p, t) * (.35 + .65 * smoothstep(0., .9, t)), p.y); }
  if (K == 5) { float far = H * (.42 + 1.15 * s.y * s.y + .1 * s.z), a = floor(s.x * 3.) * TAU / 3. + far * .0085 + (s.w - .5) * (s.z < .4 ? 6. : 1.3) + t * 260. / far + 2.2 * exp(-t * 1.5); far *= quick(t / 1.3); return vec3(cos(a) * far, sin(a) * far * .36 + (s.z - .5) * 22., sin(a) * far * .93); }
  float n = floor(s.x * 56.), high = bar(n, t) * (out_ && t > 1.2 ? .75 : 1.) * smoothstep(0., .35, t); return vec3((n - 27.5) * W * 1.08 / 56. + (s.w - .5) * W / 95., (floor(s.y * 34.) / 17. - 1. + .03) * high * H * .46, out_ ? -170. : 0.);
}

vec3 place(float t) {
  float W = R.x, H = R.y, wait, rise; vec3 p = world(t), d = aim.xyz; float ax = d.x / W + .5, ay = d.y / H + .5;
  bool out_ = aim.w > .5;
  if (K == 0) { wait = .75 + abs(ax - .5) * .7 + s.z * .2; rise = .8; }
  else if (K == 1) { wait = .55 + (1. - ay) * 1.1 + s.z * .3; rise = .01; }
  else if (K == 2) { wait = .75 + s.z * .4; rise = .85; }
  else if (K == 3) { wait = .6 + (1. - ay) * .6 + s.z * .35; rise = .95; }
  else if (K == 4) { wait = .7 + abs(ax - .5) * .5 + s.z * .25; rise = .85; }
  else if (K == 5) { wait = .75 + s.w * .4; rise = .95; }
  else { wait = 1.0 + s.z * .06 + abs(ax - .5) * .25; rise = .5; }
  if (!out_) {
    float e = soft((t - wait) / rise), mid = e * (1. - e) * 4.;
    if (K == 1) { // Drops that land in the digits, and bounce a little.
      float late = t - wait; p = late < 0. ? vec3(d.x, d.y + late * H * 1.9, d.z * 3.) : d - vec3(-(s.x - .5) * 26. * (1. - exp(-late * 9.)) * exp(-late * 5.), 24. * s.w * sin(min(late * 13., 3.1416)) * exp(-late * 4.), 0.);
    } else p = mix(p, d, e) + flow(p / 170., t * 2.) * mid * H * .1;
    if (K == 5) { float a = mid * .9; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; }
    // The time is never quite still.
    p += flow(d / 95., t * 2.1) * e * vec3(1.6, 2.2, 9.);
    float since = t - 1.35;
    if (K == 0) p.y += e * sin(d.x * .045 - t * 21.) * 9. * exp(-abs(d.x / W + .62 - since * 1.25) * 9.);
    if (K == 1 && s.w > .93) { float drip = fract(t * .8 + s.x); p.y += e * drip * drip * H * .5; }
    if (K == 3) p += e * vec3(sin(d.y * .05 + t * 6.), -abs(sin(t * 7. + s.x * TAU)) * 4. * s.w, 0.) * vec3(1.6, 1., 0.);
    if (K == 4) p.y += e * swell(d.xz * 1.2, t) * .3;
    if (K == 6) p *= 1. + e * .05 * beat(t) * vec3(1., 1.8, 6.);
  }
  // How it ends.
  float go = ${LEAVE.toFixed(2)}, f;
  if (K == 0) { f = (t - go - s.z * .1) / 1.1; if (f > 0.) { float a = soft(f / .5), b = max(0., f - .42) / .58; p = mix(p, vec3((s.x - .5) * W * 1.15, sin(p.x * .02 + t * 9.) * 5. * (1. - a), 0.), a); float str = floor(s.y * 14.) - 6.5; p.y += b * b * H * (.13 * str + .16 * sign(str)) + sin(p.x * .011 + str * .7 + t * 6.) * b * H * .07; } }
  else if (K == 1) { float col = sin(aim.x * .11) * .5 + sin(aim.x * .047 + 2.) * .5; f = t - go - .16 - col * .16 - (1. - ay) * .22 - s.z * .1; if (!out_ && f > 0.) p.y += f * f * H * 2.6; }
  else if (K == 2) { f = t - go - s.z * .12; if (!out_ && f > 0.) p.z += f * f * 1500.; }
  else if (K == 3) { f = t - go - (1. - ay) * .55 - ax * .12 + (sin(aim.x * .035) + sin(aim.x * .083 + aim.y * .05)) * .06 - s.z * .08; if (!out_ && f > 0.) p += vec3(0., -f * f * H * 1.1 * (.4 + s.w), f * 160.) + flow(p / 120., t * 2.4) * 95. * f; }
  else if (K == 4) { f = t - go - abs(ax - .5) * .3 - s.z * .1; if (!out_ && f > 0.) { vec3 w = world(t); p = mix(p, w, soft(f / .75)); } p.y += pow(max(0., t - go - .4), 2.) * H * .75; p.z += pow(max(0., t - go - .3), 2.) * 260.; }
  else if (K == 5) { f = t - go - s.z * .12; if (f > 0.) { if (!out_) p = mix(p, world(t), soft(f / 1.)); p *= 1. + f * f * 1.7; } }
  else { float far = length(p.xy) / W; f = t - go - far * .35; if (f > 0.) p += vec3(normalize(p.xy + vec2(.01)) * (f * f * 1.5 + .07 * sin(min(1., f * 6.) * 3.1416)) * min(1., far * 9.) * H, f * f * 320.); }
  return p;
}
vec3 seen(float t) {
  vec3 p = place(t); float still = 1. - soft((t - ${LEAVE.toFixed(2)}) / .8), a = (.42 * exp(-t * 1.1) - .1 * sin(t * 1.15 - .5)) * still, b = (K == 4 ? .1 : .05 * sin(t * .9)) * still;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz;
  float near = D - p.z; return vec3(p.xy * D / max(near, 60.), near);
}
void main() {
  vec3 now = seen(T), was = seen(T - .018); bool out_ = aim.w > .5;
  float big = D / max(now.z, 60.); vec2 v = now.xy - was.xy; float far = length(v); if (far > R.y * .55 || (K == 1 && v.y < -R.y * .1)) { v = vec2(0.); far = 0.; }
  bool blur = out_ && s.w > .985; float size = G * (out_ ? .75 + 1.5 * s.z * s.z : .85 + .4 * s.w) * clamp(big, .45, 3.2); if (blur) size *= 6.;
  vec2 along = far > .01 ? v / far : vec2(1., 0.), across = vec2(-along.y, along.x); far = min(far, R.y * .3);
  vec2 xy = now.xy + along * (q.x * (size + far) * .5 - far * .5) + across * q.y * size * .5;
  gl_Position = vec4(xy.x / R.x * 2., -xy.y / R.y * 2., 0., now.z < 70. ? 2. : 1.);
  if (now.z < 70.) gl_Position = vec4(2., 2., 2., 1.);
  float in_ = smoothstep(0., .3, T - s.w * .15), gone = 1. - smoothstep(${LEAVE.toFixed(2)} + .55, ${LAST.toFixed(2)} - .15, T);
  float shine = in_ * gone * clamp(1.55 - now.z / 2300., .15, 1.) / (1. + far / size * .28);
  float set = out_ ? 0. : smoothstep(1., 1.9, T) * (1. - smoothstep(${LEAVE.toFixed(2)} + .1, ${LEAVE.toFixed(2)} + .7, T));
  if (K == 3) { float k = mod(s.y * R.y * 1.5 + T * R.y * (.35 + .75 * s.z * s.z), R.y * 1.5) / R.y / 1.5; shine *= mix((.55 + .45 * sin(T * (9. + s.z * 14.) + s.x * 40.)) * 1.9 * exp(-k * 2.4) * smoothstep(0., .05, k), 1., out_ ? 0. : smoothstep(.9, 1.5, T)); }
  if (K == 4 && out_) shine *= .35 + .65 * smoothstep(-14., 24., -swell(vec2(world(T).x, world(T).z), T));
  if (K == 6 && out_) shine *= .4 + .6 * beat(T);
  if (out_) shine *= mix(.95, .42, smoothstep(.9, 1.8, T) * (1. - smoothstep(${LEAVE.toFixed(2)}, ${LEAVE.toFixed(2)} + .4, T)));
  if (K == 2 && !out_) shine /= 1. + 9. * pow(max(0., T - ${LEAVE.toFixed(2)} - .1), 1.5);
  if (blur) shine *= .13;
  // A light goes over the digits while they stand.
  float glint = exp(-pow((aim.x / R.x + aim.y / R.y * .25 + .75 - (T - 1.45) * 1.35) * 7., 2.)) * set;
  tint = mix(A, B, set * (.92 - .9 * glint)) * (shine * (out_ ? 1.15 : .5 + .3 * s.z + .35 * (1. - set)) * (1. + glint * .7)); at = q; soft_ = blur ? 1. : 0.;
}`
const FRAGMENT = `#version 300 es
precision mediump float; in vec3 tint; in vec2 at; in float soft_; out vec4 c;
void main() { float r = length(at); vec3 x = tint * (soft_ > .5 ? smoothstep(1., .75, r) : smoothstep(1.15, .7, r)); c = vec4(x, max(x.r, max(x.g, x.b))); }`

export default function start({ style, picture, text, font, weight, line, color }) {
  const W = innerWidth, H = innerHeight, sharp = Math.min(2, devicePixelRatio || 1), canvas = document.createElement('canvas'), K = STYLES[style] ?? 0
  canvas.width = W * sharp; canvas.height = H * sharp; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:6'
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
  if (!gl) return { shown: Promise.resolve(), over: Promise.resolve() }
  document.body.append(canvas)

  // The digits, picked evenly from what is drawn.
  const fine = 1.5, pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), gw = pen.canvas.width = Math.ceil(W * fine), gh = pen.canvas.height = Math.ceil(H * fine)
  pen.font = `${weight} 100px ${font}`; const wide = pen.measureText(text), high = wide.actualBoundingBoxAscent + wide.actualBoundingBoxDescent
  const size = 100 * Math.min(gw * .66 / wide.width, gh * .5 / high); pen.font = `${weight} ${size}px ${font}`; pen.textAlign = 'center'; pen.fillStyle = '#fff'
  const m = pen.measureText(text); pen.fillText(text, gw / 2, gh / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  const ink = pen.getImageData(0, 0, gw, gh).data, dots = []
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (ink[(y * gw + x) * 4 + 3] > 128) dots.push(y * gw + x)
  if (!dots.length) dots.push((gh >> 1) * gw + (gw >> 1))
  const data = new Float32Array(COUNT * 8), outside = Math.floor(COUNT * .34), inside = COUNT - outside, turn = .618034
  for (let i = 0; i < COUNT; i++) {
    const free = i < outside, d = dots[Math.floor((i * turn % 1) * dots.length)], x = d % gw + Math.random(), y = (d / gw | 0) + Math.random()
    data.set([x / fine - W / 2, y / fine - H / 2, (Math.random() - .5) * 18, free ? 1 : 0, Math.random(), Math.random(), Math.random(), Math.random()], i * 8)
  }
  const rgb = v => { const p = document.createElement('canvas').getContext('2d'); p.fillStyle = v; p.fillRect(0, 0, 1, 1); return p.getImageData(0, 0, 1, 1).data }
  // The strongest color in the picture behind the page, if there is one.
  function strongest() {
    try {
      const p = document.createElement('canvas').getContext('2d'); p.canvas.width = 32; p.canvas.height = 16; p.drawImage(picture, 0, 0, 32, 16)
      const d = p.getImageData(0, 0, 32, 16).data; let best = [0, 0, 0], most = 26
      for (let i = 0; i < d.length; i += 4) { const hi = Math.max(d[i], d[i + 1], d[i + 2]), sat = hi - Math.min(d[i], d[i + 1], d[i + 2]), worth = sat + hi * .3; if (worth > most) { most = worth; best = [d[i], d[i + 1], d[i + 2]].map(x => Math.min(255, x * 230 / hi)) } }
      return most > 26 && best
    } catch {}
  }
  let a = picture && strongest() || rgb(line); const top = Math.max(a[0], a[1], a[2], 1)
  if (top < 225) a = [a[0], a[1], a[2]].map(x => x * 225 / top) // Small grains on black need a bright color.
  const b = rgb(color)

  let show, end; const shown = new Promise(r => show = r), over = new Promise(r => end = r)
  let begun = 0, skip = 0, gone = false
  const finish = () => { if (gone) return; gone = true; canvas.remove(); show(); end(); gl.getExtension('WEBGL_lose_context')?.loseContext() }
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('start', gl.getShaderInfoLog(s)) }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { finish(); return { shown, over } }
  gl.useProgram(program)
  const put = (name, n, stride, offset, each) => { const at = gl.getAttribLocation(program, name); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(at, each) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); put('q', 2, 0, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); put('aim', 4, 32, 0, 1); put('s', 4, 32, 16, 1)
  const u = name => gl.getUniformLocation(program, name), time = u('T')
  // Thin digits get small grains and heavy ones larger, so they are as full.
  gl.uniform1f(u('G'), Math.max(1.4, Math.min(3, 1.5 * Math.sqrt(dots.length / fine / fine / inside)))); gl.uniform2f(u('R'), W, H); gl.uniform1i(u('K'), K)
  gl.uniform3f(u('A'), a[0] / 255, a[1] / 255, a[2] / 255); gl.uniform3f(u('B'), b[0] / 255, b[1] / 255, b[2] / 255)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.viewport(0, 0, canvas.width, canvas.height)

  canvas.addEventListener('pointerdown', e => { e.stopPropagation(); if (!skip) { skip = performance.now(); show(); canvas.style.transition = 'opacity .3s'; canvas.style.opacity = 0; setTimeout(finish, 320) } })
  setTimeout(finish, LAST * 1000 + 2500) // Never in the way, whatever happens.
  function draw(now) {
    if (gone) return
    begun ||= now; const t = (now - begun) / 1000
    if (t > LAST) return finish()
    if (t > LEAVE + .45) show()
    gl.uniform1f(time, t); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT)
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  return { shown, over }
}
