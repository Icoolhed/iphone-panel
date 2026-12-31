// What a finger feels. The iPhone has no way to ask for a tap from a page, but its own switch gives one each time a finger turns it.
// So an invisible switch lies over every button, and is what the finger really touches. When something is pulled, the switch is moved
// under the finger from one side to the other, once for every step it should be felt.
const FAR = 3000
export default function touch(on) {
  const real = 'switch' in HTMLInputElement.prototype && navigator.maxTouchPoints > 0, log = []
  let now = null, last = 0
  function cover(e) {
    if (e.felt?.parentNode === e || e.felt && e.contains(e.felt) || e.matches('[data-pull], .slide') && e.querySelector('button')) return
    const s = e.felt = document.createElement('input'); s.type = 'checkbox'; s.setAttribute('switch', ''); s.className = 'felt'; s.tabIndex = -1; s.setAttribute('aria-hidden', 'true')
    if (getComputedStyle(e).position === 'static') e.style.position = 'relative'
    e.append(s)
  }
  const all = 'button, [data-pull], .slide', cloak = () => { due = null; if (!real) return; if (on()) for (const e of document.querySelectorAll('#track :is(' + all + ')')) cover(e); else for (const s of document.querySelectorAll('.felt')) s.remove() }
  let due
  if (real) {
    document.head.append(Object.assign(document.createElement('style'), { textContent: '.felt { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; margin: 0 !important; opacity: 0 !important; transition: none !important; animation: none !important; z-index: 2; } :disabled > .felt { pointer-events: none; }' }))
    new MutationObserver(() => { due ||= setTimeout(cloak, 60) }).observe(document.getElementById('track'), { childList: true, subtree: true }); cloak()
  }
  const hold = () => { const s = now.s; s.style.transform = ''; const r = s.getBoundingClientRect(); s.style.transform = `translateX(${now.x - r.left - (now.right ? FAR : -FAR)}px)`; s.getBoundingClientRect() }
  addEventListener('pointerdown', e => { now = e.isPrimary && e.target.classList?.contains('felt') ? { s: e.target, x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], right: e.target.checked, moved: false } : null }, true)
  // Held on one side while the finger moves, so nothing is felt that nobody asked for.
  addEventListener('pointermove', e => { if (!now || !e.isPrimary) return; now.x = e.clientX; now.moved ||= Math.hypot(e.clientX - now.from[0], e.clientY - now.from[1]) > 8; if (now.moved) hold() }, true)
  // A pull that ends is no press.
  const done = () => { if (!now) return; const { s, moved } = now; now = null; if (!moved) return; s.disabled = true; setTimeout(() => { s.disabled = false; s.style.transform = '' }) }
  document.addEventListener('touchend', done, true); document.addEventListener('touchcancel', done, true)
  return {
    set: cloak, log,
    // One small tap under a finger that pulls.
    tick() { const t = performance.now(); if (!now || t - last < 40) return; last = t; now.moved = true; now.right = !now.right; hold(); if (log.length < 500) log.push(Math.round(t)) },
  }
}
