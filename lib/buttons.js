// A page of widgets. pages/*.json says which widgets, in which order.
// Drawn like the clock page: figures and the song on top, a line, and the buttons below it.
const css = `
  .widgets { height: 100%; display: grid; grid-template-rows: 1fr auto;
    padding: 22px max(28px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left)); }
  .widgets button { min-width: 0; border: 0; border-radius: 6px; background: none; color: var(--text); padding: 0; font: inherit; text-align: left; }
  .widgets button svg { transition: transform .35s cubic-bezier(.22, 1, .36, 1); }
  .widgets button.press svg { transform: scale(.84); transition-duration: .08s; }
  .widgets button:focus-visible { outline: 2px solid var(--text); }
  .widgets svg { fill: currentColor; display: block; }
  .widgets .bar { height: 5px; background: var(--track); }
  .widgets .bar i { display: block; height: 100%; background: var(--text); transform: scaleX(0); transform-origin: left; transition: transform .8s; }

  .widgets .top { min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 0 36px; align-items: center; padding-bottom: 14px; }
  .widgets .top.many { grid-auto-flow: row; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .widgets .figure header { display: flex; justify-content: space-between; color: var(--dim); font-variant-numeric: tabular-nums; }
  .widgets .figure b { display: block; margin-top: 4px; font-size: min(25vh, 11.5vw); line-height: 1; font-weight: var(--big, 600); font-family: var(--numbers, var(--font)); letter-spacing: -.045em; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .widgets .figure b small { font-size: .36em; font-weight: 600; letter-spacing: 0; margin-left: .18em; color: var(--dim); }
  .widgets .many .figure b { font-size: min(14vh, 7vw); }
  .widgets .figure { min-width: 0; align-self: stretch; display: flex; flex-direction: column; justify-content: center; }
  .widgets .figure canvas { flex: 1 1 0; min-height: 0; width: 100%; margin-top: 12px; image-rendering: pixelated; }
  .widgets .many .figure canvas { display: none; }
  .widgets .many .song h1, .widgets .many .song img:not([hidden]) + div h1 { font-size: min(9vh, 4.4vw); -webkit-line-clamp: 1; } .widgets .many .song p { font-size: 17px; } .widgets .many .along { margin-top: 8px; }
  .widgets .figure.hot b, .widgets .figure.hot header span { color: var(--hot-text); }

  .widgets.dated .top { grid-auto-flow: row; grid-template-rows: auto 1fr; gap: 12px 36px; } .widgets.dated .figure b { font-size: min(19vh, 9vw); } .widgets.dated .figure canvas { display: none; }
  .widgets .year { grid-column: 1 / -1; align-self: stretch; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
  .widgets .year header { display: flex; justify-content: space-between; color: var(--dim); font-variant-numeric: tabular-nums; white-space: pre; } .widgets .year canvas { flex: 1 1 0; min-height: 0; width: 100%; }
  .widgets .song { grid-column: span 2; min-width: 0; display: flex; align-items: center; gap: 24px; }
  .widgets .song > div { flex: 1; min-width: 0; }
  .widgets .song img { flex: none; width: min(44vh, 22vw); aspect-ratio: 1; object-fit: cover; border-radius: 6px; } .widgets .song img[hidden] { display: none; }
  .widgets .song img:not([hidden]) + div h1 { font-size: min(10.5vh, 5vw); }
  .widgets .many .song img { width: 18vh; } .widgets .many .song { gap: 14px; }
  .widgets .song h1 { font-size: min(13vh, 6.2vw); line-height: 1.12; font-weight: var(--big, 600); letter-spacing: -.03em; overflow-wrap: anywhere;
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .widgets .song p { margin-top: 4px; color: var(--dim); font-size: 21px; min-height: 1.25em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .widgets .along { margin-top: 20px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 16px; color: var(--dim); font-variant-numeric: tabular-nums; }
  .widgets .along[hidden] { display: none; } .widgets .along .bar i { transition: transform 1.5s linear; }
  /* A page with only a song: the cover runs off the left edge and everything else stands beside it. */
  .widgets.stage { position: relative; } .widgets.stage .top { display: flex; flex-direction: column; justify-content: center; align-items: stretch; gap: 14px; }
  .widgets.stage .song { display: block; } .widgets.stage h1, .widgets.stage .song img:not([hidden]) + div h1 { font-size: min(13vh, 6vw); }
  .widgets.stage .song img { position: absolute; left: 0; top: 0; width: 47vw; height: 100%; border-radius: 0; aspect-ratio: auto; -webkit-mask-image: linear-gradient(90deg, #000 62%, #0000); mask-image: linear-gradient(90deg, #000 62%, #0000); }
  .widgets.cover { padding-left: 48vw; }
  .widgets.cover .row { gap: 0 4px; } .widgets.cover .row > button { justify-content: center; margin: 0; padding: 0; } .widgets.cover .row > button span { display: none; } .widgets.cover .volume { padding-right: 6px; }
  .widgets .deck { display: flex; margin-left: -20px; }
  .widgets .deck button { width: 84px; height: 76px; display: grid; place-items: center; }
  .widgets .deck svg { width: 40px; height: 40px; } .widgets .deck .play svg { width: 54px; height: 54px; }

  .widgets .row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 0 36px; border-top: 2px solid var(--line); padding-top: 14px; }
  .widgets .row button { height: 56px; display: flex; align-items: center; gap: 12px; padding: 0 10px; margin-left: -10px; }
  .widgets .row svg { flex: none; width: 28px; height: 28px; }
  .widgets .row span, .widgets .all span { overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
  .widgets .row span { white-space: nowrap; }
  .widgets .row.tight { gap: 0 6px; }
  .widgets .row.tight button { flex-direction: column; justify-content: center; gap: 4px; padding: 0; margin: 0; font-size: 13px; }
  .widgets .volume { grid-column: span 2; display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 6px; margin-left: -14px; padding-right: 24px; }
  .widgets .volume button { width: 56px; padding: 0; margin: 0; justify-content: center; }
  .widgets .volume .bar i { transition-duration: .3s; }

  .widgets.plain { grid-template-rows: none; }
  .widgets .all { margin: 0 -16px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); }
  .widgets .all button { position: relative; border-radius: 0; display: flex; flex-direction: column; justify-content: center; gap: 16px; padding: 0 12px 0 16px; font-size: 20px; line-height: 1.3; font-weight: 600; }
  .widgets .all button:nth-child(n+5)::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: var(--line); }
  .widgets .all button:nth-child(4n+1)::before { left: 16px; } .widgets .all button:nth-child(4n)::before { right: 16px; }
  .widgets .all svg { width: 44px; height: 44px; }
  .widgets .all .counting { gap: 10px; }
  .widgets .all .counting svg { display: none; }
  .widgets .all .counting span { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(15vh, 7vw); line-height: 1; letter-spacing: -.045em; }
  .widgets .all .counting::after { content: attr(data-name); font-size: 17px; font-weight: 400; color: var(--dim); }

  .widgets.free { grid-template: repeat(6, minmax(0, 1fr)) / repeat(12, minmax(0, 1fr)); gap: 0 16px; }
  .widgets .cell { position: relative; min-width: 0; min-height: 0; container-type: size; display: flex; flex-direction: column; justify-content: center; color: var(--text); }
  .widgets .cell > * { min-width: 0; } .widgets .cell.center { text-align: center; } .widgets .cell.right { text-align: right; }
  .widgets .cell header { color: var(--dim); } .widgets .cell.center .figure header { justify-content: center; gap: 12px; } .widgets .cell.right .figure header { justify-content: flex-end; gap: 12px; }
  .widgets .cell time, .widgets .cell .figure b { display: block; margin: 0; white-space: nowrap; font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); letter-spacing: -.045em; line-height: .95; font-variant-numeric: tabular-nums; }
  .widgets .cell time { font-size: min(102cqh, 48cqw); } .widgets .cell time i { display: inline-block; font-style: normal; } .widgets .cell header + time { font-size: min(100cqh - 26px, 48cqw); }
  .widgets .cell .figure { flex: 1; min-height: 0; } .widgets .cell .figure b { font-size: min(100cqh - 28px, 52cqw); } .widgets .cell.curve .figure b { font-size: min(56cqh, 44cqw); }
  .widgets .cell.number .figure canvas { display: none; }
  .widgets .cell .words { font-size: clamp(14px, min(38cqh, 7cqw), 60px); color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .widgets .cell.own .words { color: var(--text); }
  .widgets .cell .line { display: grid; grid-template-columns: 1fr auto; align-items: baseline; row-gap: 8px; text-align: left; } .widgets .cell .line span { color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .widgets .cell .line b { font-size: clamp(16px, 46cqh, 60px); line-height: 1.25; font-weight: 600; font-variant-numeric: tabular-nums; white-space: pre; } .widgets .cell .line .bar { grid-column: 1 / -1; }
  .widgets .cell .hot b { color: var(--hot-text); } .widgets .cell .hot .bar i { background: var(--hot); }
  .widgets .cell .ring { position: relative; height: 100cqh; display: grid; place-items: center; } .widgets .cell .ring svg { width: min(96cqh, 100cqw); fill: none; stroke: var(--track); stroke-width: 6; transform: rotate(-90deg); } .widgets .cell .ring circle:last-child { stroke: var(--text); stroke-dasharray: 100; stroke-dashoffset: 100; transition: stroke-dashoffset .8s; } .widgets .cell .ring.hot circle:last-child { stroke: var(--hot); }
  .widgets .cell .ring div { position: absolute; text-align: center; } .widgets .cell .ring b { display: block; font-size: min(34cqh, 34cqw); line-height: 1; font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); letter-spacing: -.04em; } .widgets .cell .ring span { color: var(--dim); font-size: min(17px, 11cqh, 11cqw); }
  .widgets .cell .minute { height: 2px; background: var(--track); } .widgets .cell .minute i { display: block; height: 100%; background: var(--line); transform-origin: left; } .widgets .cell.own .minute i { background: var(--text); }
  .widgets .cell .year { min-height: 0; flex: 1; }
  .widgets .cell .song { flex: 1; min-height: 0; gap: 18px; } .widgets .cell .song > div { min-width: 0; } .widgets .cell .song h1, .widgets .cell .song img:not([hidden]) + div h1 { font-size: clamp(18px, min(24cqh, 7.5cqw), 72px); } .widgets .cell .song p { font-size: clamp(14px, 9cqh, 24px); margin-top: 2px; } .widgets .cell .song img, .widgets .many .song img { width: min(100cqh, 42cqw); }
  .widgets .cell.center .song > div .along, .widgets .cell.right .song > div .along { text-align: left; }
  .widgets .cell.text .song img { display: none; } .widgets .cell.cover .song > div { display: none; } .widgets .cell.cover .song img { width: 100cqw; height: 100cqh; aspect-ratio: auto; }
  @container (max-height: 130px) { .widgets .cell .song h1, .widgets .cell .song img:not([hidden]) + div h1 { -webkit-line-clamp: 1; } .widgets .cell .song .along { display: none; } }
  .widgets .cell > button { flex: 1; width: 100%; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: min(16px, 8cqh); font-size: clamp(14px, 13cqh, 22px); line-height: 1.25; font-weight: 600; text-align: inherit; }
  .widgets .cell.center > button { align-items: center; } .widgets .cell.right > button { align-items: flex-end; }
  .widgets .cell > button svg { width: clamp(26px, 34cqh, 120px); height: clamp(26px, 34cqh, 120px); flex: none; } .widgets .cell > button span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .widgets .cell.icon > button span, .widgets .cell.name > button svg { display: none; } .widgets .cell.icon > button.counting span { display: block; } .widgets .cell.icon > button svg { width: min(62cqh, 62cqw); height: min(62cqh, 62cqw); }
  @container (max-height: 85px) { .widgets .cell > button { flex-direction: row; align-items: center; justify-content: flex-start; gap: 12px; font-weight: 400; font-size: 17px; } .widgets .cell > button span { white-space: nowrap; } .widgets .cell.center > button { justify-content: center; } .widgets .cell.right > button { justify-content: flex-end; } .widgets .cell > button svg { width: 28px; height: 28px; } }
  @container (max-width: 85px) { .widgets .cell.both > button:not(.counting) span { display: none; } }
  .widgets .cell > button.counting svg { display: none; } .widgets .cell > button.counting span { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(60cqh, 34cqw); line-height: 1; letter-spacing: -.045em; }

  .widgets button.on { color: var(--hot-text); }
  .widgets button.done { animation: due 1s steps(2) infinite; }
  @keyframes due { 50% { background: var(--hot); color: var(--bg); } }
  @media (orientation: portrait) {
    .widgets { padding-top: max(40px, env(safe-area-inset-top)); }
    .widgets .top { grid-auto-flow: row; } .widgets .song { grid-column: auto; } .widgets .deck { justify-content: space-between; }
    .widgets .row { grid-auto-flow: row; grid-template-columns: 1fr 1fr; } .widgets .all { grid-template-columns: 1fr 1fr; }
    .widgets .all button::before { display: none; }
  }
`
// The same track symbols as on the clock page.
const SKIP = { prev: 'M5 5h2.500v14H5zM20 5v14L9 12z', next: 'M16.500 5H19v14h-2.500zM4 5l11 7-11 7z' }
const PLAY = 'M7 4v16l13-8z', PAUSE = 'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z'
const POINTS = 60
// The last measurements, kept here so that a page made again still has its curves.
const history = {}
let noted
function note(s) {
  if (noted === s || !s.ram) return
  noted = s
  for (const [k, v] of [['cpu', s.cpu], ['gpu', s.gpu?.load ?? 0], ['ram', s.ram]]) { const h = history[k] ||= []; h.push(v); if (h.length > POINTS) h.shift() }
}
const minutes = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default (root, page, ctx) => {
  root.innerHTML = '<style>' + css + '</style><main class="widgets"></main>'
  const main = root.querySelector('main'), base = location.pathname.replace(/\/$/, ''), updates = []
  const add = (to, tag, cls = '', html = '') => {
    const e = to.appendChild(document.createElement(tag))
    e.className = cls; e.innerHTML = html
    return e
  }

  // What each figure shows: the number, its unit, a note in the corner, and its share of 100 for the curve.
  const git = (key, unit) => ({ github: g }) => ({ value: g ? g[key] : '–', unit: g && unit?.(g[key]) })
  const figures = {
    today: git('today'), year: git('year'), prs: git('prs'), streak: git('streak', n => ctx.t(n === 1 ? 'day' : 'days')),
    clock: () => ({ value: new Date().toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }),
    date: () => ({ value: new Date().getDate(), unit: new Date().toLocaleDateString(ctx.locale, { month: 'short' }) }),
    cpu: s => ({ value: s.cpu, unit: '%', share: s.cpu, hot: s.cpu >= 90 }),
    gpu: s => s.gpu ? { value: s.gpu.load, unit: '%', note: s.gpu.temp + '°', share: s.gpu.load, hot: s.gpu.temp >= 83 } : { value: '–', share: 0 },
    ram: s => ({ value: s.ramUsed.toFixed(0), unit: 'GB', note: `${ctx.t('of')} ${s.ramTotal.toFixed(0)}`, share: s.ram, hot: s.ram >= 90 }),
  }
  function figure(to, w) {
    const e = add(to, 'section', 'figure', '<header><span></span><span></span></header><b></b>')
    e.dataset.widget = w.name // The builder finds widgets by this.
    const [name, note] = e.querySelectorAll('header span'), b = e.querySelector('b')
    const curve = /^(cpu|gpu|ram)$/.test(w.show) && add(e, 'canvas')
    name.textContent = ctx.t(w.label || w.name)
    ctx.refit(() => ctx.fit(b))
    updates.push(s => {
      const f = figures[w.show](s)
      b.textContent = f.value; note.textContent = f.note || ''
      if (f.unit) add(b, 'small').textContent = f.unit
      if (b.dataset.size !== String(f.value).length + '') { b.dataset.size = String(f.value).length; ctx.fit(b) }
      e.classList.toggle('hot', !!f.hot)
      if (curve && history[w.show]) draw(curve, history[w.show])
    })
  }
  // The last minute, newest to the right: a bright edge, and dots that thin out below it.
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  function draw(canvas, past) {
    const w = Math.round(canvas.clientWidth / 2), h = Math.round(canvas.clientHeight / 2)
    if (w < 8 || h < 8) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    const c = canvas.getContext('2d'), color = getComputedStyle(canvas.parentElement).getPropertyValue(canvas.parentElement.classList.contains('hot') ? '--hot' : '--text')
    c.clearRect(0, 0, w, h); c.fillStyle = color
    let before
    for (let x = 0; x < w; x++) {
      const at = x / (w - 1) * (POINTS - 1) - (POINTS - past.length), i = Math.floor(at)
      if (at < 0) continue
      const k = at - i, a = past[i], b = past[Math.min(i + 1, past.length - 1)], v = a + (b - a) * k * k * (3 - 2 * k), y = Math.min(h - 1, Math.round((1 - v / 100) * (h - 2)))
      before ??= y
      c.fillRect(x, Math.min(y, before), 1, Math.abs(y - before) + 1); before = y
      for (let q = y + 1; q < h; q++) if ((B[(q & 3) * 4 + (x & 3)] + .5) / 16 < .62 * (1 - (q - y) / (h * .9))) c.fillRect(x, q, 1, 1)
    }
  }

  // The strongest color of a cover, bright enough to light the page.
  function colorOf(img) {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = c.canvas.height = 16
    c.drawImage(img, 0, 0, 16, 16)
    const d = c.getImageData(0, 0, 16, 16).data, bins = {}
    for (let i = 0; i < d.length; i += 4) {
      const [r, g, b] = d.slice(i, i + 3), max = Math.max(r, g, b), min = Math.min(r, g, b), key = [r, g, b].map(v => v >> 6).join()
      const bin = bins[key] ||= [0, 0, 0, 0], weight = .05 + (max - min) / 255 * (max / 255)
      ;[r, g, b].forEach((v, k) => { bin[k] += v * weight }); bin[3] += weight
    }
    const best = Object.values(bins).sort((a, b) => b[3] - a[3])[0], rgb = best.slice(0, 3).map(v => v / best[3]), lift = 215 / Math.max(1, ...rgb)
    return `rgb(${rgb.map(v => Math.round(Math.min(255, v * lift)))})`
  }

  // Half a year of contributions, because a whole one is too small to touch. One block a day and one column a week. Busier days have denser dots. Touch a day to read it.
  function year(to, w) {
    const e = add(to, 'section', 'year', '<header><span></span><span></span></header><canvas></canvas>'), [name, note] = e.querySelectorAll('header span'), canvas = e.querySelector('canvas')
    e.dataset.widget = w.name; name.textContent = ctx.t(w.label || w.name)
    const FILL = [1, .3, .52, .78, 1]
    let g, key = '', picked = -1, clear
    const color = n => getComputedStyle(e).getPropertyValue(n)
    function paint() {
      const wide = Math.round(canvas.clientWidth), high = Math.round(canvas.clientHeight)
      if (!g || wide < 60) return
      const ratio = Math.min(3, devicePixelRatio || 1), c = canvas.getContext('2d'), weeks = Math.ceil(g.counts.length / 7), step = wide / weeks, tall = Math.min(step * 1.25, high / 7)
      canvas.width = wide * ratio; canvas.height = high * ratio; c.scale(ratio, ratio)
      const text = color('--text'), lit = color('--hot-text')
      g.counts.forEach((n, i) => {
        const x = Math.floor(i / 7) * step, y = (i % 7) * tall, level = Number(g.levels[i]), W = Math.floor((step - 3) / 2), H = Math.floor((tall - 3) / 2)
        c.fillStyle = i === picked || (i === g.counts.length - 1 && level) ? lit : level ? text : color('--track')
        for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) if ((B[(v & 3) * 4 + (u & 3)] + .5) / 16 < FILL[i === picked ? 4 : level]) c.fillRect(x + u * 2, y + v * 2, 2, 2)
      })
    }
    canvas.onclick = ev => {
      if (!g) return
      const r = canvas.getBoundingClientRect(), weeks = Math.ceil(g.counts.length / 7), step = r.width / weeks, tall = Math.min(step * 1.25, r.height / 7)
      const i = Math.floor((ev.clientX - r.left) / step) * 7 + Math.min(6, Math.floor((ev.clientY - r.top) / tall))
      if (!(i in g.counts)) return
      picked = i; paint()
      const day = new Date(g.first); day.setDate(day.getDate() + i)
      note.textContent = `${day.toLocaleDateString(ctx.locale, { weekday: 'short', day: 'numeric', month: 'long' })}  ${g.counts[i]}`
      clearTimeout(clear); clear = setTimeout(() => { picked = -1; note.textContent = g.login; paint() }, 5000)
    }
    ctx.refit(paint)
    updates.push(s => {
      if (!s.github) return
      const now = s.github.counts.join() + s.github.from
      if (now === key) return
      const skip = Math.max(0, Math.ceil(s.github.counts.length / 7) - 27) * 7, first = new Date(s.github.from + 'T12:00')
      first.setDate(first.getDate() + skip)
      key = now; g = { login: s.github.login, first, counts: s.github.counts.slice(skip), levels: s.github.levels.slice(skip) }; if (picked < 0) note.textContent = g.login
      paint()
    })
  }

  function song(to, w) {
    const e = add(to, 'section', 'song', '<img alt="" hidden><div><h1></h1><p></p><div class="along" hidden><div class="bar"><i></i></div><span></span></div></div>')
    e.dataset.widget = w.name
    const along = e.querySelector('.along'), img = e.querySelector('img')
    let cover = ''
    img.onload = () => { if (stage) try { ctx.tint(colorOf(img)) } catch {} }
    updates.push(({ media: m }) => {
      e.querySelector('h1').textContent = m.title || ctx.t('Nothing playing')
      e.querySelector('p').textContent = m.artist || ''
      if ((m.art || '') !== cover) { cover = m.art || ''; img.hidden = !cover; main.classList.toggle('cover', stage && !!cover); if (cover) img.src = `${base}/art/${cover}`; else ctx.tint(null) }
      along.hidden = !(m.length > 0)
      if (along.hidden) return
      along.querySelector('i').style.transform = `scaleX(${Math.min(1, m.position / m.length)})`
      along.querySelector('span').textContent = minutes(Math.max(0, m.length - m.position))
    })
  }

  function button(to, w, bare) {
    const b = add(to, 'button', '', '<svg><path/></svg>' + (bare ? '' : '<span></span>')), name = ctx.t(w.label || w.name)
    const svg = b.querySelector('svg'), path = b.querySelector('path'), text = b.querySelector('span')
    svg.setAttribute('viewBox', `0 0 ${w.box || 24} ${w.box || 24}`)
    path.setAttribute('d', w.icon || '')
    if (text) text.textContent = name
    b.ariaLabel = name; b.dataset.name = name; b.dataset.widget = w.name
    const press = () => { fetch(`${base}/widget/${encodeURIComponent(w.name)}`, { method: 'POST' }).catch(() => {}); if (w.do) ctx.soon?.() }
    if (w.minutes) b.onclick = timer(b, text, w, name)
    else if (w.do === 'mute' || w.do === 'mic') toggle(b, text, w, name, press)
    else b.onclick = press
    if (w.do === 'play') {
      b.classList.add('play'); svg.setAttribute('viewBox', '0 0 24 24')
      // Changes at once, and trusts the player again when it has had time to answer.
      let playing = false, until = 0
      const show = v => { playing = v; path.setAttribute('d', v ? PAUSE : PLAY) }
      show(false)
      b.onclick = () => { until = Date.now() + 2500; show(!playing); press() }
      updates.push(s => { if (s.media.playing === playing) until = 0; else if (Date.now() >= until) show(s.media.playing) })
    }
  }

  // Lights up at once. The computer's answer takes a moment, so old answers are ignored meanwhile.
  function toggle(b, text, w, name, press) {
    let on = false, until = 0
    const show = v => { on = v; b.classList.toggle('on', on); text.textContent = on ? ctx.t(w.do === 'mute' ? 'Muted' : 'Mic muted') : name }
    b.onclick = () => { until = Date.now() + 4000; show(!on); press() }
    updates.push(s => {
      const now = !!(w.do === 'mute' ? s.media.muted : s.media.micMuted)
      if (now === on) until = 0
      else if (Date.now() >= until) show(now)
    })
  }

  // Runs on the phone: tap to start, tap again to stop. Blinks when the time is up.
  function timer(b, text, w, name) {
    let end = 0, id
    const stop = () => { clearInterval(id); end = 0; b.classList.remove('counting', 'done'); text.textContent = name }
    const show = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      text.textContent = minutes(left)
      if (!left) b.classList.add('done')
    }
    return () => {
      if (end) return stop()
      end = Date.now() + w.minutes * 60000; b.classList.add('counting'); show(); id = setInterval(show, 250); ctx.signal.addEventListener('abort', () => clearInterval(id))
    }
  }

  // Volume down followed by volume up becomes one control with the level between them.
  function volume(to, down, up) {
    const e = add(to, 'div', 'volume')
    button(e, down, true)
    const level = add(e, 'div', 'bar', '<i></i>').firstChild
    button(e, up, true)
    updates.push(s => { level.style.transform = `scaleX(${s.media.muted ? 0 : (s.media.volume ?? 0) / 100})` })
  }

  const shown = page.widgets.filter(w => figures[w.show]), songs = page.widgets.filter(w => w.show === 'song'), years = page.widgets.filter(w => w.show === 'contributions').slice(0, 1), stage = !page.layout && songs.length === 1 && !shown.length && !years.length
  // A page you have laid out yourself: 12 columns and 6 rows, and each widget has a place, a look, a color and a side.
  const DAY = { weekday: 'long', day: 'numeric', month: 'long' }, cap = s => s[0].toUpperCase() + s.slice(1)
  function free(w, { at: [x, y, cols, rows], look, color, align }) {
    look ||= { clock: 'plain', cpu: 'curve', gpu: 'curve', ram: 'curve', song: 'side', minute: 'line' }[w.show] || (w.show ? 'number' : 'both')
    const cell = add(main, 'div', `cell ${look === 'bar' ? 'bars' : look} ${align || ''}`)
    cell.style.gridArea = `${y + 1} / ${x + 1} / span ${rows} / span ${cols}`
    if (color) { cell.style.setProperty('--text', color); cell.classList.add('own') }
    if (w.show === 'song') song(cell, w)
    else if (w.show === 'contributions') year(cell, w)
    else if (w.show === 'minute') { const i = add(cell, 'div', 'minute', '<i></i>').firstChild; ctx.loop(() => { i.style.transform = `scaleX(${Date.now() % 60000 / 60000})` }, 10) }
    else if (w.show === 'clock') clock(cell, w, look)
    else if (w.show === 'date' && look === 'text') { const e = add(cell, 'div', 'words'); updates.push(() => { e.textContent = cap(new Date().toLocaleDateString(ctx.locale, DAY)) }) }
    else if (look === 'bar') {
      const e = add(cell, 'section', 'line', '<span></span><b></b><div class="bar"><i></i></div>')
      e.querySelector('span').textContent = ctx.t(w.label || w.name)
      updates.push(s => {
        const f = figures[w.show](s)
        e.querySelector('b').textContent = w.show === 'ram' ? `${f.value} ${f.note} GB` : `${f.value}${f.unit ? ' ' + f.unit : ''}${f.note ? '  ' + f.note : ''}`
        e.querySelector('i').style.transform = `scaleX(${(f.share || 0) / 100})`; e.classList.toggle('hot', !!f.hot)
      })
    } else if (look === 'ring') {
      const e = add(cell, 'section', 'ring', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100"/></svg><div><b></b><span></span></div>'), arc = e.querySelectorAll('circle')[1]
      e.querySelector('span').textContent = ctx.t(w.label || w.name)
      updates.push(s => { const f = figures[w.show](s); e.querySelector('b').textContent = f.value; arc.style.strokeDashoffset = 100 - (f.share || 0); e.classList.toggle('hot', !!f.hot) })
    } else if (w.show) { if (figures[w.show]) figure(cell, w) }
    else button(cell, SKIP[w.do] ? { ...w, icon: SKIP[w.do], box: 24 } : w)
    for (const e of cell.querySelectorAll('[data-widget]')) delete e.dataset.widget
    cell.dataset.widget = w.name
  }
  // Only the digits that change move: the old one leaves upwards and the new one comes from below.
  function clock(to, w, look) {
    if (look === 'number') add(to, 'header').textContent = ctx.t(w.label || w.name)
    const e = add(to, 'time')
    let was
    const tick = () => {
      const text = figures.clock().value, old = was
      if (text === old) return
      was = text
      if (old?.length !== text.length) e.innerHTML = [...text].map(c => `<i>${c}</i>`).join('')
      else [...text].forEach((c, i) => {
        const d = e.children[i]
        if (old[i] === c) return
        d.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-.28em)', opacity: 0 }], { duration: 220, easing: 'ease-in' }).onfinish = () => {
          d.textContent = c
          d.animate([{ transform: 'translateY(.28em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' })
        }
      })
      setTimeout(() => ctx.fit(e), 300)
    }
    tick(); ctx.every(tick, 1000); ctx.refit(() => ctx.fit(e))
  }
  if (page.layout) {
    main.className = 'widgets free'
    for (const w of page.widgets) if (page.layout[w.name]) free(w, page.layout[w.name])
    ctx.light(page.widgets.some(w => w.show === 'contributions') ? .3 : 1)
    return s => { note(s); for (const update of updates) update(s) }
  }

  main.classList.toggle('stage', stage)
  // Curves need a calmer background than buttons do.
  if (years.length) ctx.light(0); else if (shown.some(w => /^(cpu|gpu|ram)$/.test(w.show))) ctx.light(.22); else if (stage) ctx.light(.6)
  let rest = page.widgets.filter(w => !w.show)
  if (!shown.length && !songs.length && !years.length) {
    main.classList.add('plain')
    const all = add(main, 'div', 'all')
    for (const w of rest) button(all, w)
  } else {
    const top = add(main, 'div', 'top' + (shown.length + 2 * songs.length > 4 ? ' many' : ''))
    songs.forEach(w => song(top, w))
    // Beside a song, the track buttons are large. Anywhere else they are ordinary buttons.
    const deck = stage ? rest.filter(w => /^(prev|play|next)$/.test(w.do)) : []
    if (deck.length) { const e = add(top, 'div', 'deck'); for (const w of deck) button(e, SKIP[w.do] ? { ...w, icon: SKIP[w.do], box: 24 } : w, true) }
    for (const w of shown) figure(top, w)
    if (years.length) { main.classList.add('dated'); top.classList.remove('many'); top.style.gridTemplateColumns = `repeat(${Math.max(1, shown.length + 2 * songs.length)}, minmax(0, 1fr))`; year(top, years[0]) }
    rest = rest.filter(w => !deck.includes(w))
    if (rest.length) {
      const row = add(main, 'div', 'row' + (rest.length > 5 ? ' tight' : ''))
      for (let i = 0; i < rest.length; i++) {
        if (rest[i].do === 'voldown' && rest[i + 1]?.do === 'volup') volume(row, rest[i], rest[++i])
        else button(row, rest[i])
      }
    }
  }
  return s => { note(s); for (const update of updates) update(s) }
}
