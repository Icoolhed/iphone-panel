// When the panel starts: a line of light opens, its grains rise and become the time, and then they fly out to where the page has its things.
// Gives back two moments: when the page behind may be shown, and when all is over.
const soft = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10), out = x => x >= 1 ? 1 : 1 - Math.pow(1 - Math.max(0, x), 4)
const LINE = 750, RISE = 1250, STAY = 2700, FLY = 1150

export default function start({ text, font, weight, line, color, root }) {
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
  const n = Math.max(1600, Math.min(5200, digits.length)), grains = []
  for (let i = 0; i < n; i++) {
    const d = digits[Math.floor(i * digits.length / n)], [tx, ty] = over_ && Math.random() < .5 ? there(d) : spot()
    // It begins on the line close to where it will end up, so the digits grow straight out of it.
    const x = W * (.03 + .94 * (i + Math.random()) / n), far = Math.abs(x - W / 2) / (W / 2)
    grains.push({ x, y: H / 2 + (Math.random() - .5) * 1.6, dx: d[0], dy: d[1], tx, ty, wait: LINE * .72 + far * 330 + Math.random() * 260, go: STAY + d[0] / W * 260 + Math.random() * 220, turn: (Math.random() - .5) * 2, lift: 20 + Math.random() * 46, mix: 0 })
  }
  const rgb = v => { const p = document.createElement('canvas').getContext('2d'); p.fillStyle = v; p.fillRect(0, 0, 1, 1); return p.getImageData(0, 0, 1, 1).data }
  const a = rgb(line), b = rgb(color), shades = Array.from({ length: 9 }, (_, i) => `rgb(${[0, 1, 2].map(k => Math.round(a[k] + (b[k] - a[k]) * i / 8))})`)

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
    const opened = out(t / LINE), heaps = shades.map(() => [])
    for (const g of grains) {
      let x = W / 2 + (g.x - W / 2) * opened, y = g.y, s = step * .62, mix = 0
      const up = soft((t - g.wait) / RISE)
      if (up > 0) {
        const bend = Math.sin(up * Math.PI) * g.lift
        x += (g.dx - x) * up + bend * g.turn; y += (g.dy - y) * up - bend * .5 * Math.sign(H / 2 - g.dy || 1); mix = up; s = step * (.62 + .2 * up)
      }
      const f = (t - g.go) / FLY
      if (f > 0) {
        const k = soft(f), bend = Math.sin(k * Math.PI) * g.lift
        x += (g.tx - x) * k + bend * g.turn; y += (g.ty - y) * k - bend; s *= f > .72 ? Math.max(0, 1 - (f - .72) / .28) : 1; mix = 1 - .55 * Math.sin(k * Math.PI)
      }
      if (s > .15) heaps[Math.round(mix * 8)].push(x - s / 2, y - s / 2, s)
    }
    heaps.forEach((h, i) => { if (!h.length) return; c.fillStyle = shades[i]; c.beginPath(); for (let k = 0; k < h.length; k += 3) c.rect(h[k], h[k + 1], h[k + 2], h[k + 2]); c.fill() })
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  return { shown, over }
}
