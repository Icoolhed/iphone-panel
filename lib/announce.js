// A dithered wave crosses the screen and leaves the project's name behind. Tap to close.
const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
const CELL = 3, SHOW = 5200
const rgb = value => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = value.trim() || '#fff'; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data }

export default ({ name, label }) => new Promise(done => {
  const view = getComputedStyle(document.getElementById('view')), box = document.body.appendChild(document.createElement('canvas'))
  const w = box.width = Math.ceil(innerWidth / CELL), h = box.height = Math.ceil(innerHeight / CELL)
  box.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:9;background:#000;transition:opacity .6s'
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  paint.canvas.width = w; paint.canvas.height = h
  const family = view.fontFamily, lines = [name]
  let size = h * .34
  const fits = () => { paint.font = `700 ${size}px ${family}`; return lines.every(l => paint.measureText(l).width < w * .88) }
  if (!fits() && name.includes(' ')) {
    // Two lines, split where they come out most even.
    const words = name.split(' '), cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
    lines.splice(0, 1, ...cuts.sort((a, b) => Math.max(...a.map(x => x.length)) - Math.max(...b.map(x => x.length)))[0])
  }
  while (size > 8 && !fits()) size *= .94
  paint.fillStyle = '#fff'; paint.textBaseline = 'middle'; paint.textAlign = 'left'
  const left = w * .06
  lines.forEach((l, i) => paint.fillText(l, left, h * .54 + (i - (lines.length - 1) / 2) * size * 1.05))
  // The small text is ordinary text, because letters this small cannot be read as dots.
  const small = document.body.appendChild(document.createElement('div'))
  small.textContent = label
  small.style.cssText = `position:fixed;z-index:10;pointer-events:none;left:6%;bottom:${46 + lines.length * size * .55 / h * 100 + 2}%;font-size:24px;color:${view.getPropertyValue('--dim')};transition:opacity .6s`
  const ink = paint.getImageData(0, 0, w, h).data, out = box.getContext('2d'), image = out.createImageData(w, h)
  const fore = rgb(view.getPropertyValue('--text')), line = rgb(view.getPropertyValue('--line'))
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, start = performance.now()
  let over = false
  function end() { if (over) return; over = true; box.style.opacity = small.style.opacity = 0; setTimeout(() => { box.remove(); small.remove(); done() }, 600) }
  box.addEventListener('pointerdown', e => { e.stopPropagation(); end() })
  function frame(t) {
    const age = still ? 3000 : t - start, front = (age / 1500) * 1.5 - .25
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, at = x / w + .07 * Math.sin(y / h * 5 + age / 420), gap = front - at
      const limit = (B[(y & 7) * 8 + (x & 7)] + .5) / 64
      const wave = Math.max(0, 1 - Math.abs(gap) / .2) * (.55 + .45 * Math.sin(x / 9 + y / 13 + age / 300))
      const word = gap > 0 ? ink[i + 3] / 255 * Math.min(1, gap * 5) : 0
      const c = word > limit ? fore : wave > limit ? line : null
      image.data[i] = c ? c[0] : 0; image.data[i + 1] = c ? c[1] : 0; image.data[i + 2] = c ? c[2] : 0; image.data[i + 3] = 255
    }
    out.putImageData(image, 0, 0)
    if (age > SHOW || still && t - start > SHOW) return end()
    if (!over) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  setTimeout(end, SHOW + 1000)
})
