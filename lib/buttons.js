// A page of widgets. pages/*.json says which widgets, in which order.
// Drawn like the clock page: figures and the song on top, a line, and the buttons below it.
const css = `
  .widgets { height: 100%; display: grid; grid-template-rows: 1fr auto;
    padding: 22px max(28px, var(--safe-right)) max(20px, var(--safe-bottom)) max(28px, var(--safe-left)); }
  .widgets button { min-width: 0; border: 0; border-radius: 6px; background: none; color: var(--text); padding: 0; font: inherit; text-align: left; }
  .widgets button svg { transition: transform .35s cubic-bezier(.22, 1, .36, 1); }
  .widgets button.press svg { transform: scale(.84); transition-duration: .08s; }
  .widgets button:focus-visible { outline: 2px solid var(--text); }
  .widgets svg { fill: currentColor; display: block; }
  .widgets .bar { height: var(--bar, 5px); background: var(--track); border-radius: var(--round, 0); overflow: hidden; }
  .widgets .bar i { display: block; height: 100%; background: var(--text); transform: scaleX(0); transform-origin: left; transition: transform .6s ease-out; }

  .widgets .top { min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 0 36px; align-items: center; padding-bottom: 14px; }
  .widgets .top.many { grid-auto-flow: row; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .widgets .figure header { display: flex; justify-content: space-between; color: var(--dim); font-variant-numeric: tabular-nums; }
  .widgets .figure b { display: block; margin-top: 4px; font-size: min(25vh, 11.5vw); line-height: 1; font-weight: var(--big, 600); font-family: var(--numbers, var(--font)); letter-spacing: var(--tight, -.045em); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .widgets .figure b small { font-size: .36em; font-weight: 600; letter-spacing: 0; margin-left: .18em; color: var(--dim); }
  .widgets .many .figure b { font-size: min(14vh, 7vw); }
  .widgets .figure { min-width: 0; align-self: stretch; display: flex; flex-direction: column; justify-content: center; }
  .widgets .figure canvas { flex: 1 1 0; min-height: 0; width: 100%; margin-top: 12px; image-rendering: pixelated; }
  .widgets .many .figure canvas { display: none; }
  .widgets .many .song h1, .widgets .many .song img:not([hidden]) + div h1 { font-size: min(9vh, 4.4vw); -webkit-line-clamp: 1; } .widgets .many .song p { font-size: 17px; } .widgets .many .along { margin-top: 8px; }
  .widgets .figure.hot b, .widgets .figure.hot header span, .widgets .figure.hot header svg { color: var(--hot-text); }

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
  .widgets .all .counting span { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(15vh, 7vw); line-height: 1; letter-spacing: var(--tight, -.045em); }
  .widgets .all .counting::after { content: attr(data-name); font-size: 17px; font-weight: 400; color: var(--dim); }

  .widgets.free { grid-template: repeat(6, minmax(0, 1fr)) / repeat(12, minmax(0, 1fr)); gap: 0 16px; }
  .widgets .cell { position: relative; min-width: 0; min-height: 0; container-type: size; display: flex; flex-direction: column; justify-content: center; color: var(--text); }
  .widgets .cell > * { min-width: 0; } .widgets .cell.center { text-align: center; } .widgets .cell.right { text-align: right; }
  .widgets .cell header { color: var(--dim); } .widgets .cell.center .figure header { justify-content: center; gap: 12px; } .widgets .cell.right .figure header { justify-content: flex-end; gap: 12px; }
  .widgets .cell time, .widgets .cell .figure b { display: block; margin: 0; white-space: nowrap; font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); letter-spacing: var(--tight, -.045em); line-height: .95; font-variant-numeric: tabular-nums; }
  .widgets .cell time { font-size: min(102cqh, 48cqw); } .widgets .cell time i { display: inline-block; font-style: normal; } .widgets .cell header + time { font-size: min(100cqh - 26px, 48cqw); }
  .widgets .cell .figure { flex: 1; min-height: 0; } .widgets .cell .figure b { font-size: min(100cqh - 28px, 52cqw); } .widgets .cell.curve .figure b { font-size: min(56cqh, 44cqw); }
  .widgets .cell.number .figure canvas, .widgets .cell.range .figure canvas, .widgets .cell.outlook .figure canvas { display: none; } .widgets .cell:not(.curve) .figure { justify-content: flex-start; }
  .widgets .cell .words { font-size: clamp(14px, min(38cqh, 7cqw), 60px); color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .widgets .cell.own .words { color: var(--text); }
  .widgets .cell .line { display: grid; grid-template-columns: 1fr auto; align-items: baseline; row-gap: 8px; text-align: left; } .widgets .cell .line span { color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .widgets .cell .line b { font-size: clamp(16px, 46cqh, 60px); line-height: 1.25; font-weight: 600; font-variant-numeric: tabular-nums; white-space: pre; } .widgets .cell .line .bar { grid-column: 1 / -1; }
  .widgets .cell .hot b { color: var(--hot-text); } .widgets .cell .hot .bar i { background: var(--hot); }
  .widgets .cell .ring { position: relative; height: 100cqh; display: grid; place-items: center; } .widgets .cell .ring svg { width: min(96cqh, 100cqw); fill: none; stroke: var(--track); stroke-width: 6; transform: rotate(-90deg); } .widgets .cell .ring circle:last-child { stroke: var(--text); stroke-dasharray: 100; stroke-dashoffset: 100; transition: stroke-dashoffset .8s; } .widgets .cell .ring.hot circle:last-child { stroke: var(--hot); }
  .widgets .cell .ring div { position: absolute; text-align: center; } .widgets .cell .ring b { display: block; font-size: min(34cqh, 34cqw); line-height: 1; font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); letter-spacing: -.04em; } .widgets .cell .ring span { color: var(--dim); font-size: min(17px, 11cqh, 11cqw); }
  /* The mixer is read at a glance, so its page has the phone's own font whatever the skin or the settings say. */
  .page:has(.mixer) { --font: -apple-system, 'Segoe UI', system-ui, sans-serif !important; --numbers: var(--font) !important; --big: 500 !important; font-family: var(--font); }
  .widgets .mixer { height: 100%; display: flex; gap: 14px; } .widgets .fader { flex: 1; min-width: 0; height: min(100cqh, 84px); display: grid; grid-template: 1fr auto / auto 1fr auto; align-items: center; gap: 6px 10px; padding-right: 8px; touch-action: none; }
  .widgets .fader .tube { grid-area: 2 / 1 / 3 / 4; position: relative; height: clamp(10px, 24cqh, 22px); border-radius: 6px; overflow: hidden; background: var(--track); } .widgets .fader i { position: absolute; inset: 0; border: solid var(--text); border-width: 0 3px 0 0; } .widgets .fader i::before { content: ''; position: absolute; inset: 0; background: var(--text); opacity: .3; }
  .widgets .fader svg { width: 22px; height: 22px; fill: currentColor; } .widgets .fader b { grid-area: 1 / 3; font-size: 24px; line-height: 1; font-weight: inherit; font-variant-numeric: tabular-nums; } .widgets .fader span { grid-area: 1 / 2; font-size: 17px; white-space: nowrap; }
  .widgets .fader.up { container-type: size; height: 100%; padding: 0; grid-template: auto 1fr auto auto / 1fr; justify-items: center; gap: 7px; } .widgets .fader.up > * { grid-area: auto; } .widgets .fader.up .tube { order: 2; width: 100%; height: 100%; min-height: 0; border-radius: 8px; } .widgets .fader.up i { border-width: 3px 0 0; } .widgets .fader.up b { order: 1; font-size: min(38px, 42cqw); } .widgets .fader.up svg { order: 3; width: min(26px, 50cqw); height: min(26px, 50cqw); } .widgets .fader.up span { order: 4; font-size: min(15px, 23cqw); line-height: 1.1; }
  .widgets .balance { height: min(100cqh, 84px); display: grid; grid-template: 1fr auto / auto 1fr 1fr auto; align-items: center; gap: 6px 10px; padding-right: 8px; touch-action: none; } .widgets .balance svg { width: 22px; height: 22px; fill: currentColor; } .widgets .balance span { font-size: 17px; white-space: nowrap; } .widgets .balance span + span { text-align: right; }
  .widgets .balance .tube { grid-area: 2 / 1 / 3 / 5; position: relative; height: clamp(10px, 24cqh, 22px); border-radius: 6px; background: linear-gradient(var(--text), var(--text)) center / 1px 100% no-repeat var(--track); } .widgets .balance i { position: absolute; top: 0; bottom: 0; background: var(--text); opacity: .3; } .widgets .balance u { position: absolute; top: -3px; bottom: -3px; width: 5px; margin-left: -2.5px; border-radius: 3px; background: var(--text); }
  .widgets .mixer { position: relative; } .widgets .mixer > .fader, .widgets .tone { transition: transform .28s cubic-bezier(.2,.8,.2,1), opacity .2s; } .widgets .mixer.open > .fader { transform: translateY(-14%); opacity: 0; pointer-events: none; } .widgets .mixer:not(.open) > .tone { transform: translateY(14%); opacity: 0; pointer-events: none; }
  .widgets .tone { position: absolute; inset: 0; display: flex; gap: 14px; touch-action: none; } .widgets .tone > .whose { flex: 0 0 13%; padding-bottom: 14px; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 7px; } .widgets .tone > .whose svg { width: 26px; height: 26px; fill: currentColor; } .widgets .tone > .whose span { font-size: 15px; line-height: 1.1; }
  .widgets .tone > .whose .shut { flex: 1; width: 100%; display: grid; place-items: center; } .widgets .tone > .whose .shut svg { fill: none; stroke: currentColor; stroke-width: 18; stroke-linecap: round; stroke-linejoin: round; opacity: .6; }
  .widgets .tone .whose button { width: 48px; height: 40px; display: grid; place-items: center; padding: 0; border: 0; background: none; color: inherit; } .widgets .tone .whose button[hidden] { display: none; } .widgets .tone .whose button svg, .widgets .tone .presets svg { fill: none; stroke: currentColor; stroke-width: 14; stroke-linecap: round; stroke-linejoin: round; } .widgets .tone.picking .star svg { fill: currentColor; }
  .widgets .tone .presets { display: none; flex: 1; min-width: 0; margin-bottom: 14px; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 48px; gap: 8px; overflow-y: auto; touch-action: pan-y; overscroll-behavior: contain; scrollbar-width: none; } .widgets .tone.picking .presets { display: grid; } .widgets .tone.picking .fader { display: none; }
  .widgets .tone .presets button { min-width: 0; height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 0; border-radius: 8px; background: var(--track); color: var(--text); font: inherit; font-size: 15px; text-align: left; } .widgets .tone .presets svg { flex: none; width: 16px; height: 16px; fill: currentColor; } .widgets .tone .presets span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .widgets .tone .presets .on { background: var(--text); color: var(--bg, #000); }
  .widgets .tone.many { gap: 8px; } .widgets .tone.many .fader.up b { font-size: min(22px, 42cqw); } .widgets .fader.up.both .tube::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: var(--text); opacity: .5; } .widgets .fader.up.both i { border-width: 0; } .widgets .fader.up.both i.over { border-top-width: 3px; } .widgets .fader.up.both i.under { border-bottom-width: 3px; }
  @media (prefers-reduced-motion: reduce) { .widgets .mixer > .fader, .widgets .tone { transition: none; } }
  .widgets .fader.muted > *, .widgets .balance.muted > * { opacity: .4; }
  .widgets .cell .slide { position: relative; height: min(100cqh - 8px, 84px); min-height: 40px; border-radius: 8px; overflow: hidden; background: var(--track); display: flex; align-items: center; justify-content: space-between; padding: 0 16px; } .widgets .cell .slide i { position: absolute; inset: 0; background: var(--text); transform-origin: left; } .widgets .cell .slide span, .widgets .cell .slide b { position: relative; mix-blend-mode: difference; color: #fff; font-size: 19px; font-weight: 600; font-variant-numeric: tabular-nums; text-shadow: none; }
  .widgets .cell > button.watch { gap: 0; } .widgets .cell > button.watch header { font-size: 17px; font-weight: 400; } .widgets .cell > button.watch b { width: 100%; font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(100cqh - 28px, 40cqw); line-height: 1; letter-spacing: var(--tight, -.045em); font-variant-numeric: tabular-nums; white-space: nowrap; } .widgets button.watch.on { color: var(--text); } .widgets button.watch:not(.on) b { opacity: .55; }
  .widgets .cell .note { line-height: 1.15; font-weight: 600; white-space: pre-line; overflow-wrap: break-word; }
  .widgets .cell .month { height: 100cqh; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); place-items: center; font-size: clamp(11px, 9cqh, 24px); font-variant-numeric: tabular-nums; line-height: 1; } .widgets .month .head { color: var(--dim); } .widgets .month .today { background: var(--text); color: var(--bg); border-radius: 5px; padding: .22em .4em; font-weight: 700; text-shadow: none; }
  .widgets .cell .agenda, .widgets .cell .todo, .widgets .cell .up, .widgets .cell .print { height: 100cqh; padding-bottom: 14px; display: flex; flex-direction: column; min-height: 0; overflow: hidden; text-align: left; } .widgets .cell .life { display: flex; justify-content: space-between; gap: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; } .widgets .cell .life span + span { color: var(--dim); overflow: hidden; text-overflow: ellipsis; }
  .widgets .agenda > b { margin-top: 6px; font-weight: var(--big, 600); font-size: clamp(20px, min(17cqh, 9cqw), 54px); line-height: 1.08; letter-spacing: -.03em; padding-bottom: .06em; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; flex: none; } .widgets .agenda > p { margin: 5px 0 0; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: none; }
  .widgets .agenda ul { list-style: none; margin: auto 0 0; padding: 0; } .widgets .agenda li, .widgets .up li { display: flex; gap: 12px; height: 30px; align-items: center; white-space: nowrap; font-variant-numeric: tabular-nums; } .widgets .agenda li span { color: var(--dim); flex: none; min-width: 5.6em; } .widgets .agenda li b { font-weight: inherit; overflow: hidden; text-overflow: ellipsis; }
  .widgets .todo ul, .widgets .up ul { list-style: none; margin: 4px 0 0; padding: 0; } .widgets .todo li button { width: 100%; height: 44px; display: flex; align-items: center; gap: 12px; text-align: left; font-size: 19px; color: var(--text); } .widgets .todo li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .widgets .todo li i { flex: none; width: 20px; height: 20px; border: 2px solid var(--dim); border-radius: min(var(--corner, 5px), 6px); } .widgets .todo li.done i { background: var(--text); border-color: var(--text); } .widgets .todo li.done button { opacity: .45; } .widgets .todo li.done span { text-decoration: line-through; } .widgets .todo > p { margin: 8px 0 0; color: var(--dim); }
  .widgets .up li i { flex: none; width: 9px; height: 9px; border-radius: 5px; background: var(--text); } .widgets .up li b { flex: 1; font-weight: inherit; overflow: hidden; text-overflow: ellipsis; } .widgets .up li span { color: var(--dim); } .widgets .up li.down i { background: var(--hot); } .widgets .up li.down span { color: var(--hot-text); } .widgets .up li.wait i { background: var(--track); }
  .widgets .servers li { height: 44px; gap: 8px; } .widgets .servers li button { height: 44px; color: var(--text); font-size: 19px; } .widgets .servers li .name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; text-align: left; } .widgets .servers li .name span { font-variant-numeric: tabular-nums; } .widgets .servers li .act { flex: none; padding: 0 14px; height: 36px; border-radius: min(var(--corner, 6px), 18px); background: var(--track); font-size: 17px; } .widgets .servers li .stop { background: var(--hot); color: #fff; } .widgets .servers > p { margin: 8px 0 0; color: var(--dim); }
  .widgets .lag { height: 100cqh; padding-bottom: 10px; display: flex; flex-direction: column; gap: 10px; } .widgets .lag > div { flex: 1; min-height: 0; display: flex; flex-direction: column; } .widgets .lag b { font-weight: 600; } .widgets .lag b.bad { color: var(--hot-text); } .widgets .lag canvas { flex: 1; min-height: 0; width: 100%; margin-top: 4px; }
  .widgets .rate b { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(44cqh, 21cqw); line-height: 1.05; letter-spacing: var(--tight, -.045em); font-variant-numeric: tabular-nums; white-space: nowrap; } .widgets .rate .life .bad { color: var(--hot-text); }
  .widgets .cell > button.compare { height: 100cqh; justify-content: flex-start; align-items: stretch; flex-direction: column; gap: 0; font-weight: 400; font-size: 17px; text-align: left; overflow: hidden; } .widgets .compare p { margin: 8px 0 0; color: var(--dim); } .widgets .compare ul { list-style: none; margin: 4px 0 0; padding: 0; font: 15px/24px ui-monospace, Menlo, Consolas, monospace; } .widgets .compare li { display: flex; gap: 10px; height: 24px; white-space: pre; overflow: hidden; } .widgets .compare li.old { color: var(--dim); } .widgets .compare li i { font-style: normal; flex: none; } .widgets .compare li span { overflow: hidden; text-overflow: ellipsis; }
  .widgets .cell > button.qr { width: 100%; height: 100cqh; display: flex; align-items: center; justify-content: flex-start; } .widgets .cell.center > button.qr { justify-content: center; } .widgets .qr canvas { border-radius: 6px; }
  .widgets .print > b { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(100cqh - 78px, 30cqw); line-height: 1.05; letter-spacing: var(--tight, -.045em); font-variant-numeric: tabular-nums; white-space: nowrap; } .widgets .print > b.word { font-family: inherit; font-size: clamp(20px, min(26cqh, 11cqw), 44px); letter-spacing: -.03em; margin-top: 6px; white-space: normal; } .widgets .print .bar { margin-top: auto; flex: none; } .widgets .print > p { margin: 7px 0 0; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: none; } .widgets .print.hot > b { color: var(--hot-text); }
  .widgets .cell .minute { height: 2px; background: var(--track); } .widgets .cell .minute i { display: block; height: 100%; background: var(--line); transform-origin: left; } .widgets .cell.own .minute i { background: var(--text); }
  .widgets .cell.stack time { font-size: min(51cqh, 84cqw); } .widgets .cell.long time { font-size: min(102cqh, 27cqw); } .widgets .cell.thousandths time { font-size: min(102cqh, 20cqw); } .widgets .cell.hours time, .widgets .cell.minutes time, .widgets .cell.seconds time { font-size: min(102cqh, 84cqw); }
  .widgets .cell .figure b i { display: inline-block; font-style: normal; }
  .widgets .cell time i, .widgets .cell .figure b i { position: relative; } .widgets i u { position: absolute; left: 0; top: 0; text-decoration: none; white-space: nowrap; } .widgets i u.hold { position: static; visibility: hidden; } .widgets i.wheel { clip-path: inset(-6% -20%); }
  .widgets .cell.sky .figure { display: grid; grid-template: auto 1fr / auto minmax(0, 1fr); column-gap: .3em; align-items: center; } .widgets .cell.sky .figure header { grid-column: 1 / -1; } .widgets .cell.sky .figure header span + span { display: inline; } .widgets .cell.sky .figure b { font-size: min(100cqh - 28px, 34cqw); } .widgets .cell.sky .seen { width: min(100cqh - 28px, 36cqw); height: min(100cqh - 28px, 36cqw); animation: sway 9s ease-in-out infinite alternate; } .widgets .seen[data-sky=clear] { animation: turning 80s linear infinite; } @keyframes sway { from { transform: translateX(-2.5%); } to { transform: translateX(2.5%); } } @keyframes turning { to { transform: rotate(360deg); } }
  .widgets svg.sign { width: 1.15em; height: 1.15em; flex: none; } .widgets .figure header svg.sign + span { margin-right: auto; } .widgets .cell.center .figure header svg.sign + span, .widgets .cell.right .figure header svg.sign + span { margin-right: 0; } .widgets .cell > header:has(svg) { display: flex; align-items: center; gap: 8px; } .widgets .cell.center > header:has(svg) { justify-content: center; } .widgets .cell.right > header:has(svg) { justify-content: flex-end; } .widgets .figure header:has(svg.sign) { align-items: center; gap: 8px; } .widgets .line .named { display: flex; align-items: center; gap: 8px; min-width: 0; color: var(--dim); }
  @keyframes zoom { from { transform: scale(1); } to { transform: scale(1.14); } } .widgets img.zoom { animation: zoom 24s ease-in-out infinite alternate; } .page[style*="hidden"] img.zoom { animation-play-state: paused; } .widgets.free .song { overflow: hidden; }
  .widgets .cell.words time { font-size: min(96cqh, 14cqw); letter-spacing: 0; }
  .widgets .cell time small { font-size: .55em; color: var(--dim); letter-spacing: -.03em; }
  .widgets .cell .dial { height: 100cqh; display: flex; } .widgets .cell .dial svg { width: min(100cqh, 100cqw); height: 100%; } .widgets .cell.center .dial { justify-content: center; } .widgets .cell.right .dial { justify-content: flex-end; }
  .widgets .dial path { stroke: var(--dim); stroke-width: .7; opacity: .6; } .widgets .dial .five { stroke: var(--text); stroke-width: 1.3; opacity: 1; } .widgets .dial .hour, .widgets .dial .min { stroke: var(--text); stroke-width: 3.4; opacity: 1; } .widgets .dial .min { stroke-width: 2.2; } .widgets .dial .sec { stroke: var(--hot); stroke-width: .9; opacity: 1; } .widgets .dial circle { fill: var(--hot); }
  .widgets .cell.wide .song h1 { font-size: clamp(18px, min(29cqh, 11cqw), 72px); }
  .widgets .cell.range .figure header span + span, .widgets .cell.outlook .figure header span + span { display: inline; } .widgets .cell.range .figure b, .widgets .cell.outlook .figure b { font-size: min(100cqh - 28px, 52cqw); }
  .widgets .cell .ahead, .widgets .cell .arc { margin-bottom: 14px; height: calc(100cqh - 14px); display: flex; flex-direction: column; } .widgets .cell .ahead canvas, .widgets .cell .arc canvas { flex: 1; min-height: 0; width: 100%; display: block; } .widgets .ahead header { display: flex; justify-content: space-between; } .widgets .ahead footer, .widgets .arc footer { display: flex; justify-content: space-between; color: var(--dim); font-size: 15px; padding-top: 6px; font-variant-numeric: tabular-nums; } .widgets .ahead footer span { display: grid; line-height: 1.2; } .widgets .ahead footer span:last-child { text-align: right; } .widgets .ahead footer b { color: var(--text); font-weight: 600; } @container (max-width: 300px) { .widgets .ahead footer span:nth-child(even) { display: none; } }
  .widgets .cell .week { margin-bottom: 14px; height: calc(100cqh - 14px); display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); text-align: center; font-variant-numeric: tabular-nums; font-size: clamp(12px, 9cqh, 19px); } .widgets .week div { display: flex; flex-direction: column; align-items: center; gap: 5px; min-height: 0; } .widgets .week span { color: var(--dim); } .widgets .week i { flex: 1; min-height: 0; width: 6px; border-radius: 3px; background: var(--track); position: relative; } .widgets .week u { position: absolute; left: 0; right: 0; min-height: 6px; border-radius: 3px; background: var(--text); }
  .widgets .cell .moon { height: 100cqh; display: flex; align-items: center; gap: 16px; } .widgets .cell .moon canvas { width: min(100cqh, 100cqw); height: min(100cqh, 100cqw); flex: none; } .widgets .cell.name .moon { flex-direction: column; align-items: flex-start; gap: 6px; } .widgets .cell.name .moon canvas { width: min(100cqh - 28px, 100cqw); height: min(100cqh - 28px, 100cqw); } .widgets .cell.name .moon span { white-space: nowrap; line-height: 22px; } .widgets .cell.name.center .moon { align-items: center; } .widgets .cell.name.right .moon { align-items: flex-end; }
  .widgets .cell.center .moon { justify-content: center; } .widgets .cell.right .moon { justify-content: flex-end; }
  .widgets .cell .dots { height: 100cqh; } .widgets .cell .dots canvas { width: 100%; height: 100%; display: block; }
  .widgets .cell .frame { height: 100cqh; overflow: hidden; border-radius: var(--corner, 10px); color: var(--dim); display: grid; place-items: center; } .widgets .cell .frame > * { width: 100%; height: 100%; min-height: 0; object-fit: cover; display: block; } .widgets .cell .frame .whole { object-fit: contain; } .widgets .cell .frame .space { object-fit: contain; width: min(100cqh, 100cqw); height: min(100cqh, 100cqw); clip-path: circle(48.7% at 50% 49.6%); } .widgets .cell .frame .space.sun { clip-path: circle(47.5%); }
  .widgets time, .widgets .figure b, .widgets .ring b { color: var(--figure, inherit); } .widgets .cell.own { --figure: initial; }
  /* A skin may put something behind each widget. */
  [data-plate] .widgets:not(.free) .top > *, [data-plate] .widgets:not(.free) .row > button { position: relative; isolation: isolate; }
  [data-plate] .widgets .cell::before, [data-plate] .widgets:not(.free) .top > *::before, [data-plate] .widgets:not(.free) .row > button::before { content: ''; position: absolute; inset: 3px -7px; z-index: -1; background: var(--plate, transparent); border: 1px solid var(--edge, transparent); border-radius: var(--corner, 0); }
  .widgets .cell .mine { height: 100cqh; position: relative; overflow: hidden; }
  .widgets .cell .year { min-height: 0; flex: 1; }
  .widgets.free { position: relative; } .widgets > img.back { position: absolute; left: 0; top: 0; width: 47vw; height: 100%; object-fit: cover; pointer-events: none; -webkit-mask-image: linear-gradient(90deg, #000 62%, #0000); mask-image: linear-gradient(90deg, #000 62%, #0000); } .widgets > img.back[hidden] { display: none; }
  .widgets .cell .song { flex: 1; min-height: 0; gap: 18px; } .widgets .cell .song > div { min-width: 0; } .widgets .cell .song h1, .widgets .cell .song img:not([hidden]) + div h1 { font-size: clamp(18px, min(24cqh, 7.5cqw), 72px); } .widgets .cell .song p { font-size: clamp(14px, 9cqh, 24px); margin-top: 2px; } .widgets .cell .song img, .widgets .many .song img { width: min(100cqh, 42cqw); }
  .widgets .cell.center .song > div .along, .widgets .cell.right .song > div .along { text-align: left; }
  .widgets .cell.text .song img { display: none; } .widgets .cell.cover .song > div { display: none; } .widgets .cell.cover .song img { width: 100cqw; height: 100cqh; aspect-ratio: auto; }
  @container (max-height: 130px) { .widgets .cell .song h1 { padding-bottom: .14em; } .widgets .cell .song h1, .widgets .cell .song img:not([hidden]) + div h1 { -webkit-line-clamp: 1; } .widgets .cell .song .along { display: none; } }
  .widgets .cell > button { flex: 1; width: 100%; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: min(16px, 8cqh); font-size: clamp(14px, 13cqh, 22px); line-height: 1.25; font-weight: 600; text-align: inherit; }
  .widgets .cell.center > button { align-items: center; } .widgets .cell.right > button { align-items: flex-end; }
  .widgets .cell > button svg { width: clamp(26px, 34cqh, 120px); height: clamp(26px, 34cqh, 120px); flex: none; } .widgets .cell > button span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
  .widgets .cell.icon > button span, .widgets .cell.name > button svg { display: none; } .widgets .cell.icon > button.counting span { display: block; } .widgets .cell.icon > button svg { width: max(26px, min(62cqh, 62cqw)); height: max(26px, min(62cqh, 62cqw)); }
  @container (max-height: 85px) { .widgets .cell > button { flex-direction: row; align-items: center; justify-content: flex-start; gap: 12px; font-weight: 400; font-size: 17px; } .widgets .cell > button span { white-space: nowrap; } .widgets .cell.center > button { justify-content: center; } .widgets .cell.right > button { justify-content: flex-end; } .widgets .cell > button svg { width: 28px; height: 28px; } }
  @container (max-width: 85px) { .widgets .cell.both > button:not(.counting) span { display: none; } }
  .widgets .cell .figure header { white-space: nowrap; gap: 8px; } .widgets .cell .figure header span:first-child { overflow: hidden; } .widgets .cell .figure header span:empty { display: none; }
  @container (max-width: 165px) { .widgets .cell .figure header span + span { display: none; } }
  @container (max-height: 85px) { .widgets .cell > button.watch { flex-direction: column; align-items: flex-start; justify-content: center; } .widgets .cell > button.watch header { font-size: 17px; line-height: 1.1; } }
  .widgets .cell > button.counting svg { display: none; } .widgets .cell > button.counting span { font-family: var(--numbers, var(--font)); font-weight: var(--big, 600); font-size: min(60cqh, 34cqw); line-height: 1; letter-spacing: var(--tight, -.045em); }

  .widgets button.on { color: var(--hot-text); }
  .widgets button.done { animation: due 1s steps(2) infinite; }
  @keyframes due { 50% { background: var(--hot); color: var(--bg); } }
  @media (orientation: portrait) {
    .widgets { padding-top: max(40px, var(--safe-top)); }
    .widgets .top { grid-auto-flow: row; } .widgets .song { grid-column: auto; } .widgets .deck { justify-content: space-between; }
    .widgets .row { grid-auto-flow: row; grid-template-columns: 1fr 1fr; } .widgets .all { grid-template-columns: 1fr 1fr; }
    .widgets .all button::before { display: none; }
  }
`
// The same track symbols as on the clock page.
const SKIP = { prev: 'M5 5h2.500v14H5zM20 5v14L9 12z', next: 'M16.500 5H19v14h-2.500zM4 5l11 7-11 7z' }
const PLAY = 'M7 4v16l13-8z', PAUSE = 'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z'
// Buttons that answer, and the sign for that it went well.
const ANSWERS = ['clean', 'dns', 'copy', 'shot', 'screen', 'color', 'clip', 'pull', 'pr'], CHECK = 'M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM205.66,85.66l-96,96a8,8,0,0,1-11.32,0l-40-40a8,8,0,0,1,11.32-11.32L104,164.69l90.34-90.35a8,8,0,0,1,11.32,11.32Z'
const POINTS = 60
// The lines that are only in the first text (−) or only in the second (+), in the order they come.
export function changes(one, two) {
  let a = one.replace(/\r/g, '').trimEnd().split('\n'), b = two.replace(/\r/g, '').trimEnd().split('\n'), from = 0
  while (from < a.length && from < b.length && a[from] === b[from]) from++
  let x = a.length, y = b.length; while (x > from && y > from && a[x - 1] === b[y - 1]) { x--; y-- }
  a = a.slice(from, x); b = b.slice(from, y); if (a.length * b.length > 4e6) return [...a.map(l => ['−', l]), ...b.map(l => ['+', l])]
  const t = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  const out = []; let i = 0, j = 0
  while (i < a.length || j < b.length) if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++ } else if (j === b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) out.push(['−', a[i++]]); else out.push(['+', b[j++]])
  return out
}
// The last measurements, kept here so that a page made again still has its curves.
const history = {}
let noted
function note(s) {
  if (noted === s || !s.ram) return
  noted = s
  Object.assign(history, s.past)
}
const speed = b => { const m = b / 1e6; return m < 9.95 ? m.toFixed(1) : Math.round(m) }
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
    net: ({ net: n }) => ({ value: n ? speed(n.down) : '–', unit: 'MB/s', note: n ? '↑ ' + speed(n.up) : '' }),
    disk: (s, w) => { const d = s.disks?.[w.with]; return d ? { value: Math.round(d.free), unit: 'GB', note: `${ctx.t('of')} ${Math.round(d.total)}`, share: 100 * (1 - d.free / d.total), hot: d.free / d.total < .08 } : { value: '–' } },
    uptime: s => ({ value: s.uptime ? `${Math.floor(s.uptime / 3600)}:${String(Math.floor(s.uptime / 60) % 60).padStart(2, '0')}` : '–' }),
    weather: (s, w) => { const x = sky(s, w); return x ? { value: x.now + '°', name: x.name, sky: skyPicture(x), note: w.look === 'range' ? `${x.high}° / ${x.low}°` : /outlook|sky/.test(w.look) ? ctx.t(skyWord(x.code)) : '' } : { value: '–' } },
    feels: (s, w) => ({ value: sky(s, w) ? sky(s, w).feels + '°' : '–' }),
    rain: (s, w) => ({ value: sky(s, w)?.rain ?? '–', unit: '%', share: sky(s, w)?.rain }),
    wind: (s, w) => ({ value: sky(s, w)?.wind ?? '–', unit: 'm/s' }),
    air: (s, w) => { const n = sky(s, w)?.air; return n == null ? { value: '–' } : { value: n, note: ctx.t(['Good', 'Fair', 'Moderate', 'Poor', 'Very poor'][Math.min(4, Math.floor(n / 20))]), share: n, hot: n > 80 } },
    pslevel: ({ psn: p }) => ({ value: p?.level ?? '–', share: p?.progress }),
    pstrophies: ({ psn: p }) => ({ value: p?.trophies ?? '–' }),
    psplatinum: ({ psn: p }) => ({ value: p?.platinum ?? '–' }),
    pshours: ({ psn: p }) => ({ value: p?.last?.hours == null ? '–' : Math.floor(p.last.hours), unit: 'h' }),
    psset: ({ psn: p }) => ({ value: p?.set?.progress ?? '–', unit: '%', share: p?.set?.progress }),
    ping: s => ({ value: s.ping ?? '–', unit: 'ms', hot: s.ping > 100 }),
    vram: s => s.gpu?.total ? { value: s.gpu.used.toFixed(1), unit: 'GB', note: `${ctx.t('of')} ${s.gpu.total.toFixed(0)}`, share: 100 * s.gpu.used / s.gpu.total, hot: s.gpu.used / s.gpu.total > .92 } : { value: '–' },
    watts: s => ({ value: s.gpu?.power || '–', unit: 'W' }),
    progress: (s, w) => { const p = passed(w.with); return { value: Math.floor(100 * p.share), unit: '%', share: 100 * p.share } },
    zone: (s, w) => { try { return { value: new Date().toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: w.with }) } } catch { return { value: '–' } } },
    countdown: (s, w) => { const now = new Date(), n = Math.round((new Date(w.with + 'T00:00') - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); return Number.isFinite(n) ? { value: Math.max(0, n), unit: ctx.t(n === 1 ? 'day' : 'days') } : { value: '–' } },
    clock: () => ({ value: new Date().toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }),
    date: () => ({ value: new Date().getDate(), unit: new Date().toLocaleDateString(ctx.locale, { month: 'short' }) }),
    claudeweek: ({ claude: c }) => c?.week ? { value: Math.floor(c.week.percent), unit: '%', note: ends(c.week), share: c.week.percent, hot: !!c.week.out } : { value: '–', share: 0 },
    claudeout: ({ claude: c }) => { const w = c?.week; if (!w) return { value: '–' }; const h = ((w.out || w.resets) - Date.now()) / 36e5; return { value: h < 48 ? Math.max(0, Math.floor(h)) : (h / 24).toFixed(1), unit: ctx.t(h < 48 ? 'h' : 'days'), note: ends(w), hot: !!w.out } },
    claudepace: ({ claude: c }) => c?.week ? { value: c.week.day.toFixed(c.week.day < 10 ? 1 : 0), unit: ctx.t('%/day'), note: `${ctx.t('lasts at')} ${c.week.even.toFixed(c.week.even < 10 ? 1 : 0)}`, hot: !!c.week.out } : { value: '–' },
    claudewords: ({ claude: c }) => { const n = c?.words; return n == null ? { value: '–' } : n >= 1e6 ? { value: (n / 1e6).toFixed(1), unit: 'M' } : { value: Math.round(n / 1000), unit: 'k' } },
    claudework: ({ claude: c }) => ({ value: c?.working ?? '–' }),
    cpu: s => ({ value: s.cpu, unit: '%', share: s.cpu, hot: s.cpu >= 90 }),
    gpu: s => s.gpu ? { value: s.gpu.load, unit: '%', note: s.gpu.temp + '°', share: s.gpu.load, hot: s.gpu.temp >= 83 } : { value: '–', share: 0 },
    ram: s => ({ value: s.ramUsed.toFixed(0), unit: 'GB', note: `${ctx.t('of')} ${s.ramTotal.toFixed(0)}`, share: s.ram, hot: s.ram >= 90 }),
  }
  // When Claude's week is used up at the pace of the last day, or that it lasts.
  const ends = w => { const d = new Date(w.out || w.resets); return `${ctx.t(w.out ? 'Out' : 'Lasts to')} ${d.toLocaleDateString(ctx.locale, { weekday: 'short' })} ${d.toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}` }
  const sky = (s, w) => s.weather?.[w.with || '']
  // The number a weather service gives for the sky (WMO 4677), as a word.
  const skyWord = c => c === 0 ? 'Clear' : c <= 2 ? 'Partly cloudy' : c === 3 ? 'Cloudy' : c <= 48 ? 'Fog' : c <= 57 ? 'Drizzle' : c <= 67 ? 'Rain' : c <= 77 ? 'Snow' : c <= 82 ? 'Showers' : c <= 86 ? 'Snow' : 'Thunder'
  const skyPicture = ({ code: c, sunrise, sunset }) => { const t = Date.now() / 1000, day = t > sunrise && t < sunset; return c === 0 ? day ? 'clear' : 'night' : c <= 2 ? day ? 'some' : 'dusk' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 || (c > 77 && c <= 82) ? 'rain' : c <= 86 ? 'snow' : 'storm' }
  // How much of the day, week, month or year has passed, and how many parts it has.
  function passed(what) {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), week = (now.getDay() + 6) % 7
    const [from, to, n] = what === 'day' ? [new Date(y, m, d), new Date(y, m, d + 1), 24] : what === 'week' ? [new Date(y, m, d - week), new Date(y, m, d - week + 7), 7] : what === 'month' ? [new Date(y, m, 1), new Date(y, m + 1, 1), new Date(y, m + 1, 0).getDate()] : [new Date(y, 0, 1), new Date(y + 1, 0, 1), new Date(y, 1, 29).getMonth() === 1 ? 366 : 365]
    return { share: (now - from) / (to - from), n, at: what === 'day' ? now.getHours() : what === 'week' ? week : what === 'month' ? d - 1 : Math.round((new Date(y, m, d) - from) / 864e5) }
  }
  // The sky as a picture (Phosphor, MIT).
  const CHANNELS = { master: ['Master', 'M160,32.25V223.69a8.29,8.29,0,0,1-3.91,7.18,8,8,0,0,1-9-.56l-65.57-51A4,4,0,0,1,80,176.16V79.84a4,4,0,0,1,1.55-3.15l65.57-51a8,8,0,0,1,10,.16A8.27,8.27,0,0,1,160,32.25ZM60,80H32A16,16,0,0,0,16,96v64a16,16,0,0,0,16,16H60a4,4,0,0,0,4-4V84A4,4,0,0,0,60,80Zm126.77,20.84a8,8,0,0,0-.72,11.3,24,24,0,0,1,0,31.72,8,8,0,1,0,12,10.58,40,40,0,0,0,0-52.88A8,8,0,0,0,186.74,100.84Zm40.89-26.17a8,8,0,1,0-11.92,10.66,64,64,0,0,1,0,85.34,8,8,0,1,0,11.92,10.66,80,80,0,0,0,0-106.66Z'], game: ['Game', 'M247.44,173.75a.68.68,0,0,0,0-.14L231.05,89.44c0-.06,0-.12,0-.18A60.08,60.08,0,0,0,172,40H83.89a59.88,59.88,0,0,0-59,49.52L8.58,173.61a.68.68,0,0,0,0,.14,36,36,0,0,0,60.9,31.71l.35-.37L109.52,160h37l39.71,45.09c.11.13.23.25.35.37A36.08,36.08,0,0,0,212,216a36,36,0,0,0,35.43-42.25ZM104,112H96v8a8,8,0,0,1-16,0v-8H72a8,8,0,0,1,0-16h8V88a8,8,0,0,1,16,0v8h8a8,8,0,0,1,0,16Zm40-8a8,8,0,0,1,8-8h24a8,8,0,0,1,0,16H152A8,8,0,0,1,144,104Zm84.37,87.47a19.84,19.84,0,0,1-12.9,8.23A20.09,20.09,0,0,1,198,194.31L167.8,160H172a60,60,0,0,0,51-28.38l8.74,45A19.82,19.82,0,0,1,228.37,191.47Z'], chatRender: ['Chat', 'M232.07,186.76a80,80,0,0,0-62.5-114.17A80,80,0,1,0,23.93,138.76l-7.27,24.71a16,16,0,0,0,19.87,19.87l24.71-7.27a80.39,80.39,0,0,0,25.18,7.35,80,80,0,0,0,108.34,40.65l24.71,7.27a16,16,0,0,0,19.87-19.86Zm-16.25,1.47L224,216l-27.76-8.17a8,8,0,0,0-6,.63,64.05,64.05,0,0,1-85.87-24.88A79.93,79.93,0,0,0,174.7,89.71a64,64,0,0,1,41.75,92.48A8,8,0,0,0,215.82,188.23Z'], media: ['Media', 'M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z'], aux: ['Aux', 'M149.66,149.66,131.31,168l18.35,18.34a8,8,0,0,1-11.32,11.32L132,191.31l-23.31,23.32a32.06,32.06,0,0,1-45.26,0l-5.37-5.38-28.4,28.41a8,8,0,0,1-11.32-11.32l28.41-28.4-5.38-5.37a32,32,0,0,1,0-45.26L64.69,124l-6.35-6.34a8,8,0,0,1,11.32-11.32L88,124.69l18.34-18.35a8,8,0,0,1,11.32,11.32L99.31,136,120,156.69l18.34-18.35a8,8,0,0,1,11.32,11.32Zm88-131.32a8,8,0,0,0-11.32,0l-28.4,28.41-5.37-5.38a32.05,32.05,0,0,0-45.26,0L124,64.69l-6.34-6.35a8,8,0,0,0-11.32,11.32l80,80a8,8,0,0,0,11.32-11.32L191.31,132l23.32-23.31a32,32,0,0,0,0-45.26l-5.38-5.37,28.41-28.4A8,8,0,0,0,237.66,18.34Z'], chatCapture: ['Mic', 'M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z'] }, SILENT = 'M221.92,210.62a8,8,0,1,1-11.84,10.76L168,175.09v48.6a8.29,8.29,0,0,1-3.91,7.18,8,8,0,0,1-9-.56L85.25,176H40a16,16,0,0,1-16-16V96A16,16,0,0,1,40,80H81.55L50.08,45.38A8,8,0,0,1,61.92,34.62ZM200.53,160a8.17,8.17,0,0,0,7.47-8.25V104.27A8.17,8.17,0,0,0,200.53,96a8,8,0,0,0-8.53,8v48A8,8,0,0,0,200.53,160ZM161,119.87a4,4,0,0,0,7-2.7V32.24a8.25,8.25,0,0,0-2.88-6.39,8,8,0,0,0-10-.16L111.83,59.33a4,4,0,0,0-.5,5.85ZM231.47,80A8.17,8.17,0,0,0,224,88.27v79.46a8.17,8.17,0,0,0,7.47,8.25,8,8,0,0,0,8.53-8V88A8,8,0,0,0,231.47,80Z'
  const SKIES = { clear: 'M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm8,24a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z', night: 'M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm65.14,94.33A88.07,88.07,0,0,1,105.67,46.86a8,8,0,0,0-10.6-9.06A96,96,0,1,0,218.2,160.93a8,8,0,0,0-9.06-10.6Z', some: 'M164,72a76.2,76.2,0,0,0-20.26,2.73,55.63,55.63,0,0,0-9.41-11.54l9.51-13.57a8,8,0,1,0-13.11-9.18L121.22,54A55.9,55.9,0,0,0,96,48c-.59,0-1.16,0-1.74,0L91.37,31.71a8,8,0,1,0-15.75,2.77L78.5,50.82A56.1,56.1,0,0,0,55.23,65.67L41.61,56.14a8,8,0,1,0-9.17,13.11L46,78.77A55.55,55.55,0,0,0,40,104c0,.57,0,1.15,0,1.72L23.71,108.6a8,8,0,0,0,1.38,15.88,8.24,8.24,0,0,0,1.39-.12l16.32-2.88a55.74,55.74,0,0,0,5.86,12.42A52,52,0,0,0,84,224h80a76,76,0,0,0,0-152ZM92.92,120.76a52.14,52.14,0,0,0-31,4.17,40,40,0,0,1,66.62-44.17A76.26,76.26,0,0,0,92.92,120.76Z', dusk: 'M172,72a76.35,76.35,0,0,0-12.36,1A71.93,71.93,0,0,0,104.17,9.83a8,8,0,0,0-9.59,9.58A56.05,56.05,0,0,1,40,88a56.45,56.45,0,0,1-12.59-1.42,8,8,0,0,0-9.59,9.59,72.22,72.22,0,0,0,32.29,45.06A52,52,0,0,0,92,224h80a76,76,0,0,0,0-152ZM37.37,104c.87,0,1.75,0,2.63,0a72.08,72.08,0,0,0,72-72c0-.89,0-1.78,0-2.67a55.64,55.64,0,0,1,32,48.05A76.4,76.4,0,0,0,101,120.78a52.38,52.38,0,0,0-9-.78,51.69,51.69,0,0,0-30,9.59A56.22,56.22,0,0,1,37.37,104Z', cloud: 'M160.06,40A88.1,88.1,0,0,0,81.29,88.67h0A87.48,87.48,0,0,0,72,127.73,8.18,8.18,0,0,1,64.57,136,8,8,0,0,1,56,128a103.66,103.66,0,0,1,5.34-32.92,4,4,0,0,0-4.75-5.18A64.09,64.09,0,0,0,8,152c0,35.19,29.75,64,65,64H160a88.09,88.09,0,0,0,87.93-91.48C246.11,77.54,207.07,40,160.06,40Z', fog: 'M168,232a8,8,0,0,1-8,8H104a8,8,0,0,1,0-16h56A8,8,0,0,1,168,232Zm-40-32a8,8,0,0,0-8-8H72a8,8,0,0,0,0,16h48A8,8,0,0,0,128,200Zm56-8H160a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Zm47.87-96.45a76,76,0,0,0-151.78.73A8.18,8.18,0,0,1,72,104l-.6,0A8.14,8.14,0,0,1,64,95.39a92.48,92.48,0,0,1,2.33-16.51,4,4,0,0,0-5-4.78A52.09,52.09,0,0,0,24,124.36C24.2,153.07,48.12,176,76.84,176H156A76.08,76.08,0,0,0,231.87,95.55Z', rain: 'M158.66,196.44l-32,48a8,8,0,1,1-13.32-8.88l32-48a8,8,0,0,1,13.32,8.88ZM231.87,87.55a76,76,0,0,0-151.78.73A8.18,8.18,0,0,1,72,96l-.6,0A8.14,8.14,0,0,1,64,87.39a92.48,92.48,0,0,1,2.33-16.51,4,4,0,0,0-5-4.78A52.09,52.09,0,0,0,24,116.36C24.2,145.07,48.12,168,76.84,168h36.21L89.34,203.56a8,8,0,0,0,13.32,8.88L132.28,168H156A76.08,76.08,0,0,0,231.87,87.55Z', snow: 'M88,196a12,12,0,1,1-12-12A12,12,0,0,1,88,196Zm28,4a12,12,0,1,0,12,12A12,12,0,0,0,116,200Zm48-16a12,12,0,1,0,12,12A12,12,0,0,0,164,184ZM68,224a12,12,0,1,0,12,12A12,12,0,0,0,68,224Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,156,224ZM231.87,87.55a76,76,0,0,0-151.78.73A8.18,8.18,0,0,1,72,96l-.6,0A8.14,8.14,0,0,1,64,87.39a92.48,92.48,0,0,1,2.33-16.51,4,4,0,0,0-5-4.78A52.09,52.09,0,0,0,24,116.36C24.2,145.07,48.12,168,76.84,168H156A76.08,76.08,0,0,0,231.87,87.55Z', storm: 'M156,168H132.53l-14.4,24H144a8,8,0,0,1,6.86,12.12l-24,40a8,8,0,0,1-13.72-8.24L129.87,208H104a8,8,0,0,1-6.86-12.12L113.87,168h-37C48.12,168,24.2,145.07,24,116.36A52.09,52.09,0,0,1,61.35,66.1a4,4,0,0,1,5,4.78A92.48,92.48,0,0,0,64,87.39,8.14,8.14,0,0,0,71.41,96l.6,0a8.18,8.18,0,0,0,8.08-7.72A76,76,0,1,1,156,168Z' }
  // A small picture in front of the name.
  function sign(name, w) { if (w.badge?.d) { name.insertAdjacentHTML('beforebegin', '<svg class="sign"><path/></svg>'); const s = name.previousElementSibling; s.setAttribute('viewBox', `0 0 ${w.badge.box} ${w.badge.box}`); s.firstChild.setAttribute('d', w.badge.d) } }
  function figure(to, w) {
    const e = add(to, 'section', 'figure', '<header><span></span><span></span></header><b></b>')
    e.dataset.widget = w.name // The builder finds widgets by this.
    const [name, note] = e.querySelectorAll('header span'), b = e.querySelector('b')
    const curve = /^(cpu|gpu|ram)$/.test(w.show) && add(e, 'canvas')
    name.textContent = ctx.t(w.label || w.name)
    ctx.refit(() => { ctx.fit(b); ctx.fit(name) }, true); sign(name, w); if (w.move) rehearse(b, w.move)
    const seen = w.look === 'sky' && (b.insertAdjacentHTML('beforebegin', '<svg class="seen" viewBox="0 0 256 256"><path/></svg>'), b.previousElementSibling)
    updates.push(s => {
      const f = figures[w.show](s, w)
      if (seen && f.sky && seen.dataset.sky !== f.sky) { seen.dataset.sky = f.sky; seen.firstChild.setAttribute('d', SKIES[f.sky]) }
      if (w.move) { swap(b, w.script(f.value), w.move); b.querySelector('small')?.remove() } else b.textContent = f.value; note.textContent = f.note || ''
      // The place is the heading, unless you have written a name of your own.
      if (f.name && (!w.label || w.label === 'Weather')) name.textContent = f.name
      const heading = name.textContent + '|' + note.textContent.length
      if (e.dataset.heading !== heading) { e.dataset.heading = heading; ctx.fit(name) }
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

  // The old one stays for a moment as a copy in the same place, while the new one takes over.
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  function leaving(el) {
    el.left?.remove()
    const g = el.left = el.cloneNode(true), css = getComputedStyle(el), size = el.getBoundingClientRect()
    g.removeAttribute('id'); g.ariaHidden = 'true'; g.style.animation = 'none'; g.style.transform = css.transform
    if (!/absolute|fixed/.test(css.position)) Object.assign(g.style, { position: 'absolute', left: 0, top: 0, width: el.offsetWidth + 'px', height: el.offsetHeight + 'px', margin: 0, pointerEvents: 'none' })
    el.before(g)
    if (g.style.width) { const at = g.getBoundingClientRect(); g.style.left = size.left - at.left + 'px'; g.style.top = size.top - at.top + 'px' }
    return g
  }
  // Words roll up like a sign: the old line goes out at the top while the new one comes in from below.
  function roll(el, text, delay = 0) {
    if (el.textContent === text) return
    const first = !el.textContent || still.matches || !el.offsetWidth
    if (first) { el.textContent = text; return }
    for (const a of el.getAnimations()) a.cancel()
    const old = leaving(el), how = { duration: 620, delay, easing: 'cubic-bezier(.3, 0, .1, 1)', fill: 'both' }, here = { transform: 'none', clipPath: 'inset(0 0 0 0)', opacity: 1 }
    el.textContent = text
    old.animate([here, { transform: 'translateY(-100%)', clipPath: 'inset(100% 0 0 0)', opacity: 0 }], how).onfinish = () => old.remove()
    const a = el.animate([{ transform: 'translateY(100%)', clipPath: 'inset(0 0 100% 0)', opacity: 0 }, here], how); a.onfinish = () => a.cancel()
  }
  function song(to, w, wide) {
    const e = add(to, 'section', 'song', '<img alt="" hidden><div><h1></h1><p></p><div class="along" hidden><div class="bar"><i></i></div><span></span></div></div>')
    e.dataset.widget = w.name
    const along = e.querySelector('.along'), img = e.querySelector('img'), title = e.querySelector('h1'), artist = e.querySelector('p'), big = stage || wide
    // The large cover stands behind the whole page, outside the widget's own place.
    if (wide) { img.className = 'back'; main.prepend(img) }
    let cover = ''
    img.onload = () => { if (big) try { ctx.tint(colorOf(img)) } catch {} }
    updates.push(({ media: m }) => {
      roll(title, m.title || ctx.t('Nothing playing')); roll(artist, m.artist || '', 70)
      if ((m.art || '') !== cover) { if (cover && img.offsetWidth && !still.matches) { const old = leaving(img), go = () => { old.animate({ opacity: 0 }, { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => old.remove() }; if (m.art) { img.addEventListener('load', go, { once: true }); setTimeout(() => old.remove(), 4000) } else go() }
        cover = m.art || ''; img.hidden = !cover; main.classList.toggle('cover', big && !!cover); if (cover) img.src = `${base}/art/${cover}`; else if (big) ctx.tint(null) }
      along.hidden = !(m.length > 0)
      if (along.hidden) return
      along.querySelector('i').style.transform = `scaleX(${Math.min(1, m.position / m.length)})`
      along.querySelector('span').textContent = minutes(Math.max(0, m.length - m.position))
    })
  }

  // The game on the PlayStation now, or the one played last.
  function playstation(to, w) {
    const e = add(to, 'section', 'song', '<img alt="" hidden><div><h1></h1><p></p></div>')
    e.dataset.widget = w.name
    const img = e.querySelector('img'), title = e.querySelector('h1'), line = e.querySelector('p')
    let cover = ''
    updates.push(({ psn: p }) => {
      const game = p?.playing || p?.last, src = game?.icon || ''
      title.textContent = game?.name || 'PlayStation'
      line.textContent = !p ? '' : !p.signedIn ? ctx.t('Not signed in') : p.playing ? ctx.t('Playing now') : p.online ? ctx.t('Online') : p.last?.when ? `${ctx.t('Played')} ${new Date(p.last.when).toLocaleDateString(ctx.locale, { day: 'numeric', month: 'long' })}` : ctx.t('Offline')
      if (src !== cover) { cover = src; img.hidden = !src; if (src) img.src = src }
    })
  }

  function button(to, w, bare) {
    const b = add(to, 'button', '', '<svg><path/></svg>' + (bare ? '' : '<span></span>')), name = ctx.t(w.label || w.name)
    const svg = b.querySelector('svg'), path = b.querySelector('path'), text = b.querySelector('span')
    svg.setAttribute('viewBox', `0 0 ${w.box || 24} ${w.box || 24}`)
    path.setAttribute('d', w.icon || '')
    // A long name gets smaller instead of being cut off.
    if (text) { text.textContent = name; ctx.refit(() => ctx.fit(text), true) }
    b.ariaLabel = name; b.dataset.name = name; b.dataset.widget = w.name
    const press = () => { fetch(`${base}/widget/${encodeURIComponent(w.name)}`, { method: 'POST' }).catch(() => {}); if (w.do) ctx.soon?.() }
    if (w.minutes) b.onclick = timer(b, text, w, name)
    else if (w.do === 'mute' || w.do === 'mic') toggle(b, text, w, name, press)
    else if (w.do === 'headphones') headphones(b, text, w, name, press)
    else if (ANSWERS.includes(w.do)) says(b, text, path, w, name)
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
    const show = v => { on = v; b.classList.toggle('on', on); const said = on ? ctx.t(w.do === 'mute' ? 'Muted' : 'Mic muted') : name; if (text && text.textContent !== said) { text.textContent = said; ctx.fit(text) } }
    b.onclick = () => { until = Date.now() + 4000; show(!on); press() }
    updates.push(s => {
      const now = !!(w.do === 'mute' ? s.media.muted : s.media.micMuted)
      if (now === on) until = 0
      else if (Date.now() >= until) show(now)
    })
  }

  // Does something and says how it went, on the button itself.
  function says(b, text, path, w, name) {
    let timer, busy = false; const word = t => { if (text && text.textContent !== t) { text.textContent = t; ctx.fit(text) } }
    const back = () => { word(name); path.setAttribute('d', w.icon || ''); path.style.cssText = ''; if (text) text.style.fontSize = '' }
    b.onclick = async () => {
      if (busy) return; busy = true; clearTimeout(timer)
      let a; try { const r = await fetch(`${base}/widget/${encodeURIComponent(w.name)}`, { method: 'POST' }); if (r.status === 200) a = await r.json(); else if (!r.ok) throw 0 } catch { a = { said: 'Failed', bad: true } }
      busy = false; if (!a) return
      back(); word(a.color ? a.said : ctx.t(a.said))
      // A thin edge, so black can be seen on black.
      if (a.color) { path.style.cssText = `fill: ${a.said}; stroke: var(--dim); stroke-width: 5`; if (text) text.style.fontSize = 'min(30px, 15cqw)' }
      else if (!text && !a.bad && w.box === 256) path.setAttribute('d', CHECK)
      timer = setTimeout(back, a.color ? 30000 : 2500)
    }
  }

  // Says which of the two is used now. Changes at once, like the others.
  function headphones(b, text, w, name, press) {
    const two = String(w.with || '').split('\n').map(l => l.split('|')).filter(l => l[0] && l[1]).map(([id, ...n]) => [id.toLowerCase(), n.join('|')])
    let now = null, until = 0
    const show = id => { now = id; const said = two.find(l => l[0] === id)?.[1] || name; if (text && text.textContent !== said) { text.textContent = said; ctx.fit(text) } b.ariaLabel = said }
    b.onclick = () => { if (two.length < 2) return; until = Date.now() + 4000; show(two[now === two[0][0] ? 1 : 0][0]); press() }
    updates.push(s => { const id = s.output || null; if (id === now) until = 0; else if (Date.now() >= until) show(id) })
  }

  // Runs on the phone: tap to start, tap again to stop. Blinks when the time is up.
  function timer(b, text, w, name) {
    let end = 0, id
    const stop = () => { clearInterval(id); end = 0; b.classList.remove('counting', 'done'); text.style.fontSize = ''; text.textContent = name; ctx.fit(text) }
    const show = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      text.textContent = minutes(left)
      if (!left && !b.classList.contains('done')) { b.classList.add('done'); ctx.wake?.() }
    }
    return () => {
      if (end) return stop()
      end = Date.now() + w.minutes * 60000; b.classList.add('counting'); text.style.fontSize = ''; show(); id = setInterval(show, 250); ctx.signal.addEventListener('abort', () => clearInterval(id))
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

  const shown = page.widgets.filter(w => figures[w.show]), games = page.widgets.filter(w => w.show === 'psgame'), songs = page.widgets.filter(w => w.show === 'song'), years = page.widgets.filter(w => w.show === 'contributions').slice(0, 1), stage = !page.layout && songs.length === 1 && !games.length && !shown.length && !years.length
  // A page you have laid out yourself: 12 columns and 6 rows, and each widget has a place, a look, a color and a side.
  const DAY = { weekday: 'long', day: 'numeric', month: 'long' }, cap = s => s[0].toUpperCase() + s.slice(1)
  // Numbers written with other signs.
  const SCRIPTS = { han: '〇一二三四五六七八九', formal: '零壹贰叁肆伍陆柒捌玖', arabic: '٠١٢٣٤٥٦٧٨٩', hindi: '०१२३४५६७८९', thai: '๐๑๒๓๔๕๖๗๘๙' }
  const written = script => { const signs = [...SCRIPTS[script] || '0123456789']; return v => String(v).replace(/\d/g, d => signs[d]) }
  // Hours and minutes the way they are said in Chinese: 四点二十三分, and 四点零五分.
  const count = (n, minutes) => { const c = SCRIPTS.han, t = Math.floor(n / 10), o = n % 10; return n === 0 ? '零' : t === 0 ? (minutes ? '零' : '') + c[o] : (t > 1 ? c[t] : '') + '十' + (o ? c[o] : '') }
  // How a digit gives way to the next: what the old one does and where the new one comes from. Only digits that change move.
  const MOVES = {
    roll: [{ transform: 'translateY(-.28em)', opacity: 0 }, { transform: 'translateY(.28em)', opacity: 0 }],
    drop: [{ transform: 'translateY(.4em)', opacity: 0 }, { transform: 'translateY(-.6em)', opacity: 0 }, 'cubic-bezier(.3, 1.7, .5, 1)', 520],
    flip: [{ transform: 'perspective(3em) rotateX(-90deg)' }, { transform: 'perspective(3em) rotateX(90deg)' }, 'cubic-bezier(.3, 1.3, .5, 1)', 380],
    fade: [{ opacity: 0 }, { opacity: 0 }, 'ease-out', 500],
    blur: [{ filter: 'blur(.14em)', opacity: 0 }, { filter: 'blur(.14em)', opacity: 0 }, 'ease-out', 500],
    grow: [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 0 }, 'cubic-bezier(.22, 1, .36, 1)', 420],
    slide: [{ transform: 'translateX(-.35em)', opacity: 0 }, { transform: 'translateX(.35em)', opacity: 0 }],
    stretch: [{ transform: 'scaleY(0)' }, { transform: 'scaleY(0)' }, 'cubic-bezier(.3, 1.6, .5, 1)', 460],
    tumble: [{ transform: 'translateY(.35em) rotate(50deg)', opacity: 0 }, { transform: 'translateY(-.4em) rotate(-50deg)', opacity: 0 }, 'cubic-bezier(.3, 1.5, .5, 1)', 520],
  }
  // The sign that comes after another one, in whichever way numbers are written.
  const following = c => { const signs = ['0123456789', ...Object.values(SCRIPTS)].map(s => [...s]).find(s => s.includes(c)); return signs && signs[(signs.indexOf(c) + 1) % 10] }
  // Puts copies of the old and the new sign on top of each other, each with a movement of its own. The empty one keeps the place.
  function layers(d, c, list, done) {
    const hold = document.createElement('u'); hold.textContent = c; hold.className = 'hold'; d.replaceChildren(hold)
    let left = list.length
    for (const [text, frames, time, easing = 'linear', delay = 0] of list) {
      const e = document.createElement('u'); e.textContent = text; d.append(e)
      e.animate(frames, { duration: time, easing, delay, fill: 'both' }).onfinish = () => { if (!--left && hold.parentNode === d) done() }
    }
  }
  const cut = (top, right, bottom, left) => `inset(${top}% ${right}% ${bottom}% ${left}%)`, SOFT = 'cubic-bezier(.22, 1, .36, 1)'
  const SHOWS = {
    // An old departure board: the upper half falls and becomes the lower half.
    flap(d, a, b, done) {
      const at = (y, clip) => ({ transform: `scaleY(${y})`, clipPath: clip }), T = 190
      layers(d, b, [
        [b, [{ clipPath: cut(-10, -20, 110, -20) }, { clipPath: cut(-10, -20, 50, -20) }], T, 'ease-in'],
        [a, [at(1, cut(-10, -20, 50, -20)), at(0, cut(-10, -20, 50, -20))], T, 'ease-in'],
        [a, [{ clipPath: cut(50, -20, -10, -20) }, { clipPath: cut(110, -20, -10, -20) }], T, 'ease-out', T],
        [b, [at(0, cut(50, -20, -10, -20)), at(1, cut(50, -20, -10, -20))], T, 'ease-out', T],
      ], done)
    },
    // Like the wheels of a meter: every number between the two passes by.
    wheel(d, a, b, done) {
      const path = [a]; while (path.at(-1) !== b && path.length < 11) { const n = following(path.at(-1)); if (!n) { path.push(b); break } path.push(n) }
      const n = path.length - 1, time = 380 + 60 * n; d.classList.add('wheel')
      layers(d, b, path.map((c, i) => [c, [{ transform: `translateY(${i * 1.1}em)` }, { transform: `translateY(${(i - n) * 1.1}em)` }], time, 'cubic-bezier(.4, 0, .2, 1)']), () => { d.classList.remove('wheel'); done() })
    },
    // The new one is pulled down over the old one.
    wipe(d, a, b, done) {
      layers(d, b, [[a, [{ clipPath: cut(-10, -20, -10, -20) }, { clipPath: cut(110, -20, -10, -20) }], 460, 'ease-in-out'], [b, [{ clipPath: cut(-10, -20, 110, -20) }, { clipPath: cut(-10, -20, -10, -20) }], 460, 'ease-in-out']], done)
    },
    // Cut through the middle. The halves go each their own way.
    slice(d, a, b, done) {
      const up = 'polygon(-40% -20%, 140% -20%, 140% 38%, -40% 62%)', low = 'polygon(-40% 62%, 140% 38%, 140% 120%, -40% 120%)', go = (clip, x, back) => { const f = [{ clipPath: clip, transform: 'none', opacity: 1 }, { clipPath: clip, transform: `translateX(${x}em)`, opacity: 0 }]; return back ? f.reverse() : f }
      layers(d, b, [[a, go(up, .3), 220, 'ease-in'], [a, go(low, -.3), 220, 'ease-in'], [b, go(up, -.3, true), 360, SOFT, 200], [b, go(low, .3, true), 360, SOFT, 200]], done)
    },
    // Thin strips slide away from alternate sides.
    strips(d, a, b, done) {
      const N = 7, list = []
      for (let i = 0; i < N; i++) {
        const clip = cut(i ? i / N * 100 : -10, -60, i < N - 1 ? 100 - (i + 1) / N * 100 : -10, -60), x = i % 2 ? .4 : -.4
        list.push([a, [{ clipPath: clip, transform: 'none', opacity: 1 }, { clipPath: clip, transform: `translateX(${x}em)`, opacity: 0 }], 200, 'ease-in', i * 25], [b, [{ clipPath: clip, transform: `translateX(${-x}em)`, opacity: 0 }, { clipPath: clip, transform: 'none', opacity: 1 }], 320, SOFT, 170 + i * 25])
      }
      layers(d, b, list, done)
    },
    dots: (d, a, b, done) => drawn(d, a, b, 620, dissolve, done),
    scatter: (d, a, b, done) => drawn(d, a, b, 820, fly, done),
  }
  // Draws one sign turning into another on a canvas laid over its place. The room around it is for what flies out.
  function drawn(d, a, b, time, paint, done) {
    const style = getComputedStyle(d), size = parseFloat(style.fontSize), k = Math.min(size > 90 ? 2 : 3, devicePixelRatio || 1), room = Math.ceil(size * .3)
    const hold = document.createElement('u'); hold.textContent = b; hold.className = 'hold'; d.replaceChildren(hold)
    const w = d.offsetWidth, h = d.offsetHeight, W = Math.ceil((w + 2 * room) * k), H = Math.ceil((h + 2 * room) * k)
    if (!w || !h) return done()
    const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }) }
    const [from, to] = [a, b].map(text => {
      const c = sheet(); c.scale(k, k); c.font = `${style.fontWeight} ${size}px ${style.fontFamily}`; c.fillStyle = style.color; c.textAlign = 'center'; c.textBaseline = 'alphabetic'
      const m = c.measureText(text), up = m.fontBoundingBoxAscent ?? size * .8, down = m.fontBoundingBoxDescent ?? size * .2
      c.fillText(text, room + (w - (parseFloat(style.letterSpacing) || 0)) / 2, room + (h - up - down) / 2 + up); return c
    })
    const c = sheet(), start = performance.now(), cell = Math.max(2, Math.round(size / 30)) * Math.round(k), state = {}
    c.canvas.style.cssText = `position:absolute;left:${-room}px;top:${-room}px;width:${W / k}px;height:${H / k}px;pointer-events:none`; d.append(c.canvas)
    const step = () => {
      if (hold.parentNode !== d || !d.isConnected) return
      const p = Math.min(1, (performance.now() - start) / time)
      if (p === 1) return done()
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); paint(c, from, to, p, cell, state, style.color); requestAnimationFrame(step)
    }
    step()
  }
  // Square dots fall away from the old one, from the top down, and leave the new one.
  function dissolve(c, from, to, p, cell, state) {
    const { width: W, height: H } = c.canvas; state.mask ||= Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d')
    const m = state.mask; m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.beginPath()
    for (let y = 0; y * cell < H; y++) for (let x = 0; x * cell < W; x++) if (p * 1.6 - y * cell / H * .6 > (B[(y & 3) * 4 + (x & 3)] + .5) / 16) m.rect(x * cell, y * cell, cell, cell)
    m.fill()
    c.drawImage(from.canvas, 0, 0); c.globalCompositeOperation = 'destination-out'; c.drawImage(m.canvas, 0, 0)
    m.globalCompositeOperation = 'source-in'; m.drawImage(to.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; c.drawImage(m.canvas, 0, 0)
  }
  // The old one breaks into grains that find their places in the new one.
  function fly(c, from, to, p, cell, state, color) {
    const { width: W, height: H } = c.canvas
    if (!state.grains) {
      const step = Math.max(2, Math.round(cell * .8)), points = s => { const { data } = s.getImageData(0, 0, W, H), all = []; for (let y = step >> 1; y < H; y += step) for (let x = step >> 1; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 110) all.push([x, y]); return all.sort((a, b) => a[0] + a[1] * .3 - b[0] - b[1] * .3) }
      const a = points(from), b = points(to), n = Math.max(a.length, b.length)
      state.step = step; state.grains = a.length && b.length ? Array.from({ length: n }, (_, i) => { const s = a[Math.floor(i * a.length / n)], e = b[Math.floor(i * b.length / n)], turn = Math.random() * 6.28, far = H * (.03 + .13 * Math.random()); return [s[0], s[1], e[0], e[1], Math.cos(turn) * far, Math.sin(turn) * far, Math.random() * .22] }) : []
    }
    // Whole at both ends, so nothing jumps.
    c.globalAlpha = Math.max(0, 1 - p / .12); if (c.globalAlpha) c.drawImage(from.canvas, 0, 0)
    c.globalAlpha = Math.max(0, (p - .85) / .15); if (c.globalAlpha) c.drawImage(to.canvas, 0, 0)
    c.globalAlpha = Math.min(1, p / .08, (1 - p) / .1 + .3); c.fillStyle = color
    for (const [x, y, X, Y, u, v, late] of state.grains) { const t = Math.max(0, Math.min(1, (p - .04 - late) / .68)), e = t * t * (3 - 2 * t), out = Math.sin(t * Math.PI); c.fillRect(x + (X - x) * e + u * out - state.step / 2, y + (Y - y) * e + v * out - state.step / 2, state.step, state.step) }
  }
  // Shows how a number moves, for the builder.
  const rehearse = (e, move) => { e.replay = () => { const now = e.said; if (!now) return; swap(e, [...now].map(c => following(c) || c).join(''), 'none'); setTimeout(() => { if (e.said !== now) swap(e, now, move) }, 220) } }
  function swap(e, text, move = 'roll') {
    const old = e.said
    if (text === old) return
    e.said = text
    if (old?.length !== text.length) { e.innerHTML = [...text].map(c => `<i>${c}</i>`).join(''); return ctx.fit(e) }
    ;[...text].forEach((c, i) => {
      const d = e.children[i], last = () => e.said[i] ?? c
      if (old[i] === c) return
      if (move === 'none') { d.textContent = c; return }
      if (SHOWS[move]) { d.classList.remove('wheel'); return SHOWS[move](d, old[i], c, () => { d.textContent = last() }) }
      if (move === 'spin') {
        let n = 0; clearInterval(d.spin)
        d.spin = setInterval(() => { if (++n > 9 || !d.isConnected) { clearInterval(d.spin); d.textContent = last() } else d.textContent = /\d/.test(c) ? Math.floor(Math.random() * 10) : c }, 45)
        return
      }
      const [out, from, easing = 'cubic-bezier(.22, 1, .36, 1)', time = 420] = MOVES[move] || MOVES.roll, rest = { transform: 'none', opacity: 1, filter: 'none' }, start = k => Object.fromEntries(Object.keys(k).map(p => [p, rest[p]]))
      d.animate([start(out), out], { duration: 200, easing: 'ease-in' }).onfinish = () => { d.textContent = last(); d.animate([from, start(from)], { duration: time, easing }) }
    })
  }
  const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
  // Makes a canvas as sharp as the screen. Returns nothing while the widget has no size.
  function sharp(canvas) {
    const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(3, devicePixelRatio || 1)
    if (W < 8 || H < 8) return
    if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k) }
    const c = canvas.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H)
    return { c, W, H }
  }
  const tone = (e, n = '--text') => getComputedStyle(e).getPropertyValue(n)
  const when = (t, zone) => new Date(t * 1000).toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone })
  const extras = {
    // Claude's week: the way so far, and dotted where the pace of the last day leads. The line at the top is full.
    claude(to, w) {
      const e = add(to, 'section', 'ahead', '<header><span></span><span></span></header><canvas></canvas><footer></footer>'), [name, note] = e.querySelectorAll('header span'), canvas = e.querySelector('canvas'), foot = e.querySelector('footer')
      let x, key; name.textContent = ctx.t(w.label || 'Claude')
      const paint = () => {
        const s = x && sharp(canvas); if (!s) return
        const { c, W, H } = s, X = t => 5 + (t - x.start) / (x.resets - x.start) * (W - 10), Y = p => H - 3 - p / 100 * (H - 12), now = Math.min(Date.now(), x.resets), stop = x.out || x.resets, end = Math.min(100, x.percent + x.day * (stop - now) / 864e5)
        c.strokeStyle = tone(e, '--track'); c.lineWidth = 2; c.beginPath(); c.moveTo(0, Y(100)); c.lineTo(W, Y(100)); c.moveTo(0, H - 2); c.lineTo(W, H - 2); c.stroke()
        c.beginPath(); x.line.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(x.start + (now - x.start) * i / (x.line.length - 1)), Y(p)))
        c.strokeStyle = tone(e); c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'; c.stroke()
        c.lineTo(X(now), H - 3); c.lineTo(X(x.start), H - 3); c.closePath(); c.globalAlpha = .16; c.fillStyle = tone(e); c.fill(); c.globalAlpha = 1
        c.setLineDash([.1, 7]); c.strokeStyle = tone(e, x.out ? '--hot' : '--dim'); c.beginPath(); c.moveTo(X(now), Y(x.percent)); c.lineTo(X(stop), Y(end)); c.stroke(); c.setLineDash([])
        c.fillStyle = tone(e, x.out ? '--hot' : '--text'); c.beginPath(); c.arc(X(stop), Y(end), 5, 0, 7); c.fill()
      }
      updates.push(s => {
        const now = s.claude?.week, k = now && [Math.floor(now.percent * 2), Math.round((now.out || 0) / 18e5), Math.floor(Date.now() / 18e5)].join()
        if (!now || k === key) return
        key = k; x = now; note.textContent = `${Math.floor(x.percent)} %`; foot.replaceChildren()
        add(foot, 'span').textContent = new Date(x.start).toLocaleDateString(ctx.locale, { weekday: 'short' }); const b = add(foot, 'b'); b.textContent = ends(x); b.style.color = x.out ? 'var(--hot-text)' : ''; add(foot, 'span').textContent = new Date(x.resets).toLocaleDateString(ctx.locale, { weekday: 'short' })
        paint()
      })
      ctx.refit(paint)
    },
    // The temperature for the coming 24 hours.
    forecast(to, w) {
      const e = add(to, 'section', 'ahead', '<header><span></span><span></span></header><canvas></canvas><footer></footer>'), [name, note] = e.querySelectorAll('header span'), canvas = e.querySelector('canvas'), foot = e.querySelector('footer')
      let x, key
      const paint = () => {
        const s = x && sharp(canvas); if (!s) return
        const { c, W, H } = s, t = x.hours.map(h => h[1]), low = Math.min(...t), span = Math.max(2, Math.max(...t) - low), px = i => i / (t.length - 1) * W, py = v => H - 5 - (v - low) / span * (H - 12)
        c.beginPath(); c.moveTo(0, py(t[0])); for (let i = 1; i < t.length; i++) { const m = (px(i - 1) + px(i)) / 2; c.bezierCurveTo(m, py(t[i - 1]), m, py(t[i]), px(i), py(t[i])) }
        c.strokeStyle = tone(e); c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke()
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, tone(e)); g.addColorStop(1, 'transparent'); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.globalAlpha = .22; c.fillStyle = g; c.fill(); c.globalAlpha = 1
        c.beginPath(); c.arc(4, py(t[0]), 4, 0, 7); c.fillStyle = tone(e, '--hot'); c.fill()
      }
      updates.push(s => {
        const now = sky(s, w), k = now && now.hours[0][0] + now.name + now.hours[1][1]
        if (!now || k === key) return
        key = k; x = now; name.textContent = ctx.t(w.label || 'Next hours'); note.textContent = w.with ? x.name : ''
        foot.replaceChildren(); for (const i of [0, 6, 12, 18, 24]) if (x.hours[i]) add(foot, 'span', '', `<b>${Math.round(x.hours[i][1])}°</b>`).append(when(x.hours[i][0], x.zone).slice(0, 2))
        paint()
      })
      ctx.refit(paint)
    },
    days(to, w) {
      const e = add(to, 'section', 'week'); let key
      updates.push(s => {
        const x = sky(s, w), k = JSON.stringify(x?.days)
        if (!x || k === key) return
        key = k; const low = Math.min(...x.days.map(d => d[2])), span = Math.max(1, Math.max(...x.days.map(d => d[1])) - low)
        e.replaceChildren()
        for (const [t, h, l] of x.days.slice(0, 6)) add(e, 'div', '', `<span></span><b>${h}°</b><i><u style="top:${100 - (h - low) / span * 100}%;bottom:${(l - low) / span * 100}%"></u></i><span>${l}°</span>`).firstChild.textContent = new Date(t * 1000).toLocaleDateString(ctx.locale, { weekday: 'short', timeZone: x.zone })
      })
    },
    // Where the sun is between its rise and its setting. At night it is below the line.
    sun(to, w) {
      const e = add(to, 'section', 'arc', '<canvas></canvas><footer><span></span><span></span></footer>'), canvas = e.querySelector('canvas'), [rise, set] = e.querySelectorAll('footer span'); let x
      const paint = () => {
        const s = x && sharp(canvas); if (!s) return
        const { c, W, H } = s, now = Date.now() / 1000, p = (now - x.sunrise) / (x.sunset - x.sunrise), pad = 9, line = H * .78, top = line - pad - 2, X = v => pad + (W - 2 * pad) * (.12 + .76 * v), Y = v => line - Math.sin(v * Math.PI) * top
        c.strokeStyle = tone(e, '--track'); c.lineWidth = 2; c.beginPath(); c.moveTo(0, line); c.lineTo(W, line); c.stroke()
        const path = (a, b) => { c.beginPath(); for (let i = 0; i <= 60; i++) { const v = a + (b - a) * i / 60; c[i ? 'lineTo' : 'moveTo'](X(v), Math.min(H - 2, Y(v))) } c.stroke() }
        c.lineCap = 'round'; c.setLineDash([1, 7]); c.strokeStyle = tone(e, '--dim'); path(-.15, 1.15); c.setLineDash([])
        const v = Math.max(-.12, Math.min(1.12, p)); if (p > 0) { c.strokeStyle = tone(e); c.lineWidth = 2.5; path(0, Math.min(1, p)) }
        const day = p > 0 && p < 1; c.fillStyle = tone(e, day ? '--hot' : '--dim'); if (day) { c.shadowColor = tone(e, '--hot'); c.shadowBlur = 16 } c.beginPath(); c.arc(X(v), Math.min(H - 8, Y(v)), day ? 7 : 5, 0, 7); c.fill(); c.shadowBlur = 0
      }
      updates.push(s => { const now = sky(s, w); if (now && now !== x) { const first = !x || x.sunrise !== now.sunrise; x = now; if (first) { rise.textContent = when(x.sunrise, x.zone); set.textContent = when(x.sunset, x.zone); paint() } } })
      ctx.every(paint, 60000); ctx.refit(paint)
    },
    // NASA's map of the moon on a ball, lit the way it is right now.
    moon(to, w, look) {
      const e = add(to, 'section', 'moon', '<canvas></canvas><span></span>'), canvas = e.querySelector('canvas'), label = e.querySelector('span'), map = new Image(); let land
      const paint = () => {
        const cycle = ((Date.now() / 864e5 - 10962.7597) / 29.530588853 % 1 + 1) % 1, angle = cycle * 2 * Math.PI, size = Math.round(Math.min(canvas.clientWidth, canvas.clientHeight) * Math.min(3, devicePixelRatio || 1))
        label.textContent = look === 'name' ? ctx.t(PHASES[Math.round(cycle * 8) % 8]) : ''; label.hidden = look !== 'name'
        if (!land || size < 16) return
        canvas.width = canvas.height = size; const c = canvas.getContext('2d'), out = c.createImageData(size, size), R = size / 2, lx = Math.sin(angle), lz = -Math.cos(angle)
        for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
          const x = (u + .5 - R) / R, y = (v + .5 - R) / R, r = x * x + y * y; if (r > 1) continue
          const z = Math.sqrt(1 - r), mu = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + .5) * 1023), mv = Math.floor((Math.asin(y) / Math.PI + .5) * 511), k = (mv * 1024 + mu) * 4, o = (v * size + u) * 4
          const light = Math.min(1, Math.max(0, (x * lx + z * lz) * 2.6)) * 1.25 + .035
          for (let q = 0; q < 3; q++) out.data[o + q] = Math.min(255, land[k + q] * light)
          out.data[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(r)) * R)
        }
        c.putImageData(out, 0, 0)
      }
      map.onload = () => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.canvas.width = 1024; c.canvas.height = 512; c.drawImage(map, 0, 0, 1024, 512); land = c.getImageData(0, 0, 1024, 512).data; paint() }
      map.src = ctx.base + '/moon'; ctx.every(paint, 1800000)
      let last = ''; ctx.refit(() => { const now = canvas.clientWidth + 'x' + canvas.clientHeight; if (now !== last) { last = now; paint() } }); paint()
    },
    // One dot for each hour, day or day of the year.
    progress(to, w) {
      const e = add(to, 'section', 'dots', '<canvas></canvas>'), canvas = e.firstChild
      const paint = () => {
        const s = sharp(canvas); if (!s) return
        const { c, W, H } = s, { n, at } = passed(w.with); let cols = 1, step = 0
        for (let k = 1; k <= n; k++) { const size = Math.min(W / k, H / Math.ceil(n / k)); if (size > step) { step = size; cols = k } }
        const rows = Math.ceil(n / cols), sx = Math.min(W / cols, step * 1.6), sy = Math.min(H / rows, step * 1.6), left = e.parentElement.matches('.center') ? (W - sx * cols) / 2 : e.parentElement.matches('.right') ? W - sx * cols : 0
        for (let i = 0; i < n; i++) { c.fillStyle = i === at ? tone(e, '--hot') : i < at ? tone(e) : tone(e, '--track'); c.beginPath(); c.arc(left + (i % cols + .5) * sx, (Math.floor(i / cols) + .5) * sy + (H - sy * rows) / 2, step * .34, 0, 7); c.fill() }
      }
      paint(); ctx.every(paint, 60000); ctx.refit(paint)
    },
    // What the computer plays, from bass to treble.
    spectrum(to, w, look) {
      const canvas = add(add(to, 'section', 'dots'), 'canvas'), bands = ctx.sound(), N = bands.length; let color = tone(to)
      ctx.refit(() => { color = tone(to) })
      ctx.loop(() => {
        const s = sharp(canvas); if (!s) return
        const { c, W, H } = s; c.fillStyle = c.strokeStyle = color
        if (look === 'wave') {
          for (const [side, alpha] of [[-1, 1], [1, .45]]) { c.globalAlpha = alpha; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i <= 120; i++) { const p = i / 120 * (N - 1), k = Math.floor(p), f = p - k, v = bands[k] * (1 - f) + (bands[k + 1] ?? 0) * f, x = i / 120 * W, y = H / 2 + side * v * (H / 2 - 3) * Math.sin(i * .55 + performance.now() / 260) * .9; c[i ? 'lineTo' : 'moveTo'](x, y) } c.stroke() }
          c.globalAlpha = 1; return
        }
        const gap = W / N, wide = Math.max(2, gap * .56)
        for (let i = 0; i < N; i++) {
          const h = Math.max(wide, bands[i] * H), x = i * gap + (gap - wide) / 2
          if (look === 'blocks') { const cell = Math.max(5, gap * .6), n = Math.floor(H / cell); for (let k = 0; k < n; k++) { c.globalAlpha = k < bands[i] * n || !k ? 1 : .1; c.fillRect(x, H - (k + 1) * cell, wide, cell - 2) } }
          else { c.beginPath(); c[c.roundRect ? 'roundRect' : 'rect'](x, look === 'middle' ? (H - h) / 2 : H - h, wide, h, wide / 2); c.fill() }
        }
        c.globalAlpha = 1
      }, 60)
    },
    // Your own picture or film, or one from space.
    picture(to, w, look) {
      const e = add(to, 'section', 'frame'), space = /^(earth|sun)$/.test(w.with), film = /\.(mp4|webm)$/i.test(w.with || '')
      if (!w.with) { e.textContent = ctx.t(w.label || w.name); return }
      const m = add(e, film ? 'video' : 'img', space ? 'space ' + w.with : look === 'whole' ? 'whole' : '')
      if (film) { Object.assign(m, { muted: true, loop: true, playsInline: true }); ctx.seen(on => on ? m.play().catch(() => {}) : m.pause()) }
      const load = () => { m.src = space ? `${ctx.base}/space/${w.with}?${Math.floor(Date.now() / 1200000)}` : `${ctx.base}/own/${encodeURIComponent(w.with)}` }
      load(); if (space) ctx.every(load, 1200000); if (film) m.play().catch(() => {})
    },
    // The channels in Sonar side by side.
    mixer(to, w) { const e = add(to, 'section', 'mixer'), tone = tones(e); for (const c of (w.with || Object.keys(CHANNELS).join()).split(',')) if (CHANNELS[c]) fader(e, c, ctx.t(CHANNELS[c][0]), true, c === 'master' ? null : tone) },
    // More game to the left, more chat to the right. It stops by itself in the middle, and a tap goes back there.
    chatmix(to) {
      const e = add(to, 'div', 'balance', '<svg viewBox="0 0 256 256"><path/></svg><span></span><span></span><svg viewBox="0 0 256 256"><path/></svg><div class="tube"><i></i><u></u></div>'), tube = e.lastChild, [fill, knob] = tube.children, names = e.querySelectorAll('span'), icons = e.querySelectorAll('path')
      for (const [i, c] of ['game', 'chatRender'].entries()) { names[i].textContent = ctx.t(CHANNELS[c][0]); icons[i].setAttribute('d', CHANNELS[c][1]) }
      let level = null, until = 0, timer, from = 0, pulling = false
      const show = () => { const v = level ?? 0; knob.style.left = `${50 + v / 2}%`; fill.style.left = `${50 + Math.min(0, v) / 2}%`; fill.style.width = `${Math.abs(v) / 2}%`; e.classList.toggle('muted', level === null) }
      const tell = () => { timer = null; until = Date.now() + 1500; fetch(`${base}/mix/chatMix/${level}`, { method: 'POST' }).catch(() => {}) }
      grip(e, () => tube.getBoundingClientRect().left + tube.clientWidth * (.5 + (level ?? 0) / 200), {
        ready: () => level !== null, held: on => { pulling = on }, begin() { from = level },
        move(x) { let now = Math.round(Math.max(-100, Math.min(100, from + 200 * x / tube.clientWidth))); if (Math.abs(now) < 6) now = 0; if (now !== level) { if (Math.round(now / 8) !== Math.round(level / 8)) ctx.tick?.(); level = now; until = Date.now() + 1500; show(); timer ||= setTimeout(tell, 60) } },
        end() { clearTimeout(timer); tell(); ctx.soon?.() },
        tap() { level = 0; show(); tell(); ctx.soon?.() }
      })
      updates.push(s => { if (pulling || Date.now() < until) return; level = s.sonar?.chatMix?.level ?? null; show() }); show()
    },
    // Pull anywhere on it. The computer follows a few times a second.
    volume(to, w, look) {
      if (CHANNELS[w.with]) return fader(to, w.with, ctx.t(w.label || w.name), look === 'up')
      const e = add(to, 'div', 'slide', '<i></i><span></span><b></b>'), fill = e.querySelector('i'), b = e.querySelector('b')
      e.querySelector('span').textContent = ctx.t(w.label || w.name)
      let level = 0, until = 0, sent = -1, timer, held = false
      const show = v => { if (held && Math.round(v / 4) !== Math.round(level / 4)) ctx.tick?.(); level = v; fill.style.transform = `scaleX(${v / 100})`; b.textContent = v }
      const tell = () => { timer = null; if (sent !== level) { sent = level; fetch(`${base}/level/${level}`, { method: 'POST' }).catch(() => {}) } }
      const pull = ev => { const r = e.getBoundingClientRect(); until = Date.now() + 2000; show(Math.round(100 * Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)))); timer ||= setTimeout(tell, 80) }
      e.onpointerdown = ev => { ev.stopPropagation(); held = true; e.setPointerCapture(ev.pointerId); pull(ev) }
      e.onpointermove = ev => { if (held) { ev.stopPropagation(); pull(ev) } }
      e.onpointerup = e.onpointercancel = ev => { held = false; ev.stopPropagation(); clearTimeout(timer); tell(); ctx.soon?.() }
      updates.push(s => { if (!held && Date.now() > until) { sent = -1; show(s.media.volume ?? 0) } })
    },
    // Tap to start and stop, hold to set it to zero.
    stopwatch(to, w) {
      const e = add(to, 'button', 'watch', '<header></header><b>0:00</b>'), b = e.querySelector('b'), key = 'watch ' + w.name
      e.querySelector('header').textContent = ctx.t(w.label || w.name)
      let s = { sum: 0, from: 0 }, hold, reset = false
      try { s = JSON.parse(localStorage[key]) } catch {}
      const show = () => { const t = Math.floor((s.sum + (s.from ? Date.now() - s.from : 0)) / 1000), text = t < 3600 ? minutes(t) : `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; if (text !== b.textContent) { const longer = text.length !== b.textContent.length; b.textContent = text; if (longer) ctx.fit(b) } }
      const keep = () => { localStorage[key] = JSON.stringify(s); e.classList.toggle('on', !!s.from); show() }
      e.onpointerdown = () => { reset = false; hold = setTimeout(() => { reset = true; s = { sum: 0, from: 0 }; keep() }, 700) }
      e.onpointerup = e.onpointercancel = e.onpointerleave = () => clearTimeout(hold)
      e.onclick = () => { if (reset) return; s = s.from ? { sum: s.sum + Date.now() - s.from, from: 0 } : { ...s, from: Date.now() }; keep() }
      keep(); ctx.every(show, 200); ctx.refit(() => ctx.fit(b), true)
    },
    // The next thing in the calendar, how long it is until then, and what comes after it.
    next(to, w) {
      const e = add(to, 'section', 'agenda', '<header class="life"><span></span><span></span></header><b></b><p></p><ul></ul>'), [name, soon] = e.querySelectorAll('header span'), [, b, p, ul] = e.children
      const clock = t => new Date(t).toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), day = t => { const n = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return n <= 0 ? ctx.t('Today') : n === 1 ? ctx.t('Tomorrow') : cap(new Date(t).toLocaleDateString(ctx.locale, n < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' })) }
      const long = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 60 ? `${m} ${ctx.t('min')}` : m < 1440 ? `${Math.floor(m / 60)} ${ctx.t('h')}${m < 600 && m % 60 ? ` ${m % 60} ${ctx.t('min')}` : ''}` : `${Math.floor(m / 1440)} ${ctx.t(m < 2880 ? 'day' : 'days')}` }
      let now, key = ''; name.textContent = ctx.t(w.label || 'Next')
      const show = () => {
        const list = (now?.events || []).filter(x => (x.day ? x.to : Math.max(x.to, x.from + 6e4)) > Date.now()), x = list[0], room = Math.max(0, Math.floor((to.clientHeight - 14 - 22 - 6 - b.offsetHeight - 32) / 30))
        const wait = !x ? '' : x.day && x.from <= Date.now() ? '' : x.from > Date.now() ? `${ctx.t('in')} ${long(x.from - Date.now())}` : `${long(x.to - Date.now())} ${ctx.t('left')}`
        const k = JSON.stringify([now?.empty, now?.error, wait, room, list, new Date().getDate()]); if (k === key) return
        const first = b.textContent; key = k; soon.textContent = wait
        b.textContent = x ? x.title || ctx.t('Busy') : ctx.t(!now ? '' : now.empty ? 'No calendar yet' : now.error ? 'The calendar does not answer' : 'Nothing planned')
        p.textContent = x ? [`${day(x.from)}${x.day ? '' : ` ${clock(x.from)}${x.to > x.from ? '–' + clock(x.to) : ''}`}`, x.where].filter(Boolean).join(' · ') : now?.empty ? ctx.t('Add it in the builder') : ''
        ul.replaceChildren(); for (const y of list.slice(1, 1 + room)) { const li = add(ul, 'li', '', '<span></span><b></b>'); li.firstChild.textContent = `${day(y.from)}${y.day ? '' : ' ' + clock(y.from)}`; li.lastChild.textContent = y.title || ctx.t('Busy') }
        if (first !== b.textContent) show()
      }
      updates.push(s => { now = s.next; show() }); ctx.refit(show)
    },
    // Things to do. A tap ticks one off, and another tap takes that back.
    todo(to, w) {
      const e = add(to, 'section', 'todo', '<header class="life"><span></span><span></span></header><ul></ul><p></p>'), [name, left] = e.querySelectorAll('header span'), [, ul, p] = e.children
      let list, key = '', until = 0, order = []; name.textContent = ctx.t(w.label || 'To do')
      const show = () => {
        if (!list) return
        // One that was just ticked stays where it is for a moment, so the list does not jump under the finger.
        if (Date.now() > until || !order.length) order = [...list].sort((a, b) => !!a.done - !!b.done).map(t => t.id)
        const all = [...list].sort((a, b) => (order.indexOf(a.id) + 1 || 999) - (order.indexOf(b.id) + 1 || 999)), room = Math.max(1, Math.floor((to.clientHeight - 14 - 26) / 44)), open = list.filter(t => !t.done).length, k = JSON.stringify([all, room]); if (k === key) return
        key = k; left.textContent = open || ''; p.textContent = open || list.length ? '' : ctx.t('Nothing to do')
        ul.replaceChildren(); for (const t of all.slice(0, room)) { const li = add(ul, 'li', t.done ? 'done' : '', '<button><i></i><span></span></button>'); li.querySelector('span').textContent = t.text; li.firstChild.onclick = () => { until = Date.now() + 2500; list = list.map(x => x.id === t.id ? { ...x, done: x.done ? undefined : 'now' } : x); show(); fetch(`${base}/todo/${t.id}`, { method: 'POST' }).catch(() => {}) } }
      }
      updates.push(s => { if (Date.now() < until - 1000) return; list = s.todo; show() }); ctx.refit(show)
    },
    // What answers and what does not.
    up(to, w) {
      const e = add(to, 'section', 'up', '<header class="life"><span></span><span></span></header><ul></ul>'), [name, sum] = e.querySelectorAll('header span'), ul = e.querySelector('ul'), all = String(w.with || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const at = l.split(/\s+/).pop(); return { at, name: l.slice(0, -at.length).trim() || at.replace(/^https?:\/\//, '') } })
      let now, key = ''; name.textContent = ctx.t(w.label || 'Services')
      const show = () => {
        // What is down is shown first when there is no room for all.
        const room = Math.max(1, Math.floor((to.clientHeight - 14 - 26) / 30)), down = all.filter(x => now?.[x.at] === 0), list = all.length > room ? [...down, ...all.filter(x => !down.includes(x))].slice(0, room) : all, k = JSON.stringify([now, room]); if (k === key) return
        key = k; sum.textContent = down.length ? `${down.length} ${ctx.t('down')}` : now ? ctx.t('All up') : ''
        ul.replaceChildren(); for (const x of list) { const ms = now?.[x.at], li = add(ul, 'li', ms === undefined ? 'wait' : ms ? '' : 'down', '<i></i><b></b><span></span>'); li.children[1].textContent = x.name; li.children[2].textContent = ms === undefined ? '' : ms ? ms + ' ms' : ctx.t('Down') }
      }
      updates.push(s => { now = s.up; show() }); ctx.refit(show)
    },
    // Servers and containers on the computer. A tap shows what can be done with one, and another tap does it.
    servers(to, w) {
      const e = add(to, 'section', 'up servers', '<header class="life"><span></span><span></span></header><ul></ul><p></p>'), [name, sum] = e.querySelectorAll('header span'), [, ul, p] = e.children
      let list, key = '', open = '', busy = '', wrong = '', timer; name.textContent = ctx.t(w.label || 'Servers')
      const pick = id => { clearTimeout(timer); open = id; wrong = ''; if (id) timer = setTimeout(() => pick(''), 5000); show() }
      const change = async (id, what) => {
        clearTimeout(timer); open = ''; busy = id; show()
        try { const r = await fetch(`${base}/servers/${id}/${what}`, { method: 'POST' }); if (r.status === 200) list = await r.json(); else if (!r.ok) wrong = id } catch { wrong = id }
        busy = ''; show()
      }
      const show = () => {
        const room = Math.max(1, Math.floor((to.clientHeight - 14 - 26) / 44)), k = JSON.stringify([list, room, open, busy, wrong]); if (!list || k === key) return
        key = k; sum.textContent = list.length > room ? `+${list.length - room}` : ''; p.textContent = list.length ? '' : ctx.t('None running')
        ul.replaceChildren(); for (const x of list.slice(0, room)) {
          const box = x.id[0] === 'd', li = add(ul, 'li', box && !x.up ? 'wait' : ''), b = add(li, 'button', 'name', '<i></i><b></b><span></span>')
          b.children[1].textContent = x.name; b.children[2].textContent = busy === x.id ? '…' : wrong === x.id ? ctx.t('Failed') : box ? ctx.t(x.up ? 'Docker' : 'Off') : x.port; b.onclick = () => pick(open === x.id ? '' : x.id)
          if (open === x.id) { b.lastChild.remove(); for (const [what, word] of box ? x.up ? [['restart', 'Restart'], ['stop', 'Stop']] : [['start', 'Start']] : [['stop', 'Stop']]) { const a = add(li, 'button', 'act ' + what); a.textContent = ctx.t(word); a.onclick = () => change(x.id, what) } }
        }
      }
      updates.push(s => { if (s.servers && !busy) { list = s.servers; show() } }); ctx.refit(show)
    },
    // The last minute to the router and out to the internet. What spikes on both is at home, what spikes only on the second is further away.
    lag(to, w) {
      const e = add(to, 'section', 'lag', '<div><header class="life"><span></span><b></b></header><canvas></canvas></div>'.repeat(2)), rows = [...e.children].map((d, i) => { d.querySelector('span').textContent = ctx.t(i ? 'Internet' : 'Your network'); return { b: d.querySelector('b'), canvas: d.querySelector('canvas') } }); let now
      const paint = () => {
        if (!now) return
        for (const [i, list] of [now.home, now.out].entries()) {
          const { b, canvas } = rows[i], v = list.at(-1), s = sharp(canvas); b.textContent = v ? `${v} ms` : v === 0 ? ctx.t('Lost') : ''; b.classList.toggle('bad', v === 0)
          if (!s) continue
          const { c, W, H } = s, good = list.filter(Boolean).sort((a, b) => a - b), usual = good[good.length >> 1] || 1, high = Math.max(usual * 3, usual + 25), top = Math.max(i ? 60 : 30, usual * 2), gap = W / 60, wide = Math.max(2, gap * .5), text = tone(e), hot = tone(e, '--hot')
          for (let k = 0; k < list.length; k++) { const v = list[list.length - 1 - k]; if (v === null) continue; const h = v ? Math.max(wide, Math.min(1, v / top) * H) : H; c.fillStyle = !v || v > high ? hot : text; c.beginPath(); c.roundRect(W - (k + 1) * gap + (gap - wide) / 2, H - h, wide, h, wide / 2); c.fill() }
        }
      }
      updates.push(s => { if (s.lag && s.lag.n !== now?.n) { now = s.lag; paint() } }); ctx.refit(paint)
    },
    // A price and its last day, with a line where the day began.
    rate(to, w) {
      const e = add(to, 'section', 'lag rate', '<div><header class="life"><span></span><span></span></header><b></b><canvas></canvas></div>'), [name, change] = e.querySelectorAll('header span'), b = e.querySelector('b'), canvas = e.querySelector('canvas'); let x; name.textContent = w.label || w.with
      const paint = () => {
        const s = x && x.line.length > 1 && sharp(canvas); if (!s) return
        const { c, W, H } = s, from = x.now / (1 + x.change / 100), low = Math.min(from, ...x.line), span = Math.max(...x.line, from) - low || 1, Y = v => 3 + (H - 6) * (1 - (v - low) / span)
        c.strokeStyle = tone(e, '--track'); c.lineWidth = 2; c.beginPath(); c.moveTo(0, Y(from)); c.lineTo(W, Y(from)); c.stroke()
        c.strokeStyle = tone(e, x.change < 0 ? '--hot' : '--text'); c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); x.line.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](i / (x.line.length - 1) * W, Y(v))); c.stroke()
      }
      updates.push(s => {
        const now = s.rates?.[w.with]; if (!now || JSON.stringify(now) === JSON.stringify(x)) return
        x = now; b.textContent = x.now.toLocaleString(ctx.locale, x.now < 1000 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }); change.textContent = `${x.change < 0 ? '−' : '+'}${Math.abs(x.change).toLocaleString(ctx.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`; change.classList.toggle('bad', x.change < 0); paint()
      }); ctx.refit(paint)
    },
    // Tap when the first text is copied and again when the second is. The lines that differ are shown. Nothing is kept on the computer.
    diff(to, w) {
      const e = add(to, 'button', 'compare', '<header class="life"><span></span><span></span></header><p></p><ul></ul>'), [name, sum] = e.querySelectorAll('header span'), [, p, ul] = e.children; let first = null, rows = null
      name.textContent = ctx.t(w.label || 'Compare')
      const show = () => {
        const room = Math.max(1, Math.floor((to.clientHeight - 14 - 26) / 24)); ul.replaceChildren(); sum.textContent = rows?.length ? `−${rows.filter(r => r[0] === '−').length} +${rows.filter(r => r[0] === '+').length}` : ''
        p.textContent = rows?.length ? '' : ctx.t(rows ? 'No difference' : first === null ? 'Copy one text and tap' : 'Now copy the other and tap')
        for (const [sign, text] of (rows || []).slice(0, room)) { const li = add(ul, 'li', sign === '+' ? 'new' : 'old', '<i></i><span></span>'); li.firstChild.textContent = sign; li.lastChild.textContent = text.trim() || ' ' }
      }
      e.onclick = async () => {
        if (rows) { rows = first = null; return show() }
        let t; try { const r = await fetch(`${base}/clipboard/all`, { method: 'POST' }); if (r.status === 204) return; if (!r.ok) throw 0; t = await r.text() } catch { p.textContent = ctx.t('Failed'); return }
        if (!t.trim()) { p.textContent = ctx.t('No text copied'); return }
        if (first === null) first = t; else rows = changes(first, t)
        show()
      }
      show(); ctx.refit(show)
    },
    // What is on the computer's clipboard, for another phone to read. It is only fetched by a tap, and goes away by itself.
    qr(to, w) {
      const e = add(to, 'button', 'qr', '<canvas hidden></canvas><span></span>'), [canvas, span] = e.children; let text = '', timer; const word = t => { span.textContent = ctx.t(t) }
      const paint = async () => {
        const m = text && (await import(base + '/lib/qr.js')).default(text); canvas.hidden = !m; span.hidden = !!m; if (!m) return
        const n = m.length + 4, k = Math.max(1, Math.floor(Math.min(to.clientWidth, to.clientHeight - 4) * Math.min(3, devicePixelRatio || 1) / n)), c = canvas.getContext('2d'); canvas.width = canvas.height = n * k; canvas.style.width = canvas.style.height = n * k / Math.min(3, devicePixelRatio || 1) + 'px'
        c.fillStyle = '#fff'; c.fillRect(0, 0, n * k, n * k); c.fillStyle = '#000'; m.forEach((r, y) => r.forEach((on, x) => { if (on) c.fillRect((x + 2) * k, (y + 2) * k, k, k) }))
      }
      const away = () => { clearTimeout(timer); text = ''; word(w.label || 'QR code'); paint() }
      e.onclick = async () => {
        if (text) return away()
        try { const r = await fetch(`${base}/clipboard`, { method: 'POST' }); text = r.status === 200 ? await r.text() : '' ; if (r.status === 204) return; if (!r.ok) throw 0 } catch { text = ''; word('Failed'); timer = setTimeout(away, 2500); return }
        if (!text.trim()) { text = ''; word('No text copied'); timer = setTimeout(away, 2500); return }
        paint(); timer = setTimeout(away, 60000)
      }
      away(); ctx.refit(paint)
    },
    // The 3D printer: how far it is and when it is done.
    printer(to, w) {
      const e = add(to, 'section', 'print', '<header class="life"><span></span><span></span></header><b></b><div class="bar"><i></i></div><p></p>'), [name, done] = e.querySelectorAll('header span'), [, b, bar, p] = e.children
      name.textContent = ctx.t(w.label || 'Printer')
      updates.push(s => {
        const x = s.printer, on = /^(RUNNING|PAUSE|PREPARE|SLICING)$/.test(x?.state), end = new Date(Date.now() + (x?.left || 0) * 6e4), word = !x ? '' : x.empty ? 'No printer yet' : x.wrong ? 'Wrong access code' : x.off ? 'Off' : { FINISH: 'Done', FAILED: 'Failed' }[x.state] || 'Ready'
        b.className = on ? '' : 'word'; b.textContent = on ? x.percent : ctx.t(word); if (on) add(b, 'small').textContent = '%'
        done.textContent = !on ? '' : x.state === 'PAUSE' ? ctx.t('Paused') : x.left ? `${ctx.t('Done')} ${end.toDateString() === new Date().toDateString() ? '' : end.toLocaleDateString(ctx.locale, { weekday: 'short' }) + ' '}${end.toLocaleTimeString(ctx.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}` : ''
        bar.hidden = !on; bar.firstChild.style.transform = `scaleX(${(x?.percent || 0) / 100})`; e.classList.toggle('hot', !!x?.wrong || x?.state === 'FAILED' || x?.state === 'PAUSE')
        p.textContent = !x || x.off ? '' : x.empty || x.wrong ? ctx.t('Add its access code') : [x.name, on && x.layers && `${ctx.t('layer')} ${x.layer}/${x.layers}`, !on && x.nozzle > 45 && `${x.nozzle}°`].filter(Boolean).join(' · ')
      })
    },
    note(to, w) {
      const e = add(to, 'p', 'note'); e.textContent = w.with || ''
      ctx.refit(() => { let size = Math.min(64, to.clientHeight * .8); do e.style.fontSize = size + 'px'; while ((e.scrollHeight > to.clientHeight || e.scrollWidth > to.clientWidth) && (size -= 2) > 12) })
    },
    calendar(to) {
      const e = add(to, 'div', 'month'); let day = ''
      updates.push(() => {
        const now = new Date(), today = now.toDateString()
        if (today === day) return
        day = today
        const y = now.getFullYear(), m = now.getMonth(), skip = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate()
        e.replaceChildren()
        for (let i = 0; i < 7; i++) add(e, 'span', 'head').textContent = new Date(2024, 0, 1 + i).toLocaleDateString(ctx.locale, { weekday: 'narrow' })
        for (let i = 0; i < skip; i++) add(e, 'span')
        for (let i = 1; i <= n; i++) add(e, 'span', i === now.getDate() ? 'today' : '').textContent = i
        e.style.gridTemplateRows = `repeat(${1 + Math.ceil((skip + n) / 7)}, minmax(0, 1fr))`
      })
    },
  }
  // A project's widget draws itself in the box it gets. If it fails, only that box is lost.
  function own(cell, w, look) {
    const box = add(cell, 'div', 'mine'), fail = e => { box.textContent = `${w.label}: ${e.message}`; console.error(w.name, e) }
    let update, last
    const run = () => { try { if (last) update?.(last.projects?.[w.project] || {}, last) } catch (e) { update = null; fail(e) } }
    import(`${base}/project/${w.project}/widgets/${w.id}.js?${w.v}`).then(m => { if (ctx.signal.aborted) return; update = m.default(box, { ...w, look }, ctx.of(w.project)); run() }).catch(fail)
    updates.push(s => { last = s; run() })
  }
  function free(w, { at: [x, y, cols, rows], look, color, align, sep, move, font, digits: script }) {
    look ||= { clock: 'plain', cpu: 'curve', gpu: 'curve', ram: 'curve', song: 'side', psgame: 'side', minute: 'line', progress: 'dots', spectrum: 'bars', forecast: 'graph' }[w.show] || (w.show ? 'number' : 'both')
    const cell = add(main, 'div', `cell ${look === 'bar' ? 'bars' : look} ${align || ''}`)
    cell.style.gridArea = `${y + 1} / ${x + 1} / span ${rows} / span ${cols}`
    const css = font && ctx.font(font); if (css) { cell.style.setProperty('--numbers', css); cell.style.fontFamily = css }
    if (color) { cell.style.setProperty('--text', color); cell.classList.add('own') }
    if (w.show === 'own') own(cell, w, look)
    else if (w.show === 'song') { song(cell, w, look === 'wide'); if (move === 'zoom') for (const img of main.querySelectorAll('.cell:last-child .song img, img.back')) img.classList.add('zoom') }
    else if (w.show === 'contributions') year(cell, w)
    else if (w.show === 'psgame') playstation(cell, w)
    else if (w.show === 'minute') { const i = add(cell, 'div', 'minute', '<i></i>').firstChild; ctx.loop(() => { i.style.transform = `scaleX(${Date.now() % 60000 / 60000})` }, 10) }
    else if (w.show === 'clock' || w.show === 'zone') clock(cell, w, look, sep, move, written(script))
    else if (w.show === 'date' && look === 'text') { const e = add(cell, 'div', 'words'); updates.push(() => { e.textContent = cap(new Date().toLocaleDateString(ctx.locale, DAY)) }) }
    else if (extras[w.show] && !(w.show === 'progress' && look !== 'dots')) extras[w.show](cell, w, look)
    else if (look === 'bar') {
      const e = add(cell, 'section', 'line', '<span></span><b></b><div class="bar"><i></i></div>'), squeeze = () => { const b = e.querySelector('b'); b.style.fontSize = ''; const room = cell.clientWidth, wide = e.scrollWidth; if (room && wide > room + 1) b.style.fontSize = Math.max(12, parseFloat(getComputedStyle(b).fontSize) * (b.offsetWidth - (wide - room)) / b.offsetWidth * .98) + 'px' }
      ctx.refit(squeeze, true)
      e.querySelector('span').textContent = ctx.t(w.label || w.name); if (w.badge) { const name = e.querySelector('span'), box = document.createElement('div'); box.className = 'named'; name.before(box); box.append(name); sign(name, w) }
      updates.push(s => {
        const f = figures[w.show](s, w)
        e.querySelector('b').textContent = w.show === 'ram' ? `${f.value} ${f.note} GB` : `${f.value}${f.unit ? ' ' + f.unit : ''}${f.note ? '  ' + f.note : ''}`
        // A wide font gets smaller instead of running into its neighbour.
        const b = e.querySelector('b'), long = b.textContent.length; if (long !== e.long) { e.long = long; squeeze(e) }
        e.querySelector('i').style.transform = `scaleX(${(f.share || 0) / 100})`; e.classList.toggle('hot', !!f.hot)
      })
    } else if (look === 'ring') {
      const e = add(cell, 'section', 'ring', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100"/></svg><div><b></b><span></span></div>'), arc = e.querySelectorAll('circle')[1]
      e.querySelector('span').textContent = ctx.t(w.label || w.name)
      updates.push(s => { const f = figures[w.show](s, w); e.querySelector('b').textContent = f.value; arc.style.strokeDashoffset = 100 - (f.share || 0); e.classList.toggle('hot', !!f.hot) })
    } else if (w.show) { if (figures[w.show]) figure(cell, { ...w, look, move: move || (script && 'none'), script: written(script) }) }
    else button(cell, SKIP[w.do] ? { ...w, icon: SKIP[w.do], box: 24 } : w)
    for (const e of cell.querySelectorAll('[data-widget]')) delete e.dataset.widget
    cell.dataset.widget = w.name
  }
  // One channel in Sonar. It moves as far as the finger does, from where it was, so a touch never makes the sound jump. A tap mutes it.
  // A control that is pulled shares the screen with the page's own swipes, so it waits to see which way the finger goes.
  // A standing one takes a pull that is clearly up or down. A lying one, where knob tells its place, only takes a pull that starts at its knob.
  // Everything else turns the page.
  // The foot of a standing one, its picture and name, can have a pull of its own: up when lift is given, down when drop is.
  function grip(e, knob, { ready, held, begin, move, end, tap, foot, lift, drop }) {
    let from = null, pulling = false
    e.dataset.pull = ''
    e.onpointerdown = ev => { if (ev.isPrimary && ready()) { from = { x: ev.clientX, y: ev.clientY, near: !knob || Math.abs(ev.clientX - knob()) < 44, foot: !!foot && ev.clientY > foot() }; pulling = false; if (from.foot) lift?.near?.() } }
    e.onpointermove = ev => {
      if (!from || !ev.isPrimary) return
      const x = ev.clientX - from.x, y = ev.clientY - from.y
      if (!pulling) {
        if (Math.hypot(x, y) < 8) return
        const mine = from.near && (knob ? Math.abs(x) > Math.abs(y) : Math.abs(y) > Math.abs(x) * 1.3)
        if (!mine || ctx.claim?.() === false) { from = null; return }
        if (from.foot) { from = null; if (y < 0) lift?.(); else drop?.(); return }
        pulling = true; from.x = ev.clientX; from.y = ev.clientY; e.setPointerCapture(ev.pointerId); held(true); begin(); return
      }
      move(x, y)
    }
    e.onpointerup = e.onpointercancel = ev => {
      if (!from || !ev.isPrimary) return
      from = null
      if (pulling) { pulling = false; held(false); end() } else if (ev.type === 'pointerup' && ctx.claim?.() !== false) tap(ev)
    }
  }
  // The master takes the others with it, and that is shown at once instead of when Sonar has answered.
  const faders = []
  function fader(to, channel, name, up, tone) {
    const e = add(to, 'div', 'fader' + (up ? ' up' : ''), '<div class="tube"><i></i></div><b></b><svg viewBox="0 0 256 256"><path/></svg><span></span>'), [tube, b, svg] = e.children, fill = tube.firstChild, path = svg.firstChild
    e.querySelector('span').textContent = name
    let level = null, muted = false, until = 0, timer, from = 0, pulling = false
    const show = () => { fill.style.transform = `translate${up ? 'Y' : 'X'}(${up ? 100 - (level ?? 0) : (level ?? 0) - 100}%)`; const t = level === null ? '–' : level; if (b.textContent !== String(t)) b.textContent = t; e.classList.toggle('muted', muted); path.setAttribute('d', muted ? SILENT : CHANNELS[channel][1]) }
    const tell = what => { until = Date.now() + 1500; fetch(`${base}/mix/${channel}/${what}`, { method: 'POST' }).catch(() => {}) }
    const lift = tone && (() => tone.open(channel)); if (lift) lift.near = () => tone.near(channel)
    grip(e, up ? null : () => tube.getBoundingClientRect().left + tube.clientWidth * (level ?? 0) / 100, {
      foot: tone && (() => tube.getBoundingClientRect().bottom), lift,
      ready: () => level !== null, held: on => { pulling = on },
      begin() { from = level; if (muted) { muted = false; tell('on') } if (channel === 'master') for (const f of faders) f.start() },
      move(x, y) {
        const now = Math.round(Math.max(channel === 'master' ? 1 : 0, Math.min(100, from + 100 * (up ? -y / tube.clientHeight : x / tube.clientWidth))))
        if (now === level) return
        if (Math.round(now / 4) !== Math.round(level / 4) || now === 100 || !now) ctx.tick?.()
        level = now; until = Date.now() + 1500; show(); if (channel === 'master') for (const f of faders) f.follow(now / from)
        timer ||= setTimeout(() => { timer = null; tell(level) }, 60)
      },
      end() { clearTimeout(timer); timer = null; tell(level); ctx.soon?.() },
      tap() { muted = !muted; show(); tell(muted ? 'off' : 'on'); ctx.soon?.() }
    })
    let first = 0; if (!/^(master|chatCapture)$/.test(channel)) faders.push({ start() { first = level }, follow(k) { if (level === null) return; level = Math.min(100, Math.round(first * k)); until = Date.now() + 1500; show() } })
    updates.push(s => { if (pulling || Date.now() < until) return; const now = s.sonar?.[channel]; level = now ? now.level : null; muted = !!now?.muted; show() })
    show()
  }
  // The sound of one channel, in the place of the mixer. It comes when a channel is pulled up by its name, and goes when it is pulled down again.
  // One button goes between the simple controls and the bands, the other shows Sonar's presets. The phone keeps which of them each channel was left in.
  const LINES = { simple: 'M56 40v176M128 40v176M200 40v176M32 152h48M104 88h48M176 136h48', bands: 'M32 104v48M56 72v112M80 40v176M104 88v80M128 56v144M152 96v64M176 48v160M200 80v96M224 108v40', star: 'M128 32l29 62 67 8-50 46 13 67-59-33-59 33 13-67-50-46 67-8z' }
  function tones(mixer) {
    const line = d => `<svg viewBox="0 0 256 256"><path d="${d}"/></svg>`
    const e = add(mixer, 'div', 'tone'), head = add(e, 'div', 'whose', `<div class="shut">${line('M48 96l80 80 80-80')}</div><button class="flip">${line('')}</button><button class="star">${line(LINES.star)}</button><svg viewBox="0 0 256 256"><path/></svg><span></span>`)
    const [, flip, star, sign, name] = head.children, list = add(e, 'div', 'presets')
    let channel = '', asked = null, sound = null, all = [], busy = 0, kept = {}
    try { kept = JSON.parse(localStorage.eq) || {} } catch {}
    const read = c => fetch(`${base}/eq/${c}`).then(r => r.json()).catch(() => null)
    const close = () => { channel = ''; mixer.classList.remove('open') }
    const view = () => { const v = kept[channel] || (channel === 'game' ? 'bands' : 'simple'); return sound?.[v]?.length ? v : 'bands' }
    function one(c, { key, name, min, max, value, band }) {
      const f = add(e, 'div', 'fader up' + (min < 0 ? ' both' : ''), '<div class="tube"><i></i></div><b></b><span></span>'), [tube, b, label] = f.children, fill = tube.firstChild
      label.textContent = ctx.t(name)
      let level = value, from = 0, until = 0, timer
      const show = () => {
        const at = 100 * (max - level) / (max - min), zero = 100 * max / (max - min)
        fill.style.top = Math.min(at, zero) + '%'; fill.style.bottom = 100 - Math.max(at, zero) + '%'; fill.className = level < 0 ? 'under' : 'over'
        b.textContent = (level > 0 ? '+' : level < 0 ? '−' : '') + Math.abs(level)
      }
      const tell = () => { timer = null; until = Date.now() + 1500; fetch(`${base}/eq/${c}/${key}/${level}`, { method: 'POST' }).catch(() => {}) }
      const set = v => { if (v !== level) { level = v; until = Date.now() + 1500; keep(key, v); show(); timer ||= setTimeout(tell, 60) } }
      grip(f, null, {
        ready: () => true, held: on => { busy += on ? 1 : -1 }, begin() { from = level }, foot: () => tube.getBoundingClientRect().bottom, drop: close,
        move(x, y) { let v = Math.round(2 * Math.max(min, Math.min(max, from - (max - min) * y / tube.clientHeight))) / 2; if (Math.abs(v) < .75) v = 0; if (Math.round(v) !== Math.round(level)) ctx.tick?.(); set(v) },
        end() { if (timer) { clearTimeout(timer); tell() } },
        // A band is part of a curve someone made, so a stray tap leaves it alone.
        tap() { if (!band) set(0) }
      })
      show()
      return { key, now(v) { if (Date.now() > until && v !== level) { level = v; show() } } }
    }
    // What is on the screen is also what the other view starts from.
    const keep = (key, v) => { for (const l of [...sound.simple, ...sound.bands]) if (l.key === key) l.value = v }
    const clear = () => { all = []; for (const f of e.querySelectorAll('.fader')) f.remove() }
    function paint() {
      const v = view(), lines = sound[v]
      flip.hidden = !sound.simple.length; flip.querySelector('path').setAttribute('d', LINES[v === 'simple' ? 'bands' : 'simple'])
      if (lines.length === all.length && lines.every((l, i) => l.key === all[i].key)) return lines.forEach((l, i) => all[i].now(l.value))
      clear(); e.classList.toggle('many', v === 'bands'); all = lines.map(l => one(channel, l))
    }
    const fill = (c, s) => { if (c === channel && s) { sound = s; paint() } }
    const picking = on => { e.classList.toggle('picking', on) }
    async function pick() {
      const c = channel; picking(true); list.replaceChildren()
      const presets = await fetch(`${base}/eq/${c}/presets`).then(r => r.json()).catch(() => null)
      if (c !== channel || !presets) return
      for (const p of presets) {
        const b = add(list, 'button', p.id === sound.id ? 'on' : '', `${p.star ? line(LINES.star) : ''}<span></span>`); b.lastChild.textContent = p.name
        // Shown at once. The controls are read again after it, so they belong to the new preset.
        b.onclick = () => { sound.id = p.id; for (const o of list.children) o.classList.toggle('on', o === b); fetch(`${base}/eq/${c}/preset/${p.id}`, { method: 'POST' }).catch(() => {}).then(() => read(c)).then(s => { if (s?.id === sound.id && c === channel) { clear(); fill(c, s) } }) }
      }
      list.scrollTop = 0
    }
    list.dataset.pull = ''
    flip.onclick = () => {
      if (!sound) return
      if (e.classList.contains('picking')) return picking(false)
      kept[channel] = view() === 'simple' ? 'bands' : 'simple'; try { localStorage.eq = JSON.stringify(kept) } catch {}
      // Bass, voice and treble may have moved the bands, so they are asked for again.
      const c = channel; paint(); setTimeout(() => read(c).then(s => { if (!busy) fill(c, s) }), 80)
    }
    star.onclick = () => { if (sound) e.classList.contains('picking') ? picking(false) : pick() }
    grip(head, null, { ready: () => true, held() {}, begin() {}, move() {}, end() {}, tap: ev => { if (!ev.target.closest('button')) close() }, foot: () => -1, drop: close })
    ctx.every(() => { const c = channel; if (c && !busy && !e.classList.contains('picking')) read(c).then(s => { if (!busy) fill(c, s) }) }, 3000)
    ctx.seen?.(on => { if (!on) close() })
    return {
      near(c) { asked = { c, sound: read(c) } },
      open(c) {
        channel = c; sound = null; clear(); picking(false); flip.hidden = true
        name.textContent = ctx.t(CHANNELS[c][0]); sign.firstChild.setAttribute('d', CHANNELS[c][1]); mixer.classList.add('open')
        const next = asked?.c === c ? asked.sound : read(c); asked = null
        next.then(s => { if (s) fill(c, s); else if (c === channel) close() })
      }
    }
  }
  // Only the digits that change move: the old one leaves upwards and the new one comes from below.
  function digits(to, read, ms, move) {
    const e = add(to, 'time'), tick = () => swap(e, read(), move)
    tick(); rehearse(e, move); ctx.every(tick, ms); ctx.refit(() => ctx.fit(e), true)
    return e
  }
  function clock(to, w, look, sep = ':', move, say = String) {
    // The time in another place is this one moved by whole minutes.
    const shift = () => { if (w.show !== 'zone') return 0; try { return Math.round((new Date(new Date().toLocaleString('en-US', { timeZone: w.with })) - Date.now()) / 60000) * 60000 } catch { return 0 } }
    let moved = shift(); if (w.show === 'zone') ctx.every(() => { moved = shift() }, 60000)
    const now = () => new Date(Date.now() + moved), two = n => say(String(n).padStart(2, '0')), h = () => two(now().getHours()), m = () => two(now().getMinutes()), sec = () => two(now().getSeconds())
    if (look === 'analog') {
      const e = add(to, 'div', 'dial', `<svg viewBox="-50 -50 100 100">${[...Array(60)].map((_, i) => `<path class="${i % 5 ? '' : 'five'}" d="M0-48V${i % 5 ? -46 : i % 15 ? -42 : -38}" transform="rotate(${i * 6})"/>`).join('')}<path class="hour" d="M0 5V-25"/><path class="min" d="M0 5V-39"/><path class="sec" d="M0 9V-42"/><circle r="2"/></svg>`)
      const [hour, min, second] = ['hour', 'min', 'sec'].map(n => e.querySelector('.' + n)), start = now(); start.setHours(0, 0, 0, 0)
      // Counted from midnight, so no hand ever turns backwards.
      ctx.loop(() => { const t = (now() - start) / 1000, f = t % 1, jump = move === 'smooth' ? t : Math.floor(t) - 1 + (move === 'swing' ? 1 - Math.exp(-f * 9) * Math.cos(f * 26) : 1 - (1 - Math.min(1, f * 5)) ** 3); hour.setAttribute('transform', `rotate(${t / 120 % 360})`); min.setAttribute('transform', `rotate(${t / 10 % 360})`); second.setAttribute('transform', `rotate(${jump * 6 % 360})`) }, 30)
      return
    }
    if (look === 'number') { const name = add(add(to, 'header'), 'span'); name.textContent = ctx.t(w.label || w.name); sign(name, w) }
    if (look === 'stack') { digits(to, h, 250, move); digits(to, m, 250, move); return }
    if (look === 'thousandths') {
      const e = add(to, 'time', '', '<span></span><small></small>'), [a, b] = e.children
      ctx.loop(() => { const t = now(), x = [h(), m(), sec()].join(sep); if (a.textContent !== x) a.textContent = x; b.textContent = (sep === ',' ? ',' : '.') + say(String(t.getMilliseconds()).padStart(3, '0')) }, 30)
      a.textContent = [h(), m(), sec()].join(sep); b.textContent = '.000'; ctx.refit(() => ctx.fit(e), true)
      return
    }
    digits(to, { words: () => `${count(now().getHours())}点${now().getMinutes() ? count(now().getMinutes(), true) + '分' : '整'}`, hours: h, minutes: m, seconds: sec, long: () => [h(), m(), sec()].join(sep) }[look] || (() => [h(), m()].join(sep)), 250, move)
  }
  if (page.layout) {
    main.className = 'widgets free'
    for (const w of page.widgets) if (page.layout[w.name]) free(w, page.layout[w.name])
    ctx.light(page.widgets.some(w => w.show === 'contributions') ? .3 : !page.field || /^(waves|lines|stars)$/.test(page.field) ? 1 : 1 - .55 * Math.min(1, Object.values(page.layout).reduce((n, l) => n + l.at[2] * l.at[3], 0) / 72)) // The more there is to read, the darker it gets behind.
    return s => { note(s); for (const update of updates) update(s) }
  }

  main.classList.toggle('stage', stage)
  // Curves need a calmer background than buttons do.
  if (years.length) ctx.light(0); else if (shown.some(w => /^(cpu|gpu|ram)$/.test(w.show))) ctx.light(.22); else if (stage) ctx.light(.6)
  let rest = page.widgets.filter(w => !w.show)
  if (!shown.length && !songs.length && !years.length && !games.length) {
    main.classList.add('plain')
    const all = add(main, 'div', 'all')
    for (const w of rest) button(all, w)
  } else {
    const top = add(main, 'div', 'top' + (shown.length + 2 * (songs.length + games.length) > 4 ? ' many' : ''))
    songs.forEach(w => song(top, w))
    games.forEach(w => playstation(top, w))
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
