// How much of the week's Claude limit is used, and when it runs out at the pace of the last day.
// Claude Code does not tell other programs how full the limit is. It is said once (claude-limit.json: percent, at, resets),
// and from there it is reckoned from the token counts in Claude Code's own logs. Only counts, times and model names are taken from them.
// It runs in a thread of its own, because the logs are large. What it has read is kept in claude-cache.json.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

const HOUR = 36e5, DAY = 24 * HOUR, WEEK = 7 * DAY
const json = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) } catch { return null } }

// Calls tell with fresh figures every quarter of a minute while wanted() says so.
export default function claude(dir, wanted, tell) {
  let worker, busy = false
  setInterval(() => {
    if (!wanted()) return
    if (!worker) {
      worker = new Worker(new URL(import.meta.url), { workerData: { dir } }); worker.unref()
      worker.on('message', x => { busy = false; tell(x) })
      worker.on('error', e => { console.error('claude:', e.message); worker = null; busy = false })
    }
    if (!busy) { busy = true; worker.postMessage('read') }
  }, 15000).unref()
}

// The figures from the cost of each hour. limit is what was said, now is the time.
export function reckon(hours, limit, now) {
  if (!limit?.resets || !(limit.percent >= 0)) return null
  const sum = (from, to) => { let n = 0; for (const [h, c] of Object.entries(hours)) { const a = h * HOUR, share = (Math.min(to, a + HOUR) - Math.max(from, a)) / Math.min(HOUR, Math.max(1, now - a)); if (share > 0) n += c * Math.min(1, share) } return n }
  const said = Date.parse(limit.at); let resets = Date.parse(limit.resets)
  const each = limit.each || limit.percent / sum(resets - WEEK, said) // Percent for each unit of cost.
  if (!Number.isFinite(each)) return null
  let base = limit.percent, from = said
  while (resets <= now) { resets += WEEK; base = 0; from = resets - WEEK }
  const percent = Math.min(100, base + each * sum(from, now)), day = each * sum(now - DAY, now), left = (resets - now) / DAY
  const out = percent >= 100 ? now : day > 0 ? now + (100 - percent) / day * DAY : Infinity
  // The way here, for the curve: one point every third hour, bent to end at the percent now.
  const start = resets - WEEK, steps = Math.max(1, Math.round((now - start) / (3 * HOUR))), all = sum(start, now) || 1, line = []
  for (let i = 0; i <= steps; i++) line.push(+(percent * sum(start, start + (now - start) * i / steps) / all).toFixed(1))
  return { each, percent, start, resets, day, even: left > 0 ? (100 - percent) / left : 0, out: out < resets ? out : null, line }
}

if (!isMainThread && workerData?.dir) {
  const home = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), store = path.join(workerData.dir, 'claude-cache.json'), said = path.join(workerData.dir, 'claude-limit.json')
  // What the kinds of tokens and the models cost against each other. The same for every week, so only their relation counts.
  const model = name => /haiku/.test(name) ? .2 : /sonnet/.test(name) ? .6 : /fable/.test(name) ? 2 : 1
  const cost = (u, name) => { const long = u.cache_creation?.ephemeral_1h_input_tokens || 0; return model(name) * ((u.input_tokens || 0) + 1.25 * ((u.cache_creation_input_tokens || 0) - long) + 2 * long + .1 * (u.cache_read_input_tokens || 0) + 5 * (u.output_tokens || 0)) / 1e6 }
  const kept = json(store), state = kept?.v === 1 ? kept : { v: 1, files: {}, hours: {}, words: {}, seen: [] }, seen = new Map(state.seen)
  const rest = ms => new Promise(r => setTimeout(r, ms))
  function* logs(folder, deep = 0) {
    let all = []; try { all = fs.readdirSync(folder, { withFileTypes: true }) } catch {}
    for (const f of all) { const file = path.join(folder, f.name); if (f.isDirectory()) { if (deep < 5) yield* logs(file, deep + 1) } else if (f.name.endsWith('.jsonl')) yield file }
  }
  // A log is in the order of time, so the first part worth reading is found by halving.
  function find(fd, size, since) {
    let low = 0, high = size; const part = Buffer.alloc(1 << 20)
    while (high - low > 4 << 20) {
      const mid = Math.floor((low + high) / 2); let at = mid, time = null
      while (at < high && time === null) { const n = fs.readSync(fd, part, 0, part.length, at); if (!n) break; time = /"timestamp":"(20\d\d-[^"]{10,24})"/.exec(part.toString('latin1', 0, n))?.[1] ?? null; at += n }
      if (time === null || Date.parse(time) >= since) high = mid; else low = mid
    }
    return low
  }
  const KIND = Buffer.from('"type":"assistant"'), CHUNK = 8 << 20
  function take(line, since) {
    if (!line.includes(KIND)) return
    let d; try { d = JSON.parse(line.toString('utf8')) } catch { return }
    const m = d.message, time = Date.parse(d.timestamp)
    if (d.type !== 'assistant' || !m?.usage || !m.id || !(time >= since)) return
    // One answer is written in several lines, and a copied session has the same ones again. The last count is the full one.
    const h = Math.floor(time / HOUR), c = cost(m.usage, m.model || ''), out = m.usage.output_tokens || 0, had = seen.get(m.id)
    if (had && had[1] >= c) return
    const day = had ? had[0] : h
    state.hours[day] = (state.hours[day] || 0) + c - (had?.[1] || 0); state.words[day] = (state.words[day] || 0) + out - (had?.[2] || 0)
    seen.set(m.id, [day, c, out])
  }
  async function read() {
    const now = Date.now(), since = now - 8 * DAY; let changed = false
    for (const file of logs(path.join(home, 'projects'))) {
      let s; try { s = fs.statSync(file) } catch { continue }
      if (s.mtimeMs < since || state.files[file] >= s.size) continue
      let fd; try { fd = fs.openSync(file, 'r') } catch { continue }
      try {
        let at = state.files[file] ?? find(fd, s.size, since), rest_ = [], held = 0
        const part = Buffer.allocUnsafe(Math.min(CHUNK, s.size - at)); let pos = at
        while (pos < s.size) {
          const n = fs.readSync(fd, part, 0, Math.min(part.length, s.size - pos), pos); if (!n) break
          let from = 0
          for (let end; (end = part.subarray(0, n).indexOf(10, from)) >= 0; from = end + 1) {
            const piece = part.subarray(from, end); take(held ? Buffer.concat([...rest_, piece]) : piece, since); rest_ = []; held = 0; at = pos + end + 1
          }
          if (from < n) { const left = Buffer.from(part.subarray(from, n)); held += left.length; rest_.push(left) }
          pos += n; if (s.size - pos > CHUNK) await rest(4)
        }
        state.files[file] = at; changed = true
      } finally { fs.closeSync(fd) }
    }
    if (!changed) return
    const first = Math.floor(since / HOUR)
    for (const x of [state.hours, state.words]) for (const h of Object.keys(x)) if (h < first) delete x[h]
    for (const [id, [h]] of seen) if (h < first) seen.delete(id)
    for (const f of Object.keys(state.files)) if (!fs.existsSync(f)) delete state.files[f]
    state.seen = [...seen]; fs.writeFileSync(store + '.new', JSON.stringify(state)); fs.renameSync(store + '.new', store)
  }
  const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
  function working() {
    try { return fs.readdirSync(path.join(home, 'sessions')).filter(f => f.endsWith('.json')).map(f => json(path.join(home, 'sessions', f))).filter(s => s?.status === 'busy' && alive(s.pid)).length } catch { return 0 }
  }
  parentPort.on('message', async () => {
    try { await read() } catch (e) { console.error('claude:', e.message) }
    const now = Date.now(), limit = json(said), week = reckon(state.hours, limit, now)
    // The relation is kept, so that it still holds when the hours it came from are gone.
    if (week && !limit.each) try { fs.writeFileSync(said, JSON.stringify({ ...limit, each: week.each }, null, 2) + '\n') } catch {}
    const midnight = new Date(now).setHours(0, 0, 0, 0) / HOUR
    parentPort.postMessage({ week, words: Object.entries(state.words).reduce((n, [h, x]) => n + (h >= midnight ? x : 0), 0), working: working() })
  })
}
