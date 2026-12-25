// Skybreak: the steps are a flight from the ground up into space.
const css = `
  .sky { position: relative; height: 100%; overflow: hidden; background: #000; color: #f2efe9; }
  .sky canvas, .sky svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .sky canvas { image-rendering: pixelated; }
  .sky .words { position: absolute; left: max(28px, env(safe-area-inset-left)); top: 30px; width: 50%; }
  .sky h1 { font-size: min(21vh, 10vw); line-height: 1; font-weight: 800; letter-spacing: -.055em; }
  .sky .step { margin-top: 12px; font-size: 23px; font-weight: 600; line-height: 1.2; } .sky .note { margin-top: 3px; font-size: 17px; color: #a9b9cb; }
  .sky .words p { transition: opacity .5s; } .sky .turning p { opacity: 0; }
  .sky .way { fill: none; stroke: #6f8297; stroke-width: 2; stroke-dasharray: 1 9; stroke-linecap: round; }
  .sky .trail { fill: none; stroke: url(#burn); stroke-width: 5; stroke-linecap: round; }
  .sky .rush { fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; stroke-dasharray: 26 230; opacity: 0; }
  .sky .works .rush { opacity: .9; animation: rush 1.5s linear infinite; } @keyframes rush { from { stroke-dashoffset: 256; } to { stroke-dashoffset: 0; } }
  .sky .mark { fill: #000; stroke: #6f8297; stroke-width: 2; } .sky .mark.done { fill: #ffd9a0; stroke: none; } .sky .mark.now { fill: #fff; stroke: #ff8a3c; stroke-width: 3; }
  .sky figure { position: absolute; right: max(28px, env(safe-area-inset-right)); bottom: max(22px, env(safe-area-inset-bottom)); width: 27%; transition: all .5s cubic-bezier(.22, 1, .36, 1); }
  .sky img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 6px; }
  .sky figcaption { position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 16px 12px; font-size: 19px; background: linear-gradient(transparent, #000c); opacity: 0; transition: opacity .3s; }
  .sky figure.big { width: 100%; right: 0; bottom: 0; height: 100%; z-index: 2; } .sky .big img { height: 100%; border-radius: 0; } .sky .big figcaption { opacity: 1; padding: 40px 28px 24px; }
  @media (prefers-reduced-motion: reduce) { .sky .rush { display: none; } }
`
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
// The edge of the planet, with its air fading into space.
function scene(canvas) {
  const w = canvas.width = Math.ceil(canvas.clientWidth / 2), h = canvas.height = Math.ceil(canvas.clientHeight / 2)
  if (!w || !h) return
  const c = canvas.getContext('2d'), image = c.createImageData(w, h), R = w * 1.5, cx = w * .3, cy = h * .86 + R
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const up = R - Math.hypot(x - cx, y - cy), i = (y * w + x) * 4, dot = (B[(y & 3) * 4 + (x & 3)] + .5) / 16
    const air = up < 0 ? Math.exp(up / (h * .13)) : Math.exp(-up / (h * .05)) * .5
    const level = Math.floor(air * 7 + dot) / 7
    image.data[i] = 90 * level * level; image.data[i + 1] = 165 * level ** 1.35; image.data[i + 2] = 255 * level ** .9; image.data[i + 3] = 255
    if (air < .06 && random() < .0022) image.data.fill(110 + random() * 145, i, i + 3)
  }
  c.putImageData(image, 0, 0)
}

export default (root, page, ctx) => {
  root.innerHTML = '<style>' + css + `</style><main class="sky"><canvas></canvas><svg><defs><linearGradient id="burn" gradientUnits="userSpaceOnUse"><stop stop-color="#ff5a1f" stop-opacity="0"/><stop offset=".5" stop-color="#ff7a2c"/><stop offset="1" stop-color="#fff1d6"/></linearGradient></defs>
    <path class="way"/><path class="trail"/><path class="rush"/><g></g></svg>
    <div class="words"><h1>Skybreak</h1><p class="step"></p><p class="note"></p></div><figure hidden><img alt=""><figcaption></figcaption></figure></main>`
  const $ = q => root.querySelector(q)
  let p, turn = 0, drawn = ''
  const at = t => [innerWidth * (.04 + .9 * t), innerHeight * (.9 - .78 * t ** 2.3)]
  const path = (a, b) => 'M' + Array.from({ length: 41 }, (_, i) => at(a + (b - a) * i / 40).map(n => n.toFixed(1)).join(' ')).join('L')

  function flight() {
    const n = p.steps.length, done = p.steps.filter(s => s.state === 'done').length
    const place = i => (i + .5) / Math.max(1, n), head = n ? Math.max(place(done - 1), .02) : .5
    $('.way').setAttribute('d', path(0, 1)); $('.trail').setAttribute('d', path(0, head)); $('.rush').setAttribute('d', path(0, head))
    const [x1, y1] = at(0), [x2, y2] = at(head), burn = $('#burn')
    for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) burn.setAttribute(k, v)
    // Finished steps first, so the trail is unbroken even when they were done in another order.
    const order = [...p.steps].sort((a, b) => ['done', 'now', 'left'].indexOf(a.state) - ['done', 'now', 'left'].indexOf(b.state))
    $('g').innerHTML = order.map((s, i) => { const [x, y] = at(place(i)); return `<circle class="mark ${['done', 'now'].includes(s.state) ? s.state : ''}" cx="${x}" cy="${y}" r="${s.state === 'now' ? 7 : 5}"/>` }).join('')
  }
  function tell() {
    if (!p) return
    const now = p.steps.filter(s => s.state === 'now'), s = now[turn % now.length] || p.steps.find(s => s.state === 'left')
    $('.step').textContent = s?.text || ''; $('.note').textContent = s?.note || ''
    const pic = p.pictures[turn % p.pictures.length]
    $('figure').hidden = !pic
    if (pic) { const url = ctx.picture(pic.id); if (!$('img').src.endsWith(url)) $('img').src = url; $('figcaption').textContent = pic.text }
  }
  setInterval(() => {
    if ($('.big')) return
    $('.words').classList.add('turning')
    setTimeout(() => { turn++; tell(); $('.words').classList.remove('turning') }, 500)
  }, 9000)
  $('figure').onclick = () => $('figure').classList.toggle('big')
  scene($('canvas')); addEventListener('resize', () => { scene($('canvas')); if (p) flight() })
  return next => {
    p = next
    $('svg').classList.toggle('works', p.working)
    const key = JSON.stringify([p.steps, p.pictures])
    if (key !== drawn) { drawn = key; flight(); tell() }
  }
}
