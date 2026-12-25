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
// The lights of a town, out of focus.
float lights(vec2 p) { float v = 0.; for (int i = 0; i < 9; i++) { float f = float(i), big = .09 + .1 * hash(vec2(f, 1.)); vec2 c = vec2(size.x / size.y * (f + .3 + .5 * hash(vec2(f, 3.))) / 9., .2 + .5 * hash(vec2(f, 9.))) + vec2(.09, .06) * sin(t * vec2(.031, .023) + f * 2.); v += smoothstep(big, big * .55, distance(p, c)) * (.3 + .4 * hash(vec2(f, 5.))); } return v; }
float cloud(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return v; }
float heard(float x) { float v = 0.; for (int i = 0; i < 24; i++) v += bands[i] * max(0., 1. - abs(x * 23. - float(i))); return v; }
void main() {
  vec2 px = gl_FragCoord.xy, p = px / size.y; float y = p.y, v = 0.; 
  // What has its own place on the screen follows the finger and comes back. The rest goes on with the pages.
  p.x += (mode >= 12 && mode <= 14 ? sway : pull) * .7;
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
  } else if (mode == 4) {
    // Snow in three depths.
    for (int i = 0; i < 3; i++) { float f = float(i), cell = 26. + 16. * f; vec2 q = px + vec2(sin(t * .3 + f * 2. + px.y * .012) * 9. + pull * 120. * (1. + f), t * (7. + 7. * f)), id = floor(q / cell);
      float rnd = hash(id + f * 31.); vec2 c = .25 + .5 * vec2(hash(id + 3.), hash(id + 7.)); if (rnd > .5) v = max(v, step(length((fract(q / cell) - c) * cell), .7 + f * .7) * (.4 + .25 * f)); }
  } else if (mode == 5) {
    // Fire that burns higher when the computer works.
    vec2 q = vec2(p.x * 3., y * 2.2 - t * .55); float n = cloud(q + cloud(q * 1.7 + t * .2) * .9);
    v = smoothstep(0., .9, n * 1.5 - y * (2.6 - 1.2 * energy)) * 1.1;
  } else if (mode == 10) {
    // Northern lights.
    for (int i = 0; i < 3; i++) { float f = float(i), x = p.x * (.8 + f * .3) + f * 3.; float foot = .3 + .13 * f + .12 * sin(x * 1.7 + t * .11 + f) + .1 * noise(vec2(x * 1.3, t * .07 + f)), d = y - foot;
      v += smoothstep(-.03, .05, d) * exp(-max(d, 0.) * (3.4 - f * .5)) * (.35 + .75 * noise(vec2(x * 7. + sin(y * 3. + t * .2), t * .22 + f * 5.))) * (.62 - .13 * f); }
  } else if (mode == 11) {
    // Smoke that folds into itself.
    vec2 q = p * 1.3, w = vec2(cloud(q + t * .03), cloud(q + 5.2 - t * .025)); float n = cloud(q + 2.4 * w + t * .02);
    v = smoothstep(.32, .95, n) * .95 + pow(max(0., w.x - .45), 2.) * 2.;
  } else if (mode == 12) {
    // A black hole. The far side of the disk is bent up over the top.
    vec2 q = (px - size * vec2(.72, .5)) / size.y; q.x += sway * .5; q *= mat2(.978, .208, -.208, .978); float r = length(q), a = abs(atan(q.x, q.y));
    vec2 d = vec2(q.x, q.y * 7.); float flat_ = length(d), beam = 1. - .55 * smoothstep(-.3, .3, q.x);
    // The inner parts turn faster. Two copies take turns, because one alone would be wound up without end.
    float one = fract(t / 26.), two = fract(t / 26. + .5), spin = 7.8 / (flat_ + .2), grain = mix(cloud(vec2(flat_ * 26., a * 1.3 - one * spin)), cloud(vec2(flat_ * 26. + 9., a * 1.3 - two * spin)), abs(2. * one - 1.)), halo = cloud(vec2(r * 40., a * 1.5 + t * .2));
    float over = smoothstep(.165, .185, r) * exp(-max(0., r - .185) * (15. + 16. * smoothstep(1.2, 3., a))) * (.45 + .75 * halo);
    float disk = smoothstep(.2, .27, flat_) * exp(-max(0., flat_ - .27) * 4.6) * (.4 + 1.1 * grain); if (q.y > 0.) disk *= smoothstep(.16, .19, r);
    v = (max(over, disk) + .5 * min(over, disk)) * beam * 1.15 + exp(-abs(r - .168) * 190.) * .7;
    if (r < .164 && q.y > 0.) v = 0.;
    v += step(.9975, hash(floor(px) * 1.0173 + .137)) * .5 * step(.4, r);
  } else if (mode == 13) {
    // Rain on a window. Every drop shows the lights behind it, upside down. Drops stop and slip, but only ever go down.
    vec2 bend = vec2(0.); float edge = 0., wiped = 0.;
    for (int i = 0; i < 3; i++) {
      float f = float(i); vec2 g = vec2(3.6 + 2.7 * f, .85 + .35 * f); float column = floor(p.x * g.x + f * .37), rnd = hash(vec2(column, f * 7. + 1.)), s = t * (.13 + .17 * rnd) + rnd * 40.;
      float down = s + .75 * sin(s * 6.2832) / 6.2832, turn = p.y * g.y + down, row = floor(turn), l = turn - row, on = step(.42, hash(vec2(column, row) + f * 3.));
      // The way it runs is fixed to the glass. The drop itself hangs straight, so it takes the bend at its own height.
      float up = (l - .1) / g.y, side = fract(p.x * g.x + f * .37) - .5 - (hash(vec2(column + 9., row)) - .5) * .5, here = p.y - up, x = (side - .07 * sin(p.y * 19. + rnd * 30.) - .03 * sin(p.y * 43. + rnd * 70.)) / g.x, own = (side - .07 * sin(here * 19. + rnd * 30.) - .03 * sin(here * 43. + rnd * 70.)) / g.x, big = (.046 - .011 * f) * (.7 + .6 * hash(vec2(column, row + 5.)));
      // The drop: round below, drawn out above.
      vec2 d = vec2(own * (1. + max(0., up) * 9.), up * (up > 0. ? .62 : 1.)); float m = smoothstep(big, big * .82, length(d)) * on; bend = mix(bend, d / big, m); edge = max(edge, m);
      // What it leaves behind stays on the glass, thins out and dries.
      float left_ = 1. - l; wiped = max(wiped, smoothstep(big * .95, big * .4, abs(x)) * step(.1, l) * left_ * on);
      float beads = 20. + 7. * f, k = floor(p.y * beads), small = big * (.16 + .34 * hash(vec2(column, k))) * left_ * step(.35, hash(vec2(k, column + 2.))); vec2 e = vec2(x - (hash(vec2(k, column)) - .5) * big * .7, (fract(p.y * beads) - .5) / beads);
      m = smoothstep(small, small * .6, length(e)) * on * step(.1 + big * 1.8 * g.y, l) * step(.0012, small); bend = mix(bend, e / max(small, .001), m); edge = max(edge, m);
    }
    // Small drops that land, sit for a while and dry.
    for (int i = 0; i < 2; i++) {
      float f = float(i); vec2 s = p * (9. + 10. * f) + f * 5.3, id = floor(s); float life = t * (.035 + .03 * hash(id + 2.)) + hash(id + 11.), n = floor(life); life -= n;
      vec2 l = fract(s) - .5 - (vec2(hash(id + n), hash(id + n + 4.)) - .5) * .55; float big = (.07 + .2 * hash(id + n + 8.)) * smoothstep(0., .015, life) * sqrt(1. - life), m = smoothstep(big, big * .7, length(l)) * step(.5, hash(id + n + 6.)) * (1. - edge) * (1. - smoothstep(.1, .4, wiped)) * step(.01, big); bend = mix(bend, l / max(big, .01), m); edge = max(edge, m);
    }
    float r = length(bend), glint = smoothstep(.34, .12, length(bend - vec2(-.38, .42)));
    float through = lights(vec2(p.x - bend.x * .32, .45 - bend.y * .42)) * 1.7 + .03 + .3 * smoothstep(.45, 1., r) * (.55 - .45 * bend.y) + .55 * glint;
    // Mist on the glass, clear where a drop has run.
    v = mix(lights(p) * .7 + .05 + .05 * cloud(p * 2.2), lights(p) * .8, wiped); v = mix(v, through, edge);
  } else if (mode == 14) {
    // Drops of light that melt together.
    float m = 0.; vec2 n = vec2(0.); for (int i = 0; i < 6; i++) { float f = float(i); vec2 c = vec2(size.x / size.y * (.5 + .46 * sin(t * (.07 + .013 * f) + f * 2.4)), .5 + .42 * sin(t * (.09 + .011 * f) + f * 1.3)), d = p - c; float k = dot(d, d) + .0004, w = .016 + .014 * hash(vec2(f, 2.)); m += w / k; n += d * w / (k * k); }
    float body = smoothstep(.94, 1.06, m), rim = exp(-max(0., m - 1.) * 1.5), up = .5 + .5 * dot(normalize(n + .0001), vec2(-.5, .866));
    v = body * (.07 + rim * (.12 + 1.05 * up * up * up) + .16 * (1. - up) * rim) + (1. - body) * smoothstep(.3, 1., m) * .1;
  } else if (mode == 15) {
    // Slow folds of silk.
    vec2 q = p; for (int i = 0; i < 4; i++) { float f = float(i) + 1.; q.x += .42 / f * sin(f * 1.7 * q.y + t * .12 + f); q.y += .36 / f * cos(f * 1.5 * q.x - t * .1 + f * 2.); }
    v = pow(.5 + .5 * sin(q.x * 2.4 + q.y * 3.1), 2.4) * .55 + pow(.5 + .5 * sin(q.x * 5. - q.y * 2.), 9.) * .3;
  } else if (mode == 16) {
    // What the computer plays: bass to the left, treble to the right.
    float x = px.x / size.x, h = heard(x) * .62, d = abs(y - .5) - h * .5;
    v = smoothstep(.012, -.02, d) * (.35 + .5 * h) + exp(-max(d, 0.) * 9.) * h * .6;
  } else {
    // Two layers of stars. They fall faster when the computer works.
    for (int i = 0; i < 2; i++) {
      float f = float(i), cell = 13. + 9. * f; vec2 q = px + vec2(pull * 160. * (1. + f), fall * (1. + f)), id = floor(q / cell);
      float r = hash(id + f * 17.);
      if (r > .86 && floor(mod(q, cell)) == floor(vec2(hash(id + 3.), hash(id + 7.)) * cell)) v = .35 + .65 * abs(sin(t * .5 + r * 90.));
    }
  }
  v *= level;
  for (int i = 0; i < 4; i++) {
    float age = taps[i].z, r = distance(px, taps[i].xy) / size.y;
    v += exp(-pow((r - age * 1.15) * (10. - 3. * age), 2.)) * exp(-age * 2.4) * (.4 + .6 * level);
  }
  // The smooth ones get white where they are brightest, and a grain that hides steps between shades.
  if (mode >= 10) { v += (hash(px + fract(t)) - .5) * .012; gl_FragColor = vec4(mix(bg, color, clamp(v, 0., 1.)) + vec3(max(0., v - .8) * .55), 1.); return; }
  gl_FragColor = vec4(v > b8(px) + .012 ? color : bg, 1.);
}`
// A project may paint its own background. It writes vec3 paint(vec2 p, vec2 px) and has everything above at hand.
const own = code => fragment.slice(0, fragment.indexOf('void main()')).replace('uniform int mode;', 'uniform float live[16], night;') + code + `
void main() { vec2 px = gl_FragCoord.xy; vec3 c = clamp(paint(px / size.y, px), 0., 1.); gl_FragColor = vec4(night > .5 ? vec3(.85, .16, .11) * dot(c, vec3(.3, .59, .11)) : c, 1.); }`
const CELL = 2, SHARP = { 13: 1 } // Drops on a window are small, so they get every point.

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
      const cell = paint ? Math.max(.5, Math.min(16, paint.dots || CELL)) : SHARP[mode] || CELL, wide = Math.ceil(innerWidth / cell), high = Math.ceil(innerHeight / cell)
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
