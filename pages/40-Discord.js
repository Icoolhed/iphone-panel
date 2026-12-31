// Discord. The faces are the page: made of dots while someone is quiet, a clear picture while they talk.
const ICONS = {
  'video-camera': 'M192,72V184a16,16,0,0,1-16,16H32a16,16,0,0,1-16-16V72A16,16,0,0,1,32,56H176A16,16,0,0,1,192,72Zm58,.25a8.23,8.23,0,0,0-6.63,1.22L209.78,95.86A4,4,0,0,0,208,99.19v57.62a4,4,0,0,0,1.78,3.33l33.78,22.52a8,8,0,0,0,8.58.19,8.33,8.33,0,0,0,3.86-7.17V80A8,8,0,0,0,250,72.25Z',
  'monitor-arrow-up': 'M168,224a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,224ZM232,64V176a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V64A24,24,0,0,1,48,40H208A24,24,0,0,1,232,64Zm-74.34,42.34-24-24a8,8,0,0,0-11.32,0l-24,24a8,8,0,0,0,11.32,11.32L120,107.31V152a8,8,0,0,0,16,0V107.31l10.34,10.35a8,8,0,0,0,11.32-11.32Z',
  'mic': 'M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z',
  'microphone-slash': 'M213.38,229.92a8,8,0,0,1-11.3-.54l-30.92-34A78.83,78.83,0,0,1,136,207.59V240a8,8,0,0,1-16,0V207.6A80.11,80.11,0,0,1,48,128a8,8,0,0,1,16,0,64.07,64.07,0,0,0,64,64,63.41,63.41,0,0,0,32.21-8.68l-11.1-12.2A48,48,0,0,1,80,128V95.09L42.08,53.38A8,8,0,0,1,53.92,42.62l160,176A8,8,0,0,1,213.38,229.92Zm-24.19-63.13a7.88,7.88,0,0,0,3.51.82,8,8,0,0,0,7.19-4.49A79.16,79.16,0,0,0,208,128a8,8,0,0,0-16,0,63.32,63.32,0,0,1-6.48,28.09A8,8,0,0,0,189.19,166.79Zm-27.33-29.22A8,8,0,0,0,175.74,133a49.49,49.49,0,0,0,.26-5V64A48,48,0,0,0,84,44.87a8,8,0,0,0,1.41,8.57Z',
  'headphones': 'M232,128v56a24,24,0,0,1-24,24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65a87.71,87.71,0,0,0-87-80H128a88,88,0,0,0-87.64,80H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128Z',
  'headphones-slash': 'M232,128v56a24,24,0,0,1-24,24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65a87.71,87.71,0,0,0-87-80H128a88,88,0,0,0-87.64,80H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128ZM53.92,34.62A8,8,0,1,0,42.08,45.38l160,176a8,8,0,1,0,11.84-10.76Z',
  'waveform': 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM72,152a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm32,32a8,8,0,0,1-16,0V72a8,8,0,0,1,16,0Zm32-16a8,8,0,0,1-16,0V88a8,8,0,0,1,16,0Zm32-16a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm32,8a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0Z',
  'phone-disconnect': 'M236.28,161.84a16,16,0,0,1-18.38,5.06l-49-17.39-.29-.11a16,16,0,0,1-9.72-11.59l-6.21-29.75h0a76.52,76.52,0,0,0-49.68.11l-5.9,29.52a16,16,0,0,1-9.75,11.73l-.29.11-49,17.37A15.8,15.8,0,0,1,32.35,168a16,16,0,0,1-12.63-6.14c-17.23-22.22-15.3-51.71,4.69-71.71,56.15-56.17,151-56.17,207.18,0h0C251.58,110.13,253.51,139.62,236.28,161.84ZM216,192H40a8,8,0,0,0,0,16H216a8,8,0,0,0,0-16Z',
}
const css = `
  .dc { position: absolute; inset: 0; --red: #e2202f; font-family: -apple-system, system-ui, sans-serif; text-transform: none; color: var(--text); text-shadow: 0 0 2px var(--bg), 0 0 3px var(--bg), 0 0 5px var(--bg), 0 0 7px var(--bg), 0 0 9px var(--bg), 0 0 12px var(--bg); --l: max(30px, var(--safe-left)); --r: max(30px, var(--safe-right)); }
  .dc button { color: inherit; background: none; border: 0; padding: 0; margin: 0; font: inherit; } .dc svg { fill: currentColor; display: block; } .dc footer svg { filter: drop-shadow(0 0 3px var(--bg)) drop-shadow(0 0 5px var(--bg)); }
  .dc header { position: absolute; left: var(--l); right: var(--r); top: 24px; display: flex; align-items: baseline; gap: 14px; white-space: nowrap; }
  .dc h1 { margin: 0; font-size: 34px; line-height: 1.3; font-weight: 700; letter-spacing: -.035em; overflow: hidden; text-overflow: ellipsis; padding-bottom: .08em; } .dc header span { color: var(--dim); overflow: hidden; text-overflow: ellipsis; } .dc header time { margin-left: auto; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -.045em; font-variant-numeric: tabular-nums; }
  .dc .people { position: absolute; left: var(--l); right: calc(var(--r) + var(--side, 0px)); top: 74px; bottom: 96px; box-sizing: border-box; display: flex; flex-wrap: wrap; align-content: center; justify-content: flex-start; gap: 8px 22px; }
  .dc .who { position: relative; width: var(--d); text-align: center; touch-action: none; transition: opacity .3s; } .dc .who canvas { width: var(--d); height: var(--d); display: block; border-radius: 50%; background: var(--bg); }
  .dc .who p { margin: 5px 0 0; display: flex; justify-content: center; align-items: center; gap: 5px; font-size: 16px; line-height: 20px; color: var(--dim); transition: color .2s; white-space: nowrap; } .dc .who p b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; } .dc .who.talks p { color: var(--text); } .dc .who svg { width: 16px; height: 16px; flex: none; } .dc .who.quiet { opacity: .3; }
  .dc .who u { position: absolute; left: 0; width: var(--d); top: 0; height: var(--d); display: grid; place-items: center; font-size: calc(var(--d) * .36); font-weight: 700; letter-spacing: -.045em; text-decoration: none; font-variant-numeric: tabular-nums; opacity: 0; transition: opacity .2s; } .dc .who.pull u { opacity: 1; } .dc .who.pull canvas { opacity: .22; }
  .dc .rooms { position: absolute; left: var(--l); right: var(--r); top: 22px; bottom: 96px; display: flex; flex-direction: column; justify-content: center; }
  .dc .room { flex: 1; min-height: 0; max-height: 100px; width: 100%; display: flex; align-items: center; gap: 18px; text-align: left; } .dc .room b { font-size: 58px; line-height: 1.35; font-weight: 700; letter-spacing: -.045em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .dc .room:not(.live) b { color: var(--dim); } .dc .room i { margin-left: auto; display: flex; flex: none; } .dc .room canvas { width: 62px; height: 62px; margin-left: 8px; border-radius: 50%; background: var(--bg); } .dc .room em { font-style: normal; font-size: 22px; font-weight: 600; margin-left: 10px; align-self: center; } .dc .room:active b { color: var(--text); }
  .dc footer { position: absolute; left: calc(var(--l) - 15px); right: var(--r); bottom: max(16px, var(--safe-bottom)); height: 62px; display: flex; align-items: center; gap: 6px; }
  .dc footer .act { width: 62px; height: 62px; border-radius: 31px; display: grid; place-items: center; flex: none; } .dc footer .act svg { width: 32px; height: 32px; } .dc footer .act:active { background: var(--press); } .dc footer .mute.on { color: #ff4b57; } .dc footer .noise:not(.on) { color: var(--dim); }
  .dc footer .act { position: relative; } .dc footer .dust { position: absolute; left: -19px; top: -19px; width: 100px; height: 100px; pointer-events: none; }
  .dc footer .camera.on, .dc footer .share.on { background: var(--text); color: var(--bg); } .dc footer .on.camera svg, .dc footer .on.share svg { filter: none; }
  .dc footer .deaf.on { background: #5a0d14; color: #fff; }
  .dc .side { position: absolute; right: var(--r); width: 190px; top: 84px; bottom: 100px; display: flex; flex-direction: column; justify-content: center; gap: 22px; } .dc .go { text-align: right; min-width: 0; } .dc .go b { display: block; font-size: 25px; line-height: 1.3; font-weight: 700; letter-spacing: -.035em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--dim); } .dc .go.live b, .dc .go:active b { color: var(--text); } .dc .go i { display: flex; justify-content: flex-end; align-items: center; } .dc .go canvas { width: 46px; height: 46px; margin: 5px 0 0 6px; border-radius: 50%; background: var(--bg); } .dc .go em { font-style: normal; font-size: 18px; font-weight: 600; margin-left: 8px; }
  .dc .say { position: absolute; left: var(--l); right: var(--r); bottom: 44px; } .dc .say h1 { font-size: 84px; letter-spacing: -.055em; line-height: 1; } .dc .say p { margin: 12px 0 0; font-size: 20px; color: var(--dim); } .dc .say button { margin-top: 20px; padding: 0 26px; height: 56px; border-radius: 28px; background: var(--text); color: var(--bg); font-size: 20px; font-weight: 600; }
  .dc footer time { margin-left: auto; font-size: 26px; line-height: 1; font-weight: 600; letter-spacing: -.035em; font-variant-numeric: tabular-nums; color: var(--dim); opacity: 0; transition: opacity .7s; } .dc footer time.on { opacity: 1; }
  .dc [hidden] { display: none !important; }`

export default (root, page, ctx) => {
  const { base, t } = ctx, icons = ICONS, svg = k => `<svg viewBox="0 0 256 256"><path d="${icons[k]}"/></svg>`
  const make = (to, tag, name = '', html = '') => { const e = document.createElement(tag); e.className = name; e.innerHTML = html; to.append(e); return e }
  root.innerHTML = `<style>${css}</style><main class="dc"><header><h1></h1><span></span><time></time></header><section class="people"></section><section class="side"></section><section class="rooms"></section><section class="say"><h1></h1><p></p><button></button></section>
    <footer><button class="act mute">${svg('mic')}</button><button class="act deaf">${svg('headphones')}</button><button class="act noise">${svg('waveform')}</button><button class="act camera" hidden>${svg('video-camera')}</button><button class="act share" hidden>${svg('monitor-arrow-up')}</button><button class="act leave" hidden>${svg('phone-disconnect')}</button><time></time></footer></main>`
  const $ = q => root.querySelector(q), head = $('.dc header'), folk = $('.people'), list = $('.rooms'), say = $('.say'), foot = $('footer'), side = $('.side')
  let s, stream, until = 0
  const post = (...to) => fetch(`${base}/discord/${to.join('/')}`, { method: 'POST' }).catch(() => {})

  // A face seen through a grid of dots. At 0 each dot is as large as the picture is bright there, at 1 they have grown together.
  const pictures = new Map()
  // The color a picture is remembered by: the one there is most of, where strong colors count the most. Mixing them all would only give grey.
  function dye(d) {
    const bins = Array.from({ length: 12 }, () => [0, 0, 0, 0])
    for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [d[i], d[i + 1], d[i + 2]], top = Math.max(r, g, b), span = top - Math.min(r, g, b); if (span < 24) continue; const hue = top === r ? (g - b) / span + 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4, c = bins[Math.round(hue * 2) % 12], w = span * span / (top + 40); c[0] += w; c[1] += r * w; c[2] += g * w; c[3] += b * w }
    const [w, ...c] = bins.sort((a, b) => b[0] - a[0])[0]; if (w < 2000) return [170, 170, 170]
    const top = Math.max(...c), low = Math.min(...c) * .55; return c.map(x => Math.round(255 * (x - low) / (top - low)))
  }
  function picture(id, face) {
    const key = id + face; if (pictures.has(key)) return pictures.get(key)
    const p = { img: new Image(), ready: false, light: null, wait: [] }; pictures.set(key, p)
    p.img.onload = () => {
      const n = 48, c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = c.canvas.height = n; c.drawImage(p.img, 0, 0, n, n); const d = c.getImageData(0, 0, n, n).data, all = []
      for (let i = 0; i < n * n; i++) all.push((d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255 * d[i * 4 + 3] / 255)
      const order = [...all].sort((a, b) => a - b), low = order[n * n * .05 | 0], high = Math.max(low + .1, order[n * n * .95 | 0]); p.light = all.map(v => Math.max(0, Math.min(1, (v - low) / (high - low)))); p.ready = true; for (const f of p.wait) f(); p.wait = []; p.color = dye(d)
    }
    p.img.src = `${base}/discord/face/${id}/${face || 'none'}`; return p
  }
  const faces = new Set()
  function face(canvas, id, hash, cells) {
    const p = picture(id, hash), f = { canvas, at: 0, to: 0, here: 0, stay: 1 }
    f.draw = () => {
      const D = canvas.clientWidth, k = Math.min(3, devicePixelRatio || 1); if (!p.ready || !D) return
      if (canvas.width !== Math.round(D * k)) canvas.width = canvas.height = Math.round(D * k)
      const c = canvas.getContext('2d'), n = cells(D), g = D / n, v = f.at * f.at * (3 - 2 * f.at); c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, D, D); c.fillStyle = '#fff'; c.beginPath()
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const chance = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1 + 1) % 1, come = Math.max(0, Math.min(1, f.here * 1.7 - chance * .7)), loose = (1 - come) * (1 - come); if (!come) continue
        const X = (x + .5) * g + (chance - .5) * loose * D * .7, Y = (y + .5) * g + loose * D * .35, far = Math.hypot(X - D / 2, Y - D / 2); if (far > D / 2 + g * v) continue
        const l = p.light[Math.min(47, (y + .5) / n * 48 | 0) * 48 + Math.min(47, (x + .5) / n * 48 | 0)], r = g * ((.15 + .34 * Math.sqrt(l)) * (1 - v) + .74 * v) * come; if (far > D / 2 - g * .3 && v < .05) continue
        c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7)
      }
      c.fill(); c.globalCompositeOperation = 'source-in'; c.drawImage(p.img, 0, 0, D, D)
      c.globalCompositeOperation = 'destination-in'; c.beginPath(); c.arc(D / 2, D / 2, D / 2 - .5, 0, 7); c.fill()
    }
    p.ready ? go() : p.wait.push(() => { f.draw(); go() }); faces.add(f); f.ready = () => p.ready; return f
  }
  // A button in the footer comes the way a face does: its dots gather, and then it is whole. It leaves the same way.
  function gather(e, on, wait) {
    if (!e.f) {
      const canvas = make(e, 'canvas', 'dust'), icon = e.querySelector('svg'), N = 16, D = 100, tiny = Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d'); tiny.scale(N / 256, N / 256); tiny.fill(new Path2D(icon.firstChild.getAttribute('d')))
      const ink = tiny.getImageData(0, 0, N, N).data, k = Math.min(3, devicePixelRatio || 1), f = e.f = { canvas, at: 0, to: 0, here: 0, stay: 0, ready: () => true }; canvas.width = canvas.height = D * k
      f.draw = () => {
        const c = canvas.getContext('2d'), whole = Math.max(0, Math.min(1, (f.here - .7) / .3)); icon.style.opacity = whole * whole * (3 - 2 * whole); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, D, D); if (whole === 1) return
        c.fillStyle = f.ink ||= getComputedStyle(e).color; c.globalAlpha = 1 - whole * whole; c.beginPath()
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const a = ink[(y * N + x) * 4 + 3] / 255; if (a < .15) continue
          const chance = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1 + 1) % 1, come = Math.max(0, Math.min(1, f.here * 1.9 - chance * .7)), loose = (1 - come) * (1 - come); if (!come) continue
          const X = 34 + (x + .5) * 2 + (chance - .5) * loose * 62, Y = 34 + (y + .5) * 2 + loose * 26, r = 1.05 * Math.sqrt(a) * come; c.rect(X - r * .89, Y - r * .89, r * 1.78, r * 1.78)
        }
        c.fill()
      }
    }
    const f = e.f; if (f.stay === +on) return; f.ink = ''
    if (on) { if (e.hidden) f.here = -wait; e.hidden = false; f.gone = null } else f.gone = () => { e.hidden = true }
    f.stay = +on; e.style.pointerEvents = on ? '' : 'none'; f.draw(); faces.add(f); go()
  }
  // Clear at once when someone starts, back to dots more slowly, so short pauses do not flicker.
  // Nothing gathers until the page has arrived, so that it can arrive smoothly.
  let moving = 0, arrived = 0
  const step = now => {
    if (now < arrived) { moving = now; return requestAnimationFrame(step) }
    const dt = Math.min(50, now - (moving || now)); moving = now; let more = false
    for (const f of faces) { if (!f.canvas.isConnected) { faces.delete(f); continue } if (!f.ready() || f.at === f.to && f.here === f.stay) continue; f.here = f.stay ? Math.min(1, f.here + dt / 700) : Math.max(0, f.here - dt / 420); f.at = f.to > f.at ? Math.min(1, f.at + dt / 130) : Math.max(0, f.at - dt / 480); f.draw(); more ||= f.at !== f.to || f.here !== f.stay; if (!f.stay && !f.here) f.gone?.() }
    if (more) requestAnimationFrame(step); else moving = 0
  }
  const go = () => { if (!moving) { moving = performance.now(); requestAnimationFrame(step) } }

  // As large as they can be and still all fit.
  function sizeOf(n) { const W = folk.offsetWidth, H = folk.clientHeight; let best = 0, wide = 1; for (let rows = 1; rows <= 3; rows++) { const cols = Math.ceil(n / rows), d = Math.min((W - 22 * (cols - 1)) / cols, (H - 8 * (rows - 1)) / rows - 26); if (d > best * 1.15) { best = d; wide = cols } } const d = Math.max(34, Math.floor(Math.min(190, best))); folk.style.paddingRight = Math.max(0, W - wide * d - 22 * (wide - 1) - 2) + 'px'; return d }
  const cards = new Map()
  let inCall = ''
  function crowd() {
    const all = s.call?.people || []
    if (inCall !== s.call.id) { inCall = s.call.id; for (const [id, c] of cards) if (id !== s.me || c.left) { c.f.gone = null; c.e.remove(); cards.delete(id) } }
    for (const [id, c] of cards) if (!all.some(p => p.id === id) && !c.left) { c.left = true; c.f.stay = 0; c.e.style.pointerEvents = 'none'; c.f.gone = () => { c.e.remove(); if (cards.get(id) === c) cards.delete(id); if (s.call) crowd() } }
    const d = sizeOf(all.length + [...cards.values()].filter(c => c.left).length || 1); folk.style.setProperty('--d', d + 'px')
    for (const p of all) {
      let c = cards.get(p.id)
      if (!c || c.left || c.hash !== p.face) { c?.e.remove(); const e = make(folk, 'div', 'who', '<canvas></canvas><u></u><p><b></b></p>'); c = { e, hash: p.face, f: face(e.firstChild, p.id, p.face, D => Math.max(15, Math.round(D / 5.6))) }; cards.set(p.id, c); steer(c, p.id) }
      c.p = p; c.e.classList.toggle('talks', p.talks); c.e.classList.toggle('quiet', p.quiet); const b = c.e.querySelector('b'); if (b.textContent !== p.name) b.textContent = p.name
      const sign = p.deaf ? 'headphones-slash' : p.mute ? 'microphone-slash' : ''; if (c.sign !== sign) { c.sign = sign; c.e.querySelector('p svg')?.remove(); if (sign) c.e.querySelector('p').insertAdjacentHTML('afterbegin', svg(sign)) }
      c.f.to = p.talks && !p.quiet ? 1 : 0; if (c.d !== d) { c.d = d; c.f.draw() }
      c.f.who = p
    }
    go()
  }
  // Pull up or down on a face for how loud it is to you. A tap silences it, only for you.
  function steer(c, id) {
    let y = null, from = 0, moved, v, step, timer; const u = c.e.querySelector('u'), own = () => id === s.me, tell = () => { timer = null; own() ? post('mic', v) : post('volume', id, v) }
    c.e.dataset.pull = ''
    c.e.onpointerdown = ev => { ev.stopPropagation(); c.e.setPointerCapture(ev.pointerId); y = ev.clientY; from = v = own() ? s.mic : c.p.volume; moved = false; step = undefined }
    c.e.onpointermove = ev => { if (y === null) return; ev.stopPropagation(); if (!moved && Math.abs(ev.clientY - y) < 8) return; if (!moved) { moved = true; y = ev.clientY; c.e.classList.add('pull') } v = Math.round(Math.max(0, Math.min(own() ? 100 : 200, from + (y - ev.clientY) * .9))); if (!own() && Math.abs(v - 100) < 5) v = 100; const notch = v === 100 ? 'full' : Math.round(v / 5); if (step !== undefined && step !== notch) ctx.tick(); step = notch; u.textContent = v; timer ||= setTimeout(tell, 120) }
    c.e.onpointerup = c.e.onpointercancel = ev => { if (y === null) return; ev.stopPropagation(); y = null; if (moved) { clearTimeout(timer); tell(); setTimeout(() => c.e.classList.remove('pull'), 500) } else if (ev.type === 'pointerup' && own()) $('.mute').click(); else if (ev.type === 'pointerup') { c.e.classList.toggle('quiet'); post('quiet', id) } }
  }
  // Who is in a channel you are not in. Only one who has just come is put together from dots.
  const known = new Set()
  function inside(to, room, most, cells) { const r = { id: room.id, people: others(room) }; for (const p of r.people.slice(0, most)) { const f = face(make(to, 'canvas'), p.id, p.face, () => cells), k = r.id + p.id; f.who = p; if (known.has(k)) { f.here = 1; f.draw() } known.add(k) } if (r.people.length > most) make(to, 'em').textContent = '+' + (r.people.length - most); for (const k of known) if (k.startsWith(r.id) && !r.people.some(p => r.id + p.id === k)) known.delete(k); go() }
  // You are there as soon as you press. What Discord says is shown when it has caught up, or when it did not work.
  let going = null, late
  function move(r) {
    // The page you came from is on its way back, so the call only falls apart here.
    if (!r && s.back) { for (const c of cards.values()) c.f.stay = 0; for (const k of ['camera', 'share', 'leave']) gather($('.' + k), false); go(); return post('leave') }
    if (r) post('join', r.id); else post('leave')
    going = { id: r?.id || null, till: Date.now() + 3000 }; clearTimeout(late); late = setTimeout(() => { going = null; if (fresh) { s = fresh; show() } }, 3050)
    const me = s.call?.people.find(p => p.id === s.me) || s.self
    s = { ...s, call: r ? { id: r.id, name: r.name, guild: r.guild, since: Date.now(), people: [...others(r), ...me ? [{ ...me, talks: false }] : []] } : null }; show()
  }
  const others = r => r.people.filter(p => p.id !== s.me)
  let roomKey = '', goKey = ''
  function doors() {
    const k = JSON.stringify([s.rooms.filter(r => r.id !== s.call?.id), s.call?.id]), busy = !!s.call; if (k === (busy ? goKey : roomKey)) return
    if (busy) {
      goKey = k; side.replaceChildren(); const rest = s.rooms.filter(r => r.id !== s.call.id).slice(0, 2); folk.style.setProperty('--side', rest.length ? '212px' : '0px')
      for (const r of rest) { const b = make(side, 'button', 'go' + (others(r).length ? ' live' : ''), '<b></b><i></i>'); b.firstChild.textContent = r.name; b.onclick = () => move(r); inside(b.lastChild, r, 4, 13) }
    } else {
      roomKey = k; list.replaceChildren()
      for (const r of s.rooms) { const b = make(list, 'button', 'room' + (others(r).length ? ' live' : ''), '<b></b><i></i>'); b.firstChild.textContent = r.name; b.onclick = () => move(r); inside(b.lastChild, r, 5, 17) }
    }
  }
  const WORDS = { none: ['Discord', 'Add your application ID in the builder'], closed: ['Discord', 'Not open on the computer', 'Open'], link: ['Discord', '', 'Connect'], asking: ['Say yes', 'Discord asks you on the computer'] }
  const hour = foot.lastElementChild
  function clock() { const c = s?.call, o = new Date().toTimeString().slice(0, 5); if (hour.textContent !== o) hour.textContent = o; hour.classList.toggle('on', !!c); if (!c) return; const n = Math.max(0, Math.floor((Date.now() - c.since) / 1000)), two = x => String(x).padStart(2, '0'), x = n < 3600 ? `${n / 60 | 0}:${two(n % 60)}` : `${n / 3600 | 0}:${two((n / 60 | 0) % 60)}:${two(n % 60)}`; const e = head.lastElementChild; if (e.textContent !== x) e.textContent = x }
  function show() {
    if (!s) return
    const on = s.state === 'on', w = WORDS[s.state]; head.hidden = folk.hidden = side.hidden = !on || !s.call; list.hidden = !on || !!s.call; foot.hidden = !on; say.hidden = on
    if (!on) { const [h, p, b] = say.children; h.textContent = t(w[0]); p.textContent = t(w[1]); p.hidden = !w[1]; b.hidden = !w[2]; b.textContent = t(w[2] || ''); b.onclick = () => s.state === 'link' ? post('link') : post('open'); return }
    clock(); if (s.call) { head.children[0].textContent = s.call.name; head.children[1].textContent = [s.call.guild, s.ping && s.ping + ' ms'].filter(Boolean).join(' · ') }
    ['camera', 'share', 'leave'].forEach((k, i) => { const e = $('.' + k); gather(e, !!s.call && (k === 'leave' || s.more !== 'no'), i * .16); e.classList.toggle('on', !!s.call && !!s[k]) }); doors(); if (s.call) crowd(); else { inCall = ''; for (const c of cards.values()) c.e.remove(); cards.clear() } lamps()
  }
  const signs = {}
  function lamps() { for (const [k, on, icon] of [['mute', s.mute || s.deaf, s.mute || s.deaf ? 'microphone-slash' : 'mic'], ['deaf', s.deaf, s.deaf ? 'headphones-slash' : 'headphones'], ['noise', s.noise, 'waveform']]) { const e = $('.' + k); e.classList.toggle('on', on); if (signs[k] !== icon) { signs[k] = icon; e.querySelector('path').setAttribute('d', icons[icon]) } } }
  // The buttons change at once. Old answers are not believed until Discord has had time.
  for (const k of ['mute', 'deaf', 'noise']) $('.' + k).onclick = () => { if (!s) return; if (k === 'mute' && s.deaf) { s.deaf = false; s.mute = false } else s[k] = !s[k]; until = Date.now() + 700; lamps(); post(k); setTimeout(() => { if (fresh) { s = fresh; show() } }, 720) }
  for (const k of ['camera', 'share']) $('.' + k).onclick = () => post(k)
  $('.leave').onclick = () => move(null)

  // The background: a calm net of dots that takes color from the faces. Rings go out from the one who talks. Deafened, all of it is red and blinks with the button.
  const lamps4 = [0, 1, 2, 3].map(() => ({ id: '', at: 0, color: 0, x: 0, y: 0 })), deafLamp = $('.deaf'); let red = 0, hush = 0, hushAt = [0, 0], last = 0, heard = new Map(); const rings = Array(10).fill(null), next = new Map()
  function live() {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; const box = root.getBoundingClientRect(), shown = [...faces].filter(f => f.who && f.stay && f.canvas.isConnected && f.canvas.clientWidth)
    for (const f of shown) if (f.to) heard.set(f.who.id, now)
    const best = shown.sort((a, b) => b.to - a.to || (heard.get(b.who.id) || 0) - (heard.get(a.who.id) || 0)).slice(0, 4)
    for (const l of lamps4) {
      const f = best.find(f => f.who.id === l.id), to = f && !(s?.mute && l.id === s.me) ? f.to ? .72 + .28 * Math.sin(now / 410) * Math.sin(now / 670 + 1) : .3 : 0; l.at += (to - l.at) * Math.min(1, dt * 3); if (!f && l.at < .02) { l.id = ''; l.at = 0 }
      if (!l.id) { const free = best.find(f => !lamps4.some(o => o.id === f.who.id)); if (free) l.id = free.who.id }
      if (f) { const b = f.canvas.getBoundingClientRect(), c = picture(f.who.id, f.who.face).color || [128, 128, 128]; l.x = (b.x - box.x + b.width / 2) / box.width; l.y = 1 - (b.y - box.y + b.height / 2) / box.height; l.color = c[0] * 65536 + c[1] * 256 + c[2] }
    }
    // Deafened, the red breathes, and the button with it.
    const deaf = s?.state === 'on' && s.deaf, wave = .5 + .5 * Math.sin(now / 1000 * 2 * Math.PI / 2.4), glow = deaf ? `rgb(${Math.round(84 + 142 * wave)}, ${Math.round(12 + 20 * wave)}, ${Math.round(18 + 29 * wave)})` : ''
    red += ((deaf ? .4 + .6 * wave : 0) - red) * Math.min(1, dt * 6); if (deafLamp.style.background !== glow) deafLamp.style.background = glow
    // Muted, it is red around you, or around the microphone when you are in no channel.
    const quiet = s?.state === 'on' && s.mute && !s.deaf, mine = cards.get(s?.me)?.e.firstChild, spot = mine?.clientWidth ? mine : $('.mute'); hush += ((quiet ? 1 : 0) - hush) * Math.min(1, dt * 4)
    if (hush > .01 && spot.clientWidth) { const b = spot.getBoundingClientRect(); hushAt = [Math.floor((b.x - box.x + b.width / 2) / box.width * 1000) + Math.min(.999, Math.max(0, 1 - (b.y - box.y + b.height / 2) / box.height)), b.width / 2 / box.height] }
    // A voice is never even, so no ring is like the one before: the time between them, how strong, how far, how fast and how wide are all their own.
    // Stop talking and no new ones come, but those on their way go on.
    for (const f of shown) {
      if (!f.to || f.here < .8 || s?.mute && f.who.id === s.me || now < (next.get(f.who.id) || 0)) continue
      const l = lamps4.find(l => l.id === f.who.id), free = rings.findIndex(r => !r); if (!l?.color || free < 0) continue
      const luck = Math.random(), strong = .35 + .65 * Math.random() ** 1.4
      next.set(f.who.id, now + (luck < .22 ? 330 + 200 * Math.random() : luck > .82 ? 1700 + 900 * Math.random() : 750 + 750 * Math.random()))
      rings[free] = { born: now, life: 3400 + 1900 * Math.random(), strong, reach: .75 + .75 * Math.random(), at: Math.floor(l.x * 1000) + Math.min(.999, Math.max(0, l.y)), color: l.color, from: f.canvas.clientWidth / 2 / box.height }
    }
    const flat = rings.flatMap((r, i) => { if (!r) return [0, 0, 0]; const age = (now - r.born) / r.life; if (age >= 1) { rings[i] = null; return [0, 0, 0] } const out = 1 - (1 - age) ** 1.8, up = Math.min(1, age * 5); return [r.at, r.color, Math.round((r.from * .75 + out * r.reach) * 5000) + Math.min(.99, r.strong * up * up * (3 - 2 * up) * (1 - age) ** 1.5)] })
    return [...lamps4.flatMap(l => [Math.floor(l.x * 1000) + Math.min(.999, Math.max(0, l.y)), l.color, l.at]), red, ...flat, ...hushAt, hush]
  }
  ctx.background({ live, dots: .5, smooth: true, shader: `
    vec3 paint(vec2 p, vec2 px) {
      float g = size.y / 43.; vec2 c = (floor(px / g) + .5) * g, q = c / size.y; float wide = size.x / size.y;
      float calm = .5 + .5 * sin(q.x * 3.1 + t * .22 + 1.7 * sin(q.y * 3.7 - t * .17) + sin(q.x * 6.3 - t * .13));
      float a = .035 + .085 * calm * calm; vec3 col = vec3(.62) * a;
      for (int i = 0; i < 4; i++) {
        float at = live[i * 3 + 2], k = live[i * 3], rgb = live[i * 3 + 1]; vec2 o = vec2(floor(k) / 1000. * wide, fract(k));
        vec3 dye = vec3(floor(rgb / 65536.), floor(mod(rgb, 65536.) / 256.), mod(rgb, 256.)) / 255.;
        float one = at * exp(-distance(q, o) * 3.2) * .5;
        a += one; col += dye * one;
      }
      for (int i = 0; i < 10; i++) {
        float k = live[13 + i * 3], rgb = live[14 + i * 3], e = live[15 + i * 3], far = floor(e) / 5000., seed = float(i) * 2.4; 
        float strong = fract(e); if (strong < .004) continue;
        vec3 dye = vec3(floor(rgb / 65536.), floor(mod(rgb, 65536.) / 256.), mod(rgb, 256.)) / 255.;
        vec2 way = q - vec2(floor(k) / 1000. * wide, fract(k)); float turn = atan(way.y, way.x), d = length(way);
        float bend = sin(turn * 2. + seed + t * .5) * .055 + sin(turn * 3. - seed * 1.7 - t * .37) * .035, x = (d * (1. + bend) - far) / (.035 + .085 * far + .012 * sin(seed * 3.)); if (x < 0.) x *= .45;
        strong *= .72 + .28 * sin(turn + seed * 2.3 + t * .3);
        float one = strong * exp(-x * x) * .62; a += one; col += dye * one;
      }
      if (live[45] > .01) {
        float k = live[43], d = max(0., distance(q, vec2(floor(k) / 1000. * wide, fract(k))) - live[44]), one = live[45] * (exp(-d * 11.) * .62 + exp(-d * 3.5) * .16) * (.9 + .1 * sin(t * 1.6));
        a += one; col = col * (1. - .6 * min(1., one * 2.)) + vec3(.95, .13, .19) * one;
      }
      float r = live[12]; a = mix(a, .1 + .5 * r * (.45 + .55 * calm), min(1., r * 2.2)); col = mix(col / max(a, .001), vec3(.89, .09, .15), min(1., r * 2.2));
      a *= mix(.3, 1., smoothstep(.03, .32, q.y)) * mix(1., .35, smoothstep(.76, .9, q.y)); a = min(a, 1.);
      float size1 = .1 + .36 * sqrt(a), dot1 = 1. - smoothstep(size1 - .05, size1 + .05, length(px - c) / g);
      return mix(bg, min(col, vec3(1.)), dot1 * min(1., .1 + 1.1 * a));
    }` })

  let fresh
  const open = () => { if (stream && stream.readyState !== 2) return; stream = new EventSource(base + '/discord'); stream.onmessage = e => { fresh = JSON.parse(e.data); const was = s?.call, there = !going || (fresh.call?.id || null) === going.id; if (there) going = null; if (Date.now() < until) { const { mute, deaf, noise } = s; s = { ...fresh, mute, deaf, noise } } else s = fresh; if (!there) s = { ...s, call: was }; show() } }
  const close = () => { stream?.close(); stream = null }
  ctx.seen(on => { if (on) { arrived = performance.now() + 620; open() } else close() }); ctx.signal.addEventListener('abort', close); ctx.every(clock, 1000); ctx.refit(show)
}
