// A page is a module: build it inside root, and return a function that takes the stats.
const css = `
  .clockpage { height: 100%; display: grid; grid-template: 1fr auto / 1.05fr 1fr; gap: 0 36px; 
    padding: 22px max(28px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left)); }
  .clockpage .clock { align-self: center; }
  .clockpage time { display: block; font-size: min(31vh, 15.5vw); line-height: .95; font-weight: var(--big, 600); font-family: var(--numbers, var(--font)); letter-spacing: -.045em; font-variant-numeric: tabular-nums; }
  .clockpage #date { margin-top: 10px; color: var(--dim); font-size: 19px; }
  .clockpage .stats { align-self: center; display: grid; gap: 20px; }
  .clockpage .row { display: grid; grid-template-columns: 1fr auto; align-items: baseline; row-gap: 8px; }
  .clockpage .row span { color: var(--dim); } .clockpage .row b { font-size: 27px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .clockpage .bar { grid-column: 1 / -1; height: 5px; background: var(--track); }
  .clockpage .bar i { display: block; height: 100%; width: 100%; background: var(--text); transform: scaleX(0); transform-origin: left; transition: transform .8s; }
  .clockpage .hot .bar i { background: var(--hot); } .clockpage .hot b { color: var(--hot-text); }
  .clockpage footer { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; border-top: 2px solid var(--line); padding-top: 14px; }
  .clockpage .song { flex: 1; min-width: 0; } .clockpage .song div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .clockpage #title { font-size: 20px; font-weight: 600; } .clockpage #artist { color: var(--dim); min-height: 1.25em; }
  .clockpage button { width: 60px; height: 56px; border: 0; border-radius: 6px; background: none; color: var(--text); display: grid; place-items: center; }
  .clockpage button.press { background: var(--press); } .clockpage button:focus-visible { outline: 2px solid var(--text); }
  .clockpage svg { width: 28px; height: 28px; fill: currentColor; }
  @media (orientation: portrait) { .clockpage { grid-template: auto auto 1fr / 1fr; gap: 34px; padding-top: max(40px, env(safe-area-inset-top)); }
    .clockpage time { font-size: 27vw; } .clockpage footer { flex-wrap: wrap; align-self: end; justify-content: space-between; } .clockpage .song { flex-basis: 100%; } }
`

const html = `
<main class="clockpage">
  <section class="clock"><time id="time"></time><div id="date"></div></section>
  <section class="stats">
    <div class="row" id="gpu"><span>Graphics</span><b></b><div class="bar"><i></i></div></div>
    <div class="row" id="cpu"><span>Processor</span><b></b><div class="bar"><i></i></div></div>
    <div class="row" id="ram"><span>Memory</span><b></b><div class="bar"><i></i></div></div>
  </section>
  <footer>
    <div class="song"><div id="title">Nothing playing</div><div id="artist"></div></div>
    <button data-do="prev" aria-label="Previous track"><svg viewBox="0 0 24 24"><path d="M5 5h2.5v14H5zM20 5v14L9 12z"/></svg></button>
    <button data-do="play" aria-label="Play or pause"><svg viewBox="0 0 24 24"><path id="play" d="M7 4v16l13-8z"/></svg></button>
    <button data-do="next" aria-label="Next track"><svg viewBox="0 0 24 24"><path d="M16.5 5H19v14h-2.5zM4 5l11 7-11 7z"/></svg></button>
    <button data-do="voldown" aria-label="Volume down"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zM15 11h7v2h-7z"/></svg></button>
    <button data-do="volup" aria-label="Volume up"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zM15 11h2.5V8.5h2V11H22v2h-2.500v2.500h-2V13H15z"/></svg></button>
  </footer>
</main>
`

export default (root, page, ctx) => {
  root.innerHTML = '<style>' + css + '</style>' + html
  for (const [id, word] of [['gpu', 'Graphics'], ['cpu', 'Processor'], ['ram', 'Memory']]) root.querySelector(`#${id} span`).textContent = ctx.t(word)
  const $ = id => root.querySelector('#' + id)
  const cap = s => s[0].toUpperCase() + s.slice(1)
  function tick() {
    const d = new Date()
    $('time').textContent = d.toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    $('date').textContent = cap(d.toLocaleDateString(ctx.locale, { weekday: 'long', day: 'numeric', month: 'long' }))
  }
  function row(id, text, share, hot) {
    const r = $(id); r.querySelector('b').textContent = text
    r.querySelector('i').style.transform = `scaleX(${share / 100})`; r.classList.toggle('hot', hot)
  }
  tick(); setInterval(tick, 1000)
  return s => {
    const m = s.media
      if (s.gpu) row('gpu', `${s.gpu.load} %  ${s.gpu.temp}°`, s.gpu.load, s.gpu.temp >= 83); else row('gpu', '–', 0, false)
      row('cpu', s.cpu + ' %', s.cpu, s.cpu >= 90)
      row('ram', `${s.ramUsed.toFixed(0)} ${ctx.t('of')} ${s.ramTotal.toFixed(0)} GB`, s.ram, s.ram >= 90)
      $('title').textContent = m.title || ctx.t('Nothing playing'); $('artist').textContent = m.artist || ''
      $('play').setAttribute('d', m.playing ? 'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z' : 'M7 4v16l13-8z')
  }
}
