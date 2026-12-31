// The computer as a workplace: local servers and containers, the way to the internet, the game that runs, and buttons that answer.
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { execFile, spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

const run = (cmd, args, timeout = 15000) => new Promise((done, fail) => execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 1 << 24 }, (e, out) => e ? fail(e) : done(out)))

// Only programs that developers run as servers. Everything else, Java and Minecraft too, is never listed and can never be stopped from here.
const SERVERS = /^(node|bun|deno|python\d*(\.\d+)?|pythonw|ruby|php|dotnet|go|air|caddy|nginx|uvicorn|gunicorn|hugo)\.exe$/i
// A server is called after its project: the folder that holds node_modules, or the one its program is in.
export function nameOf(command, exe) {
  const files = [...String(command).matchAll(/"([a-z]:[\\/][^"]+)"|([a-z]:[\\/][^\s"]+)/gi)].map(m => (m[1] || m[2]).replace(/\\/g, '/')).filter(f => !/\.exe$/i.test(f))
  for (const f of files) {
    const parts = f.split('/'), repo = parts.findIndex(p => /^(github|projects|repos|source|code|dev)$/i.test(p)), mod = parts.indexOf('node_modules')
    if (mod > 1) return parts[mod - 1]
    if (repo > 0 && parts.length > repo + 2) return parts[repo + 1]
  }
  const script = files.find(f => !/^c:\/(program|windows)/i.test(f)) || String(command).split(/\s+/).slice(1).find(a => /\.(m?[jt]s|py|rb|php)$/i.test(a))
  return script ? path.posix.basename(script.replace(/\\/g, '/')).replace(/\.\w+$/, '') : /-m\s+(\S+)/.exec(command)?.[1] || exe.replace(/\.exe$/i, '')
}
export const listening = text => [...text.matchAll(/^\s*TCP\s+(\S+):(\d+)\s+(?:0\.0\.0\.0|\[::\]):0\s+\S+\s+(\d+)\s*$/gm)].map(m => ({ port: Number(m[2]), pid: Number(m[3]) })).filter(x => x.port < 49152)

const known = new Map()
async function processes(pids) {
  const fresh = pids.filter(p => !known.has(p)); for (const p of known.keys()) if (!pids.includes(p)) known.delete(p)
  if (!fresh.length) return
  const out = await run('powershell.exe', ['-NoProfile', '-Command', `[Console]::OutputEncoding=[Text.Encoding]::UTF8; ConvertTo-Json -Compress @(Get-CimInstance Win32_Process -Filter '${fresh.map(p => 'ProcessId=' + p).join(' or ')}' | Select-Object ProcessId,Name,CommandLine)`])
  for (const p of fresh) known.set(p, null)
  for (const p of JSON.parse(out || '[]')) known.set(p.ProcessId, SERVERS.test(p.Name) ? { exe: p.Name, name: nameOf(p.CommandLine || '', p.Name) } : null)
}
async function servers() {
  const all = listening(await run('netstat', ['-ano', '-p', 'TCP']) + await run('netstat', ['-ano', '-p', 'TCPv6'])).filter(x => x.pid > 4 && x.pid !== process.pid)
  await processes([...new Set(all.map(x => x.pid))])
  const seen = new Set()
  return all.filter(x => known.get(x.pid) && !seen.has(x.port) && seen.add(x.port)).map(x => ({ id: 'p' + x.port, port: x.port, pid: x.pid, name: known.get(x.pid).name })).sort((a, b) => a.port - b.port)
}
// Docker is only asked when its engine runs. Asking otherwise is slow.
const engine = () => new Promise(done => { const s = net.connect('//./pipe/dockerDesktopLinuxEngine', () => { s.destroy(); done(true) }); s.on('error', () => done(false)) })
const containers = async () => await engine() ? (await run('docker', ['ps', '-a', '--format', '{{.ID}}\t{{.Names}}\t{{.State}}'])).split('\n').filter(Boolean).map(l => l.trim().split('\t')).map(([id, name, now]) => ({ id: 'd' + id, name, up: now === 'running' })) : []

// Windows' own ping, once a second. It measures on its own, so a busy panel never looks like a slow network.
export const answer = line => /\bTTL=/i.test(line) ? Number(/[=<](\d+)\s*ms/i.exec(line)?.[1] ?? 1) || 1 : /^\s*$|:\s*$|\bbytes?\b.*:$|%/.test(line) ? null : 0
function pinger(host, tell) {
  const p = spawn('ping', ['-t', '-w', '1500', host], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); let head = true
  p.on('error', () => {})
  createInterface({ input: p.stdout }).on('line', l => { if (!l.trim()) return; if (head) { head = false; return } const v = answer(l); if (v !== null) tell(v) })
  return p
}

export function games(root) {
  try {
    const roots = [...fs.readFileSync(path.join(root, 'steamapps/libraryfolders.vdf'), 'utf8').matchAll(/"path"\s+"([^"]+)"/g)].map(m => m[1].replace(/\\\\/g, '\\'))
    return roots.flatMap(r => { try { return fs.readdirSync(path.join(r, 'steamapps')).filter(f => /^appmanifest_\d+\.acf$/.test(f)).map(f => ({ id: f.match(/\d+/)[0], name: /"name"\s+"([^"]+)"/.exec(fs.readFileSync(path.join(r, 'steamapps', f), 'utf8'))?.[1] || f })) } catch { return [] } })
      .filter(g => !/redistributable|wallpaper engine|steamvr|proton/i.test(g.name)).sort((a, b) => a.name.localeCompare(b.name))
  } catch { return [] }
}
let steam
export const steamGames = async () => { steam ??= await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath']).then(t => /REG_SZ\s+(.+?)\s*$/m.exec(t)?.[1], () => ''); return steam ? games(steam) : [] }

export const tidy = t => t.replace(/\r\n?/g, '\n').replace(/[\u200b\u200c\u2060\ufeff\u00ad]/g, '').replace(/[\u00a0\u2000-\u200a\u202f\t]/g, ' ').split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').replace(/ {2,}/g, ' ').trim()).filter(Boolean).join('\n\n')

// A price over the last day, from Yahoo's open chart service. Three of them are asked for at once, every five minutes.
export async function rate(symbol) {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=15m`, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(10000) })
  if (!r.ok) throw new Error(`${symbol} ${r.status}`)
  const { meta, indicators } = (await r.json()).chart.result[0], line = (indicators.quote[0].close || []).filter(Number.isFinite), from = meta.chartPreviousClose ?? meta.previousClose
  return { now: meta.regularMarketPrice, change: from ? (meta.regularMarketPrice / from - 1) * 100 : 0, unit: meta.currency, line: line.slice(-100) }
}

// The page that belongs to a game. One made for that very game goes before one for any game.
export const pageFor = (pages, game) => (pages.find(p => p.game === game) || pages.find(p => p.game === 'any'))?.file

export default function desk({ dir, state, shown, seen, ask, act, goTo }) {
  let next = 0, busy = false
  const look = async () => { try { state.servers = [...await servers(), ...await containers()] } catch (e) { console.error('servers:', e.message.split('\n')[0]) } }
  setInterval(async () => {
    if (!seen()) return
    const has = k => shown().some(w => w.show === k)
    if (!busy && Date.now() > next && has('servers')) { busy = true; next = Date.now() + 4000; await look(); busy = false }
  }, 500)
  const rates = new Map()
  setInterval(() => {
    if (!seen()) return
    for (const symbol of new Set(shown().filter(w => w.show === 'rate' && /^[\w.^=-]{1,20}$/.test(w.with || '')).map(w => w.with))) {
      if ((rates.get(symbol) || 0) > Date.now()) continue
      rates.set(symbol, Date.now() + 300000)
      rate(symbol).then(x => { state.rates = { ...state.rates, [symbol]: x } }, e => { rates.set(symbol, Date.now() + 60000); console.error('rate:', e.message) })
    }
  }, 1000)
  const lag = { home: [], out: [] }, pings = {}
  const quiet = () => { for (const k in pings) { pings[k].p.kill(); delete pings[k] } }
  setInterval(() => {
    if (!seen() || !shown().some(w => w.show === 'lag')) return quiet()
    for (const [k, host] of [['home', state.gateway], ['out', '1.1.1.1']]) {
      if (pings[k] && (pings[k].host !== host || pings[k].p.exitCode !== null)) { pings[k].p.kill(); delete pings[k] }
      if (host && !pings[k]) pings[k] = { host, p: pinger(host, v => { lag[k].push(v); if (lag[k].length > 60) lag[k].shift(); state.lag = { n: (state.lag?.n || 0) + 1, home: [...lag.home], out: [...lag.out] } }) }
    }
  }, 1000)
  process.on('exit', quiet)

  // Ends or restarts one thing in the list. What it is, is looked up again first, so a number that has been taken over by something else is left alone.
  async function change(id, what) {
    const x = (state.servers || []).find(s => s.id === id); if (!x) return false
    if (id[0] === 'd') { if (!/^(restart|stop|start)$/.test(what)) return false; await run('docker', [what, x.id.slice(1)], 40000) }
    else { if (what !== 'stop' || !(await servers()).some(s => s.id === id && s.pid === x.pid)) return false; await run('taskkill', ['/PID', String(x.pid), '/T', '/F']) }
    await new Promise(r => setTimeout(r, 300)); await look(); return true
  }

  const repo = f => f && path.isAbsolute(f) && fs.existsSync(path.join(f, '.git'))
  // Buttons that answer with a word, which is shown on them for a moment.
  const DO = {
    async copy(w) { await ask('text ' + Buffer.from(String(w.with || '')).toString('base64')); return 'Copied' },
    // Plain text without the line breaks and extra spaces that come along from PDFs and web pages. An empty line still parts two paragraphs.
    async clean() { const t = tidy(Buffer.from(await ask('read'), 'base64').toString()); if (!t) return 'No text copied'; await ask('text ' + Buffer.from(t).toString('base64')); return 'Cleaned' },
    async dns() { await run('ipconfig', ['/flushdns']); return 'Flushed' },
    async screen() { await ask('screen'); return 'Copied' },
    async shot() {
      const from = path.join(os.homedir(), 'Pictures', 'Screenshots'); let best, at = 0
      for (const f of fs.existsSync(from) ? fs.readdirSync(from) : []) if (/\.(png|jpe?g)$/i.test(f)) { const t = fs.statSync(path.join(from, f)).mtimeMs; if (t > at) { at = t; best = f } }
      if (!best) return 'No screenshot'
      await ask('image ' + Buffer.from(path.join(from, best)).toString('base64')); return 'Copied'
    },
    async color() { return { said: await ask('color'), color: true } },
    async pull(w) {
      if (!repo(w.with)) return 'No repo there'
      return /Already up to date/i.test(await run('git', ['-C', w.with, '-c', 'core.hooksPath=/dev/null', 'pull', '--ff-only'], 30000)) ? 'Up to date' : 'Updated'
    },
    async pr() {
      const [x] = JSON.parse(await run('gh', ['search', 'prs', '--author', '@me', '--state', 'open', '--sort', 'updated', '--limit', '1', '--json', 'url'], 20000))
      if (!/^https:\/\/github\.com\/[\w./-]+$/.test(x?.url || '')) return 'None open'
      act('open ' + x.url); return 'Opened'
    },
    // Saves a clip with the shortcut of the program that records, and notes when it was.
    async clip(w) {
      if (w.with) act('key ' + String(w.with).replace(/[\r\n]/g, ''))
      const d = new Date(), two = n => String(n).padStart(2, '0'), game = state.gameName || ''
      fs.appendFileSync(path.join(dir, 'clips.txt'), `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}${game ? '  ' + game : ''}\n`); return 'Saved'
    },
  }

  // The page of a game comes when it starts, and the one before comes back when it ends, if you are still there.
  let playing = '', before = ''
  async function game(id) {
    id = id && id !== '0' ? String(id) : ''
    if (id === playing) return
    playing = id; state.game = id
    state.gameName = id ? (await steamGames()).find(g => g.id === id)?.name || '' : ''
    if (id) before = goTo(id, before) ?? before
    else if (before) { goTo('', before); before = '' }
  }
  return {
    change, game,
    knows: w => Object.hasOwn(DO, w?.do),
    async press(w) { try { const r = await DO[w.do](w); return typeof r === 'string' ? { said: r } : r } catch (e) { console.error(w.do + ':', e.message.split('\n')[0]); return { said: 'Failed', bad: true } } },
    async clipboard() { return Buffer.from(await ask('read'), 'base64').toString() },
  }
}
