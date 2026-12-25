// Skybreak: the game itself fills the screen, with the way to a finished mod along the bottom.
const css = `
  .sky { position: relative; height: 100%; overflow: hidden; background: #000; color: #fff; text-shadow: 0 1px 14px #0008; }
  .sky .film { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); object-fit: cover; opacity: 0; transition: opacity 1.1s; }
  .sky .film.on { opacity: 1; }
  .sky .over { position: absolute; inset: 0; transition: opacity .5s; display: flex; flex-direction: column; justify-content: space-between;
    padding: 30px max(28px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left));
    background: linear-gradient(0deg, #000d 0, #0009 24%, #0000 58%), linear-gradient(180deg, #0008, #0000 42%); }
  .sky h1 { font: 500 min(12vh, 5.6vw)/1 "Avenir Next", "Segoe UI", sans-serif; text-transform: uppercase; letter-spacing: .34em; }
  .sky .step { font: 700 min(11.5vh, 5.3vw)/1.1 -apple-system, "Segoe UI", sans-serif; letter-spacing: -.025em; } .sky .note { margin-top: 5px; font: 400 19px/1.3 -apple-system, "Segoe UI", sans-serif; color: #ffffffc4; }
  .sky .tell { transition: opacity .4s; } .sky .turning { opacity: 0; }
  .sky .way { display: flex; gap: 5px; margin-top: 16px; }
  .sky .way i { flex: 1; height: 4px; background: #ffffff42; overflow: hidden; transition: background .6s; } .sky .way .done { background: #fff; } .sky .way .now { background: #ff8a3c73; } .sky .way .here { background: #ff8a3c; }
  .sky .works .now::after { content: ''; display: block; height: 100%; width: 60%; background: linear-gradient(90deg, #fff0, #ffd9a0, #fff0); animation: fly 1.8s linear infinite; }
  @keyframes fly { from { transform: translateX(-110%); } to { transform: translateX(280%); } }
  .sky .name { position: absolute; left: max(28px, env(safe-area-inset-left)); bottom: max(24px, env(safe-area-inset-bottom)); font: 400 19px/1.3 -apple-system, "Segoe UI", sans-serif; opacity: 0; transition: opacity .5s; text-shadow: 0 0 12px #000; }
  .sky.clear .over { opacity: 0; } .sky.clear .name { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { .sky .now::after { display: none; } }
`

export default (root, page, ctx) => {
  root.innerHTML = '<style>' + css + `</style><main class="sky"><div class="over"><h1>Skybreak</h1><div><div class="tell"><p class="step"></p><p class="note"></p></div><div class="way"></div></div></div><p class="name"></p></main>`
  const $ = q => root.querySelector(q), main = $('.sky')
  let p, steps = [], turn = 0, told = '', shot = -1, seen = false, film, wait
  // Tap to see only the game.
  main.onclick = () => main.classList.toggle('clear')

  function tell() {
    const list = p.steps, now = list.map((s, i) => i).filter(i => list[i].state === 'now'), here = now.length ? now[turn % now.length] : list.findIndex(s => s.state === 'left'), s = list[here]
    $('.step').textContent = s?.text || ''; $('.note').textContent = s?.note || ''
    ;[...$('.way').children].forEach((e, i) => e.classList.toggle('here', i === here && s.state === 'now'))
  }
  ctx.every(() => {
    if (!seen || !p) return
    $('.tell').classList.add('turning')
    setTimeout(() => { turn++; tell(); $('.tell').classList.remove('turning') }, 420)
  }, 8000)

  // The next film is loaded behind the one playing, and fades in when it has started.
  function show() {
    clearTimeout(wait)
    if (!seen || !p?.pictures.length) return
    shot = (shot + 1) % p.pictures.length
    const pic = p.pictures[shot], next = document.createElement(pic.film ? 'video' : 'img'), old = film
    next.className = 'film'
    if (pic.film) { next.muted = next.playsInline = true; next.setAttribute('muted', ''); next.setAttribute('playsinline', ''); next.preload = 'auto'; next.loop = p.pictures.length === 1 }
    const start = () => {
      if (film !== next || next.classList.contains('on')) return
      next.classList.add('on'); $('.name').textContent = pic.text
      setTimeout(() => { if (old) { old.removeAttribute('src'); old.load?.(); old.remove() } }, 1200)
      clearTimeout(wait); if (!next.loop) wait = setTimeout(show, pic.film ? Math.max(2500, (next.duration - 1.2) * 1000) : 9000)
    }
    film = next; next[pic.film ? 'onplaying' : 'onload'] = start; next.onerror = () => { next.remove(); film = old; wait = setTimeout(show, 3000) }
    main.insertBefore(next, $('.over')); next.src = ctx.picture(pic.id)
    // In Low Power Mode the iPhone does not start films by itself. Then its first picture stays.
    if (pic.film) { next.play().catch(() => { next.currentTime = .1; start() }); wait = setTimeout(show, 15000) }
  }
  ctx.seen(on => { seen = on; clearTimeout(wait); if (!on) film?.pause?.(); else if (film?.play && film.duration - film.currentTime > 2) { film.play().catch(() => {}); wait = setTimeout(show, (film.duration - film.currentTime - 1.2) * 1000) } else show() })

  return next => {
    const first = !p
    p = next
    $('.over').classList.toggle('works', p.working)
    const key = JSON.stringify(p.steps)
    if (key !== told) {
      told = key
      const order = [...p.steps].sort((a, b) => ['done', 'now', 'left'].indexOf(a.state) - ['done', 'now', 'left'].indexOf(b.state))
      p.steps = order; $('.way').innerHTML = order.map(s => `<i class="${['done', 'now'].includes(s.state) ? s.state : ''}"></i>`).join(''); steps = order; tell()
    } else p.steps = steps
    if (first || (!film && p.pictures.length)) show()
  }
}

