// The button page. Every tile is a file in widgets/, in name order.
const css = `
  .buttons { height: 100%; display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 1fr; gap: 12px;
    padding: 34px max(28px, env(safe-area-inset-right)) max(46px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left)); }
  .buttons button { min-height: 0; border: 0; border-radius: 24px; background: var(--tile); color: var(--text);
    font: 600 15px/1.2 var(--font); display: grid; place-content: center; justify-items: center; gap: 10px; font-variant-numeric: tabular-nums;
    transition: transform .35s cubic-bezier(.22, 1, .36, 1), background .25s, color .25s; }
  .buttons button.press { transform: scale(.93); transition-duration: .1s; }
  .buttons .app { width: 60px; height: 60px; border-radius: 15px; display: grid; place-items: center; color: #fff;
    background: linear-gradient(rgb(255 255 255 / .16), transparent) var(--c, #636366); }
  .buttons button.on { background: var(--text); color: var(--bg); }
  .buttons button.done { animation: blink 1s steps(2) infinite; }
  @keyframes blink { 50% { background: var(--hot); } }
  .buttons svg { width: 34px; height: 34px; fill: currentColor; }
  @media (orientation: portrait) { .buttons { grid-template-columns: repeat(2, 1fr); } }
`

export default root => {
  root.innerHTML = '<style>' + css + '</style><main class="buttons"></main>'
  const grid = root.querySelector('main'), base = location.pathname.replace(/\/$/, ''), tiles = []

  function tile(w) {
    const b = grid.appendChild(document.createElement('button'))
    b.innerHTML = '<div class="app"><svg><path/></svg></div><span></span>'
    b.querySelector('.app').style.setProperty('--c', w.color || '#636366')
    b.querySelector('svg').setAttribute('viewBox', `0 0 ${w.box || 24} ${w.box || 24}`)
    b.querySelector('path').setAttribute('d', w.icon || '')
    const text = b.querySelector('span')
    text.textContent = w.label || w.name
    if (w.minutes) b.onclick = timer(b, text, w)
    else b.onclick = () => guess(b, w) || fetch(`${base}/widget/${encodeURIComponent(w.name)}`, { method: 'POST' }).catch(() => {})
    tiles.push({ b, w })
  }

  // Lights up at once. The computer's answer takes a moment, so old answers are ignored meanwhile.
  const waiting = new Map()
  function guess(b, w) {
    if (w.do !== 'mute' && w.do !== 'mic') return
    waiting.set(b, { on: b.classList.toggle('on'), until: Date.now() + 4000 })
  }
  function show(b, on) {
    const w = waiting.get(b)
    if (w && w.on !== on && Date.now() < w.until) return
    waiting.delete(b); b.classList.toggle('on', on)
  }

  // Runs on the phone: tap to start, tap again to stop. Blinks when the time is up.
  function timer(b, text, w) {
    let end = 0, id
    const stop = () => { clearInterval(id); end = 0; b.classList.remove('on', 'done'); text.textContent = w.label }
    const show = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      text.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
      if (!left) b.classList.add('done')
    }
    return () => {
      if (end) return stop()
      end = Date.now() + w.minutes * 60000; b.classList.add('on'); show(); id = setInterval(show, 250)
    }
  }

  return s => {
    if (!tiles.length) s.widgets.forEach(tile)
    for (const { b, w } of tiles) {
      if (w.do === 'mute') show(b, !!s.media.muted)
      if (w.do === 'mic') show(b, !!s.media.micMuted)
    }
  }
}
