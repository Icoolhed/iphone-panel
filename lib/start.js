// When the panel starts: thousands of grains of light move through a small world, become the time, and leave for the page.
// Only the chosen kind is built, which keeps the graphics card quick to start.
// Everything is worked out on the graphics card from the clock alone, so a slow moment never makes it jump.
// Gives back two moments: when the page behind may be shown, and when all is over.
export const STYLES = { line: 0, rain: 1, stars: 2, embers: 3, sea: 4, orbit: 5, sound: 6, towers: 7, cube: 8, flip: 9, core: 10, pixels: 11, portal: 12, dial: 13, snap: 14, dotdeck: 16 }
// The name, drawn from dots and bars, 730 wide and 150 high. The same as in logo.svg.
const NAME = 'M50 50a50 50 0 1 0 26 92.7V150H100V0H76V57.3A50 50 0 0 0 50 50Z M164 50a50 50 0 1 0 .01 0Z M240 24H264V50H280V74H264V150H240V74H226V50H240Z M344 50a50 50 0 1 0 26 92.7V150H394V0H370V57.3A50 50 0 0 0 344 50Z M507.8 104A50 50 0 1 0 504.6 118H450V104Z M611.4 69.2A50 50 0 1 0 611.4 130.8L576 100Z M636 0H660V92L698 50H728L684 98L730 150H700L660 106V150H636Z'
// Not one of them: the last picture of a film, that falls apart into grains.
const REEL = 15
// The one that goes with a background.
const SUITS = { rain: 'rain', bubbles: 'embers', smoke: 'embers', fire: 'embers', sparks: 'embers', sea: 'sea', pool: 'sea', aurora: 'sea', waves: 'sea', stars: 'stars', mountains: 'stars', moon: 'orbit', planet: 'orbit', earth: 'orbit', sun: 'orbit', hole: 'orbit', sound: 'sound', cover: 'sound' }
export const suits = field => SUITS[field || 'waves'] || 'dial'

const LEAVE = 2.3, LAST = 4.3, COUNT = 17000
// The middle of the screen is 0, y goes down and z comes towards you. aim: a place in the digits, and 1 for a grain that stays outside them.
const VERTEX = `#version 300 es
precision highp float;
uniform float T, G; uniform vec2 R; uniform vec3 A, B; uniform float U[28], S; uniform vec2 C; uniform vec4 L;
in vec2 q; in vec4 aim, s; in vec2 home; in vec3 hue, was_; out vec3 tint; out vec2 at; out float soft_;
const int K = KIND; const float TAU = 6.2831853, D = 800., GO = ${LEAVE.toFixed(2)};
float soft(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
float quick(float x) { return 1. - pow(1. - clamp(x, 0., 1.), 4.); }
// Turns like smoke: nothing gathers and nothing thins out.
vec3 flow(vec3 p, float t) { return vec3(sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * .7), sin(p.z * 1.5 + t * 1.1) + sin(p.x * 2.1 + t * .6), sin(p.x * 1.9 - t) + sin(p.y * 2.7 + t * .8)) * .5; }
float swell(vec2 p, float t) { return sin(p.x * .009 + t * 1.9) * 15. + sin(p.x * .017 - p.y * .012 + t * 2.7) * 9. + sin(p.y * .021 + t * 2.2) * 11.; }
float beat(float t) { return exp(-mod(t, .5) * 5.5); }
float bar(float n, float t) { return .06 + (.25 + .75 * beat(t)) * pow(abs(sin(n * 1.37 + floor(t / .5) * 1.9) * cos(n * .41 + t * 1.3)), .8); }

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 spin(vec2 p, float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)) * p; }
// The corner lines of a box from -1 to 1, and some of its sides.
vec3 box(float a, float b, float c) {
  float e = floor(a * 12.), k = mod(e, 3.), n = floor(e / 3.); vec2 u = vec2(mod(n, 2.), floor(n / 2.)) * 2. - 1.; float v = b * 2. - 1.;
  if (c > .72) u.x = fract(c * 61.) * 2. - 1.;
  return k < .5 ? vec3(v, u) : k < 1.5 ? vec3(u.x, v, u.y) : vec3(u, v);
}
// Three by three by three small cubes. Its layers turn a quarter at a time, one after another.
vec3 cube(float t) {
  vec3 i = floor(s.xyz * 3.) - 1., f = fract(s.xyz * 3.); float side = floor(s.w * 6.), e = fract(s.w * 53.);
  if (e < .3) f.x = step(.5, f.x); else if (e < .6) f.y = step(.5, f.y); else if (e < .9) f.z = step(.5, f.z);
  vec3 p = i + (f - .5) * .86; float out_ = mod(side, 2.) * 2. - 1.;
  if (side < 2.) p.x = out_ * 1.45; else if (side < 4.) p.y = out_ * 1.45; else p.z = out_ * 1.45;
  float q = TAU / 4.;
  if (p.y < -.5) p.xz = spin(p.xz, q * soft((t - .25) / .35));
  if (p.x > .5) p.yz = spin(p.yz, q * soft((t - .6) / .35));
  if (p.y > .5) p.xz = spin(p.xz, -q * soft((t - .95) / .35));
  if (p.x < -.5) p.yz = spin(p.yz, -q * soft((t - 1.6) / .5));
  if (p.y < -.5) p.xz = spin(p.xz, q * soft((t - 2.1) / .5));
  p.xz = spin(p.xz, .7 + t * .9); p.yz = spin(p.yz, .5 + .25 * sin(t));
  return p;
}
const float CELL = 6.;
// One flap of the board: how many half turns it has left.
float flap(vec2 cell, float t) {
  float x = cell.x * R.y / CELL / R.x + .5, h = hash(cell), k = max(0., (.75 + x * .75 + h * .25 - t) / .18);
  float f = t - GO - x * .5 - h * .12; return f > 0. ? min(2.5, f / .11) : k > 0. ? k : 0.;
}
// The last thing the grains do: they become the page that comes. 0 is not begun, 1 is in its place.
float settled(float t) {
  vec2 h = home / R; float x = h.x + .5, y = h.y + .5, mid_ = length(home) / length(R) * 2., d = K == 0 || K == 6 || K == 9 ? x : K == 1 ? y : K == 3 || K == 7 ? 1. - y : K == 14 ? abs(h.x) * 2. : mid_;
  return S * soft((t - GO - .3 - d * .32 - s.z * .1) / .62);
}
float grid(float i) { return 64. * exp2(-i); }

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
  if (K == 7) { // A town of towers. The tallest stand for the pages you open most.
    float i = floor(s.x * 28.), col = mod(i, 7.) - 3., row = floor(i / 7.), up = quick((t - .05 - hash(vec2(i, 3.)) * .5) / 1.), down = pow(max(0., t - GO - hash(vec2(i, 7.)) * .25), 2.) * H * 2.2;
    vec3 b = box(fract(s.x * 28.), s.y, s.z); float tall = U[int(i)] * H * .8 * up;
    return vec3((col + .5 * mod(row, 2.) - .25) * W * .2 + b.x * 30., H * .46 - (b.y * .5 + .5) * tall + down, 130. - row * 250. + b.z * 30. + t * 45.);
  }
  if (K == 8) return cube(t) * H * .19 * quick(t / .5) * (out_ ? 1. + 1.5 * soft((t - 1.05) / .8) : 1.);
  if (K == 9) {
    float c = H / CELL; vec2 cell = floor(vec2((s.x - .5) * W * 1.1, (s.y - .5) * H * .999) / c), l = vec2(s.z, fract(s.w * 71.)) - .5; float e = s.w * 4.;
    if (e < 1.) l.x = -.5; else if (e < 2.) l.x = .5; else if (e < 3.) l.y = -.5; else l.y = .5;
    float a = (flap(cell, t) + (hash(cell + floor(t * 1.4)) > .93 ? soft(fract(t * 1.4) * 2.) : 0.)) * TAU / 2.; l *= c * .9;
    return vec3((cell + .5) * c, -16.) + vec3(l.x, l.y * cos(a), l.y * sin(a));
  }
  if (K == 10) { // A ball of power that wants out.
    float a = s.x * TAU, y = s.y * 2. - 1., c = sqrt(1. - y * y), k = soft((t - .55) / .5); vec3 u = vec3(cos(a) * c, y, sin(a) * c), n = flow(u * 2.2, t * 4.);
    u.xz = spin(u.xz, t * 1.6); float ray = s.z > .8 ? pow(max(0., sin(floor(s.x * 90.) * 2.3 + t * 9.)), 6.) * s.w * 1.3 : 0.;
    float far = H * .3 * quick(t / .45) * (1. + .3 * n.x * n.y + ray + .05 * sin(t * 40.) * k) * mix(1., .3, k);
    if (t > 1.08) far = H * .09 + quick((t - 1.08) / 1.3) * W * (.25 + .5 * s.z);
    return u * far;
  }
  if (K == 11) { float c = 39.; vec2 cell = floor(vec2((s.x - .5) * W * 1.1, (s.y - .5) * H * 1.1) / c); float k = .5 + .25 * sin(cell.x * .55 + t * 3.1) + .25 * sin(cell.y * .8 - cell.x * .3 - t * 4.3); k = k * k * .9 + .07; return vec3((cell + .5) * c + (s.zw - .5) * c * k, 0.); }
  if (K == 12) { // A tunnel that turns.
    float ring = floor(s.x * 30.), go = 500. * t + 900. * pow(max(0., t - GO), 2.), z = mod(ring * 110. + go, 3300.) - 2650., a = s.y * TAU, far = W * .44, deep = -z / 2650.; if (mod(ring, 3.) > .5) a = (floor(s.y * 12.) + s.z * .45) / 12. * TAU; a += t * (mod(ring, 2.) - .5) * 1.2 + ring;
    return vec3(cos(a) * far + sin(t * 1.3 + deep * 2.6) * deep * W * .5, sin(a) * far * .8 + cos(t * 1.1 + deep * 2.) * deep * H * .5, z + s.w * 8.);
  }
  if (K == 13) { // The works of a watch. Every ring steps its own way, and the hands go to the time.
    if (s.z < .1) { bool hour = s.w < .45; float a = (hour ? C.x : C.y) * TAU * soft((t - .1) / 1.3) + (hour ? 0. : TAU) * soft((t - .1) / 1.3), l = s.x * H * (hour ? .24 : .37) * max(0., 1. - max(0., t - GO) * 2.2); return vec3(sin(a) * l + cos(a) * (s.y - .5) * 5., -cos(a) * l + sin(a) * (s.y - .5) * 5., -30.); }
    float n = floor(s.x * 4.), count = 60. + 24. * n, i = floor(s.y * count), beat_ = t * 4., step_ = floor(beat_) + soft(fract(beat_) * 2.2), a = i / count * TAU + (mod(n, 2.) * 2. - 1.) * (step_ * TAU / count * 2. + 1.6 * exp(-t * 2.)), len = mod(i, 6.) < .5 ? 26. : 11.;
    float end = max(0., t - GO), far = (H * (.24 + .15 * n) + (s.z - .1) / .9 * len) * quick((t - n * .1) / .7) * (1. + end * end * (2.4 + n * .5)); a += end * end * 3. * (mod(n, 2.) * 2. - 1.); return vec3(cos(a) * far, sin(a) * far, -40. - n * 45. + (s.w - .5) * 3.);
  }
  if (K == 14) { // Sparks from where the halves meet.
    float h = t - 1.02; if (h < 0.) return vec3(0., H * 4., 0.); float a = s.x * TAU, v = (.15 + s.y * s.y) * (1. - exp(-h * 3.)); return vec3(cos(a) * v * W * .62, (s.z - .5) * H * .5 * exp(-h * 2.) + sin(a) * v * H * .7 + h * h * 60., (s.w - .5) * 400. * v);
  }
  float n = floor(s.x * 56.), high = bar(n, t) * (out_ && t > 1.2 ? .75 : 1.) * smoothstep(0., .35, t); return vec3((n - 27.5) * W * 1.08 / 56. + (s.w - .5) * W / 95., (floor(s.y * 34.) / 17. - 1. + .03) * high * H * .46, out_ ? -170. : 0.);
}

// One dot rolls in over a board of dots, writes the name behind it and becomes its first letter. L: where that dot ends (x, y), its size, and where its bar begins.
vec2 ball(float t) { float u = clamp((t - .25) / 1., 0., 1.), from = R.x * .72; return vec2(mix(from, L.x, 1. - (1. - u) * (1. - u)), L.y - abs(sin(u * 9.4)) * (1. - u) * R.y * .2); }
vec3 name_(float t) {
  vec2 b = ball(t); float wide = L.z * mix(1.9, 1., smoothstep(.5, 1.25, t)), land = max(0., t - 1.36); vec3 p;
  if (aim.w > .5) { // The board: its dots swell where the ball is, and in a ring when the bar lands.
    float c = R.y / 11.; vec2 cell = (floor((s.xy - .5) * R * 1.04 / c) + .5) * c; float a = s.z * TAU, far = length(cell - b), ring = length(cell - L.xy) - land * R.x * .9;
    float r = 1. + c * .34 * exp(-far * far / (R.y * R.y * .07)) * (1. - smoothstep(1.2, 1.6, t)) + c * .3 * step(.001, land) * exp(-ring * ring / (c * c * 5.)) * exp(-land * 1.6);
    return vec3(cell + vec2(cos(a), sin(a)) * r * sqrt(s.w), 0.);
  }
  float a = s.x * TAU, z = s.y * 2. - 1., q = sqrt(1. - z * z); vec3 o = vec3(cos(a) * q, sin(a) * q, z); o.xy = spin(o.xy, -(b.x - L.x) / wide); o.xz = spin(o.xz, .5); vec3 on = vec3(b, 0.) + o * wide;
  vec2 d = aim.xy;
  if (d.x >= L.w && d.x < L.x + L.z * 1.02) { float k = clamp((t - 1.12 - s.z * .02) / .24, 0., 1.); return vec3(d.x, d.y - (1. - k * k) * R.y * 1.1 - 13. * sin(min(land * 15., 3.1416)) * exp(-land * 5.), 0.); }
  if (d.x < L.x + L.z * 1.02) return mix(on, vec3(d, 0.), soft((t - 1.2) / .25));
  float gone = clamp((R.x * .72 - d.x) / (R.x * .72 - L.x), 0., 1.), late = t - (.25 + 1. - sqrt(1. - gone)) - s.w * .07;
  p = late < 0. ? on : mix(vec3(ball(t - late), 0.) + o * wide, vec3(d, 0.), quick(late / .38));
  p.y += 9. * sin(clamp((land - (d.x - L.x) / R.x * .5) * 13., 0., 3.1416)) * -1.; return p;
}
vec3 place(float t) {
  if (K == 16) { float e = settled(t), f = max(0., t - GO - s.z * .1); vec3 p = name_(t); p += flow(p / 200., t * 2.2) * f * f * 380.; p = clamp(p, vec3(-R * 1.1, -900.), vec3(R * 1.1, 420.)); return mix(p, vec3(home, 0.), e) + flow(p / 190., t * 2.) * e * (1. - e) * R.y * .3; }
  if (K == 15) { // They let go one by one, drift a little and glide home.
    float f = max(0., t - GO - .12 - s.w * .4), e = S * soft((t - GO - .3 - s.w * .4) / .85); vec3 p = vec3(aim.xy, 0.); p += flow(p / 260., t * 1.3) * f * f * 70.;
    return mix(p, vec3(home, 0.), e) + flow(p / 240., t * 1.3) * e * (1. - e) * R.y * .16; }
  float W = R.x, H = R.y, wait, rise; vec3 p = world(t), d = aim.xyz; float ax = d.x / W + .5, ay = d.y / H + .5;
  bool out_ = aim.w > .5;
  if (K == 0) { wait = .75 + abs(ax - .5) * .7 + s.z * .2; rise = .8; }
  else if (K == 1) { wait = .55 + (1. - ay) * 1.1 + s.z * .3; rise = .01; }
  else if (K == 2) { wait = .75 + s.z * .4; rise = .85; }
  else if (K == 3) { wait = .6 + (1. - ay) * .6 + s.z * .35; rise = .95; }
  else if (K == 4) { wait = .7 + abs(ax - .5) * .5 + s.z * .25; rise = .85; }
  else if (K == 5) { wait = .75 + s.w * .4; rise = .95; }
  else if (K == 7) { wait = .8 + abs(ax - .5) * .4 + s.y * .35; rise = .8; }
  else if (K == 8) { wait = .95 + s.w * .3; rise = .75; }
  else if (K == 10) { wait = 1.08 + s.z * .05; rise = .6; }
  else if (K == 11) { wait = .4 + hash(floor(d.xy / 64.)) * .3; rise = .3; }
  else if (K == 12) { wait = .6 + s.z * .5; rise = .85; }
  else if (K == 13) { wait = .8 + ax * .45 + s.w * .15; rise = .7; }
  else { wait = 1.0 + s.z * .06 + abs(ax - .5) * .25; rise = .5; }
  if (!out_) {
    float e = soft((t - wait) / rise), mid = e * (1. - e) * 4.;
    if (K == 1) { // Drops that land in the digits, and bounce a little.
      float late = t - wait; p = late < 0. ? vec3(d.x, d.y + late * H * 1.9, d.z * 3.) : d - vec3(-(s.x - .5) * 26. * (1. - exp(-late * 9.)) * exp(-late * 5.), 24. * s.w * sin(min(late * 13., 3.1416)) * exp(-late * 4.), 0.);
    } else if (K == 9) { // The letters are put on while a flap stands on its edge.
      float c = H / CELL, k = flap(floor(d.xy / c), t), a = k * TAU / 2.; vec2 mid_ = (floor(d.xy / c) + .5) * c, l = d.xy - mid_;
      if (k > .5 && t < GO) l = (vec2(hash(vec2(s.x, floor(k + .5))), hash(vec2(s.y, floor(k + .5)))) - .5) * c * vec2(.8, .8);
      p = vec3(mid_, 0.) + vec3(l.x, l.y * cos(a), l.y * sin(a)); e = 0.;
    } else if (K == 10) { float b = quick((t - wait) / rise); p = mix(p, d, b) + (1. - b) * b * vec3(d.xy * 1.6, 500. * (s.w - .3)); e = b; }
    else if (K == 11) { // From a few large pixels to fine ones.
      float l = clamp((t - .75) / .26, 0., 4.), i = floor(l), m = soft(fract(l) * 2.2), g = grid(i), n = grid(i + 1.); vec2 from = (floor(d.xy / g) + .06 + .88 * s.xy) * g, to = i >= 3. ? d.xy : (floor(d.xy / n) + .06 + .88 * s.xy) * n;
      p = mix(p, vec3(i >= 4. ? d.xy : mix(from, to, m), 0.), e); e = l >= 4. ? .4 : 0.;
    } else if (K == 14) { // Two halves that slide in, meet and give a little.
      bool left = d.x < 0.; float in_ = clamp((t - .12) / .5, 0., 1.), shut = clamp((t - .8) / .22, 0., 1.), h = max(0., t - 1.02); shut *= shut * shut;
      p = d + vec3((left ? -1. : 1.) * (W * .75 * (1. - quick(in_)) + W * .1 * (1. - shut) + 15. * sin(min(h * 16., 3.1416)) * exp(-h * 3.)), (left ? -1. : 1.) * H * .16 * (1. - soft((t - .4) / .38)) + 7. * sin(h * 34.) * exp(-h * 8.), 0.); e = soft(h / .5) * .5;
    } else p = mix(p, d, e) + flow(p / 170., t * 2.) * mid * H * .1;
    if (K == 5) { float a = mid * .9; p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz; }
    // The time is never quite still.
    p += flow(d / 95., t * 2.1) * e * vec3(1.6, 2.2, 9.);
    float since = t - 1.35;
    if (K == 0) p.y += e * sin(d.x * .045 - t * 21.) * 9. * exp(-abs(d.x / W + .62 - since * 1.25) * 9.);
    if (K == 1 && s.w > .93) { float drip = fract(t * .8 + s.x); p.y += e * drip * drip * H * .5; }
    if (K == 3) p += e * vec3(sin(d.y * .05 + t * 6.), -abs(sin(t * 7. + s.x * TAU)) * 4. * s.w, 0.) * vec3(1.6, 1., 0.);
    if (K == 4) p.y += e * swell(d.xz * 1.2, t) * .3;
    if (K == 10) p *= 1. + .12 * exp(-max(0., t - 1.6) * 5.) * step(1.6, t);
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
  else if (K == 7) { f = t - go - s.w * .06 - abs(ax - .5) * .25; if (!out_ && f > 0.) { p.z -= soft(f / .45) * s.z * 620.; p.y += pow(max(0., f - .3), 2.) * H * 3.2; } } // The digits grow into towers of their own and sink.
  else if (K == 8) { f = t - go; if (f > 0.) { float band = floor(clamp(ay * 1.9 - .45, 0., .999) * 3.) - 1.; if (!out_) p.xz = spin(p.xz, (band == 0. ? -1. : 1.) * soft(f / 1.2) * 1.75); p *= 1. + f * f * (out_ ? 2.4 : 1.3); } }
  else if (K == 9) { float c = H / CELL; vec2 at_ = out_ ? vec2((s.x - .5) * W * 1.1, (s.y - .5) * H * .999) : d.xy; if (t > go && flap(floor(at_ / c), t) >= 2.5) p.y += H * 4.; }
  else if (K == 10) { f = t - go - s.z * .06; if (f > 0.) { float a = s.x * TAU, b = max(0., f - .42); p = mix(p, vec3(0., 0., 0.), pow(clamp(f / .42, 0., 1.), 3.)); if (b > 0.) p = vec3(cos(a), sin(a) * .34, sin(a) * .9) * (quick(b / 1.5) * W * (.62 + .1 * s.w * s.w) + b * 160.); } }
  else if (K == 11) { f = t - go; if (!out_ && f > 0.) { float g = grid(3. - min(3., floor(f / .1))); vec2 cell = floor(d.xy / g); p = vec3((cell + .06 + .88 * s.xy) * g, 0.); } }
  else if (K == 12) { f = t - go - s.z * .1; if (!out_ && f > 0.) { float a = atan(d.y * 1.6, d.x) + f * 1.5 + (s.w - .5) * .5, b = soft(f / .5); p = mix(p, vec3(cos(a), sin(a), 0.) * (H * .3 + (s.x - .5) * 16. + f * f * W * .75), b); } }
  else if (K == 13) { f = t - go - s.w * .12; if (!out_ && f > 0.) p = mix(p, world(t), soft(f / .6)); }
  else if (K == 14) { f = t - go; if (!out_ && f > 0.) { float pull = f < .16 ? -sin(f / .16 * 3.1416) * 7. : 0.; f = max(0., f - .16); p.x += (d.x < 0. ? -1. : 1.) * (f * f * W * 2.6 + pull); p.y += (d.x < 0. ? 1. : -1.) * f * f * H * .5; } }
  else { float far = length(p.xy) / W; f = t - go - far * .35; if (f > 0.) p += vec3(normalize(p.xy + vec2(.01)) * (f * f * 1.5 + .07 * sin(min(1., f * 6.) * 3.1416)) * min(1., far * 9.) * H, f * f * 320.); }
  float e = settled(t);
  if (K == 9 && S > .5) { // The next flap has the page on it.
    float c = H / CELL; vec2 a = d.xy; if (out_) a = vec2((s.x - .5) * W * 1.1, (s.y - .5) * H * .999);
    vec2 to = floor(home / c), from = floor(a / c); float x = max(to.x, from.x) * c / W + .5, u = clamp((t - go - x * .5 - .4 - hash(to) * .1) / .2, 0., 1.);
    if (u > 0.) { vec2 mid_ = (to + .5) * c, l = home - mid_; float turn = (1. - u * u * (3. - 2. * u)) * TAU / 4.; p = vec3(mid_ + vec2(l.x, l.y * cos(turn)), l.y * sin(turn)); }
  } else if (e > 0.) {
    vec2 to = home; if (K == 11) { float i = floor((t - go - .8) / .1); if (i < 4.) { float g = grid(max(i, 0.)); to = (floor(home / g) + .06 + .88 * s.xy) * g; } }
    p = clamp(p, vec3(-R * 1.1, -1500.), vec3(R * 1.1, 420.)); p = mix(p, vec3(to, 0.), e) + flow(p / 190., t * 2.) * e * (1. - e) * H * .3;
  }
  return p;
}
vec3 seen(float t) {
  vec3 p = place(t); float still = 1. - soft((t - ${LEAVE.toFixed(2)}) / .8), a = (.42 * exp(-t * 1.1) - .1 * sin(t * 1.15 - .5)) * still, b = (K == 4 ? .1 : .05 * sin(t * .9)) * still;
  if (K == 7) b = (.4 - .33 * soft((t - .7) / 1.1)) * still;
  if (K == 9 || K == 11 || K == 13 || K == 14) { a *= .45; b *= .5; }
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz;
  float near = D - p.z; return vec3(p.xy * D / max(near, 60.), near);
}
void main() {
  vec3 now = seen(T), was = seen(T - .018); bool out_ = aim.w > .5;
  float big = D / max(now.z, 60.); vec2 v = now.xy - was.xy; float far = length(v); if (far > R.y * .55 || (K == 1 && v.y < -R.y * .1)) { v = vec2(0.); far = 0.; }
  bool blur = out_ && s.w > .985 && K < 7; float size = G * (out_ ? .75 + 1.5 * s.z * s.z : .85 + .4 * s.w) * clamp(big, .45, 3.2); if (blur) size *= mix(6., 1., settled(T));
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
  if (K == 8 && !out_) shine *= 1. - soft((T - GO - .3) / .4);
  if (K == 9) shine *= out_ ? .5 : mix(1., .4, smoothstep(.5, 1., flap(floor(aim.xy / (R.y / CELL)), T)));
  if (K == 7 && now.z > D + 100.) shine *= exp(-(now.z - D - 100.) / 420.);
  if (K == 10 && T < 1.2) shine *= .3 + .5 * soft((T - .5) / .5);
  if (K == 10 && T > GO + .1) shine *= mix(1., .3, clamp((T - GO) / .4, 0., 1.)) ;
  if (K == 0 && T > GO + .1) shine *= mix(1., .3, clamp((T - GO - .1) / .3, 0., 1.)) + .7 * soft((T - GO - .6) / .4);
  if (K == 12) shine *= out_ ? smoothstep(3300., 1200., now.z) * 1.3 : 1.;
  if (K == 14 && out_) shine *= 1.8 * exp(-max(0., T - 1.02) * 2.8);
  if (K == 16 && out_) shine *= mix(.5, 1., smoothstep(.0, .5, T));
  if (blur) shine *= .13;
  // A light goes over the digits while they stand.
  float glint = exp(-pow((aim.x / R.x + aim.y / R.y * .25 + .75 - (T - 1.45) * 1.35) * 7., 2.)) * set;
  tint = mix(A, B, set * (.92 - .9 * glint)) * (shine * (out_ ? 1.15 : .5 + .3 * s.z + .35 * (1. - set)) * (1. + glint * .7));
  // In its place a grain has the color of what is there, and the page itself comes forward under it.
  float e = K == 9 ? S * step(GO + .4, T) * smoothstep(0., .1, T - GO - .4 - max(home.x, out_ ? (s.x - .5) * R.x : aim.x) / R.x * .5 - .25) : settled(T);
  tint = mix(tint, hue * 1.6 / (1. + far / size * .2) * (1. - smoothstep(${LAST.toFixed(2)} - .75, ${LAST.toFixed(2)} - .05, T)), e); at = q; soft_ = blur ? 1. : 0.;
  if (K == 15) e = S * soft((T - GO - .3 - s.w * .4) / .85);
  if (K == 15) tint = mix(was_, hue, e) * smoothstep(0., .3, T - GO - s.w * .4) * 1.6 / (1. + far / size * .2) * (1. - smoothstep(${LAST.toFixed(2)} - .75, ${LAST.toFixed(2)} - .05, T)) * mix(1., 1. - smoothstep(.75, 1.3, T - GO), 1. - S);
}`
const FRAGMENT = `#version 300 es
precision mediump float; in vec3 tint; in vec2 at; in float soft_; out vec4 c;
void main() { float r = length(at); vec3 x = tint * (soft_ > .5 ? smoothstep(1., .75, r) : smoothstep(1.15, .7, r)); c = vec4(x, max(x.r, max(x.g, x.b))); }`

export default function start({ style, picture, text, font, weight, line, color, visits = [], behind, speed = 1, film }) {
  const W = innerWidth, H = innerHeight, sharp = Math.min(2, devicePixelRatio || 1), canvas = document.createElement('canvas'), K = film ? REEL : STYLES[style] ?? 0
  canvas.width = W * sharp; canvas.height = H * sharp; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:6'
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' })
  if (!gl) return { shown: Promise.resolve(), over: Promise.resolve() }
  document.body.append(canvas)

  // The digits, picked evenly from what is drawn.
  const fine = 1.5, pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), gw = pen.canvas.width = Math.ceil(W * fine), gh = pen.canvas.height = Math.ceil(H * fine)
  pen.font = `${weight} 100px ${font}`; const wide = pen.measureText(text), high = wide.actualBoundingBoxAscent + wide.actualBoundingBoxDescent
  const size = 100 * Math.min(gw * .66 / wide.width, gh * .5 / high); pen.font = `${weight} ${size}px ${font}`; pen.textAlign = 'center'; pen.fillStyle = '#fff'
  const m = pen.measureText(text); pen.fillText(text, gw / 2, gh / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  const named = K === STYLES.dotdeck, wideName = gw * .62 / 730, left = gw * .19, top_ = gh / 2 - 82 * wideName
  if (named) { pen.clearRect(0, 0, gw, gh); pen.setTransform(wideName, 0, 0, wideName, left, top_); pen.fill(new Path2D(NAME)); pen.setTransform(1, 0, 0, 1, 0, 0) }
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
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, code.replace('KIND', K)); gl.compileShader(s); gl.attachShader(program, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('start', gl.getShaderInfoLog(s)) }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { finish(); return { shown, over } }
  gl.useProgram(program)
  const put = (name, n, stride, offset, each) => { const at = gl.getAttribLocation(program, name); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(at, each) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); put('q', 2, 0, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const dataAt = gl.getParameter(gl.ARRAY_BUFFER_BINDING); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); put('aim', 4, 32, 0, 1); put('s', 4, 32, 16, 1)
  const u = name => gl.getUniformLocation(program, name), time = u('T')
  // Where each grain ends and its color there: some draw the large figures of the page, the others what is behind it.
  const homes = new Float32Array(COUNT * 5), homeAt = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, homeAt); gl.bufferData(gl.ARRAY_BUFFER, homes, gl.DYNAMIC_DRAW); put('home', 2, 20, 0, 1); put('hue', 3, 20, 8, 1)
  let asked = !!film
  // The film's last picture: a grain for each place, more of them where it is bright.
  function fall() {
    const w = 422, h = Math.max(1, Math.round(w * H / W)), p = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), fit = Math.max(w / film.videoWidth, h / film.videoHeight); p.canvas.width = w; p.canvas.height = h
    p.drawImage(film, (w - film.videoWidth * fit) / 2, (h - film.videoHeight * fit) / 2, film.videoWidth * fit, film.videoHeight * fit)
    const d = p.getImageData(0, 0, w, h).data, was = new Float32Array(COUNT * 3)
    for (let i = 0; i < COUNT; i++) {
      let x, y, m; for (let j = 0; j < 6; j++) { x = Math.random(); y = Math.random(); m = ((y * h | 0) * w + (x * w | 0)) * 4; if (Math.random() < (Math.max(d[m], d[m + 1], d[m + 2]) / 235) ** 1.6) break }
      data[i * 8] = (x - .5) * W; data[i * 8 + 1] = (y - .5) * H; data[i * 8 + 3] = 0; was.set([d[m] / 255, d[m + 1] / 255, d[m + 2] / 255], i * 3)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, dataAt); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, was, gl.STATIC_DRAW); put('was_', 3, 12, 0, 1)
  }
  async function settle() {
    try {
      const page = await behind?.(); if (!page || gone) return
      const { width: w, height: h } = page.picture, back = page.picture.getContext('2d').getImageData(0, 0, w, h).data, ink = page.figures.getContext('2d').getImageData(0, 0, page.figures.width, page.figures.height).data, fw = page.figures.width, k = W / fw, marks = []
      for (let i = 0; i < ink.length / 4; i++) if (ink[i * 4 + 3] > 110) marks.push(i)
      const drawn = Math.min(6500, Math.floor(marks.length * .9))
      for (let i = 0; i < COUNT; i++) {
        const o = i * 5, n = i - outside
        if (n >= 0 && n < drawn) { const m = marks[Math.floor((n + Math.random()) / drawn * marks.length)] ?? marks[0]; homes.set([(m % fw + Math.random()) * k - W / 2, ((m / fw | 0) + Math.random()) * k - H / 2, ink[m * 4] / 255, ink[m * 4 + 1] / 255, ink[m * 4 + 2] / 255], o); continue }
        // More of them where it is bright.
        let x, y, m; for (let j = 0; j < 4; j++) { x = Math.random(); y = Math.random(); m = ((y * h | 0) * w + (x * w | 0)) * 4; if (Math.random() < .12 + Math.max(back[m], back[m + 1], back[m + 2]) / 150) break }
        homes.set([(x - .5) * W, (y - .5) * H, back[m] / 255, back[m + 1] / 255, back[m + 2] / 255], o)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, homeAt); gl.bufferData(gl.ARRAY_BUFFER, homes, gl.DYNAMIC_DRAW)
      if (film || now() < LEAVE + .25) gl.uniform1f(u('S'), 1)
    } catch (e) { console.warn('start', e) }
  }
  const now = () => (performance.now() - begun) / 1000 * speed
  // Thin digits get small grains and heavy ones larger, so they are as full.
  gl.uniform1f(u('G'), Math.max(1.4, Math.min(3, 1.5 * Math.sqrt(dots.length / fine / fine / inside)))); gl.uniform2f(u('R'), W, H)
  gl.uniform3f(u('A'), a[0] / 255, a[1] / 255, a[2] / 255); gl.uniform3f(u('B'), b[0] / 255, b[1] / 255, b[2] / 255)
  // One tower for each page, as high as it is used. The rest of the town is low.
  const most = Math.max(1, ...visits), spots = [10, 17, 9, 11, 16, 18, 8, 12, 24, 3, 23, 25, 2, 4, 15, 19, 7, 13, 22, 26, 1, 5, 14, 20, 21, 27, 0, 6]
  const tall = Array.from({ length: 28 }, (_, i) => .1 + (i * .618 % 1) * .3); [...visits].sort((x, y) => y - x).slice(0, 28).forEach((n, i) => { if (n) tall[spots[i]] = .25 + .75 * Math.sqrt(n / most) })
  if (named) { const k = wideName / fine; gl.uniform4f(u('L'), left / fine - W / 2 + 50 * k, top_ / fine - H / 2 + 100 * k, 50 * k, left / fine - W / 2 + 76 * k) }
  gl.uniform1fv(u('U'), tall); const [hh, mm] = text.split(':').map(Number); gl.uniform2f(u('C'), ((hh || 0) % 12 + (mm || 0) / 60) / 12, (mm || 0) / 60)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.viewport(0, 0, canvas.width, canvas.height)

  canvas.addEventListener('pointerdown', e => { e.stopPropagation(); if (!skip) { skip = performance.now(); show(); canvas.style.transition = 'opacity .3s'; canvas.style.opacity = 0; setTimeout(finish, 320) } })
  if (!film) setTimeout(finish, LAST * 1000 + 2500) // Never in the way, whatever happens.
  function draw(now) {
    if (gone) return
    begun ||= now - (film ? LEAVE * 1000 / speed : 0); const t = (now - begun) / 1000 * speed
    if (t > LAST) return finish()
    if (t > 1.95 && !asked) { asked = true; settle() } // While the digits stand, so a slow moment is not seen.
    if (t > LEAVE + 1.08) show()
    gl.uniform1f(time, t); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT)
    requestAnimationFrame(draw)
  }
  if (!film) { requestAnimationFrame(draw); return { shown, over } }
  // For a film everything is made ready while it plays. go: the film ends here.
  canvas.style.pointerEvents = 'none'
  gl.uniform1f(time, LAST); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT) // Nothing is seen, but the graphics card has it ready.
  return { shown, over, ready: settle, stop: finish, go() { try { fall() } catch (e) { console.warn('start', e); return finish() } canvas.style.pointerEvents = ''; setTimeout(finish, (LAST - LEAVE) * 1000 / speed + 1500); requestAnimationFrame(draw) } }
}
