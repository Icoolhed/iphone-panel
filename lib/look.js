// Keeps this screen and the others on the same page, skins and background. The panel on the computer holds what is shown now.
// mine() says what is shown here, or nothing if the others cannot show it. follow(look) shows what another screen chose.
export default function look({ base, mine, follow, changed = () => {}, leads = true, after = () => 0 }) {
  let last, out = 0, waiting = false, line = Promise.resolve(), stream
  const settle = fresh => {
    const me = mine()
    if (!out && last?.page && (me ? ['page', 'skin', 'back', 'own'].some(k => JSON.stringify(me[k]) !== JSON.stringify(last[k])) : fresh)) follow(last)
  }
  function heard(l) {
    if (!l) return
    const fresh = l.n > (last?.n ?? 0)
    if (fresh) last = l
    // The panel has just started and does not know. The phone remembers.
    if (!last.page) { if (leads) tell() } else settle(fresh)
  }
  // One at a time, so the last choice is also the last to arrive. own is a page that got a skin of its own here, or lost it.
  let set = {}
  function tell(own = {}) {
    const me = mine(); Object.assign(set, own)
    if (waiting || !me || (!out && last?.page && last.page === me.page && last.skin === me.skin && !Object.keys(set).length)) return
    waiting = true; out++
    line = line.then(async () => {
      let l
      try {
        await after(); waiting = false
        const { page, skin } = mine() || me, own = set; set = {}
        const r = await fetch(base + '/look', { method: 'POST', body: JSON.stringify({ page, skin, own }), signal: AbortSignal.timeout(4000) })
        if (r.ok) l = await r.json()
      } catch {}
      waiting = false; out--
      if (l && l.n > (last?.n ?? 0)) last = l
      settle()
    })
  }
  function listen() {
    if (stream && stream.readyState !== 2) return
    stream = new EventSource(base + '/look')
    stream.onmessage = e => { const d = JSON.parse(e.data); if (d.n) heard(d); else changed(d) }
  }
  listen(); setInterval(() => { listen(); settle() }, 1000)
  return { heard, tell }
}
