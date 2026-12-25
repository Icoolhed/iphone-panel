// When the panel starts: grains of light gather into the time, and then they fly out to where the page has its things.
// Gives back two moments: when the page behind may be shown, and when all is over.
const soft = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10), out = x => x >= 1 ? 1 : 1 - Math.pow(1 - Math.max(0, x), 4)
const STAY = 2700, FLY = 1150, TAU = Math.PI * 2

// How the grains come. set gives a grain its place, when it leaves for its digit and how long that takes. at says where it is until then:
// x, y, how large, and how tall compared to its width. u and v are chance, 0 to 1. dx and dy is its place in the digits.
export const STYLES = {
  line: {
    set: (g, W, H, i, n) => { g.x = W * (.03 + .94 * (i + g.u) / n); g.y = H / 2 + (g.v - .5) * 1.6; g.wait = 540 + Math.abs(g.x / W - .5) * 660 + g.r * 260; g.rise = 1250 },
    at: (g, t, W) => [W / 2 + (g.x - W / 2) * out(t / 750), g.y, 1, 1],
  },
  rain: {
    set: (g, W, H) => { g.wait = 260 + (1 - g.dy / H) * 1650 + g.r * 420; g.rise = 1 },
    at: (g, t, W, H) => [g.dx, g.dy - (g.wait - t) * H / 620, .8, 5],
  },
  stars: {
    set: (g, W, H) => { g.a = g.u * TAU; g.wait = 1000 + g.r * 420; g.rise = 950 },
    at: (g, t, W, H) => { const z = 1 - (g.v + t / 1500) % 1, far = 14 / (z + .035); return [W / 2 + Math.cos(g.a) * far * 1.5, H / 2 + Math.sin(g.a) * far, (.25 + (1 - z) * 1.1) * Math.min(1, t / 400), 1] },
  },
  embers: {
    set: (g, W, H) => { g.wait = 700 + g.r * 600; g.rise = 1150; g.x = W * g.u },
    at: (g, t, W, H) => [g.x + Math.sin(t / 320 + g.v * TAU) * 16, H + 12 + g.v * H * .5 - t * H / 1500 * (.6 + g.r * .8), .7 + .4 * Math.sin(t / 90 + g.u * 60), 1],
  },
  sea: {
    set: (g, W) => { g.v = Math.round(g.v * 15) / 15; g.wait = 950 + Math.abs(g.u - .5) * 600 + g.r * 180; g.rise = 1100 },
    at: (g, t, W, H) => { const d = g.v; return [W / 2 + (g.u - .5) * W * (.8 + d), H * (.4 + .52 * d * d) + Math.sin(g.u * 11 + t / 300 + d * 7) * 15 * (.3 + d), (.35 + .7 * d) * out(t / 700), 1] },
  },
  orbit: {
    set: (g, W, H) => { g.a = g.u * TAU; g.far = H * (.2 + .26 * Math.sqrt(g.v)); g.wait = 1050 + g.r * 450; g.rise = 1000 },
    at: (g, t, W, H) => { const a = g.a + t / (g.far * 4.2), far = g.far * out(t / 1000); return [W / 2 + Math.cos(a) * far * 1.75, H / 2 + Math.sin(a) * far * .62, .75 + .35 * Math.sin(a), 1] },
  },
  sound: {
    set: (g, W) => { g.bar = Math.floor(g.dx / W * 72); g.wait = 1050 + g.bar / 72 * 400 + g.r * 120; g.rise = 850 },
    at: (g, t, W, H) => [(g.bar + .5) * W / 72 + (g.u - .5) * W / 160, H / 2 + (g.v * 2 - 1) * H * .38 * out(t / 500) * (.08 + Math.abs(Math.sin(t / 210 + g.bar * .53) * Math.sin(t / 390 + g.bar * .21))), .9, 1],
  },
}
// The one that goes with a background.
const SUITS = { rain: 'rain', bubbles: 'embers', smoke: 'embers', fire: 'embers', sparks: 'embers', sea: 'sea', pool: 'sea', aurora: 'sea', waves: 'sea', stars: 'stars', mountains: 'stars', moon: 'orbit', planet: 'orbit', earth: 'orbit', sun: 'orbit', hole: 'orbit', sound: 'sound', cover: 'sound' }
export const suits = field => SUITS[field || 'waves'] || 'line'

export default function start({ style, picture, text, font, weight, line, color, root }) {
  const W = innerWidth, H = innerHeight, D = Math.min(3, devicePixelRatio || 1), canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = W * D; canvas.height = H * D; canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:6'; document.body.append(canvas); c.scale(D, D)

  // The digits, as grains on a grid.
  const step = Math.max(2.5, W / 300), pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const gw = pen.canvas.width = Math.ceil(W / step), gh = pen.canvas.height = Math.ceil(H / step)
  pen.font = `${weight} 100px ${font}`; const wide = pen.measureText(text), high = wide.actualBoundingBoxAscent + wide.actualBoundingBoxDescent
  const size = 100 * Math.min(gw * .66 / wide.width, gh * .52 / high); pen.font = `${weight} ${size}px ${font}`; pen.textAlign = 'center'; pen.fillStyle = '#fff'
  const m = pen.measureText(text); pen.fillText(text, gw / 2, gh / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  const seen = pen.getImageData(0, 0, gw, gh).data, digits = []
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (seen[(y * gw + x) * 4 + 3] > 110) digits.push([(x + .5) * step, (y + .5) * step])
  if (!digits.length) digits.push([W / 2, H / 2])

  // Where the page has something: text, pictures and buttons.
  const places = []; let sum = 0
  for (const e of root?.querySelectorAll('time, b, h1, p, span, svg, img, canvas, .bar') || []) {
    if (e.querySelector('b, span, svg, img, canvas')) continue
    const r = e.getBoundingClientRect(), x = Math.max(0, r.left), y = Math.max(0, r.top), w = Math.min(W, r.right) - x, h = Math.min(H, r.bottom) - y
    if (w > 3 && h > 3) { const share = Math.sqrt(w * h); sum += share; places.push({ x, y, w, h, to: sum }) }
  }
  const spot = () => { const n = Math.random() * sum, p = places.find(p => p.to >= n); return p ? [p.x + Math.random() * p.w, p.y + Math.random() * p.h] : [Math.random() * W, Math.random() * H] }

  // A page with a clock gets its digits from these: the time moves over there.
  const clock = root?.querySelector('time')?.getBoundingClientRect(), xs = digits.map(d => d[0]), ys = digits.map(d => d[1]), min = a => a.reduce((x, y) => Math.min(x, y)), max = a => a.reduce((x, y) => Math.max(x, y))
  const box = [min(xs), min(ys), max(xs) - min(xs) || 1, max(ys) - min(ys) || 1], over_ = clock?.width > 60 && clock.height > 20 && clock.left >= 0 && clock.right <= W + 1
  // Its text is a little lower than its box.
  const there = d => [clock.left + (d[0] - box[0]) / box[2] * clock.width, clock.top + clock.height * (.14 + .72 * (d[1] - box[1]) / box[3])]
  digits.sort((a, b) => a[0] - b[0])
  const way = STYLES[style] || STYLES.line
  const n = Math.max(1600, Math.min(5200, digits.length)), grains = []
  for (let i = 0; i < n; i++) {
    const d = digits[Math.floor(i * digits.length / n)], [tx, ty] = over_ && Math.random() < .5 ? there(d) : spot()
    const g = { dx: d[0], dy: d[1], tx, ty, u: Math.random(), v: Math.random(), r: Math.random(), go: STAY + d[0] / W * 260 + Math.random() * 220, turn: (Math.random() - .5) * 2, lift: 20 + Math.random() * 46 }
    way.set(g, W, H, i, n); grains.push(g)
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
  if (top < 225) a = [a[0], a[1], a[2]].map(x => x * 225 / top) // Few grains on black need a bright color.
  const b = rgb(color), shades = Array.from({ length: 9 }, (_, i) => `rgb(${[0, 1, 2].map(k => Math.round(a[k] + (b[k] - a[k]) * i / 8))})`)

  let show, end; const shown = new Promise(r => show = r), over = new Promise(r => end = r), last = STAY + 480 + FLY
  let begun = 0, skip = 0, gone = false
  const finish = () => { if (gone) return; gone = true; canvas.remove(); show(); end() }
  canvas.addEventListener('pointerdown', e => { e.stopPropagation(); if (!skip) { skip = performance.now(); show(); canvas.style.transition = 'opacity .3s'; canvas.style.opacity = 0; setTimeout(finish, 320) } })
  setTimeout(finish, last + 2500) // Never in the way, whatever happens.
  function draw(now) {
    if (gone) return
    begun ||= now; const t = now - begun
    if (t > last) return finish()
    if (t > STAY + 620) show()
    c.clearRect(0, 0, W, H)
    const heaps = shades.map(() => [])
    for (const g of grains) {
      const up = soft((t - g.wait) / g.rise); let x = g.dx, y = g.dy, s = step * .82, tall = 1, mix = up
      if (up < 1) {
        const [px, py, big, long] = way.at(g, Math.min(t, g.wait + g.rise), W, H), bend = Math.sin(up * Math.PI) * g.lift
        x = px + (g.dx - px) * up + bend * g.turn; y = py + (g.dy - py) * up; s = step * (.62 * big + (.82 - .62 * big) * up); tall = long
      } else if (style === 'rain') y -= 7 * Math.abs(Math.sin((t - g.wait) / 90)) * Math.exp((g.wait - t) / 130) // A drop bounces a little.
      const f = (t - g.go) / FLY
      if (f > 0) {
        const k = soft(f), bend = Math.sin(k * Math.PI) * g.lift
        x += (g.tx - x) * k + bend * g.turn; y += (g.ty - y) * k - bend; s *= f > .72 ? Math.max(0, 1 - (f - .72) / .28) : 1; mix = 1 - .55 * Math.sin(k * Math.PI)
      }
      if (s > .15) heaps[Math.round(mix * 8)].push(x - s / 2, y - s * tall / 2, s, s * tall)
    }
    heaps.forEach((h, i) => { if (!h.length) return; c.fillStyle = shades[i]; c.beginPath(); for (let k = 0; k < h.length; k += 4) c.rect(h[k], h[k + 1], h[k + 2], h[k + 3]); c.fill() })
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  return { shown, over }
}
