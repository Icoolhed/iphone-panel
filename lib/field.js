// The light behind the pages: large square dots that move with the computer's load, answer a touch and follow a swipe.
const vertex = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }'
const fragment = `
precision highp float;
uniform vec2 size; uniform float t, energy, pull, level; uniform int mode; uniform vec3 color, bg, taps[4];
float b2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float b4(vec2 a) { return b2(.5 * a) * .25 + b2(a); }
float b8(vec2 a) { return b4(.5 * a) * .25 + b2(a); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 px = gl_FragCoord.xy, p = px / size.y; float y = p.y, v = 0.; p.x += pull * .7;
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
  } else {
    // Two layers of stars. They fall faster when the computer works.
    for (int i = 0; i < 2; i++) {
      float f = float(i), cell = 13. + 9. * f; vec2 q = px + vec2(pull * 160. * (1. + f), t * (2. + 14. * energy) * (1. + f)), id = floor(q / cell);
      float r = hash(id + f * 17.);
      if (r > .86 && floor(mod(q, cell)) == floor(vec2(hash(id + 3.), hash(id + 7.)) * cell)) v = .35 + .65 * abs(sin(t * .5 + r * 90.));
    }
  }
  v *= level;
  for (int i = 0; i < 4; i++) {
    float age = taps[i].z, r = distance(px, taps[i].xy) / size.y;
    v += exp(-pow((r - age * 1.15) * (10. - 3. * age), 2.)) * exp(-age * 2.4) * (.4 + .6 * level);
  }
  gl_FragColor = vec4(v > b8(px) + .012 ? color : bg, 1.);
}`
const CELL = 2

export default function field(canvas) {
  let gl, at, w, h, taps = []
  function start() {
    gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const program = gl.createProgram()
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
      gl.attachShader(program, s)
    }
    gl.linkProgram(program); gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(program, 'at'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    at = Object.fromEntries(['size', 't', 'energy', 'pull', 'level', 'mode', 'color', 'bg', 'taps'].map(n => [n, gl.getUniformLocation(program, n)])); w = 0
  }
  // The phone may take the graphics away while the panel is in the background.
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', start)
  start()
  return {
    tap(x, y) { taps = [{ x: x / CELL, y: y / CELL, born: performance.now() }, ...taps].slice(0, 4) },
    draw(now, { energy, pull, level, mode, color, bg }) {
      if (!gl || gl.isContextLost()) return
      const wide = Math.ceil(innerWidth / CELL), high = Math.ceil(innerHeight / CELL)
      if (wide !== w || high !== h) { w = canvas.width = wide; h = canvas.height = high; gl.viewport(0, 0, w, h) }
      gl.uniform2f(at.size, w, h); gl.uniform1f(at.t, now / 1000 % 5000); gl.uniform1f(at.energy, energy); gl.uniform1f(at.pull, pull); gl.uniform1f(at.level, level); gl.uniform1i(at.mode, mode)
      gl.uniform3fv(at.color, color); gl.uniform3fv(at.bg, bg)
      gl.uniform3fv(at.taps, [0, 1, 2, 3].flatMap(i => taps[i] ? [taps[i].x, h - taps[i].y, (now - taps[i].born) / 1000] : [0, 0, 99]))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
