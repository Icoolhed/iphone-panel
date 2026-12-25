// The light behind the pages, either in large square dots or smooth. It moves with the computer's load, answer a touch and follow a swipe.
const vertex = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }'
const fragment = `
precision highp float;
uniform vec2 size; uniform float t, energy, pull, sway, level, fall; uniform int mode; uniform vec3 color, bg, taps[4]; uniform float bands[24];
float b2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float b4(vec2 a) { return b2(.5 * a) * .25 + b2(a); }
float b8(vec2 a) { return b4(.5 * a) * .25 + b2(a); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float cloud(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return v; }
float heard(float x) { float v = 0.; for (int i = 0; i < 24; i++) v += bands[i] * max(0., 1. - abs(x * 23. - float(i))); return v; }
void main() {
  vec2 px = gl_FragCoord.xy, p = px / size.y; float y = p.y, v = 0.; 
  // What has its own place on the screen follows the finger and comes back. The rest goes on with the pages.
  p.x += pull * .7;
  if (mode == 0) {
    // Ridges of light, one behind the other, each with a sharp crest.
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      float crest = .1 + f * .15 + (.05 + .07 * energy) * sin(p.x * (1.5 + f * .45) + t * (.2 + .06 * f) + f * 2.1) + .025 * sin(p.x * 4.3 - t * .3 + f * 1.7);
      float d = crest - y;
      if (d > 0.) v = max(v * .6, exp(-d * 11.) * (.62 - .11 * f));
    }
    v *= .5 + .7 * energy;
  } else if (mode == 1) {
    // Lines of equal height over a slowly changing land.
    float h = noise(p * 1.7 + vec2(0, t * .04)) + .5 * noise(p * 3.6 - vec2(t * .05, 0));
    float line = abs(fract(h * 7. + t * .03) - .5) * 2.;
    v = smoothstep(.8, 1., line) * (.25 + .35 * energy) * (.35 + h * .6);
  } else if (mode == 3) {
    // A planet that turns, lit from one side.
    vec2 q = (px - size * vec2(.72, .5)) / size.y; q.x += sway * .5; float r = length(q) / .44;
    if (r < 1.) { float z = sqrt(1. - r * r); vec3 n = vec3(q / .44, z); vec2 m = vec2(atan(n.x, n.z) + t * .05, n.y * 1.6);
      v = max(0., dot(n, normalize(vec3(-.7, .45, .4)))) * (.35 + 1.1 * cloud(m * 2.6)) + .03; }
    else v = exp(-(r - 1.) * 16.) * .16 * max(0., .5 - q.x) + step(.9965, hash(floor(px / 2.) * 1.0173 + .137)) * .5;
  } else if (mode == 16) {
    // What the computer plays: bass to the left, treble to the right.
    float x = px.x / size.x, h = heard(x) * .62, d = abs(y - .5) - h * .5;
    v = smoothstep(.012, -.02, d) * (.35 + .5 * h) + exp(-max(d, 0.) * 9.) * h * .6;
  }
  v *= level;
  for (int i = 0; i < 4; i++) {
    float age = taps[i].z, r = distance(px, taps[i].xy) / size.y;
    v += exp(-pow((r - age * 1.15) * (10. - 3. * age), 2.)) * exp(-age * 2.4) * (.4 + .6 * level);
  }
  // The smooth ones get white where they are brightest, and a grain that hides steps between shades.
  if (mode >= 10) { v += (hash(px) - .5) * .012; gl_FragColor = vec4(mix(bg, color, clamp(v, 0., 1.)) + vec3(max(0., v - .8) * .55), 1.); return; }
  gl_FragColor = vec4(v > b8(px) + .012 ? color : bg, 1.);
}`
// A project may paint its own background. It writes vec3 paint(vec2 p, vec2 px) and has everything above at hand.
const own = code => fragment.slice(0, fragment.indexOf('void main()')).replace('uniform int mode;', 'uniform float live[16], night;') + code + `
void main() { vec2 px = gl_FragCoord.xy; vec3 c = clamp(paint(px / size.y, px), 0., 1.); gl_FragColor = vec4(night > .5 ? vec3(.85, .16, .11) * dot(c, vec3(.3, .59, .11)) : c, 1.); }`
const CELL = 2

export default function field(canvas) {
  let gl, at, w, h, taps = [], shape, used, programs = {}, fall = 0, last = 0
  function start() {
    gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    programs = {}; used = null; w = 0; shape = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(shape, vertex); gl.compileShader(shape)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  }
  // Each background is a small program of its own. One large program for all of them is slow on a phone.
  function ready(mode, paint) {
    if (programs[mode]) return programs[mode]
    const program = gl.createProgram(), s = gl.createShader(gl.FRAGMENT_SHADER)
    gl.shaderSource(s, paint ? own(paint.shader) : fragment.replace('uniform int mode;', `const int mode = ${mode};`)); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.error(paint ? 'shader' : mode, gl.getShaderInfoLog(s)); if (paint) return programs[mode] = { wrong: true } }
    gl.attachShader(program, shape); gl.attachShader(program, s); gl.bindAttribLocation(program, 0, 'at'); gl.linkProgram(program)
    return programs[mode] = { program, at: Object.fromEntries(['size', 't', 'energy', 'pull', 'sway', 'level', 'fall', 'color', 'bg', 'taps', 'bands', 'live', 'night'].map(n => [n, gl.getUniformLocation(program, n)])) }
  }
  // The phone may take the graphics away while the panel is in the background.
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', start)
  start()
  return {
    // Made ahead, so that a swipe never waits for it.
    prepare(mode, paint) { if (gl && !gl.isContextLost()) ready(mode, paint) },
    tap(x, y) { taps = [{ x, y, born: performance.now() }, ...taps].slice(0, 4) },
    draw(now, { energy, pull, sway, level, mode, color, bg, bands, paint, night }) {
      if (!gl || gl.isContextLost()) return
      canvas.style.imageRendering = mode >= 10 || paint?.smooth ? 'auto' : ''
      const cell = paint ? Math.max(.5, Math.min(16, paint.dots || CELL)) : CELL, wide = Math.ceil(innerWidth / cell), high = Math.ceil(innerHeight / cell)
      // Added up a little at a time, so that a change in speed never moves what has already fallen.
      fall = (fall + Math.min(.1, Math.max(0, now - last) / 1000) * (2 + 14 * energy)) % 50000; last = now
      if (wide !== w || high !== h) { w = canvas.width = wide; h = canvas.height = high; gl.viewport(0, 0, w, h) }
      const next = ready(mode, paint)
      if (next.wrong) { gl.clearColor(...bg, 1); return gl.clear(gl.COLOR_BUFFER_BIT) }
      if (used !== next) { used = next; gl.useProgram(used.program) } at = used.at
      gl.uniform2f(at.size, w, h); gl.uniform1f(at.t, now / 1000 % 5000); gl.uniform1f(at.energy, energy); gl.uniform1f(at.pull, pull); gl.uniform1f(at.sway, sway); gl.uniform1f(at.level, level); gl.uniform1f(at.fall, fall)
      if (paint) { let now = []; try { now = paint.live?.() || [] } catch {} gl.uniform1fv(at.live, Float32Array.from({ length: 16 }, (_, i) => Number(now[i]) || 0)); gl.uniform1f(at.night, night ? 1 : 0) }
      if (mode === 16 || paint) gl.uniform1fv(at.bands, bands)
      gl.uniform3fv(at.color, color); gl.uniform3fv(at.bg, bg)
      gl.uniform3fv(at.taps, [0, 1, 2, 3].flatMap(i => taps[i] ? [taps[i].x / cell, h - taps[i].y / cell, (now - taps[i].born) / 1000] : [0, 0, 99]))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
