// A page of widgets. pages/*.json says which widgets, in which order.
// Drawn like the clock page: figures and the song on top, a line, and the buttons below it.
const css = `
  .widgets { height: 100%; display: grid; grid-template-rows: 1fr auto;
    padding: 22px max(28px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left)); }
  .widgets button { min-width: 0; border: 0; border-radius: 6px; background: none; color: var(--text); padding: 0; font: inherit; text-align: left; }
  .widgets button.press { background: var(--press); }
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
  .widgets .figure svg { width: 100%; height: 15vh; margin-top: 14px; fill: none; stroke: var(--text); stroke-width: 2; border-bottom: 1px solid var(--track); overflow: visible; }
  .widgets .many .figure svg { display: none; }
  .widgets .many .song h1, .widgets .many .song img:not([hidden]) + div h1 { font-size: min(9vh, 4.4vw); -webkit-line-clamp: 1; } .widgets .many .song p { font-size: 17px; } .widgets .many .along { margin-top: 8px; }
  .widgets .figure.hot b, .widgets .figure.hot header span { color: var(--hot-text); } .widgets .figure.hot svg { stroke: var(--hot); }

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
  .widgets .deck { display: flex; justify-content: flex-end; }
  .widgets .deck button { flex: 0 1 92px; height: 104px; display: grid; place-items: center; }
  .widgets .deck svg { width: 44px; height: 44px; } .widgets .deck .play svg { width: 60px; height: 60px; }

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
  const figures = {
    clock: () => ({ value: new Date().toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }),
    date: () => ({ value: new Date().getDate(), unit: new Date().toLocaleDateString(ctx.locale, { month: 'short' }) }),
    cpu: s => ({ value: s.cpu, unit: '%', share: s.cpu, hot: s.cpu >= 90 }),
    gpu: s => s.gpu ? { value: s.gpu.load, unit: '%', note: s.gpu.temp + '°', share: s.gpu.load, hot: s.gpu.temp >= 83 } : { value: '–', share: 0 },
    ram: s => ({ value: s.ramUsed.toFixed(0), unit: 'GB', note: `${ctx.t('of')} ${s.ramTotal.toFixed(0)}`, share: s.ram, hot: s.ram >= 90 }),
  }
  function figure(to, w) {
    const e = add(to, 'section', 'figure', '<header><span></span><span></span></header><b></b>')
    const [name, note] = e.querySelectorAll('header span'), b = e.querySelector('b'), past = []
    const curve = /^(cpu|gpu|ram)$/.test(w.show) && add(e, 'div', '', `<svg viewBox="0 0 ${POINTS - 1} 100" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke"/></svg>`).querySelector('path')
    name.textContent = ctx.t(w.label || w.name)
    updates.push(s => {
      const f = figures[w.show](s)
      b.textContent = f.value; note.textContent = f.note || ''
      if (f.unit) add(b, 'small').textContent = f.unit
      e.classList.toggle('hot', !!f.hot)
      if (!curve || !s.ram) return // Nothing has been measured yet.
      // The last minute and a half, newest to the right.
      past.push(f.share); if (past.length > POINTS) past.shift()
      curve.setAttribute('d', past.map((v, i) => `${i ? 'L' : 'M'}${POINTS - past.length + i} ${100 - v}`).join(''))
    })
  }

  function song(to) {
    const e = add(to, 'section', 'song', '<img alt="" hidden><div><h1></h1><p></p><div class="along" hidden><div class="bar"><i></i></div><span></span></div></div>')
    const along = e.querySelector('.along'), img = e.querySelector('img')
    let cover = ''
    updates.push(({ media: m }) => {
      e.querySelector('h1').textContent = m.title || ctx.t('Nothing playing')
      e.querySelector('p').textContent = m.artist || ''
      if ((m.art || '') !== cover) { cover = m.art || ''; img.hidden = !cover; if (cover) img.src = `${base}/art/${cover}` }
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
    b.ariaLabel = name; b.dataset.name = name
    const press = () => fetch(`${base}/widget/${encodeURIComponent(w.name)}`, { method: 'POST' }).catch(() => {})
    if (w.minutes) b.onclick = timer(b, text, w, name)
    else if (w.do === 'mute' || w.do === 'mic') toggle(b, text, w, name, press)
    else b.onclick = press
    if (w.do === 'play') {
      b.classList.add('play'); svg.setAttribute('viewBox', '0 0 24 24')
      updates.push(s => path.setAttribute('d', s.media.playing ? PAUSE : PLAY))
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
      end = Date.now() + w.minutes * 60000; b.classList.add('counting'); show(); id = setInterval(show, 250)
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

  const shown = page.widgets.filter(w => figures[w.show]), songs = page.widgets.filter(w => w.show === 'song')
  let rest = page.widgets.filter(w => !w.show)
  if (!shown.length && !songs.length) {
    main.classList.add('plain')
    const all = add(main, 'div', 'all')
    for (const w of rest) button(all, w)
  } else {
    const top = add(main, 'div', 'top' + (shown.length + 2 * songs.length > 4 ? ' many' : ''))
    songs.forEach(() => song(top))
    // Beside a song, the track buttons are large. Anywhere else they are ordinary buttons.
    const deck = songs.length && !shown.length ? rest.filter(w => /^(prev|play|next)$/.test(w.do)) : []
    if (deck.length) { const e = add(top, 'div', 'deck'); for (const w of deck) button(e, SKIP[w.do] ? { ...w, icon: SKIP[w.do], box: 24 } : w, true) }
    for (const w of shown) figure(top, w)
    rest = rest.filter(w => !deck.includes(w))
    if (rest.length) {
      const row = add(main, 'div', 'row' + (rest.length > 5 ? ' tight' : ''))
      for (let i = 0; i < rest.length; i++) {
        if (rest[i].do === 'voldown' && rest[i + 1]?.do === 'volup') volume(row, rest[i], rest[++i])
        else button(row, rest[i])
      }
    }
  }
  return s => { for (const update of updates) update(s) }
}
